# 07 – Prisma Model Mapping

This document maps the logical business entities of the ERP to future **Prisma Models**, applying Prisma’s model naming standards (PascalCase, singular form). It outlines model responsibilities, relationship mappings, and aggregate ownership boundaries.

---

## 1. Core Platform (Tenancy & Security)

### Tenant
* **Prisma Model**: `Tenant`
* **Responsibilities**: Serves as the global root partition for all tenant data. Houses billing and subdomain mapping profiles.
* **Expected Relationships**:
  * One-to-Many relationship with `UserAccount` (one tenant has many users).
  * One-to-Many relationship with `SubscriptionPlan` (billing schedules).
* **Expected Ownership**: Root aggregate.

### UserAccount
* **Prisma Model**: `UserAccount`
* **Responsibilities**: Defines identity authentication, status, and MFA credentials for users.
* **Expected Relationships**:
  * Many-to-One relation mapping back to `Tenant`.
  * One-to-Many relation with `UserRole` (assigns roles to this user account).
  * One-to-Many relation with `Notification` (holds inbox alerts).
* **Expected Ownership**: Owned by `Tenant` aggregate.

### Role & Permission
* **Prisma Models**: `Role`, `Permission`, `UserRole`, `RolePermission`
* **Responsibilities**:
  * `Role`: Security groupings (e.g., "Quality Inspector").
  * `Permission`: Global actions lookup (e.g., `Inventory.Write`).
  * `UserRole` & `RolePermission`: Junction tables for many-to-many permission assignments.
* **Expected Relationships**:
  * `UserRole` links `UserAccount` and `Role` models.
  * `RolePermission` links `Role` and `Permission` models.
* **Expected Ownership**: `Role` and `UserRole` are owned by `Tenant`. `Permission` is a global reference.

---

## 2. CRM (Customer Relationship Management)

### Account (Customer)
* **Prisma Model**: `CustomerAccount`
* **Responsibilities**: Customer directory containing credit periods, tax IDs, and billing contacts.
* **Expected Relationships**:
  * One-to-Many relationship with `Contact` (individuals representing the customer).
  * One-to-Many relationship with `Opportunity` (sales tracking).
  * Many-to-One relation with `CustomerSegment` (pricing rules).
  * One-to-Many relationship with `SalesOrder` (cross-module linking).
* **Expected Ownership**: Root aggregate.

### Contact
* **Prisma Model**: `Contact`
* **Responsibilities**: Specific contact details for customer representatives.
* **Expected Relationships**:
  * Many-to-One relation with parent `CustomerAccount`.
* **Expected Ownership**: Owned by `CustomerAccount` aggregate.

### Opportunity
* **Prisma Model**: `Opportunity`
* **Responsibilities**: Tracks deal value, pipeline status, and closure expectations.
* **Expected Relationships**:
  * Many-to-One relation with parent `CustomerAccount`.
  * Many-to-One relation with `UserAccount` (assigned sales representative).
* **Expected Ownership**: Owned by `CustomerAccount` aggregate.

---

## 3. Sales

### SalesOrder
* **Prisma Model**: `SalesOrder`
* **Responsibilities**: Manages customer order states, billing details, and delivery commitments.
* **Expected Relationships**:
  * Many-to-One relation with `CustomerAccount` (buyer details).
  * One-to-Many relation with `SalesOrderLine` (item details).
  * One-to-Many relation with `SalesReturn` (returned items).
  * One-to-One relation with `SalesInvoice` (billing document).
* **Expected Ownership**: Root aggregate.

### SalesOrderLine
* **Prisma Model**: `SalesOrderLine`
* **Responsibilities**: Details quantities, unit rates, discounts, and GST tax calculations.
* **Expected Relationships**:
  * Many-to-One relation with parent `SalesOrder`.
  * Many-to-One relation with `Product` (inventory reference).
* **Expected Ownership**: Owned by `SalesOrder` aggregate.

---

## 4. Purchase

### PurchaseOrder & PurchaseOrderLine
* **Prisma Models**: `PurchaseOrder`, `PurchaseOrderLine`
* **Responsibilities**:
  * `PurchaseOrder`: Procurement purchase orders, tracking vendor commitments and approval steps.
  * `PurchaseOrderLine`: Mapped items, costs, and received quantities.
* **Expected Relationships**:
  * `PurchaseOrder` has a Many-to-One relation with `Supplier`.
  * `PurchaseOrder` has a One-to-Many relation with `PurchaseOrderLine`.
  * `PurchaseOrder` has a One-to-Many relation with `GoodsReceipt` (inbound deliveries).
  * `PurchaseOrderLine` has a Many-to-One relation with `Product`.
* **Expected Ownership**: `PurchaseOrder` is the root aggregate; `PurchaseOrderLine` is owned by `PurchaseOrder`.

### Supplier
* **Prisma Model**: `Supplier`
* **Responsibilities**: Vendor profiles, payment terms, and MSME category identifiers.
* **Expected Relationships**:
  * One-to-Many relationship with `PurchaseOrder`.
  * One-to-Many relationship with `GoodsReceipt`.
* **Expected Ownership**: Root aggregate.

---

## 5. Inventory & Warehouse

### Product & StockItem
* **Prisma Models**: `Product`, `StockItem`
* **Responsibilities**:
  * `Product`: Core catalog master containing SKUs, UOMs, and reorder points.
  * `StockItem`: Track stock balances inside physical warehouse bins.
* **Expected Relationships**:
  * `Product` has a One-to-Many relation with `StockItem`.
  * `StockItem` has a Many-to-One relation with `Location` (bin) and `Product`.
  * `StockItem` has a Many-to-One relation with `Batch` lot details.
* **Expected Ownership**: `Product` is a root aggregate. `StockItem` is an inventory root aggregate.

### Warehouse & Location
* **Prisma Models**: `Warehouse`, `Location`
* **Responsibilities**: Physical locations partitioning inventory.
* **Expected Relationships**:
  * `Warehouse` has a One-to-Many relation with `Location`.
  * `Location` has a Many-to-One relation with parent `Warehouse`.
  * `Location` has a One-to-Many relation with `StockItem`.
* **Expected Ownership**: `Warehouse` is the root aggregate; `Location` is owned by `Warehouse`.

---

## 6. Manufacturing & Production

### BOM & BOMComponent
* **Prisma Models**: `BOM`, `BOMComponent`
* **Responsibilities**:
  * `BOM`: Mapped product recipe version and yield quantities.
  * `BOMComponent`: Raw material items and consumption rates.
* **Expected Relationships**:
  * `BOM` has a Many-to-One relation with `Product`.
  * `BOM` has a One-to-Many relation with child `BOMComponent` lines.
  * `BOMComponent` has a Many-to-One relation with `Product` (components).
* **Expected Ownership**: `BOM` is the root aggregate; `BOMComponent` is owned by `BOM`.

### ProductionOrder & WorkOrder
* **Prisma Models**: `ProductionOrder`, `WorkOrder`
* **Responsibilities**:
  * `ProductionOrder`: Production job schedule, targeting finished goods and start dates.
  * `WorkOrder`: Mapped routing steps assigned to machinery.
* **Expected Relationships**:
  * `ProductionOrder` has a Many-to-One relation with `Product` and `BOM`.
  * `ProductionOrder` has a One-to-Many relation with `WorkOrder`.
  * `WorkOrder` has a Many-to-One relation with `Equipment` assets.
* **Expected Ownership**: `ProductionOrder` is a root aggregate. `WorkOrder` is owned by `ProductionOrder`.

---

## 7. Quality Management

### QualityInspection & InspectionResult
* **Prisma Models**: `QualityInspection`, `InspectionResult`
* **Responsibilities**: Quality checks for purchase receipts and production outputs.
* **Expected Relationships**:
  * `QualityInspection` has a Many-to-One relation with `Product`.
  * `QualityInspection` has a One-to-Many relation with child `InspectionResult` lines.
* **Expected Ownership**: `QualityInspection` is the root aggregate; `InspectionResult` is owned by `QualityInspection`.

---

## 8. HRMS, Attendance & Leave

### Employee & Contract
* **Prisma Models**: `Employee`, `EmploymentContract`
* **Responsibilities**: Profile database, salary packages, and active contract rules.
* **Expected Relationships**:
  * `Employee` has a One-to-Many relation with `EmploymentContract`.
  * `Employee` has a One-to-Many relation with `EmployeeBankAccount`.
  * `Employee` has a Many-to-One relation with `Department`.
* **Expected Ownership**: `Employee` is the root aggregate. `EmploymentContract` is owned by `Employee`.

### AttendanceRecord & LeaveRequest
* **Prisma Models**: `AttendanceRecord`, `LeaveRequest`
* **Responsibilities**: Daily clock logs, shifts worked, and leave requests.
* **Expected Relationships**:
  * `AttendanceRecord` has a Many-to-One relation with `Employee` and `Shift`.
  * `LeaveRequest` has a Many-to-One relation with `Employee` and `LeaveType`.
* **Expected Ownership**: Both are separate root aggregates scoped to `Tenant`.

---

## 9. Payroll

### PayrollRun & PayrollEntry
* **Prisma Models**: `PayrollRun`, `PayrollEntry`
* **Responsibilities**: Payroll calculation runs, salary component details, and tax withholdings.
* **Expected Relationships**:
  * `PayrollRun` has a One-to-Many relation with child `PayrollEntry` records.
  * `PayrollEntry` has a Many-to-One relation with parent `PayrollRun` and `Employee`.
* **Expected Ownership**: `PayrollRun` is the root aggregate; `PayrollEntry` is owned by `PayrollRun`.

---

## 10. Accounting & Finance

### GeneralLedgerEntry & Account (GL)
* **Prisma Models**: `GeneralLedgerEntry`, `GLAccount`
* **Responsibilities**: Bookkeeping entries mapping double-entry debits/credits to the chart of accounts.
* **Expected Relationships**:
  * `GeneralLedgerEntry` has a Many-to-One relation with `GLAccount`.
  * `GeneralLedgerEntry` has a Many-to-One relation with `FiscalPeriod`.
* **Expected Ownership**: `GLAccount` is a root reference aggregate. `GeneralLedgerEntry` is an accounting root aggregate.

---

## 11. Assets & Maintenance

### Asset & MaintenanceTicket
* **Prisma Models**: `Asset`, `MaintenanceTicket`
* **Responsibilities**: Fixed machinery profiles, service requests, and active technician assignments.
* **Expected Relationships**:
  * `Asset` has a One-to-Many relation with `MaintenanceTicket`.
  * `MaintenanceTicket` has a Many-to-One relation with `Asset` and `Employee` (technician).
* **Expected Ownership**: `Asset` is a root aggregate. `MaintenanceTicket` is a separate root aggregate.

---

## 12. Summary
Mapping business entities directly to Prisma models ensures that domain boundaries and relational fields match Clean Architecture guidelines. This mapping serves as the blueprint for defining the physical schema using Prisma syntax.

---
*Document produced by the ERP Architecture team – June 2026.*
