# Export the three collections that the SSIS package loads into SQL Server.
mongoexport --db yelp --collection restaurants --type=csv --fields business_id,name,city,state,postal_code,latitude,longitude,stars,review_count,is_open,price_range,delivery,takeout,outdoor_seating --out restaurants.csv
mongoexport --db yelp --collection fact_reviews_monthly --type=csv --fields business_id,year,month,reviews,sum_stars,avg_stars --out fact_reviews_monthly.csv
mongoexport --db yelp --collection summary_city_category --type=csv --fields state,city,category,restaurants,open_restaurants,closure_rate,avg_stars,total_reviews --out summary_city_category.csv
