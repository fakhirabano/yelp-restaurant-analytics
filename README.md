# Yelp Restaurant Analytics

**Where should a new restaurant owner open, what should they serve, and what is linked to success?** This project answers those questions with the Yelp Open Dataset: about 7 million reviews in 8.65 GB of JSON, processed with MongoDB, SSIS, SQL Server and Power BI.

Group project for the Big Data course, Applied AI Solutions Development, George Brown Polytechnic, December 2026.

![Power BI overview: 52K restaurants, 5M reviews, 3.79 average rating and 33.1% closed](images/dashboard-overview.png)

## My role

I led this group project. My work covered:

- **Idea and scope:** proposed the project, selected the dataset and defined the business questions.
- **MongoDB:** loaded the data, checked its quality, and built the cleaning and summary pipelines (`mongodb/01` to `03`).
- **Data warehouse:** prepared the warehouse for the Power BI stage.
- **Report:** combined and formatted the team's individual sections into the final report.

My teammates contributed the other stages.

## Key findings

- **Market size is not the whole story.** Philadelphia has the most restaurants (5,855), but 39.8% are marked closed, against 33.1% overall.
- **Closed restaurants were rated about the same as open ones** (3.50 and 3.52), but had half as many reviews on average (53 and 104).
- **French restaurants had the highest closed share, 53.9%,** among categories with at least 500 restaurants. Buffets followed at 49.2%.
- **Outdoor seating goes with higher ratings** (3.65 with, 3.39 without). Restaurants that deliver rate lower (3.41 and 3.61).
- **Review volume fell 41% in 2020** and was still 33% below its 2019 level in 2021.
- **Elite users are 6% of reviewers but write 26% of restaurant reviews.**

## How it works

```mermaid
flowchart LR
    A[Yelp JSON<br/>5 files, 8.65 GB] -->|mongoimport| B[(MongoDB<br/>10.2M documents)]
    B -->|aggregation pipelines| C[Cleaned and<br/>summary collections]
    C -->|mongoexport| D[CSV extracts]
    D -->|SSIS| E[(SQL Server<br/>star schema)]
    D --> F[Power BI<br/>4 dashboard pages]
```

| Stage | What was done |
|---|---|
| **Store** | Loaded five JSON collections into MongoDB, which handles nested fields that differ between businesses |
| **Clean** | Kept 52,268 restaurants and their 4,724,471 reviews, converted text to dates, numbers and booleans, and removed user names and friends lists |
| **Analyze** | Answered eight business questions with aggregation pipelines |
| **Load** | Ran a rerunnable SSIS package with row checks, a reject table and a run log: 1.9 million rows read, 0 rejected |
| **Verify** | Matched review and star totals in SQL Server to MongoDB exactly |
| **Visualize** | Built a Power BI model and four interactive report pages |

The [warehouse and ETL notes](docs/warehouse-and-etl.md) cover the schema, the SSIS steps and the KPI definitions.

## Dashboards

**Review trends**
![Monthly reviews, weighted rating and year-by-year comparison](images/dashboard-trends.png)

**Geographic comparison**
![City table with restaurants, reviews, ratings and closed share](images/dashboard-geography.png)

**Category screening**
![City and category combinations with ratings and closed share](images/dashboard-categories.png)

## Load verification

![SQL Server checks: every table has its expected row count and the totals match](images/sql-verification.png)

## Repository contents

```
mongodb/
  01_import.sh                Load the raw JSON files
  02_quality_checks.js        Missing values, duplicates, formats
  03_clean_and_transform.js   Cleaned collections and summaries
  04_business_questions.js    Eight analysis queries
  05_export_csv.sh            CSV extracts for SSIS and Power BI
sql/
  verify_load.sql             Row count and total checks
docs/
  warehouse-and-etl.md        Star schema, SSIS steps, KPI definitions
images/                       Dashboard and pipeline screenshots
```

## Run the MongoDB stage

You need MongoDB, `mongosh` and the MongoDB Database Tools.

1. Download the data from [Yelp](https://www.yelp.com/dataset) and accept its terms. The data is not included here.
2. In the folder with the extracted JSON files, run the commands in `mongodb/01_import.sh`.
3. In the `mongodb` folder, run:

```
mongosh yelp 02_quality_checks.js
mongosh yelp 03_clean_and_transform.js
mongosh yelp 04_business_questions.js
```

The SSIS package and Power BI file are not included. Their design is described in the notes above.

## Limitations

- The data covers selected metropolitan areas from February 2005 to January 2022, so it is not a full or current picture of the market.
- Reviews measure engagement, not sales or profit.
- "Closed" is the status when the dataset was published, not a yearly failure rate.
- A restaurant can have several categories, so category counts overlap.
- The findings are associations. They do not show that one thing causes another.
- City figures can differ slightly between the MongoDB queries and the dashboards, because the ETL merged different spellings of the same city.

## Use of AI tools

I used AI tools to help fix MongoDB queries, resolve errors and work through performance bottlenecks, and to prepare this documentation. I reviewed the results and take responsibility for my contributions.
