// Eight business questions answered with aggregation pipelines.
// Run after 03_clean_and_transform.js: mongosh yelp 04_business_questions.js

const show = (title, cursor) => { print(`\n== ${title}`); printjson(cursor.toArray()); };

show("Q1. Which cities have the most restaurants, and how are they rated?",
  db.restaurants.aggregate([
    { $group: { _id: { state: "$state", city: "$city" },
        restaurants: { $sum: 1 }, avg_stars: { $avg: "$stars" },
        total_reviews: { $sum: "$review_count" } } },
    { $match: { restaurants: { $gte: 500 } } },
    { $project: { _id: 0, state: "$_id.state", city: "$_id.city",
        restaurants: 1, total_reviews: 1,
        avg_stars: { $round: ["$avg_stars", 2] },
        reviews_per_restaurant: { $round: [
          { $divide: ["$total_reviews", "$restaurants"] }, 0] } } },
    { $sort: { restaurants: -1 } },
    { $limit: 10 }
  ]));

show("Q2. Which categories are underserved or overcrowded in Philadelphia?",
  db.summary_city_category.aggregate([
    { $match: { state: "PA", city: "Philadelphia" } },
    { $facet: {
        underserved: [
          { $match: { restaurants: { $gte: 10, $lte: 60 }, avg_stars: { $gte: 4.0 } } },
          { $sort: { avg_stars: -1, restaurants: 1 } }, { $limit: 10 },
          { $project: { _id: 0, category: 1, restaurants: 1, avg_stars: 1, closure_rate: 1 } } ],
        overcrowded: [
          { $sort: { restaurants: -1 } }, { $limit: 10 },
          { $project: { _id: 0, category: 1, restaurants: 1, avg_stars: 1, closure_rate: 1 } } ]
    } }
  ]));

show("Q3. How do open and closed restaurants differ?",
  db.restaurants.aggregate([
    { $group: { _id: "$is_open", restaurants: { $sum: 1 },
        avg_stars: { $avg: "$stars" }, avg_review_count: { $avg: "$review_count" } } },
    { $project: { _id: 0, status: { $cond: ["$_id", "Open", "Closed"] }, restaurants: 1,
        avg_stars: { $round: ["$avg_stars", 2] },
        avg_review_count: { $round: ["$avg_review_count", 0] } } }
  ]));

show("Q4. Which categories have the highest closure rate (500+ restaurants)?",
  db.summary_city_category.aggregate([
    { $group: { _id: "$category", restaurants: { $sum: "$restaurants" },
        open_restaurants: { $sum: "$open_restaurants" } } },
    { $match: { restaurants: { $gte: 500 } } },
    { $project: { _id: 0, category: "$_id", restaurants: 1, open_restaurants: 1,
        closure_rate: { $round: [{ $subtract: [1,
          { $divide: ["$open_restaurants", "$restaurants"] }] }, 3] } } },
    { $sort: { closure_rate: -1 } },
    { $limit: 10 }
  ]));

show("Q5. How do ratings vary by price, delivery, takeout and outdoor seating?",
  db.restaurants.aggregate([
    { $facet: {
        by_price_range: [
          { $match: { price_range: { $ne: null } } },
          { $group: { _id: "$price_range", restaurants: { $sum: 1 }, avg_stars: { $avg: "$stars" } } },
          { $project: { restaurants: 1, avg_stars: { $round: ["$avg_stars", 2] } } },
          { $sort: { _id: 1 } } ],
        by_delivery: [
          { $match: { delivery: { $ne: null } } },
          { $group: { _id: "$delivery", restaurants: { $sum: 1 }, avg_stars: { $avg: "$stars" } } },
          { $project: { restaurants: 1, avg_stars: { $round: ["$avg_stars", 2] } } } ],
        by_takeout: [
          { $match: { takeout: { $ne: null } } },
          { $group: { _id: "$takeout", restaurants: { $sum: 1 }, avg_stars: { $avg: "$stars" } } },
          { $project: { restaurants: 1, avg_stars: { $round: ["$avg_stars", 2] } } } ],
        by_outdoor_seating: [
          { $match: { outdoor_seating: { $ne: null } } },
          { $group: { _id: "$outdoor_seating", restaurants: { $sum: 1 }, avg_stars: { $avg: "$stars" } } },
          { $project: { restaurants: 1, avg_stars: { $round: ["$avg_stars", 2] } } } ]
    } }
  ]));

show("Q6. When do restaurants get the most check-ins? (times appear to be UTC)",
  db.restaurant_checkins_by_hour.aggregate([
    { $group: { _id: { day: "$day_of_week", hour: "$hour" },
        checkins: { $sum: "$checkins" } } },
    { $project: { _id: 0, hour: "$_id.hour", checkins: 1,
        day: { $arrayElemAt: [["", "Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"],
                              "$_id.day"] } } },
    { $sort: { checkins: -1 } },
    { $limit: 10 }
  ], { allowDiskUse: true }));

show("Q7. How has review volume changed by year?",
  db.fact_reviews_monthly.aggregate([
    { $match: { year: { $lte: 2021 } } },
    { $group: { _id: "$year", reviews: { $sum: "$reviews" },
        sum_stars: { $sum: "$sum_stars" } } },
    { $project: { _id: 0, year: "$_id", reviews: 1,
        avg_stars: { $round: [{ $divide: ["$sum_stars", "$reviews"] }, 2] } } },
    { $sort: { year: 1 } }
  ], { allowDiskUse: true }));

show("Q8. Do Elite reviewers rate differently from regular users?",
  db.restaurant_reviews.aggregate([
    { $group: { _id: "$user_id", reviews: { $sum: 1 }, sum_stars: { $sum: "$stars" } } },
    { $lookup: { from: "users_clean", localField: "_id",
        foreignField: "user_id", as: "u" } },
    { $unwind: "$u" },
    { $group: { _id: "$u.is_elite", reviewers: { $sum: 1 },
        reviews: { $sum: "$reviews" }, sum_stars: { $sum: "$sum_stars" } } },
    { $project: { _id: 0, reviewer_type: { $cond: ["$_id", "Elite", "Regular"] },
        reviewers: 1, reviews: 1,
        avg_stars: { $round: [{ $divide: ["$sum_stars", "$reviews"] }, 2] },
        reviews_per_reviewer: { $round: [{ $divide: ["$reviews", "$reviewers"] }, 1] } } }
  ], { allowDiskUse: true }));
