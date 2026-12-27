# Load the five Yelp JSON Lines files into a MongoDB database named "yelp".
# Run from the folder that holds the extracted dataset.
mongoimport --db yelp --collection business --file yelp_academic_dataset_business.json
mongoimport --db yelp --collection checkin --file yelp_academic_dataset_checkin.json
mongoimport --db yelp --collection tip --file yelp_academic_dataset_tip.json
mongoimport --db yelp --collection user --file yelp_academic_dataset_user.json --numInsertionWorkers 4
mongoimport --db yelp --collection review --file yelp_academic_dataset_review.json --numInsertionWorkers 4
