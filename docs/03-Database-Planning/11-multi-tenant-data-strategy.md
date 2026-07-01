# 11‑Multi‑Tenant Data Strategy

## 1. Introduction

A **multi‑tenant SaaS ERP** must balance three competing goals:
1. **Strong isolation** – a tenant must never see another tenant’s data.
2. **Fine‑grained ownership** – within a tenant, companies, branches, and plants need separate data domains while still allowing controlled cross‑entity visibility.
3. **Flexibility** – modules are subscribed per‑tenant, and the data model must support migrations, backups, and restores without downtime.

The following strategy describes the logical hierarchy, data‑ownership rules, master‑data sharing, visibility controls, and operational processes.

---

## 2. Hierarchical Ownership Model

| Level | Description | Primary Key Example | Isolation Scope |
|------|-------------|---------------------|-----------------|
| **Tenant** | The top‑level SaaS customer – a legal entity that signs a subscription contract. | `TenantID` (e.g., `T001`) | **Global** – each tenant’s data is stored in a separate logical partition (schema or tenant‑id column). |
| **Company** | A legal business unit within a tenant (e.g., a corporation with multiple subsidiaries). | `CompanyID` (e.g., `C001`) | **Tenant‑wide** – all companies of the same tenant can share global masters but have isolated transactional data unless cross‑company visibility is explicitly enabled. |
| **Branch** | Physical location or office of a company (e.g., city‑level store). | `BranchID` (e.g., `B001`) | **Company‑wide** – data belongs to the parent company but may be hidden from other branches unless shared. |
| **Plant** | Manufacturing facility – a specialized type of branch with production capabilities. | `PlantID` (e.g., `P001`) | **Branch‑wide** – plant data is scoped to its branch and company. |

**Key principle** – every business record carries the identifiers of all levels it belongs to (`TenantID`, `CompanyID`, optional `BranchID/PlantID`). These columns drive row‑level security (RLS) policies.

---

## 3. Master Data Ownership & Sharing

| Category | Ownership | Visibility Rules |
|----------|-----------|-------------------|
| **Global Masters** | Tenant level (shared across all companies, branches, plants). Examples: Currency list, Country/State definitions, Tax regimes, Global lookup tables (e.g., Payment Methods, Units of Measure). | Visible to every user in the tenant; read‑only for non‑admin roles. |
| **Company Masters** | Owned by each company. Examples: Customer master, Vendor master, Product catalog, Chart of Accounts, HR employee master (per company). | Visible to all branches/plants of the same company. Optional **cross‑company sharing** can be granted via a *Shared Master* flag, allowing selected companies within the tenant to view the same record (useful for group‑level customers). |
| **Branch/Plant Masters** | Owned at branch or plant level. Examples: Local warehouse locations, Plant‑specific Bill of Materials, Shift calendars. | Visible only to users attached to that branch/plant. May be exposed to other branches of the same company if the **Cross‑Branch Visibility** flag is set. |

---

## 4. Cross‑Entity Visibility

1. **Cross‑Branch Visibility**
   - Enabled per master record (e.g., a product that is stocked in multiple branches). 
   - Implemented by a *visibility matrix* linking `BranchID` to the master record.
   - UI shows the record in any branch where the flag is true; otherwise it is hidden.
2. **Cross‑Plant Visibility**
   - Primarily for **Manufacturing** data such as BOMs or routing definitions that can be reused across plants.
   - A *Plant‑Scope* attribute on the master determines whether it is **Plant‑Specific**, **Company‑Wide**, or **Tenant‑Wide**.
3. **Cross‑Company Visibility** (rare) – typically used for **Group‑Level Customers** or **Inter‑Company Transactions**. Controlled via explicit sharing agreements stored in a *CompanyShare* table.

All visibility checks are enforced at the database level with Row‑Level Security (RLS) policies that evaluate the current user’s `TenantID`, `CompanyID`, `BranchID`, and `PlantID` against the record’s ownership fields.

---

## 5. Subscription‑Based Module Access

| Module | Subscription Flag (Tenant‑Level) | Enable‑per‑Company? |
|--------|----------------------------------|---------------------|
| Core Platform | Always enabled (foundation). | N/A |
| CRM | `CRM_ENABLED` | Yes – a tenant can enable CRM for some companies only. |
| Sales | `SALES_ENABLED` | Same as CRM.
| Purchase | `PURCHASE_ENABLED` |
| Inventory | `INVENTORY_ENABLED` |
| Manufacturing | `MANU_ENABLED` |
| HR/MS | `HR_ENABLED` |
| Payroll | `PAYROLL_ENABLED` |
| Accounting | `ACCOUNTING_ENABLED` |
| Reporting | `REPORTING_ENABLED` |
| Notifications | `NOTIF_ENABLED` |

**Mechanism** – when a tenant toggles a module flag, the platform automatically:
- Creates the necessary logical structures for the enabled companies.
- Restricts UI navigation to those modules.
- Applies RLS so that disabled modules return *“Feature not available”*.

---

## 6. Data Migration Strategy

### 6.1 Migration Phases
1. **Discovery & Mapping** – Identify source systems, map fields to the ERP’s canonical model, and define transformation rules.
2. **Staging Area** – Load raw source data into a tenant‑isolated **Staging** schema.
3. **Validation** – Run automated data‑quality checks (uniqueness, mandatory fields, reference integrity). Errors are logged for manual correction.
4. **Incremental Load** – Insert validated records into the production tables using the same ownership columns (`TenantID`, `CompanyID`, …). Use **soft‑delete** for records marked obsolete in the source.
5. **Cut‑over** – Switch the tenant’s “Live” flag after user acceptance testing. Keep the staging data for 30 days as rollback buffer.

### 6.2 Zero‑Downtime Approach
- **Blue‑Green Schemas** – Maintain two parallel logical schemas per tenant (active & staging). Migration writes to the staging schema; a metadata switch flips traffic.
- **Event‑Sourced Migration** – For highly volatile data (e.g., inventory transactions), capture changes during migration and replay them after the cut‑over.

---

## 7. Backup & Restore Strategy

### 7.1 Backup Cadence
- **Full Logical Backup** – Nightly snapshot of each tenant’s logical schema (includes all masters and transactional tables). Stored in immutable, WORM‑enabled object storage.
- **Incremental Transaction Log Backup** – Every 5 minutes capture the transaction log for point‑in‑time recovery (PITR).
- **Cross‑Region Replication** – Backups are duplicated to a secondary Azure/AWS region for disaster recovery.

### 7.2 Retention Policies
| Data Type | Minimum Retention | Maximum Retention |
|-----------|-------------------|-------------------|
| Financial Transactions (Invoices, Journal Entries) | 7 years (GST) | 10 years (legal hold) |
| HR Records (Employee, Payroll) | 7 years | 15 years |
| Master Data (Customers, Products) | 5 years | Unlimited (archival) |
| Operational Logs (Activity, Audit) | 1 year | 3 years |

### 7.3 Restore Process
1. **Granular Restore** – Restore a single tenant’s data from a chosen backup point using the logical backup; other tenants remain untouched.
2. **Point‑In‑Time Restore** – Replay incremental logs up to a specific timestamp for recovery from corruption.
3. **Cross‑Tenant Safeguard** – All restores are performed in a **sandbox** environment first; once verified, the data is swapped into production via the blue‑green switch.
4. **Verification** – Automated integrity checks (row counts, checksum validation) run post‑restore; any mismatch triggers an alert.

---

## 8. Governance & Security Controls
- **Row‑Level Security (RLS)** enforces tenant/company/branch/plant isolation.
- **Encryption‑at‑Rest** for all tenant databases and backups; **TLS 1.3** for data in transit.
- **Audit Log Immutable Storage** – each audit entry is signed with a HMAC; tampering attempts are detected.
- **Access Controls** – Admins can only manage data within their own tenant; Platform operators have *view‑only* privileged access via a dedicated audit portal.
- **Compliance Checks** – Scheduled jobs verify that backup retention meets regulatory thresholds and that deleted data is purged after the legal hold period.

---

## 9. Summary
The strategy delivers:
- **Strong isolation** at the tenant level and fine‑grained ownership down to plants.
- **Flexible master‑data sharing** with explicit visibility flags for cross‑branch/plant scenarios.
- **Modular subscription control**, allowing each tenant to enable only the modules they have paid for.
- **Robust migration pathway** that supports zero‑downtime cut‑overs.
- **Comprehensive backup/restore** with PITR, cross‑region redundancy, and retention tuned to Indian tax, labor, and international standards.

Implemented correctly, this approach provides a secure, scalable foundation for a multi‑tenant SaaS ERP serving Indian MSME manufacturers and beyond.

---

*Prepared by the SaaS Platform Architecture team – June 2026.*
