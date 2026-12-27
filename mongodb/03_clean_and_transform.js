// Build cleaned collections and two summaries. The raw collections are not changed.
// Run: mongosh yelp 03_clean_and_transform.js

// ---------------------------------------------------------------- restaurants
// Keep restaurants only, split categories, and turn text such as "True" and "None"
// into real booleans, numbers and nulls. Unknown stays null, never false.
const toBool = f => ({ $switch: { branches: [
  { case: { $eq: [f, "True"] },  then: true },
  { case: { $eq: [f, "False"] }, then: false } ], default: null } });

db.business.aggregate([
  { $match: { categories: /\bRestaurants\b/ } },
  { $set: {
      categories: { $map: { input: { $split: ["$categories", ","] }, as: "c",
                            in: { $trim: { input: "$$c" } } } },
      city:  { $trim: { input: "$city" } },
      state: { $toUpper: { $trim: { input: "$state" } } },
      is_open: { $eq: ["$is_open", 1] },
      price_range: { $convert: { input: "$attributes.RestaurantsPriceRange2",
                                 to: "int", onError: null, onNull: null } },
      delivery:        toBool("$attributes.RestaurantsDelivery"),
      takeout:         toBool("$attributes.RestaurantsTakeOut"),
      outdoor_seating: toBool("$attributes.OutdoorSeating")
  } },
  { $project: { _id: 0, business_id: 1, name: 1, city: 1, state: 1, postal_code: 1,
                latitude: 1, longitude: 1, stars: 1, review_count: 1, is_open: 1,
                categories: 1, price_range: 1, delivery: 1, takeout: 1,
                outdoor_seating: 1, hours: 1 } },
  { $out: "restaurants" }
]);
db.restaurants.createIndex({ business_id: 1 }, { unique: true });
db.restaurants.createIndex({ state: 1, city: 1 });

const ids = db.restaurants.distinct("business_id");

// --------------------------------------------------------- restaurant_reviews
// Restaurant reviews only, with real dates. Review text is dropped to save space.
db.review.aggregate([
  { $match: { business_id: { $in: ids } } },
  { $set: { date: { $dateFromString: { dateString: "$date",
            format: "%Y-%m-%d %H:%M:%S", onError: null } } } },
  { $match: { date: { $ne: null }, stars: { $gte: 1, $lte: 5 } } },
  { $project: { _id: 0, review_id: 1, business_id: 1, user_id: 1, stars: 1, useful: 1,
                date: 1, year: { $year: "$date" }, month: { $month: "$date" } } },
  { $out: "restaurant_reviews" }
], { allowDiskUse: true });
db.restaurant_reviews.createIndex({ business_id: 1 });
db.restaurant_reviews.createIndex({ date: 1 });

// ------------------------------------------------ restaurant_checkins_by_hour
// Split each check-in string into timestamps, then count by weekday and hour.
// day_of_week runs from 1 (Sunday) to 7 (Saturday).
db.checkin.aggregate([
  { $match: { business_id: { $in: ids } } },
  { $project: { _id: 0, business_id: 1, ts: { $split: ["$date", ","] } } },
  { $unwind: "$ts" },
  { $set: { ts: { $dateFromString: { dateString: { $trim: { input: "$ts" } },
            format: "%Y-%m-%d %H:%M:%S", onError: null } } } },
  { $match: { ts: { $ne: null } } },
  { $group: { _id: { business_id: "$business_id", dow: { $dayOfWeek: "$ts" }, hour: { $hour: "$ts" } },
              checkins: { $sum: 1 } } },
  { $project: { _id: 0, business_id: "$_id.business_id", day_of_week: "$_id.dow",
                hour: "$_id.hour", checkins: 1 } },
  { $out: "restaurant_checkins_by_hour" }
], { allowDiskUse: true });

// ---------------------------------------------------------------- users_clean
// Repair the elite year 2020 (stored as "20,20") and drop names and friends lists.
db.user.aggregate([
  { $set: { _t: { $split: [{ $ifNull: ["$elite", ""] }, ","] } } },
  { $set: { elite_years: { $setUnion: [
      { $filter: { input: "$_t", as: "y", cond: { $eq: [{ $strLenCP: "$$y" }, 4] } } },
      { $cond: [{ $in: ["20", "$_t"] }, ["2020"], []] } ] } } },
  { $project: { _id: 0, user_id: 1, review_count: 1, average_stars: 1, fans: 1, elite_years: 1,
                is_elite: { $gt: [{ $size: "$elite_years" }, 0] },
                yelping_since: { $dateFromString: { dateString: "$yelping_since",
                                 format: "%Y-%m-%d %H:%M:%S", onError: null } } } },
  { $out: "users_clean" }
], { allowDiskUse: true });
db.users_clean.createIndex({ user_id: 1 });

// ------------------------------------------------------- fact_reviews_monthly
// One row per restaurant per month. sum_stars is kept so that any later average is
// total stars / total reviews, not an average of averages.
db.restaurant_reviews.aggregate([
  { $group: { _id: { business_id: "$business_id", year: "$year", month: "$month" },
              reviews: { $sum: 1 }, sum_stars: { $sum: "$stars" } } },
  { $lookup: { from: "restaurants", localField: "_id.business_id",
               foreignField: "business_id", as: "r" } },
  { $unwind: "$r" },
  { $project: { _id: 0, business_id: "$_id.business_id", year: "$_id.year", month: "$_id.month",
                state: "$r.state", city: "$r.city", is_open: "$r.is_open",
                price_range: "$r.price_range", reviews: 1, sum_stars: 1,
                avg_stars: { $round: [{ $divide: ["$sum_stars", "$reviews"] }, 2] } } },
  { $out: "fact_reviews_monthly" }
], { allowDiskUse: true });

// ------------------------------------------------------ summary_city_category
// One row per state, city and category, without the generic labels.
db.restaurants.aggregate([
  { $unwind: "$categories" },
  { $match: { categories: { $nin: ["Restaurants", "Food"] } } },
  { $group: { _id: { state: "$state", city: "$city", category: "$categories" },
              restaurants: { $sum: 1 },
              open_restaurants: { $sum: { $cond: ["$is_open", 1, 0] } },
              avg_stars: { $avg: "$stars" },
              total_reviews: { $sum: "$review_count" } } },
  { $project: { _id: 0, state: "$_id.state", city: "$_id.city", category: "$_id.category",
                restaurants: 1, open_restaurants: 1, total_reviews: 1,
                avg_stars: { $round: ["$avg_stars", 2] },
                closure_rate: { $round: [{ $subtract: [1,
                  { $divide: ["$open_restaurants", "$restaurants"] }] }, 3] } } },
  { $out: "summary_city_category" }
]);

// -------------------------------------------------------------- result counts
// Expected: 52,268 / 4,724,471 / 1,995,300 / 1,987,897 / 1,825,029 / 29,076
["restaurants", "restaurant_reviews", "restaurant_checkins_by_hour",
 "users_clean", "fact_reviews_monthly", "summary_city_category"]
  .forEach(c => print(c, db.getCollection(c).countDocuments()));
