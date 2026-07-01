# 02 – Aggregates

---

## 1. Customer Relationship Management (CRM) Context
### Aggregate: **Customer**
- **Root Entity**: `Customer`
- **Child Entities**: `Contact`, `Address`, `CommunicationChannel`
- **Invariants**:
  1. A Customer must have at least one Contact.
  2. Email addresses of Contacts must be unique per Customer.
  3. The Customer’s status cannot be set to **Active** without a primary Contact.
- **Lifecycle**: Created when a Lead is converted → validated → becomes **Active** → may be **Suspended** or **Closed**.
- **Business Responsibilities**: Owns all customer‑facing master data, provides identity for sales, supports segmentation, and enforces contact‑related rules.

### Aggregate: **Lead**
- **Root Entity**: `Lead`
- **Child Entities**: `LeadSource`, `LeadActivityLog`
- **Invariants**:
  1. A Lead must have a source defined.
  2. Duplicate email/phone across active Leads is prohibited.
- **Lifecycle**: Created → **Qualified** / **Disqualified** → converted to **Customer** or archived.
- **Business Responsibilities**: Capture prospect information, track qualification steps, enforce uniqueness of contact data.

### Aggregate: **Opportunity**
- **Root Entity**: `Opportunity`
- **Child Entities**: `OpportunityLine`, `OpportunityStageHistory`
- **Invariants**:
  1. Total amount equals sum of line amounts.
  2. Closing probability must be between 0‑100%.
- **Lifecycle**: Draft → **Qualified** → **Proposal** → **Won** / **Lost** → **Closed**.
- **Business Responsibilities**: Manage pipeline, calculate expected revenue, enforce stage‑transition rules.

---

## 2. Sales Order Management Context
### Aggregate: **SalesOrder**
- **Root Entity**: `SalesOrder`
- **Child Entities**: `SalesOrderLine`, `SalesOrderPayment`, `DeliveryInstruction`
- **Invariants**:
  1. All lines reference a valid Product and have a positive quantity.
  2. Order total must equal sum(line totals) plus taxes/discounts.
  3. Order cannot be confirmed unless inventory is reserved.
- **Lifecycle**: Draft → **Confirmed** → **PartiallyFulfilled** → **Fulfilled** → **Closed** / **Cancelled**.
- **Business Responsibilities**: Capture customer intent, enforce pricing/tax rules, trigger downstream logistics and finance.

### Aggregate: **Quote**
- **Root Entity**: `Quote`
- **Child Entities**: `QuoteLine`, `QuoteVersion`
- **Invariants**:
  1. Quote validity period must be set.
  2. Prices are snapshots from the Pricing Engine.
- **Lifecycle**: Draft → **Issued** → **Accepted** / **Rejected** → **Converted** (to SalesOrder) or expired.
- **Business Responsibilities**: Provide price proposals, preserve pricing history, manage conversion to orders.

### Aggregate: **SalesReturn**
- **Root Entity**: `SalesReturn`
- **Child Entities**: `ReturnLine`, `RefundTransaction`
- **Invariants**:
  1. Return lines must reference an original delivered SalesOrder line.
  2. Refund amount cannot exceed original invoice amount.
- **Lifecycle**: Draft → **Approved** → **Received** → **Refunded** → **Closed**.
- **Business Responsibilities**: Process customer returns, adjust inventory, trigger financial reversals.

---

## 3. Procurement (Purchase) Context
### Aggregate: **PurchaseOrder**
- **Root Entity**: `PurchaseOrder`
- **Child Entities**: `PurchaseOrderLine`, `PurchaseOrderApproval`, `ShipmentInfo`
- **Invariants**:
  1. All lines reference a valid Supplier and Item.
  2. Total amount must match sum of line amounts plus taxes.
  3. PO cannot be **Confirmed** without budget approval.
- **Lifecycle**: Draft → **Approved** → **Issued** → **PartiallyReceived** → **Received** → **Closed** / **Cancelled**.
- **Business Responsibilities**: Formalize supplier commitments, enforce budgeting, drive goods receipt.

### Aggregate: **GoodsReceipt**
- **Root Entity**: `GoodsReceipt`
- **Child Entities**: `GRNLine`, `QualityInspection`
- **Invariants**:
  1. Each GRN line must map to an existing PO line.
  2. Received quantity cannot exceed ordered quantity (unless over‑receipt flag is set).
- **Lifecycle**: Created from PO → **Inspected** → **Accepted** / **Rejected** → **Closed**.
- **Business Responsibilities**: Record inbound goods, trigger inventory updates, capture inspection outcomes.

### Aggregate: **PurchaseReturn**
- **Root Entity**: `PurchaseReturn`
- **Child Entities**: `ReturnLine`, `ReturnShipment`
- **Invariants**:
  1. Return lines reference original PO/GRN lines.
  2. Quantity returned cannot exceed quantity received.
- **Lifecycle**: Draft → **Approved** → **Dispatched** → **ReceivedByVendor** → **Closed**.
- **Business Responsibilities**: Manage supplier returns, adjust inventory, create vendor credit.

---

## 4. Inventory & Warehouse Context
### Aggregate: **StockItem**
- **Root Entity**: `StockItem`
- **Child Entities**: `Batch`, `SerialNumber`, `Reservation`
- **Invariants**:
  1. On‑hand quantity = sum of batches/serials – reservations.
  2. Reserved quantity cannot exceed on‑hand quantity.
- **Lifecycle**: Created when Product master is introduced → **Active** → **Obsolete** (archived).
- **Business Responsibilities**: Represent physical inventory, support allocation and reservation, enforce stock consistency.

### Aggregate: **TransferOrder**
- **Root Entity**: `TransferOrder`
- **Child Entities**: `TransferLine`, `TransferStatusHistory`
- **Invariants**:
  1. Source and destination locations must be distinct.
  2. Transfer quantity must be available at source.
- **Lifecycle**: Draft → **Approved** → **InTransit** → **Received** → **Closed**.
- **Business Responsibilities**: Move stock between locations, maintain traceability, trigger inventory updates.

---

## 5. Manufacturing & Production Context
### Aggregate: **ProductionOrder**
- **Root Entity**: `ProductionOrder`
- **Child Entities**: `ProductionOrderLine`, `MaterialIssue`, `MaterialReceipt`, `WorkOrder`
- **Invariants**:
  1. All required Materials must be issued before order can be **Released**.
  2. Produced quantity cannot exceed planned quantity without explicit change request.
- **Lifecycle**: Draft → **Released** → **InProcess** → **Completed** → **Closed** / **Cancelled**.
- **Business Responsibilities**: Orchestrate conversion of raw material, enforce capacity planning, generate costing data.

### Aggregate: **WorkOrder**
- **Root Entity**: `WorkOrder`
- **Child Entities**: `JobCard`, `OperationStatus`
- **Invariants**:
  1. WorkOrder must be linked to a valid ProductionOrder.
  2. Total labor hours recorded cannot exceed planned hours without a variance record.
- **Lifecycle**: Created by ProductionPlanning → **Assigned** → **Started** → **Completed** → **Closed**.
- **Business Responsibilities**: Provide detailed shop‑floor execution instructions, capture labor and machine usage.

---

## 6. Quality Management Context
### Aggregate: **Inspection**
- **Root Entity**: `Inspection`
- **Child Entities**: `InspectionResult`, `DefectRecord`
- **Invariants**:
  1. An Inspection must reference a Product/Batch and a WorkOrder or Purchase receipt.
  2. Result status must be **Passed**, **Failed**, or **Conditional**.
- **Lifecycle**: Planned → **Executed** → **Reviewed** → **Closed** (or escalated to NCR).
- **Business Responsibilities**: Verify conformity, generate quality data, trigger non‑conformance handling.

### Aggregate: **NonConformanceReport (NCR)**
- **Root Entity**: `NCR`
- **Child Entities**: `RootCauseAnalysis`, `CorrectiveActionPlan`
- **Invariants**:
  1. An NCR must have at least one associated defect.
  2. Closure requires a signed CAP.
- **Lifecycle**: Draft → **Investigation** → **CAPCreated** → **CAPClosed** → **Closed**.
- **Business Responsibilities**: Record deviations, manage corrective actions, feed metrics to reporting.

---

## 7. Human Resources & Payroll Context
### Aggregate: **Employee**
- **Root Entity**: `Employee`
- **Child Entities**: `BankAccount`, `JobAssignment`, `Contract`, `PersonalDetails`
- **Invariants**:
  1. An active Employee must have a valid payroll account.
  2. Salary grade cannot be changed without HR approval.
- **Lifecycle**: **Hired** → **Active** → **OnLeave** / **Terminated** → **Archived**.
- **Business Responsibilities**: Centralize employee master data, enforce employment policies, provide data to Payroll and Access Control.

### Aggregate: **AttendanceRecord**
- **Root Entity**: `AttendanceRecord`
- **Child Entities**: `DeviceLog`, `ShiftAssignment`
- **Invariants**:
  1. Each DeviceLog must map to a known AttendanceDevice.
  2. Total worked hours must be non‑negative.
- **Lifecycle**: Created daily → **Validated** → **Closed** (used for payroll).
- **Business Responsibilities**: Capture time‑in/out, support leave accrual, feed payroll calculations.

### Aggregate: **PayrollRun**
- **Root Entity**: `PayrollRun`
- **Child Entities**: `PayrollLine`, `StatutoryDeduction`
- **Invariants**:
  1. Payroll total must equal sum of all PayrollLines after deductions.
  2. All active Employees must be included unless explicitly excluded.
- **Lifecycle**: Draft → **Calculated** → **Approved** → **Disbursed** → **Closed**.
- **Business Responsibilities**: Compute salaries, apply statutory obligations, generate payslips and journal entries.

---

## 8. Accounting & Finance Context
### Aggregate: **JournalEntry**
- **Root Entity**: `JournalEntry`
- **Child Entities**: `JournalLine`, `Attachment`
- **Invariants**:
  1. Debit total must equal Credit total.
  2. Entry date cannot be later than posting date.
- **Lifecycle**: Draft → **Reviewed** → **Posted** → **Closed** (or **Reversed**).
- **Business Responsibilities**: Record all financial impacts, ensure double‑entry integrity, provide audit trail.

### Aggregate: **TaxReturn**
- **Root Entity**: `TaxReturn`
- **Child Entities**: `TaxPeriod`, `TaxLiabilityLine`
- **Invariants**:
  1. Tax period must be contiguous and non‑overlapping.
  2. Liability total must match summed tax lines.
- **Lifecycle**: Draft → **Validated** → **Filed** → **Acknowledged** → **Closed**.
- **Business Responsibilities**: Consolidate tax obligations, support regulatory filing, track compliance.

---

## 9. Asset & Maintenance Management Context
### Aggregate: **Asset**
- **Root Entity**: `Asset`
- **Child Entities**: `DepreciationSchedule`, `AssetLocation`, `AssetContract`
- **Invariants**:
  1. An Asset must have a purchase date and cost.
  2. Depreciation method must be compatible with asset category.
- **Lifecycle**: **Acquired** → **InService** → **Maintenance** → **Retired** → **Disposed**.
- **Business Responsibilities**: Track fixed‑asset valuation, schedule depreciation, support insurance and compliance.

### Aggregate: **MaintenanceWorkOrder**
- **Root Entity**: `MaintenanceWorkOrder`
- **Child Entities**: `WorkOrderTask`, `SparePartIssue`, `LaborLog`
- **Invariants**:
  1. Work order must be linked to a valid Asset or ProductionEquipment.
  2. Completion date cannot precede start date.
- **Lifecycle**: Draft → **Planned** → **InProgress** → **Completed** → **Closed**.
- **Business Responsibilities**: Manage preventive/corrective maintenance, capture cost, trigger downtime reporting.

---

## 10. Reporting & Analytics Context
### Aggregate: **ReportDefinition**
- **Root Entity**: `ReportDefinition`
- **Child Entities**: `ReportParameter`, `Schedule`
- **Invariants**:
  1. The query must be syntactically valid for the reporting engine.
  2. Schedule interval must be compatible with the defined output format.
- **Lifecycle**: Draft → **Active** → **Running** → **Completed** → **Retired**.
- **Business Responsibilities**: Store report metadata, manage execution schedules, provide audit of report runs.

---

## 11. Master Data & Multi‑Tenant Context
### Aggregate: **Product**
- **Root Entity**: `Product`
- **Child Entities**: `BOMVersion`, `PricingTier`, `ProductAttribute`
- **Invariants**:
  1. SKU must be unique per tenant.
  2. At least one active BOMVersion must exist for manufacturable items.
- **Lifecycle**: Draft → **Active** → **Discontinued** → **Archived**.
- **Business Responsibilities**: Central product definition, versioned BOM management, price tiering.

### Aggregate: **Supplier**
- **Root Entity**: `Supplier`
- **Child Entities**: `SupplierContact`, `Contract`, `BankAccount`
- **Invariants**:
  1. Supplier code unique per tenant.
  2. Active contracts must have a valid time window.
- **Lifecycle**: Draft → **Approved** → **Active** → **Suspended** → **Terminated**.
- **Business Responsibilities**: Govern purchasing relationships, store financial details, enforce compliance.

### Aggregate: **AttendanceDevice**
- **Root Entity**: `AttendanceDevice`
- **Child Entities**: `DeviceConfiguration`, `DeviceLog`
- **Invariants**:
  1. Device serial number unique per tenant.
  2. Configuration must include time‑zone and network details.
- **Lifecycle**: Provisioned → **Active** → **Maintenance** → **Decommissioned**.
- **Business Responsibilities**: Capture biometric or badge scans, provide reliable source for AttendanceRecords.

---

## 12. Security & Access Control Context
### Aggregate: **User**
- **Root Entity**: `User`
- **Child Entities**: `UserRole`, `PermissionAssignment`, `AuthToken`
- **Invariants**:
  1. Email address must be unique across tenants.
  2. A User must belong to at least one Role.
- **Lifecycle**: Created → **Active** → **Locked** / **Disabled** → **Deleted**.
- **Business Responsibilities**: Authenticate identities, manage RBAC, support audit logging.

---

*Each aggregate respects DDD principles: the root guarantees invariants, owns its lifecycle, and exposes intent‑driven methods while other contexts interact only through the defined public interfaces.*
