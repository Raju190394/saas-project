# 04 – Business Constraints

This document defines the logical business constraints, state restrictions, required relationships, and approval dependencies for every module in the multi-tenant SaaS ERP. These rules protect structural and relational integrity without generating database-specific DDL/SQL constraints.

---

## 1. Core Platform (Tenancy & Security)

### Tenant
* **Unique Constraints**:
  * Subdomain must be globally unique across all active/deleted tenants (cannot have duplicate tenants sharing a web address).
  * LegalName + TaxIdentifier must be unique.
* **Required Relationships**:
  * Must be linked to at least one active SubscriptionPlan.
  * Must have at least one designated Primary Admin UserAccount.
* **Business & State Restrictions**:
  * If Status is Suspended, all user accounts under the tenant are denied access.
  * If Status is Archived, database writes are disabled.

### UserAccount
* **Unique Constraints**:
  * Email must be unique within the scope of the tenant (`TenantId` + `PrimaryEmail`).
  * ContactNo (for MFA) must be unique within the tenant.
* **Required Relationships**:
  * Must be assigned to at least one security Role.
* **Business & State Restrictions**:
  * A user cannot login if `AccessStatus` is set to Disabled or Locked.
  * Password age exceeding the tenant policy forces a redirect to the password reset workflow.

### Role & Permission
* **Unique Constraints**:
  * RoleCode must be unique per tenant (e.g., cannot have two roles coded `SALES_REP` in Tenant A).
* **Required Relationships**:
  * Mappings inside `UserRole` must link to a valid UserAccount and Role.
  * Mappings inside `RolePermission` must link to a valid Role and Permission.

---

## 2. CRM (Customer Relationship Management)

### Account (Customer)
* **Unique Constraints**:
  * AccountCode must be unique per tenant.
  * GSTIN (if provided) must be unique per tenant to prevent duplicate tax registration entries.
* **Required Relationships**:
  * Must map to a valid Customer Segment (default segment assigned if not specified).
* **Business & State Restrictions**:
  * Outstanding balance cannot exceed `CreditLimit` when starting a new sales transaction (unless overridden).
  * Accounts marked as Blocked cannot have new opportunities or sales orders created.

### Contact
* **Unique Constraints**:
  * PrimaryEmail must be unique within the customer Account.
* **Required Relationships**:
  * Must be linked to a valid Account (Customer).
* **Business & State Restrictions**:
  * Only one Contact per Account can be flagged as `IsPrimaryContact` at any given time.

### Opportunity
* **Unique Constraints**:
  * Opportunity number or title + customer account must be unique per tenant to prevent double logging.
* **Required Relationships**:
  * Must reference a valid Customer Account.
* **Business & State Restrictions**:
  * Won opportunities must transition to a SalesOrder before they can be marked Closed-Won.
  * Cannot modify opportunity details once status is Closed-Won or Closed-Lost.

---

## 3. Sales

### SalesOrder
* **Unique Constraints**:
  * OrderNumber must be unique per tenant.
* **Required Relationships**:
  * Must reference a valid Customer Account.
  * Must have at least one SalesOrderLine.
* **Business & State Restrictions**:
  * Order cannot transition to Confirmed status if the customer's outstanding balance + order value exceeds credit limits (unless approved).
  * Confirmed orders cannot be edited (must be cancelled or amended via change order).
* **Approval Dependencies**:
  * Sales Orders with total discounts exceeding X% (tenant-defined) require manager authorization before transitioning to Confirmed.

### SalesOrderLine
* **Unique Constraints**:
  * ProductId must be unique within a single SalesOrder (no duplicate lines for the same product; quantities must be combined).
* **Required Relationships**:
  * Must reference a valid SalesOrder and Product.
* **Business & State Restrictions**:
  * OrderQty must be greater than zero.

### SalesReturn
* **Unique Constraints**:
  * ReturnNumber must be unique per tenant.
* **Required Relationships**:
  * Must link to a valid SalesOrder.
* **Business & State Restrictions**:
  * Returned quantity for any line item cannot exceed the original `DispatchedQty` minus any previously processed returns.
  * Returns can only be initiated on orders with status Shipped or Completed.

---

## 4. Purchase

### PurchaseOrder
* **Unique Constraints**:
  * PONumber must be unique per tenant.
* **Required Relationships**:
  * Must link to a valid active Supplier.
  * Must contain at least one PurchaseOrderLine.
* **Business & State Restrictions**:
  * PO cannot be submitted to the supplier if the vendor's status is Suspended or Blocked.
  * Approved POs cannot be edited; any changes require generating a new PO revision code.
* **Approval Dependencies**:
  * POs exceeding the tenant's spending limit threshold require secondary approval from the financial department before being marked as Approved.

### PurchaseOrderLine
* **Unique Constraints**:
  * ProductId must be unique within a single PurchaseOrder.
* **Required Relationships**:
  * Must link to a valid PurchaseOrder and Product.
* **Business & State Restrictions**:
  * OrderQty must be greater than zero.

### Supplier
* **Unique Constraints**:
  * SupplierCode must be unique per tenant.
  * PAN (Income Tax ID) must be unique per tenant.
  * GSTIN (if provided) must be unique per tenant.
* **Business & State Restrictions**:
  * Suppliers marked as Blocked cannot be selected for fresh PO generation.

### GoodsReceipt (GRN)
* **Unique Constraints**:
  * ReceiptNumber must be unique per tenant.
* **Required Relationships**:
  * Reference PO must exist and be in Approved status.
* **Business & State Restrictions**:
  * Receipts cannot be posted against a PO that has already been closed.
  * GRN quantities cannot exceed the remaining ordered quantity on the associated PO line plus a tenant-defined tolerance limit (e.g., 5% over-delivery allowance).

---

## 5. Inventory & Warehouse

### Warehouse & Location
* **Unique Constraints**:
  * WarehouseCode must be unique per tenant.
  * LocationCode (Bin coordinates) must be unique within the Warehouse.
* **Required Relationships**:
  * Location must map to a valid parent Warehouse.

### StockItem
* **Unique Constraints**:
  * Combination of ProductId + LocationId + BatchId must be unique (guarantees one inventory level record per item SKU per bin per batch lot).
* **Required Relationships**:
  * Must map to a valid Product and Location.
* **Business & State Restrictions**:
  * QtyOnHand must be greater than or equal to zero (negative inventory is strictly prohibited).
  * QtyReserved cannot exceed QtyOnHand at any time.

### StockReservation
* **Unique Constraints**:
  * TargetEntityCode + TargetEntityId + StockItemId must be unique (prevents double-booking the same stock item for the same transaction).
* **Business & State Restrictions**:
  * Reservations auto-expire and release locked stock quantities when system time exceeds `ValidUntil`.

---

## 6. Manufacturing & Production

### BOM (Bill of Materials)
* **Unique Constraints**:
  * ProductId + VersionCode must be unique per tenant.
* **Required Relationships**:
  * Must map to a valid finished or sub-assembly Product.
  * Must contain at least one BOMComponent.
* **Business & State Restrictions**:
  * Only one BOM version per Product can be designated as the active recipe (`IsActiveRecipe = true`) at any time.
  * Approved BOM versions are read-only; revisions must be created as new version codes.

### ProductionOrder
* **Unique Constraints**:
  * OrderNo must be unique per tenant.
* **Required Relationships**:
  * Must reference a valid Product and active BOM version.
* **Business & State Restrictions**:
  * Cannot start production execution if material availability checks fail (all mandatory components in the BOM must be reserved).
  * Status cannot be set to Completed until all related WorkOrders are resolved.

### WorkOrder
* **Required Relationships**:
  * Must reference an active ProductionOrder.
  * Must reference a valid Equipment or Employee (Technician) resource.
* **Business & State Restrictions**:
  * WorkOrder completion quantity cannot exceed the planned quantity of the parent ProductionOrder.

---

## 7. Quality Management

### QualityInspection
* **Unique Constraints**:
  * InspectionNo must be unique per tenant.
* **Required Relationships**:
  * Must link to a valid Product.
  * Must reference an originating transaction document (GRN ID or WorkOrder ID).
* **Business & State Restrictions**:
  * Items under quality inspection must be isolated in a quarantine location and cannot be allocated or shipped.

### NonConformance (NCR) & CorrectiveAction
* **Unique Constraints**:
  * NCRNumber must be unique per tenant.
* **Required Relationships**:
  * NCR must reference a failed QualityInspection.
  * CorrectiveAction must map to a valid NCR.
* **Business & State Restrictions**:
  * An NCR cannot be marked Closed until all mandatory CorrectiveAction steps are logged as Completed.

---

## 8. HRMS (Human Resources)

### Employee
* **Unique Constraints**:
  * EmployeeCode must be unique per tenant.
  * PersonalEmail, OfficialEmail, and PermanentMobile must be unique per tenant.
* **Required Relationships**:
  * Must be assigned to a valid Department and Designation.
* **Business & State Restrictions**:
  * Inactive or terminated employees cannot be processed in payroll runs or assigned to active manufacturing work orders.

---

## 9. Attendance & Leave

### AttendanceRecord
* **Unique Constraints**:
  * EmployeeId + CalendarDate must be unique (only one attendance envelope per worker per calendar day).
* **Required Relationships**:
  * Must link to a valid Employee.
* **Business & State Restrictions**:
  * PunchOutTime must be chronologically later than PunchInTime.

### LeaveRequest
* **Required Relationships**:
  * Must reference a valid Employee and LeaveType.
* **Business & State Restrictions**:
  * Requested days off cannot exceed the employee's accrued balance for the requested LeaveType.
  * Leave requests cannot overlap chronologically with an employee's existing approved leave.
* **Approval Dependencies**:
  * Status remains Pending until approved by the employee's assigned reporting manager.

---

## 10. Payroll

### PayrollRun
* **Unique Constraints**:
  * PayPeriodCode must be unique per tenant (prevents running double payroll for the same month).
* **Business & State Restrictions**:
  * Payroll runs can only transition to Disbursed state after validation checks verify all employee bank details are correct.
* **Approval Dependencies**:
  * A payroll run requires a manager or CFO sign-off before payouts are generated.

### PayrollEntry
* **Unique Constraints**:
  * PayrollRunId + EmployeeId must be unique (only one salary slip per employee per run).
* **Required Relationships**:
  * Must link to a valid PayrollRun and Employee.

---

## 11. Accounting & Finance

### GeneralLedgerEntry
* **Unique Constraints**:
  * VoucherNumber + AccountCode + PostingDate must be unique.
* **Required Relationships**:
  * Must link to an active Chart of Accounts node.
  * Must map to an open FiscalPeriod.
* **Business & State Restrictions**:
  * Double-entry bookkeeping check: Sum of all debits must equal sum of all credits for any voucher commit (cannot post an unbalanced transaction).
  * No entries can be posted or edited in closed fiscal periods.

---

## 12. Assets & Maintenance

### Asset & MaintenanceTicket
* **Unique Constraints**:
  * Asset tag/serial number must be unique per tenant.
  * TicketNumber must be unique per tenant.
* **Required Relationships**:
  * MaintenanceTicket must reference a valid Asset.
* **Business & State Restrictions**:
  * Assets marked Disposed cannot have new maintenance tickets opened.

---

## 13. Summary
These logical constraints ensure that data entered into the SaaS ERP remains structurally consistent and compliant with standard business and Indian statutory requirements. The application services layer validates these rules prior to state transitions.

---
*Document produced by the ERP Architecture team – June 2026.*
