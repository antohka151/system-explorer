# Alternative Data Vendors

Non-traditional datasets: card transactions, web traffic/scraping, app usage, satellite/geo, shipping/supply chain, job postings, ESG, news & social sentiment.

## Realities
- **Messy & heterogeneous**: CSV/Parquet drops, APIs, images, raw text.
- **Short histories & backfill risk**: track dataset launch dates (`first_available_at`) to avoid fake history.
- **Evaluation pipeline**: firms trial many datasets. The platform should make "ingest a trial dataset + run standard signal tests" a **one-day** job.
- **Compliance (MNPI)**: legal/compliance vet datasets for material non-public information and PII before research use.

> [!TIP]
> A platform feature that impresses: a **dataset evaluation harness**: standard ingestion template → PIT alignment → standard factor-neutralised IC/backtest report → decision. It turns vendor trials into a factory.
