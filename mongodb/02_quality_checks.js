// Profile the raw collections before cleaning.
// Run: mongosh yelp 02_quality_checks.js

const show = (title, result) => { print(`\n== ${title}`); printjson(result); };

// Missing values in business
show("Businesses with no categories (103)", db.business.countDocuments({ categories: null }));
show("Businesses with no attributes (13,744)", db.business.countDocuments({ attributes: null }));
show("Businesses with no opening hours (23,223)", db.business.countDocuments({ hours: null }));

// Duplicate reviews (an empty result means none)
show("Duplicate review_id values", db.review.aggregate([
  { $group: { _id: "$review_id", n: { $sum: 1 } } },
  { $match: { n: { $gt: 1 } } },
  { $count: "duplicates" }
], { allowDiskUse: true }).toArray());

// Date range of the reviews (2005-02-16 to 2022-01-19)
show("First and last review", db.review.aggregate([
  { $group: { _id: null, first: { $min: "$date" }, last: { $max: "$date" } } }
], { allowDiskUse: true }).toArray());

// Values stored in an unusable form
show("Categories are one comma-separated string", db.business.findOne({}, { categories: 1 }));
show("Review dates are text", db.review.findOne({}, { date: 1 }));
show("Users whose elite year 2020 is written '20,20' (39,929)",
  db.user.countDocuments({ elite: /(^|,)20,20(,|$)/ }));
