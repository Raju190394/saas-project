# Tenant Architecture – Multi‑Tenant SaaS Manufacturing ERP

---

## 1. Company (Tenant) Isolation
- **Logical Isolation** – Each tenant gets a dedicated **schema** (or row‑level security) within a shared PostgreSQL‑Citus cluster. The application enforces a **Tenant‑ID** on every request (extracted from the JWT). 
- **Data Encryption** – Data at rest is encrypted using cloud‑managed CMKs; all traffic uses TLS 1.3.
- **Network Isolation** – Intra‑tenant traffic is confined to the service‑mesh; no direct network path between tenants.
- **Operational Isolation** – Autoscaling policies can be scoped per‑tenant (e.g., high‑volume manufacturers get dedicated pod pools).

## 2. Subscription Management
- **Subscription Service** – Central service tracks plan tier (Free, Starter, Growth, Enterprise), billing cycle, and feature flags.
- **Feature‑Flag Engine** – Determines which modules and capabilities are active for a tenant based on its plan.
- **Self‑Service Portal** – Tenants can upgrade/downgrade, view invoices, and manage payment methods.
- **Trial & Promo** – Time‑bounded trial flag that automatically enables all modules for 30 days, then reverts to the purchased tier.

## 3. Module Enable/Disable (Feature Toggles)
| Module | Flag | Business Reason |
|--------|------|-----------------|
| Sales | `sales.enabled` | Core revenue capture – mandatory for all paid plans. |
| CRM | `crm.enabled` | Optional for tenants that need lead management. |
| Purchase | `purchase.enabled` | Core procurement – mandatory for paid tiers. |
| Inventory | `inventory.enabled` | Required for production but can be disabled for service‑only businesses. |
| Production | `production.enabled` | Enable for manufacturers, disable for distributors. |
| Quality | `quality.enabled` | Optional, activated for regulated industries. |
| Maintenance | `maintenance.enabled` | Optional, for plant‑heavy tenants. |
| Payroll | `payroll.enabled` | Optional, based on employee count. |
| HR | `hr.enabled` | Optional, often bundled with payroll. |
| Analytics | `analytics.enabled` | Optional advanced reporting. |

Feature flags are evaluated at **API‑gateway** level to avoid unnecessary service calls.

## 4. Company Settings (Tenant Configuration)
- **Global Settings** – Currency (INR default), fiscal year, GST registration number, default tax rates.
- **Module‑Specific Settings** – Pricing rules, discount matrices, approval hierarchies, production shift patterns.
- **Localization** – Language pack selection (English, Hindi, Marathi, Tamil, Bengali). Stored in a **Tenant Settings Store** (Redis + persisted snapshot).
- **Validation Rules** – Tenant‑level constraints (e.g., maximum number of users, maximum storage size) enforced via the **Configuration Service**.

All settings are versioned (optimistic locking) to support **audit** and **rollback**.

## 5. Branding
- **Tenant‑Level Themes** – Logo, primary/secondary colours, custom domain (e.g., `erp.mycompany.in`).
- **UI Customization** – Low‑code layout engine lets admins drag widgets onto their dashboard, persisted as JSON metadata.
- **Email & Notification Branding** – Template engine substitutes tenant branding variables (logo URL, brand colour) at send time.
- **White‑Label Mode** – For Enterprise tier, the entire UI can hide the vendor’s brand and show only the tenant’s.

Brand assets are stored in a **tenant‑scoped bucket** (S3/Blob) with CDN acceleration for fast delivery.

## 6. Storage Strategy
| Data Type | Storage Medium | Reason |
|-----------|----------------|--------|
| Transactional ERP data (orders, inventory, GL) | **Shared, sharded PostgreSQL‑Citus** (row‑level security) | Strong ACID guarantees, horizontal scaling across tenants. |
| Large binary assets (documents, PDFs, images, attachments) | **Object Store (S3/Blob) with tenant‑prefixed prefixes** | Cheap, durable, CDN‑ready, independent of DB scaling. |
| Audit & Event Store | **Append‑only log (Kafka + compacted topics)** | Immutable, replayable for compliance & debugging. |
| Caches (master data, session) | **Redis cluster** (tenant‑scoped keys) | Low‑latency reads for UI & services. |
| Analytical data (reporting) | **Data lake (Parquet on S3) + Redshift/Athena** | Columnar format for ad‑hoc queries, separate compute from transactional tier. |

Retention policies are enforced per‑tenant (e.g., 5 years for financial records, configurable for others).

## 7. Licensing Model
- **License Tokens** – Each tenant is allocated a **token bundle** that represents allowed usage (e.g., #users, #modules, storage GB). Tokens are deducted at runtime (e.g., each active user consumes a user‑token). 
- **Metered Billing** – Optional add‑ons (extra storage, AI forecasting) are tracked via usage counters and billed monthly.
- **Compliance Checks** – The **License Enforcement Service** validates each request against the tenant’s token balance; attempts to exceed limits raise `LicenseQuotaExceeded` errors.
- **License Revocation** – On non‑payment, the service can automatically downgrade the tenant, disabling premium modules while preserving data.

---

### How All Pieces Fit Together
1. **User authenticates** → JWT contains `tenant_id` and `role`.
2. **API Gateway** reads the token, checks the **Feature‑Flag Engine** (subscription) and forwards the request to the appropriate micro‑service.
3. Service validates **License Tokens** and reads **Tenant Settings** to apply custom business rules.
4. **Module toggles** determine whether the service processes the request or returns a *module disabled* response.
5. All persisted data respects **tenant isolation** guidelines.
6. **Branding** and **storage** are resolved via tenant‑specific CDN paths.

---

*Prepared by the Chief Software Architect – June 2026*
