/* Verify the YelpDW load in SQL Server.
   Excerpt of the project's verification script: row counts and source totals. */
USE YelpDW;
GO

/* 1. Did every table load the expected number of rows? */
SELECT t.table_name, t.rows_loaded, t.expected,
       CASE WHEN t.rows_loaded = t.expected THEN 'OK' ELSE 'CHECK' END AS result
FROM (
    SELECT 'DimRestaurant' AS table_name, (SELECT COUNT(*) FROM dbo.DimRestaurant) AS rows_loaded, 52268 AS expected
    UNION ALL SELECT 'DimDate',             (SELECT COUNT(*) FROM dbo.DimDate),             216
    UNION ALL SELECT 'FactReviewsMonthly',  (SELECT COUNT(*) FROM dbo.FactReviewsMonthly),  1825029
    UNION ALL SELECT 'CityCategorySummary', (SELECT COUNT(*) FROM dbo.CityCategorySummary), 28801
    UNION ALL SELECT 'CityNameMap',         (SELECT COUNT(*) FROM dbo.CityNameMap),         869
    UNION ALL SELECT 'EtlRejectedRows',     (SELECT COUNT(*) FROM dbo.EtlRejectedRows),     0
) AS t;

/* 2. Do the totals match restaurant_reviews in MongoDB? */
SELECT SUM(CAST(reviews   AS BIGINT)) AS total_reviews,   -- 4,724,471
       SUM(CAST(sum_stars AS BIGINT)) AS total_stars,     -- 17,923,690
       CAST(SUM(CAST(sum_stars AS BIGINT)) * 1.0 / SUM(reviews) AS DECIMAL(4,2)) AS avg_rating,  -- 3.79
       MIN(date_key) AS first_month,                      -- 200502
       MAX(date_key) AS last_month                        -- 202201
FROM dbo.FactReviewsMonthly;
