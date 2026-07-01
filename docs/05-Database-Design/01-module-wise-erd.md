# 01 – Module‑wise Logical ERD (ERP)

---

## Overview
The diagram below is a **logical entity‑relationship model** expressed in business terminology.  It captures the **entities**, **primary relationships**, **cardinality**, **ownership**, **aggregate boundaries**, and **cross‑module references** for each functional module of the multi‑tenant SaaS ERP aimed at Indian MSME manufacturers.  Physical table names, columns, data‑types, or index definitions are deliberately omitted – the focus is on **domain semantics** and **bounded‑context ownership**.

---

## 1. Core Platform (Tenant & Security)
| Entity | Description | Relationships (Cardinality) | Owner (Bounded Context) | Aggregate Boundary |
|---|---|---|---|---|
| **Tenant** | Logical container for a company (or group of companies). | 1‑to‑Many → **UserAccount**, 1‑to‑Many → **SubscriptionPlan**, 1‑to‑Many → *All other module roots* (via `TenantId`). | Core Platform | Tenant aggregate (root). |
| **UserAccount** | Authentication credential set; linked to a person or service. | Many‑to‑One → **Tenant**, Many‑to‑Many ↔ **Role** (via `UserRole`). | Core Platform | User aggregate (root). |
| **Role** | Collection of permissions (RBAC). | Many‑to‑Many ↔ **UserAccount**, Many‑to‑Many ↔ **Permission**. | Core Platform | Role aggregate (root). |
| **Permission** | Atomic operation rights (e.g., `Sales.Order.Create`). | Many‑to‑Many ↔ **Role**. | Core Platform | Permission is a value object; not a separate aggregate. |
| **SubscriptionPlan** | Defines which modules and feature toggles a tenant is entitled to. | Many‑to‑One → **Tenant**. | Core Platform | Subscription aggregate (root). |

---

## 2. CRM (Customer Relationship Management)
| Entity | Description | Relationships (Cardinality) | Owner | Aggregate |
|---|---|---|---|---|
| **Account** (Customer) | Business entity that purchases goods/services. | 1‑to‑Many → **Contact**, 1‑to‑Many → **Opportunity**, 1‑to‑Many → **SalesOrder** (cross‑module). | CRM | Account aggregate (root). |
| **Contact** | Individual person linked to an Account (lead, decision‑maker). | Many‑to‑One → **Account**. | CRM | Contact is part of Account aggregate (entity). |
| **Opportunity** | Potential sales pipeline entry. | Many‑to‑One → **Account**, 1‑to‑Many → **SalesOrder** (when won). | CRM | Opportunity aggregate (root). |
| **Segment** | Classification of accounts (e.g., SMB, Enterprise). | 1‑to‑Many → **Account** (optional). | CRM | Segment is a reference entity (value object). |

### Cross‑module references
* **AccountId** appears on **SalesOrder**, **Invoice**, **Payment**, and **Shipping** entities to enforce customer ownership.
* **SegmentId** can be used by **PricingPolicyService** (Application layer) for price tiering.

---

## 3. Sales
| Entity | Description | Relationships (Cardinality) | Owner | Aggregate |
|---|---|---|---|---|
| **SalesOrder** | Customer order request. | Many‑to‑One → **Account** (CRM), 1‑to‑Many → **SalesOrderLine**, 1‑to‑One → **Invoice** (optional), 1‑to‑Many → **SalesReturn** (cross‑module). | Sales | SalesOrder aggregate (root). |
| **SalesOrderLine** | Individual line item on a SalesOrder. | Many‑to‑One → **SalesOrder**, Many‑to‑One → **Product** (Master Data). | Sales | Line entity within SalesOrder aggregate. |
| **SalesReturn** | Return of previously shipped goods. | Many‑to‑One → **SalesOrder**, Many‑to‑One → **Product**, 1‑to‑One → **CreditMemo**. | Sales | SalesReturn aggregate (root). |
| **Quote** | Formal price proposal. | Many‑to‑One → **Account**, 1‑to‑Many → **QuoteLine**. | Sales | Quote aggregate (root). |
| **Invoice** (Sales) | Billing document generated from a shipped SalesOrder. | Many‑to‑One → **SalesOrder**, 1‑to‑Many → **InvoiceLine**. | Accounting (but logically belongs to Sales for ownership). | Invoice aggregate (root) – owned by Accounting bounded context but referenced in Sales.

### Cross‑module references
* **ProductId** points to **Product** (Master Data) which lives in the **Core**.
* **InvoiceId** links to **GeneralLedgerEntry** (Accounting) for financial posting.

---

## 4. Purchase
| Entity | Description | Relationships (Cardinality) | Owner | Aggregate |
|---|---|---|---|---|
| **PurchaseOrder** | Procurement request to a supplier. | Many‑to‑One → **Supplier**, 1‑to‑Many → **PurchaseOrderLine**, 1‑to‑One → **GoodsReceipt** (optional), 1‑to‑Many → **PurchaseReturn**. | Purchase | PurchaseOrder aggregate (root). |
| **PurchaseOrderLine** | Line item on a PO. | Many‑to‑One → **PurchaseOrder**, Many‑to‑One → **Product**. | Purchase | Line entity within PO aggregate. |
| **Supplier** | Vendor providing goods/services. | 1‑to‑Many → **PurchaseOrder**, 1‑to‑Many → **GoodsReceipt**. | Purchase | Supplier aggregate (root). |
| **GoodsReceipt** | Confirmation of receipt of goods against a PO. | Many‑to‑One → **PurchaseOrder**, 1‑to‑Many → **GoodsReceiptLine**. | Inventory (receiving) | GoodsReceipt aggregate (root). |
| **PurchaseReturn** | Return of purchased goods to supplier. | Many‑to‑One → **PurchaseOrder**, Many‑to‑One → **Product**. | Purchase | PurchaseReturn aggregate (root). |

### Cross‑module references
* **ProductId** → Master Data **Product**.
* **GoodsReceiptId** → Inventory **StockBatch** for inbound stock.

---

## 5. Inventory & Warehouse
| Entity | Description | Relationships (Cardinality) | Owner | Aggregate |
|---|---|---|---|---|
| **Product** | Master data for sellable / purchasable items. | 1‑to‑Many → **StockItem**, 1‑to‑Many → **BOM**, 1‑to‑Many → **PricingRule**. | Core (Master Data) | Product aggregate (root). |
| **Warehouse** | Physical storage location (plant, bin, shelf). | 1‑to‑Many → **Location**, 1‑to‑Many → **StockItem**. | Inventory | Warehouse aggregate (root). |
| **Location** | Sub‑area within a Warehouse (e.g., bin). | Many‑to‑One → **Warehouse**, 1‑to‑Many → **StockItem**. | Inventory | Location entity within Warehouse aggregate. |
| **StockItem** | Current quantity of a Product at a specific Location (including batch/serial). | Many‑to‑One → **Product**, Many‑to‑One → **Location**, Optional 1‑to‑One → **Batch** (if tracked). | Inventory | StockItem aggregate (root). |
| **Batch** | Group of items with same production/expiry date. | Many‑to‑One → **Product**, 1‑to‑Many → **StockItem**. | Inventory | Batch aggregate (root, value object for StockItem). |
| **StockReservation** | Temporary hold of stock for a SalesOrder or ProductionOrder. | Many‑to‑One → **StockItem**, Many‑to‑One → **SalesOrder** / **ProductionOrder** (polymorphic). | Inventory | Reservation does not own StockItem; it is a domain service result.
| **TransferOrder** | Movement of stock between Locations or Warehouses. | 1‑to‑Many → **TransferLine**. | Inventory | TransferOrder aggregate (root). |

### Cross‑module references
* **SalesOrderId** on **StockReservation** links Sales to Inventory.
* **ProductionOrderId** on **StockReservation** links Manufacturing to Inventory.
* **ProductId** used across Sales, Purchase, Manufacturing.

---

## 6. Manufacturing & Production
| Entity | Description | Relationships (Cardinality) | Owner | Aggregate |
|---|---|---|---|---|
| **BOM** (Bill of Materials) | Definition of components required to build a Product. | Many‑to‑One → **Product**, 1‑to‑Many → **BOMComponent**. | Manufacturing | BOM aggregate (root). |
| **BOMComponent** | Single component (Product + quantity) in a BOM. | Many‑to‑One → **BOM**, Many‑to‑One → **Product** (component). | Manufacturing | Component entity inside BOM aggregate. |
| **ProductionOrder** | Instruction to produce a quantity of a finished Product. | Many‑to‑One → **Product**, 1‑to‑Many → **ProductionOrderLine**, 1‑to‑One → **WorkOrder**. | Manufacturing | ProductionOrder aggregate (root). |
| **ProductionOrderLine** | Batch of the same Product within a ProductionOrder (often one line). | Many‑to‑One → **ProductionOrder**. | Manufacturing | Line entity inside ProductionOrder aggregate. |
| **WorkOrder** | Detailed execution unit assigned to a machine/crew. | Many‑to‑One → **ProductionOrder**, Many‑to‑One → **Equipment**, 1‑to‑Many → **WorkOrderOperation**. | Manufacturing | WorkOrder aggregate (root). |
| **Equipment** | Machines or tools used in production. | 1‑to‑Many → **WorkOrder**, 1‑to‑Many → **MaintenanceContract**. | Maintenance (but owned by Manufacturing for scheduling). | Equipment aggregate (root). |
| **ProductionRun** (optional) | Actual execution record of a ProductionOrder (quantity produced, scrap). | Many‑to‑One → **ProductionOrder**, 1‑to‑Many → **ProductionRunDetail**. | Manufacturing | ProductionRun aggregate (root). |

### Cross‑module references
* **ProductId** → Master Data **Product**.
* **StockReservation** (from Inventory) is created when a ProductionOrder is released.
* **QualityInspectionId** may be linked to **WorkOrder** for final gate.

---

## 7. Quality Management
| Entity | Description | Relationships (Cardinality) | Owner | Aggregate |
|---|---|---|---|---|
| **QualityInspection** | Inspection event for incoming or produced goods. | Many‑to‑One → **Product**, Optional Many‑to‑One → **PurchaseOrder** / **ProductionOrder**, 1‑to‑Many → **InspectionResult**. | Quality | Inspection aggregate (root). |
| **InspectionResult** | Outcome of a specific check (pass/fail, measurement). | Many‑to‑One → **QualityInspection**. | Quality | Result entity within Inspection aggregate. |
| **NonConformance (NCR)** | Recorded defect or deviation. | Many‑to‑One → **QualityInspection**, 1‑to‑Many → **CorrectiveAction**. | Quality | NCR aggregate (root). |
| **CorrectiveAction** | Remedy plan for an NCR. | Many‑to‑One → **NonConformance**. | Quality | Action entity within NCR aggregate.

### Cross‑module references
* **ProductId** links to Master Data.
* **PurchaseOrderId** or **ProductionOrderId** provide context for the inspection source.
* **WorkOrderId** may be linked for post‑production inspection.

---

## 8. HRMS (Human Resources)
| Entity | Description | Relationships (Cardinality) | Owner | Aggregate |
|---|---|---|---|---|
| **Employee** | Core person record; may be linked to a user for portal access. | Many‑to‑One → **Department**, Many‑to‑One → **Designation**, 1‑to‑Many → **BankAccount**, 1‑to‑Many → **EmploymentContract**. | HRMS | Employee aggregate (root). |
| **Department** | Organizational unit. | 1‑to‑Many → **Employee**, 1‑to‑Many → **Team** (optional). | HRMS | Department aggregate (root). |
| **Designation** | Job title / role within the organization. | 1‑to‑Many → **Employee**. | HRMS | Designation is a reference entity. |
| **BankAccount** | Employee’s salary payment details. | Many‑to‑One → **Employee**. | HRMS | BankAccount value object (owned by Employee). |
| **EmploymentContract** | Terms of employment (start, end, salary, benefits). | Many‑to‑One → **Employee**. | HRMS | Contract entity within Employee aggregate.

### Cross‑module references
* **EmployeeId** appears on **AttendanceRecord**, **LeaveRequest**, **PayrollRun**, and **WorkOrder** (as assigned technician).
* **DepartmentId** can be used for cost‑center allocations in Accounting.

---

## 9. Attendance
| Entity | Description | Relationships (Cardinality) | Owner | Aggregate |
|---|---|---|---|---|
| **AttendanceRecord** | Clock‑in/out timestamps for an employee. | Many‑to‑One → **Employee**, Optional Many‑to‑One → **Shift**. | Attendance | Attendance aggregate (root). |
| **Shift** | Defined working schedule (start/end, grace period). | 1‑to‑Many → **AttendanceRecord**, 1‑to‑Many → **WorkSchedule** (optional). | Attendance | Shift is a reference entity. |

### Cross‑module references
* **EmployeeId** links to HRMS.
* **AttendanceRecordId** is used by **PayrollRun** for wage calculations.

---

## 10. Leave Management
| Entity | Description | Relationships (Cardinality) | Owner | Aggregate |
|---|---|---|---|---|
| **LeavePolicy** | Rules governing accrual, carry‑forward, eligibility per leave type. | 1‑to‑Many → **LeaveType**, 1‑to‑Many → **LeaveBalance** (derived). | Leave | LeavePolicy aggregate (root). |
| **LeaveType** | Category of leave (annual, sick, casual). | Many‑to‑One → **LeavePolicy**. | Leave | Reference entity. |
| **LeaveRequest** | Employee’s application for leave. | Many‑to‑One → **Employee**, Many‑to‑One → **LeaveType**, Optional Many‑to‑One → **Approver** (UserAccount). | Leave | LeaveRequest aggregate (root). |
| **LeaveBalance** | Current remaining days per employee and type (derived, not persisted as separate aggregate). | Many‑to‑One → **Employee**, Many‑to‑One → **LeaveType**. | Leave | Value object owned by Employee (HRMS).

### Cross‑module references
* **EmployeeId** → HRMS.
* **LeaveRequestId** may be referenced by **PayrollRun** for deduction.

---

## 11. Payroll
| Entity | Description | Relationships (Cardinality) | Owner | Aggregate |
|---|---|---|---|---|
| **PayrollRun** | Periodic calculation of earnings, deductions, and net pay for a set of employees. | 1‑to‑Many → **PayrollEntry** (per employee), 1‑to‑One → **PayPeriod**. | Payroll | PayrollRun aggregate (root). |
| **PayrollEntry** | Detailed breakdown for a single employee (salary components, taxes). | Many‑to‑One → **PayrollRun**, Many‑to‑One → **Employee**, Many‑to‑One → **SalaryComponent**. | Payroll | Entry entity within PayrollRun aggregate. |
| **SalaryComponent** | Type of earning or deduction (basic, HRA, PF, TDS). | 1‑to‑Many → **PayrollEntry**. | Payroll | Reference entity (value object). |
| **PayPeriod** | Definition of the payroll cycle (start/end dates). | 1‑to‑Many → **PayrollRun**. | Payroll | Reference entity.

### Cross‑module references
* **EmployeeId** → HRMS.
* **PayrollEntryId** ↔ **GeneralLedgerEntry** (Accounting) for posting.
* **AttendanceRecordId** contributes to wage calculation (e.g., overtime).

---

## 12. Accounting & Finance
| Entity | Description | Relationships (Cardinality) | Owner | Aggregate |
|---|---|---|---|---|
| **GeneralLedgerEntry** (GL) | Core financial transaction record. | Many‑to‑One → **FiscalPeriod**, Many‑to‑Many ↔ **Account**, Optional Many‑to‑One → **Invoice**, **PurchaseOrder**, **PayrollRun**. | Accounting | GLEntry aggregate (root). |
| **Account** | Chart of accounts node (Asset, Liability, Equity, Revenue, Expense). | 1‑to‑Many → **GLEntry** (via many‑to‑many linking table). | Accounting | Account aggregate (root). |
| **FiscalPeriod** | Accounting period (month, quarter, year). | 1‑to‑Many → **GLEntry**, 1‑to‑Many → **TaxPeriod**. | Accounting | FiscalPeriod aggregate (root). |
| **TaxPeriod** | GST/Tax filing window. | Many‑to‑One → **FiscalPeriod**, 1‑to‑Many → **TaxReturn**. | Accounting | TaxPeriod aggregate (root). |
| **TaxReturn** | GST/Tax return filing data. | Many‑to‑One → **TaxPeriod**, Many‑to‑Many ↔ **Invoice**, **PurchaseOrder**. | Accounting | TaxReturn aggregate (root). |
| **CurrencyRate** | Exchange rate for foreign‑currency transactions. | Many‑to‑One → **FiscalPeriod**. | Accounting | Reference entity.

### Cross‑module references
* **InvoiceId**, **PurchaseOrderId**, **PayrollRunId** feed into GL entries.
* **AccountId** may be linked from **CostCenter** (HRMS/Project) for expense allocation.

---

## 13. Assets & Fixed‑Asset Management
| Entity | Description | Relationships (Cardinality) | Owner | Aggregate |
|---|---|---|---|---|
| **Asset** | Fixed asset record (machinery, vehicle, IT equipment). | Many‑to‑One → **AssetCategory**, 1‑to‑Many → **DepreciationSchedule**, Optional Many‑to‑One → **Location** (for storage). | Assets | Asset aggregate (root). |
| **AssetCategory** | Classification (plant, vehicle, computer). | 1‑to‑Many → **Asset**. | Assets | Reference entity.
| **DepreciationSchedule** | Planned depreciation method and periods for an asset. | Many‑to‑One → **Asset**. | Assets | Value object owned by Asset.
| **AssetMaintenanceContract** | Service contract for an asset. | Many‑to‑One → **Asset**, Many‑to‑One → **Supplier**. | Maintenance (but owned by Asset). | Contract aggregate (root).

### Cross‑module references
* **LocationId** may map to **Warehouse/Location** (Inventory) for assets stored in stock.
* **DepreciationSchedule** links to **GLEntry** during periodic depreciation runs.

---

## 14. Maintenance Management
| Entity | Description | Relationships (Cardinality) | Owner | Aggregate |
|---|---|---|---|---|
| **MaintenanceTicket** (Work Order) | Request to repair or service an asset. | Many‑to‑One → **Asset**, Many‑to‑One → **Technician** (Employee), 1‑to‑Many → **MaintenanceActivity**. | Maintenance | Ticket aggregate (root). |
| **MaintenanceActivity** | Individual action taken (replace part, lubricate). | Many‑to‑One → **MaintenanceTicket**, Optional Many‑to‑One → **InventoryItem** (spare part). | Maintenance | Activity entity within Ticket aggregate.
| **Technician** | Employee qualified to perform maintenance (subset of Employee). | Many‑to‑One → **Employee** (role). | Maintenance | Reference entity (view of Employee). |

### Cross‑module references
* **AssetId** → Assets.
* **InventoryItemId** → Inventory (spare parts consumption).
* **TechnicianId** → HRMS (Employee).

---

## 15. Notifications (In‑App / Email / SMS)
| Entity | Description | Relationships (Cardinality) | Owner | Aggregate |
|---|---|---|---|---|
| **Notification** | Message delivered to a user (or group). | Many‑to‑One → **UserAccount**, Optional Many‑to‑One → **Event** (source). | Notifications | Notification aggregate (root). |
| **Event** | Domain event that triggered a notification (e.g., `ProductionOrderDelayed`). | 1‑to‑Many → **Notification**. | Notifications | Event is a value object; stored for audit only.
| **SubscriptionPreference** | User’s opt‑in/opt‑out settings per channel (email, SMS, in‑app). | One‑to‑One → **UserAccount**. | Notifications | Preference value object.

### Cross‑module references
* **EventId** may reference events from any other module (Sales, Manufacturing, HR, etc.).
* **UserAccountId** links back to Core Platform.

---

## 16. Cross‑Module Ownership & Aggregate Boundaries Summary
| Bounded Context | Root Aggregate(s) | Owner Context | Notes |
|---|---|---|---|
| Core Platform | Tenant, UserAccount, Role, Permission, SubscriptionPlan | Core Platform | Global security & tenancy.
| CRM | Account, Opportunity | CRM | Customer master, leads.
| Sales | SalesOrder, Quote, SalesReturn | Sales (but Invoice lives in Accounting) | Order‑to‑Cash.
| Purchase | PurchaseOrder, Supplier, GoodsReceipt | Purchase | Procure‑to‑Pay.
| Inventory | Product, StockItem, Warehouse, TransferOrder | Inventory | Stock Management.
| Manufacturing | BOM, ProductionOrder, WorkOrder, Equipment | Manufacturing | Plan‑to‑Produce.
| Quality | QualityInspection, NCR, CorrectiveAction | Quality | Gate‑keeping across inbound & outbound.
| HRMS | Employee, Department, Designation | HRMS | Personnel master.
| Attendance | AttendanceRecord, Shift | Attendance | Time capture.
| Leave | LeavePolicy, LeaveRequest | Leave | Entitlement management.
| Payroll | PayrollRun, PayrollEntry | Payroll | Pay‑to‑Bank.
| Accounting | GLEntry, Account, FiscalPeriod | Accounting | Financial ledger.
| Assets | Asset, DepreciationSchedule | Assets | Fixed‑asset register.
| Maintenance | MaintenanceTicket, MaintenanceActivity | Maintenance | Asset upkeep.
| Notifications | Notification, SubscriptionPreference | Notifications | Communication hub.

---

## 17. Narrative Business Explanation
The **logical ERD** reflects how the ERP’s business concepts are compartmentalised:
1. **Tenancy & Security** provide the immutable foundation – every other entity carries a `TenantId` ensuring strict data isolation.
2. **Customer & Supplier masters** reside in CRM and Purchase respectively, acting as the external parties that drive revenue and cost flows.
3. **Sales → Inventory → Manufacturing → Quality → Accounting** forms the core **order‑to‑cash / procure‑to‑pay** loop, with each step owning its aggregate but referencing the previous step’s identifier to preserve end‑to‑end traceability.
4. **HR, Attendance, Leave, Payroll** manage the workforce lifecycle and feed cost‑center information into Accounting for accurate expense allocation.
5. **Assets & Maintenance** keep track of capital equipment, schedule depreciation, and trigger maintenance tickets that consume inventory spare parts.
6. **Notification** sits at the periphery, subscribing to domain events from any context to keep users informed, while respecting tenant‑level preferences and regulatory opt‑out rules.

All relationships are **unidirectional references** (source → target) to avoid circular dependencies at the aggregate level.  Where many‑to‑many relationships are required (e.g., Users ↔ Roles, Products ↔ Suppliers for multi‑source purchasing), a **junction aggregate** (e.g., `UserRole`, `ProductSupplier`) lives in the owning context and is treated as a separate aggregate for consistency.

---

*Document produced by the ERP Architecture team – June 2026.*
