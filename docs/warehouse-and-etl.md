# Warehouse, ETL and Power BI model

## Star schema (SQL Server 2022, database `YelpDW`)

| Table | One row per | Rows | Holds |
|---|---|---:|---|
| `DimRestaurant` | restaurant | 52,268 | Location, Yelp rating, open or closed, price range, delivery, takeout, outdoor seating |
| `DimDate` | month, 2005 to 2022 | 216 | Year, quarter, month, first day of month, `yyyy-mm` label |
| `FactReviewsMonthly` | restaurant and month | 1,825,029 | Review count, total stars, average for display |
| `CityCategorySummary` | state, city and category | 28,801 | Restaurants, open restaurants, closure rate, average rating, total reviews |
| `CityNameMap` | city | 869 | Standard spelling of each city |
| `EtlRejectedRows` | rejected row | 0 | Rows that failed a check, with the reason |
| `EtlRunLog` | package run | 1 per run | Start and end time, status, row counts |

## SSIS package

SSIS has no built-in MongoDB source, so `mongoexport` writes CSV files that the package reads. One run processes 1,906,373 rows in about 14 minutes.

1. **Prepare tables:** drop foreign keys, empty the tables, open a run log entry.
2. **Load `DimRestaurant`:** clean, convert and validate.
3. **Standardize city names:** choose one spelling per city.
4. **Build `DimDate`:** one row per month.
5. **Load `FactReviewsMonthly`:** add the month key, and check that the restaurant and month exist.
6. **Load `CityCategorySummary`:** apply standard city names and merge the rows they join.
7. **Finalize and log:** restore the foreign keys with a full check, and record row counts.

The package can be rerun without duplicating data. A bad row goes to `EtlRejectedRows` instead of stopping the load.

![SSIS control flow with all seven tasks successful](../images/ssis-control-flow.png)

## Data issues found during the ETL

- **City spellings:** 57 cities had two or three spellings that differed only in capital letters, such as "TAMPA" and "Tampa". Merging them reduced the city and category summary from 29,076 to 28,801 rows.
- **Rounding:** MongoDB's `$round` rounds halves to the even digit, so 4.125 became 4.12. The package recalculates averages from the sums, which changed 5,428 monthly averages by 0.01.

## Power BI model

The model was built from the processed CSV extracts, not a live SQL Server connection. It adds a `DimLocation` table (869 rows) and uses four one-to-many relationships.

![Relationships between DimDate, FactReviewsMonthly and DimRestaurant](../images/model-reviews.png)

![Relationships between DimRestaurant, DimLocation and CityCategorySummary](../images/model-locations.png)

| Measure | Definition | Result |
|---|---|---:|
| Total restaurants | Distinct restaurant IDs | 52,268 |
| Total reviews | Sum of monthly review counts | 4,724,471 |
| Weighted average review rating | Total stars / total reviews | 3.79 |
| Average business rating | Mean of each restaurant's Yelp rating | 3.52 |
| Closed share | Closed / restaurants with known status | 33.1% |
| Year-over-year growth | (This year - last year) / last year | by year |
