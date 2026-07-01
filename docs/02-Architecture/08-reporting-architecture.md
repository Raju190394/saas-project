# Reporting Architecture – Multi‑Tenant SaaS Manufacturing ERP

---

## 1. Goals & Principles
| Goal | Why it matters for Indian MSME manufacturers |
|------|---------------------------------------------|
| **Self‑service** | Business users can create/modify reports without developer help. |
| **Scalable analytics** | Support thousands of tenants, each with millions of transactional rows. |
| **Secure multi‑tenant isolation** | No data leakage between companies. |
| **Consistent branding** | Dashboards respect tenant logo, colours, and language. |
| **Performance** | Interactive dashboards < 2 s, scheduled reports delivered within SLA. |
| **Auditability** | All report runs are logged for compliance (GST, ISO). |

The architecture is **data‑lake + analytical warehouse** backed by **event‑driven ELT** and a **semantic layer** that exposes a unified, tenant‑aware API.

---

## 2. High‑Level Stack
```
Transactional DB (PostgreSQL‑Citus)  →  Change Capture (Debezium)  →  Kafka Topics (tenant‑prefixed)  →
Kafka Connect (Sink)  →  Data Lake (S3/Blob, Parquet)  →  Analytics Warehouse (Snowflake / Amazon Redshift)  →
Semantic Layer (dbt models + GraphQL API)  →  Reporting UI (React/Next.js) & Export Services
```
- **Change Capture** streams every insert/update/delete from core ERP tables.
- **Data Lake** stores raw events (for re‑processing) and transformed Parquet tables partitioned by `tenant_id` and date.
- **Analytics Warehouse** provides columnar, MPP queries for BI workloads.
- **Semantic Layer** (dbt + DB‑view) implements business‑centric dimensions (e.g., `product`, `customer`, `period`).
- **Reporting UI** offers operational reports, MIS, dashboards, KPI widgets, and scheduled export jobs.

---

## 3. Report Types & Their Data Paths
| Report Type | Source | Processing | Delivery |
|-------------|--------|------------|----------|
| **Operational Reports** (e.g., Daily Sales, Stock Ledger) | Near‑real‑time view on transactional DB (read‑replica) | Simple SELECTs + materialized view refresh (every few minutes) | In‑App table/grid, CSV/Excel export |
| **MIS (Management Information System)** | Aggregated warehouse tables (monthly/quarterly) | dbt models (incremental) → materialized views | PDF/Excel scheduled email, download link |
| **Executive Dashboard** | Multi‑dimensional cube (star schema) | Pre‑aggregated fact tables, KPI metrics | Interactive web UI with drill‑down, mobile view |
| **KPI Monitoring** | Real‑time KPI store (Redis/ClickHouse) | Event‑driven calculations, sliding‑window aggregates | In‑App widgets, push alerts on threshold breach |
| **Analytics (Ad‑hoc)** | Warehouse + data lake | SQL‑based exploration (Superset/Metabase) | Web UI, shareable links, CSV/JSON export |
| **Scheduled Reports** | Any of the above | Scheduler (cron) triggers report generation job | Email attachment, S3 link, webhook delivery |
| **Exports** | Any data set | Export engine formats to CSV, Excel, PDF, JSON, XML | Download, email, SFTP connector |

---

## 4. Core Components
1. **Change Data Capture (CDC) Service** – Debezium connectors on PostgreSQL, publishing change events to `erp-<tenantId>-events` topics.
2. **Kafka Event Bus** – Guarantees ordered delivery per tenant, backbone for ELT pipelines.
3. **Data Lake (Object Store)** – Raw JSON/Avro + Parquet; folder hierarchy: `s3://erp-data/<tenantId>/raw/` and `.../analytics/`.
4. **ETL/ELT Orchestrator** – Apache Airflow (or Temporal) runs DAGs:
   - `raw‑to‑landing` (JSON → Parquet)
   - `landing‑to‑warehouse` (dbt models → fact/dimension tables)
5. **Analytics Warehouse** – Columnar, auto‑scaling (Redshift/ Snowflake) with tenant‑scoped schemas or shared schema + row‑level security.
6. **Semantic Layer** – dbt‑managed models exposing **business‑friendly view** `erp_reporting.sales_summary` etc.
7. **Reporting API** – GraphQL gateway that injects `tenant_id` from JWT, exposes queries for dashboards, KPI widgets, and export jobs.
8. **Report Builder UI** – Low‑code visual designer (drag‑drop tables, filters, charts). Persists definitions as JSON in `tenant_report_definitions`.
9. **Scheduler Service** – Cron‑like service (Quartz) that triggers report runs based on user‑defined schedules.
10. **Export Engine** – Converts query results to requested format; leverages Apache POI for Excel, wkhtmltopdf for PDF, and Streams for CSV/JSON.
11. **Notification Hook** – After export, sends email/SMS/WhatsApp via the Notification subsystem (see 07‑notification-architecture.md).
12. **Audit & Governance** – Every report execution writes an immutable log entry (Kafka `report‑audit` → S3) containing user, tenant, report id, filters, execution time, row count.

---

## 5. Tenant Isolation Strategy
- **Data Partitioning** – All lake and warehouse tables are partitioned by `tenant_id`.
- **Row‑Level Security (RLS)** – Enforced in the warehouse; the Reporting API adds `WHERE tenant_id = :tenantId` automatically.
- **Metadata Isolation** – Report definitions, dashboard layouts, and KPI thresholds live in the **Metadata Store** scoped by tenant.
- **Resource Quotas** – Configurable per‑tenant compute credits; the Scheduler respects quotas to avoid runaway queries.

---

## 6. KPI & Real‑Time Monitoring
- **Streaming Aggregations** – Kafka Streams or Flink compute rolling aggregates (e.g., daily sales, inventory turnover) and store results in a fast‑read store (Redis or ClickHouse).
- **Threshold Engine** – Configurable rules (e.g., `sales_today < target`) evaluated every minute; breaches generate alerts via the Notification subsystem.
- **Dashboard Widgets** – Consume the KPI store via GraphQL; updates appear instantly on the UI.

---

## 7. Scheduling & Export Mechanics
1. **User creates schedule** → stored in `tenant_report_schedules` (cron expression, reportId, format, recipients).
2. **Scheduler Service** picks due jobs, resolves the report definition, invokes the Reporting API.
3. **Result Set** is streamed to the Export Engine; file is written to tenant‑scoped S3 prefix `reports/<tenantId>/<runId>/`.
4. **Notification** is sent (email, in‑app) with a secure link; link expires per retention policy.
5. **Retention** – Configurable (e.g., 30 days for operational, 2 years for financial). A background cleanup job removes old files.

---

## 8. Export Formats & Integration
- **CSV / Excel** – For bulk data exchange with legacy tools (Excel, Tally). Uses streaming to handle > 10 M rows without OOM.
- **PDF** – Pre‑styled templates (HTML → PDF) for invoices, MIS summaries.
- **JSON / XML** – For API integrations (e.g., feeding data to external BI platforms or government portals).
- **Webhooks** – Optional HTTP POST to a tenant‑provided endpoint for automated downstream processing.

---

## 9. Governance, Versioning & Marketplace
- **Versioned Report Definitions** – Each edit creates a new `definition_version`. Historical runs retain the version they were executed with.
- **Marketplace** – Ready‑made industry‑specific dashboards (e.g., *Textile Production Efficiency*, *Food Safety KPI*) packaged as JSON definitions; tenants install with one click.
- **Approval Workflow** – Changes to financial or compliance reports may require admin approval via the Workflow Engine.
- **Audit Trail** – Immutable logs stored in S3 (Parquet) with retention per regulatory requirement (e.g., 7 years for GST reports).

---

## 10. Performance & Scaling
- **Elastic Warehouse** – Auto‑scales compute nodes during peak reporting windows; scales down during off‑hours to control cost.
- **Cache Layer** – Frequently accessed KPI and dashboard tiles cached in Redis with TTL.
- **Parallelism** – Scheduler can run multiple report jobs concurrently, respecting per‑tenant compute quotas.
- **Observability** – Prometheus metrics (`report_runs_total`, `report_latency_seconds`, `export_failure_total`) and Grafana dashboards per tenant.
- **Disaster Recovery** – Daily snapshots of the data lake; warehouse point‑in‑time recovery; cross‑region replication for high availability.

---

*Prepared by the Chief Software Architect – June 2026*
