# 08 – Database Design Review

This document presents the architectural review of the logical Entity Relationship Model (ERD), attributes, relationships, constraints, and naming conventions for the multi-tenant SaaS ERP. It outlines structural improvements to implement before physical database schema generation.

---

## 1. Missing Entities & Architectural Gaps

### Accounting & Tax Compliance Gaps
1. **Invoice Type Separation**: The model must separate `SalesInvoice` from `PurchaseInvoice` (Vendor Bill). Purchase invoices require fields like `VendorInvoiceNumber` and `GSTR2BReconciliationStatus` (critical for Indian Input Tax Credit reconciliation), whereas sales invoices require `IRN` (Invoice Reference Number for e-invoicing) and `SignedQrCode`.
2. **TaxRate (GST Master)**: Tax rates should not be hardcoded as integers on line items. A dedicated `TaxRate` master table is required to manage CGST, SGST, IGST, UTGST, and Cess rates under shifting Indian tax laws.
3. **FiscalYear / FinancialYear**: The system lacks a `FinancialYear` entity. In India, fiscal periods (April 1 to March 31) govern tax cycles. This entity is crucial for locking historical transactions and resetting running document serial numbers (e.g., resetting invoice counters on April 1).
4. **Voucher (Financial Document Header)**: General Ledger entries should map to a parent `Voucher` model rather than referencing individual raw documents. A `Voucher` model categorizes transactions into voucher types (Payment, Receipt, Journal, Contra, Sales, Purchase).

### Manufacturing Gaps
1. **WorkCenter**: Work orders are assigned to a `WorkCenter` (a group of machines or labor stations with defined capacities) before being scheduled on individual `Equipment`. A `WorkCenter` entity is missing.
2. **Routing / RoutingStep**: The system defines Bill of Materials (materials) but lacks operational routings (processes). A `RoutingStep` model is required to define sequences (e.g., cutting, machining, QA) and standard setup/run times.

### HRMS Gaps
1. **SalaryStructure**: Storing Cost-To-Company (CTC) values inside `EmploymentContract` is insufficient. An `EmployeeSalaryStructure` model is needed to define how CTC is split into Basic, HRA, PF, and local professional tax components.
2. **AttendanceDeviceStaging**: Raw biometric punch logs (`AttendanceDeviceLog`) should be written to a staging table first. Processing logs directly into the final `AttendanceRecord` can cause locks and fail to handle duplicate punch filtering (double-punching at gates).

---

## 2. Relational Modeling & Circular Dependencies

### Circular Dependency: SalesOrder ↔ Invoice
* **Issue**: The current model defines `SalesOrder` referencing `InvoiceId` (optional) and `Invoice` referencing `SalesOrderId`. This creates a circular dependency during row creation.
* **Resolution**: Keep the relationship unidirectional. The child `SalesInvoice` must hold the foreign key `sales_order_id`. The parent `SalesOrder` should query its invoice downstream.

### Circular Dependency: QualityInspection ↔ GoodsReceipt
* **Issue**: A circular dependency occurs when `GoodsReceipt` holds quarantine inventory waiting for `QualityInspection` results, while `QualityInspection` requires a reference to the `GoodsReceipt` to verify the source batch.
* **Resolution**: Introduce a quarantine location in the warehouse topology. The `GoodsReceipt` records stock directly into a default quarantine location. The `QualityInspection` references the receipt batch. Once passed, an inventory transfer order moves the items from the quarantine location to active stock.

### Polymorphic Relations in StockReservation
* **Issue**: Mapping `StockReservation` to either `SalesOrder` or `ProductionOrder` using string entity types (`TargetEntityCode` + `TargetEntityId`) breaks relational integrity checks (foreign key constraints) at the database level.
* **Resolution**: Use explicit, nullable foreign key columns on the `StockReservation` model:
  * `sales_order_line_id` (nullable)
  * `production_order_id` (nullable)
  * This preserves strict referential integrity and allows index optimization.

---

## 3. Multi-Tenancy & Data Isolation Safeguards

### Sequence Generator Lock Contention
* **Issue**: Standard database auto-increment fields (`SERIAL` or `IDENTITY`) cannot generate tenant-specific running invoice or PO numbers (e.g., Tenant A expects `INV-001`, Tenant B expects `INV-001`). Using a single shared database sequence will cause gaps and transaction locks.
* **Resolution**: Implement a dedicated `SequenceTracker` table:
  * Columns: `(tenant_id, document_type, financial_year, current_value)`
  * This table uses row-level locking during document confirmation to generate sequential, gap-free document numbers for each tenant independently.

### Shared Reference Data Leakage
* **Issue**: Tables like `Permission` or `SalaryComponent` are shared references. If a tenant attempts to update a shared component, it could impact other tenants.
* **Resolution**: Apply a dual-scope ownership pattern:
  * Reference tables must contain a nullable `tenant_id` column.
  * If `tenant_id` is null, the record is a read-only system template shared by all tenants.
  * If `tenant_id` is populated, it is a custom record accessible only to that tenant.

---

## 4. Scalability & Database Performance Concerns

### General Ledger Table Partitioning
* **Issue**: The `general_ledger_entries` table will experience rapid growth. A medium-sized manufacturer can generate millions of GL lines annually, leading to search degradation.
* **Resolution**: Implement database-level **declarative partitioning** on `general_ledger_entries` using `tenant_id` and `posting_date` (or `fiscal_year_id`) as the partition keys.

### Index Bloat on Soft-Deleted Rows
* **Issue**: Using `is_deleted = false` in all queries will cause performance issues if deleted rows remain in standard indexes.
* **Resolution**: Utilize **partial indexes** (filtered indexes) for lookup paths.
  * Example: Create an index on `(tenant_id, sku_code)` where `is_deleted = false`.
  * This keeps indexes compact by excluding soft-deleted historical rows.

---

## 5. Architectural Recommendations Checklist

Before executing the physical schema generation in Prisma or DDL, apply the following adjustments:

* [ ] Split the generic invoice model into `SalesInvoice` and `PurchaseInvoice`.
* [ ] Add a `FinancialYear` entity to manage fiscal periods and document prefixes.
* [ ] Replace polymorphic text identifiers in `StockReservation` with explicit nullable FK relations.
* [ ] Add a `WorkCenter` entity and map operational `RoutingStep` paths to the BOM aggregate.
* [ ] Implement a `SequenceTracker` table to manage tenant-specific document numbering.
* [ ] Define partial indexes that exclude records where `is_deleted = true`.
* [ ] Add a `FinancialVoucher` table to group General Ledger entries.

---
*Document produced by the ERP Architecture team – June 2026.*
