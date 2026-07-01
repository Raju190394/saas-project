# Fixed Assets Database Schema Design

This document details the logical database design for the **Fixed Assets** module of the multi-tenant SaaS ERP. It covers asset lifecycle tracking from acquisition and commissioning, depreciation calculations under the Companies Act and Income Tax Act, maintenance schedules, insurance policy tracking, and disposal handling.

---

## 1. Fixed Assets Bounded Context Schema Mappings

---

### 1.1 Asset Category

* **Purpose**: Classifies assets into logical blocks (e.g., Plant & Machinery, Buildings, Office Equipment, IT Assets) to standardise depreciation policies.
* **Responsibilities**: Defines standard useful lives, residual value percentages, and default depreciation rates for both financial reporting (Companies Act) and tax reporting (Income Tax Act).
* **Relationships**:
  * One-to-Many with `Asset` (assets classified under this category).
* **Ownership**: Master Data (tenant-level).
* **Business Rules**:
  * Category codes must be unique within the tenant.
  * Must support dual depreciation configurations:
    * **Companies Act, 2013**: Usually based on Useful Life / Straight Line Method (SLM) or Written Down Value (WDV).
    * **Income Tax Act, 1961**: Based on Block of Assets / Written Down Value (WDV) percentage rates (e.g., Computers at 40%, Plant & Machinery at 15%).
  * A category cannot be deactivated or deleted if active assets are assigned to it.
* **Attributes**:
  * *Mandatory*: `category_id` (PK), `tenant_id` (FK), `category_code`, `category_name`, `depreciation_method_co` (SLM, WDV), `useful_life_months_co`, `depreciation_rate_it_pct` (Income Tax block rate), `residual_value_pct_co`, `is_active`.
  * *Optional*: `description`.
* **Audit Fields**: `created_at`, `updated_at`, `created_by`, `updated_by`.
* **Multi-Tenant Strategy**: Isolated by `tenant_id`.
* **Index Recommendations**: Unique composite index on `(tenant_id, category_code)`. Index on `(tenant_id, is_active)`.

---

### 1.2 Asset

* **Purpose**: Represents an individual capitalized physical asset owned or leased by the organization.
* **Responsibilities**: Tracks the serial number, asset location, commissioning date, acquisition costs, current book values, and lifecycle status.
* **Relationships**:
  * Many-to-One with `AssetCategory`.
  * Many-to-One with `Branch` (Core company location).
  * Many-to-One with `Department` (HRMS module — departmental custodian).
  * One-to-Many with `Depreciation` (depreciation schedule and historical bookings).
  * One-to-Many with `MaintenanceSchedule` (service schedules).
  * One-to-Many with `Insurance` (policies covering the asset).
  * One-to-One with `Disposal` (asset retirement records).
* **Ownership**: Bounded Context Root (Asset Aggregate).
* **Business Rules**:
  * Asset tag or code must be unique within the tenant.
  * Commissioning date must be greater than or equal to the purchase date.
  * `current_book_value` cannot fall below the computed `residual_value` (salvage value) under the Companies Act, except when fully written off or disposed.
  * Acquisition cost must equal `purchase_price + installation_cost + custom_duties + freight`.
  * An asset's status cannot be changed to `DISPOSED` without a corresponding `Disposal` record.
* **Attributes**:
  * *Mandatory*: `asset_id` (PK), `tenant_id` (FK), `category_id` (FK), `branch_id` (FK), `asset_code`, `asset_name`, `purchase_date`, `commissioning_date`, `purchase_cost`, `installation_cost`, `total_acquisition_cost`, `residual_value`, `current_book_value_co` (Companies Act book value), `current_book_value_it` (Income Tax book value), `status` (Draft, Commissioned, Active, UnderMaintenance, Depreciated, Disposed, WrittenOff).
  * *Optional*: `department_id` (FK), `custodian_employee_id` (FK — employee responsible), `serial_number`, `model_no`, `manufacturer`, `warranty_expiry_date`.
* **Audit Fields**: `created_at`, `updated_at`, `created_by`, `updated_by`.
* **Multi-Tenant Strategy**: Isolated by `tenant_id`.
* **Index Recommendations**: Unique composite index on `(tenant_id, asset_code)`. Index on `(tenant_id, category_id, status)` and `(tenant_id, branch_id)`.

---

### 1.3 Depreciation

* **Purpose**: Records historical depreciation bookings and projected depreciation schedules for an asset.
* **Responsibilities**: Calculates and logs periodic depreciation expenses for financial statements and tax filings.
* **Relationships**:
  * Many-to-One with `Asset`.
  * Many-to-One with `Voucher` (optional — reference to the accounting journal entry posted).
* **Ownership**: Part of `Asset` aggregate.
* **Business Rules**:
  * Depreciation postings are **immutable ledger entries** (no soft delete, no updates). Corrections require a reversal posting.
  * Depreciation is calculated from the `commissioning_date` (put to use date) rather than the purchase date.
  * **Indian Tax Rule (180 Days Rule)**: If an asset is acquired and put to use for less than 180 days in the financial year, depreciation is restricted to 50% of the normal rate for that year.
  * The depreciation period must fall within an open `FiscalYear` and `AccountingPeriod`.
* **Attributes**:
  * *Mandatory*: `depreciation_id` (PK), `tenant_id` (FK), `asset_id` (FK), `period_start_date`, `period_end_date`, `depreciation_amount_co` (Companies Act amount), `depreciation_amount_it` (Income Tax block amount), `book_value_before_co`, `book_value_after_co`, `status` (Scheduled, Posted, Reversed).
  * *Optional*: `voucher_id` (FK — accounting voucher reference).
* **Audit Fields**: `created_at`, `created_by`, `posted_at`, `posted_by`.
* **Multi-Tenant Strategy**: Isolated by `tenant_id`.
* **Index Recommendations**: Composite index on `(tenant_id, asset_id, period_end_date DESC)`. Index on `(tenant_id, status)`.

---

### 1.4 Maintenance Schedule

* **Purpose**: Sets up and tracks preventive or routine maintenance tasks scheduled for mechanical or machinery assets.
* **Responsibilities**: Logs scheduled tasks, service frequencies, due dates, and completion checklists.
* **Relationships**:
  * Many-to-One with `Asset`.
* **Ownership**: Part of `Asset` aggregate / Maintenance context.
* **Business Rules**:
  * Next service date is automatically calculated based on `frequency_days` after the last completed service date.
  * A schedule cannot be deleted if there are pending service runs.
* **Attributes**:
  * *Mandatory*: `schedule_id` (PK), `tenant_id` (FK), `asset_id` (FK), `schedule_name`, `frequency_days`, `service_type` (Preventive, Calibration, Breakdown, Inspection), `status` (Active, Inactive, Suspended).
  * *Optional*: `last_service_date`, `next_service_date`, `assigned_vendor_id`, `assigned_employee_id`, `checklist_details`, `remarks`.
* **Audit Fields**: `created_at`, `updated_at`, `created_by`.
* **Multi-Tenant Strategy**: Isolated by `tenant_id`.
* **Index Recommendations**: Composite index on `(tenant_id, asset_id, next_service_date)`.

---

### 1.5 Disposal

* **Purpose**: Records the retirement, sale, or scrapping of an asset from active service.
* **Responsibilities**: Calculates gain or loss on sale, references the sales invoice, and triggers the accounting entries to write off the asset's cost and accumulated depreciation.
* **Relationships**:
  * One-to-One with `Asset` (the asset being retired).
  * Many-to-One with `Voucher` (optional — references the sales invoice or disposal journal).
* **Ownership**: Bounded Context Root (Disposal Aggregate).
* **Business Rules**:
  * An asset can only be disposed of once.
  * Disposal date cannot be earlier than the asset's commissioning date.
  * **Gain/Loss Calculation**:
    * `accumulated_depreciation_co = total_acquisition_cost - current_book_value_co`
    * `gain_or_loss_co = disposal_value - (total_acquisition_cost - accumulated_depreciation_co) - transaction_cost`
  * Posting a disposal automatically sets the parent Asset status to `DISPOSED` and marks the book value as `0`.
* **Attributes**:
  * *Mandatory*: `disposal_id` (PK), `tenant_id` (FK), `asset_id` (FK — unique), `disposal_date`, `disposal_type` (Sale, Scrap, Theft, WriteOff), `disposal_value` (selling price or scrap value), `transaction_cost` (freight/brokerage incurred), `accumulated_depreciation_co`, `gain_or_loss_co`, `status` (Draft, Posted, Cancelled).
  * *Optional*: `buyer_name`, `buyer_gstin`, `voucher_id` (FK — sales invoice or journal voucher), `remarks`.
* **Audit Fields**: `created_at`, `updated_at`, `created_by`, `posted_by`, `posted_at`.
* **Multi-Tenant Strategy**: Isolated by `tenant_id`.
* **Index Recommendations**: Unique index on `asset_id`. Unique composite index on `(tenant_id, asset_id)`.

---

### 1.6 Insurance

* **Purpose**: Manages insurance policies secured to protect company assets against damage, loss, or liability.
* **Responsibilities**: Tracks policy coverages, premium amounts, premium amortization periods, and policy renewal dates.
* **Relationships**:
  * Many-to-One with `Asset` (or covers multiple assets).
* **Ownership**: Bounded Context Root (Insurance Aggregate).
* **Business Rules**:
  * Policy start date must be earlier than the end date.
  * Premiums are amortized monthly to the prepaid insurance ledger and recognized as an expense across the policy validity period.
  * Active policies reaching within 30 days of expiry must flag renewal warnings.
* **Attributes**:
  * *Mandatory*: `insurance_id` (PK), `tenant_id` (FK), `asset_id` (FK), `policy_number`, `insurer_name`, `policy_start_date`, `policy_end_date`, `insured_value` (Sum Insured), `premium_amount`, `status` (Active, Expired, Cancelled).
  * *Optional*: `broker_name`, `coverage_details`, `claims_made_count`, `prepaid_ledger_id` (FK — prepaid insurance GL account), `remarks`.
* **Audit Fields**: `created_at`, `updated_at`, `created_by`.
* **Multi-Tenant Strategy**: Isolated by `tenant_id`.
* **Index Recommendations**: Unique composite index on `(tenant_id, policy_number)`. Index on `(tenant_id, asset_id, policy_end_date)`.

---

## 2. Fixed Assets Module Relationship Summary

```
AssetCategory ───────────────────────────────┐
                                             │
Asset ──► Department / Branch / Custodian    │
  │  │                                       │
  │  ├──► AssetCategory (Classified) ────────┘
  │  │
  │  ├──► Depreciation (1:N, book value updates)
  │  │
  │  ├──► MaintenanceSchedule (1:N, servicing)
  │  │
  │  ├──► Insurance (1:N, premium coverage)
  │  │
  │  └──► Disposal (1:1, retirement / writing off)
  │           │
  │           └──► Voucher (Sales Invoice / Write-off Journal)
  │
  └──► Depreciation → Voucher (Accounting GL posting)
```

---

## 3. Accounting & Double Entry Rules (Disposal & Write-Off)

Upon Asset Disposal (Sale):
1. **Debit** `Cash/Bank` or `Accounts Receivable` (with Sale Price + GST output)
2. **Debit** `Accumulated Depreciation Account` (entire depreciation booked till date)
3. **Credit** `Asset Cost Account` (original acquisition cost)
4. **Debit/Credit** `Gain/Loss on Sale of Assets` (balancing figure)

---

## 4. Key Business Rules Summary

| Entity | Critical Rule |
|---|---|
| `AssetCategory` | Dual depreciation configurations (Companies Act vs. Income Tax block rates). |
| `Asset` | Total cost = purchase price + installation + transport. Book value cannot drop below salvage value. |
| `Depreciation` | Immutable transaction ledger. Calculated from commissioning date. Indian 180-days rule. |
| `MaintenanceSchedule` | Next run date calculated dynamically based on completed service + frequency. |
| `Disposal` | Immutable once posted. Triggers asset write-off and sets Asset status to `DISPOSED`. |
| `Insurance` | Expiring warnings within 30 days. Monthly premium amortization support. |

---

*Prepared by the Fixed Assets ERP Solution Architecture team – June 2026.*
