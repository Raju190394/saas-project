# 05 – Indexing Strategy

This document outlines the indexing strategy for the multi-tenant SaaS ERP. Because this is a multi-tenant platform, the indexing strategy is optimized to maintain data isolation (tenant partitioning) while ensuring high performance for search, filtering, sorting, and reporting.

---

## 1. Core Multi-Tenant Indexing Principle

In a shared-database multi-tenant model, every query contains a filter on the tenant's identifier (`where TenantId = ?`). Therefore, **almost all indexes must be composite indexes with `TenantId` as the leading (first) column.**

### Rationale:
* **Scope Isolation**: By placing `TenantId` first, the database engine narrows the search space to a specific tenant's records, eliminating full table scans across other tenants' data.
* **Selectivity**: Placing the most selective or partitioning column first minimizes the B-tree traversal depth for subsequent search criteria.

---

## 2. Frequently Searched Fields (Lookup Indexes)
Lookup indexes optimize single-record retrievals where an operator types a code or identifier in a search box.

| Target Entity | Index Columns | Search Scenario | Business Rationale |
| :--- | :--- | :--- | :--- |
| **Product** | `(TenantId, SKUCode)` | SKU search in inventory and sales screens. | High-frequency lookup. Products are searched constantly during order and receipt entry. |
| **SalesOrder** | `(TenantId, OrderNumber)` | Order retrieval by ID or customer invoice. | Critical for order lookup, customer support, and returns. |
| **PurchaseOrder**| `(TenantId, PONumber)` | PO lookup during receipt (GRN) matching. | Speeds up dock receiving operations where warehouse staff match POs. |
| **Supplier** | `(TenantId, SupplierCode)`| Supplier search in procurement screens. | Speeds up PO creation lookup. |
| **Employee** | `(TenantId, EmployeeCode)`| Employee lookup for payroll/attendance. | Faster lookup for HR admins matching bio-device logs. |
| **Asset** | `(TenantId, SerialNo)` | Asset tracking for maintenance. | Quick asset lookups for tech dispatch. |
| **GLEntry** | `(TenantId, VoucherNumber)`| Financial voucher audit searches. | Finance audits require pulling entire double-entry voucher envelopes. |

---

## 3. Frequently Filtered Fields (Status & Foreign Key Indexes)
Filtered indexes optimize list views, dashboards, and transaction queues where users filter data by status, category, or association.

| Target Entity | Index Columns | Filter Scenario | Business Rationale |
| :--- | :--- | :--- | :--- |
| **StockItem** | `(TenantId, LocationId, ProductId)` | Stock levels search inside a specific bin. | Speeds up inventory checks and picking routines. |
| **SalesOrder** | `(TenantId, OrderStatus)` | Listing draft, pending, or shipped orders. | Optimizes order-processing workflow queues. |
| **PurchaseOrder**| `(TenantId, POStatus)` | Identifying pending POs for approval. | Speeds up dashboard alerts for purchasing managers. |
| **QualityInspection**| `(TenantId, InspectionOutcome)` | Quality inspection logs filter. | QA manager dashboard counts for defect analysis. |
| **LeaveRequest** | `(TenantId, ApprovalState, EmployeeId)`| Leave approval workflows. | Speeds up manager approval list rendering. |
| **Employee** | `(TenantId, EmploymentStatus)`| Active/Terminated employee list filtering.| Prevents processing payroll for resigned employees. |

---

## 4. Frequently Sorted Fields (Chronological & Priority Indexes)
Sorting indexes optimize paginated lists where records are presented sorted by date, amount, or priority (e.g., displaying the newest orders first).

| Target Entity | Index Columns | Sort Scenario | Business Rationale |
| :--- | :--- | :--- | :--- |
| **SalesOrder** | `(TenantId, OrderDate DESC)` | Showing latest orders on the sales dashboard. | High-frequency pagination. Users expect to see the most recent orders first. |
| **PurchaseOrder**| `(TenantId, PODate DESC)` | PO management list view. | Speeds up listing views. |
| **AttendanceRecord**| `(TenantId, CalendarDate DESC, EmployeeId)`| Attendance calendar grids. | Speeds up attendance auditing. |
| **GLEntry** | `(TenantId, PostingDate DESC)`| Running ledger listing views. | Financial ledger views are ordered chronologically. |
| **MaintenanceTicket**| `(TenantId, PriorityCode DESC, DateOpened ASC)`| Maintenance ticket queue sorting. | Ensures emergency tickets float to the top of the technician's list. |

---

## 5. Composite Reporting Indexes
Analytical queries summarize large volumes of records. Reporting indexes combine multiple fields to allow the database to compute sums, counts, and averages directly from the index tree without loading raw rows (Index-Covered Queries).

### Financial Reporting Index
* **Columns**: `(TenantId, FiscalPeriodId, AccountCode, DebitAmount, CreditAmount)`
* **Use Case**: Generating trial balances, profit and loss statements, and balance sheets.
* **Why**: Placing `FiscalPeriodId` and `AccountCode` together allows the engine to quickly sum debits and credits for a specific account during a given period.

### GST/Tax Reporting Index
* **Columns**: `(TenantId, GSTRatePct, HSNCode, IGSTAmount, CGSTAmount, SGSTAmount)`
* **Use Case**: Generating GSTR-1 and GSTR-2 tax filing summaries.
* **Why**: Optimizes the generation of statutory tax sheets by grouping items by HSN and tax bracket.

### Sales Performance Index
* **Columns**: `(TenantId, OrderDate, CustomerAccountId, GrossTotalAmount)`
* **Use Case**: Revenue analysis, customer sales summaries, and sales forecasting reports.
* **Why**: Speeds up queries tracking monthly sales trends per customer segment.

### Inventory Valuations Index
* **Columns**: `(TenantId, ProductId, QtyOnHand)`
* **Use Case**: Calculating real-time stock valuation.
* **Why**: Allows instant multiplication of QtyOnHand with base product costs without scanning storage locations.

---

## 6. Write Performance Considerations
While indexes speed up read operations, they introduce write overhead during insertions, updates, and deletions because the database must keep the index trees balanced.

### Index Guidelines for MSME Scale:
1. **Avoid Over-indexing**: Do not index fields with low selectivity (e.g., boolean flags like `IsPrimaryContact` or `IsActiveRecipe`) unless combined in a composite index.
2. **Write-Heavy Tables**: Tables like `AttendanceRecord` and `GLEntry` undergo rapid inserts. Keep indexes on these tables focused strictly on critical query paths (dates, employee IDs, voucher codes) to prevent insert performance degradation.
3. **Monitor Index Usage**: In production, unused indexes should be audited and dropped to save storage space and optimize write operations.

---
*Document produced by the ERP Architecture team – June 2026.*
