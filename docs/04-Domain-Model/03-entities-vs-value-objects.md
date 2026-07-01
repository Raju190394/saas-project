# 03 – Entities vs. Value Objects

---

## 1. Customer Relationship Management (CRM) Context
### Modules
#### 1.1 Lead Management
- **Entities**
  - `Lead` – has a lifecycle (created, qualified, converted, archived) and a unique identifier.
  - `LeadActivityLog` – records a sequence of actions over time; each log entry is identified and mutable.
- **Value Objects**
  - `LeadSource` – immutable description of where the lead originated (e.g., Web, Referral). Same source data is shared and compared by value.
  - `ContactInfo` – encapsulates email, phone, address; equality is based on the contained data, not on identity.

#### 1.2 Opportunity Management
- **Entities**
  - `Opportunity` – tracked across stages, has its own ID, and persists independently of its line items.
  - `OpportunityLine` – line‑level details (product, quantity, price) that belong to an Opportunity and have identity within that aggregate.
- **Value Objects**
  - `Money` – amount + currency; immutable and interchangeable when values match.
  - `Probability` – percentage representation; immutable value.
  - `Discount` – rule‑based discount description; treated as a VO because it does not have an identity beyond its attributes.

#### 1.3 Contact Management
- **Entities**
  - `Contact` – represents a person linked to a Customer; identifiable by a ContactID and may change over time (phone updates, address changes).
- **Value Objects**
  - `Address` – street, city, zip, country; equality is structural.
  - `PhoneNumber` – country code + number; immutable representation.
  - `Email` – value‑object encapsulating validation logic.

---

## 2. Sales Order Management Context
### Modules
#### 2.1 Sales Order Processing
- **Entities**
  - `SalesOrder` – core aggregate root with its own lifecycle (draft → confirmed → fulfilled → closed).
  - `SalesOrderLine` – each line item is an entity within the order because it can be edited, canceled, or returned independently.
  - `DeliveryInstruction` – may be updated before shipping; therefore it holds identity.
- **Value Objects**
  - `Money` (price, tax, total) – immutable monetary value.
  - `TaxDetail` – tax rate and amount; equality based on values.
  - `Currency` – ISO code; immutable.
  - `PriceSnapshot` – captured at order time; immutable snapshot of pricing rules.

#### 2.2 Quote Management
- **Entities**
  - `Quote` – persists across revisions and can be accepted or rejected.
  - `QuoteLine` – mutable line items belonging to a Quote.
- **Value Objects**
  - `ValidityPeriod` – start and end dates defining the quote’s life; immutable.
  - `DiscountRate` – percentage; immutable.

#### 2.3 Sales Return Processing
- **Entities**
  - `SalesReturn` – aggregate root for a return transaction with its own identifier.
  - `ReturnLine` – line‑level return details.
- **Value Objects**
  - `RefundAmount` – money value representing the amount to be refunded.
  - `ReasonCode` – predefined enumeration of return reasons; treated as a VO.

---

## 3. Procurement (Purchase) Context
### Modules
#### 3.1 Purchase Requisition & RFQ
- **Entities**
  - `PurchaseRequisition` – unique ID, workflow state.
  - `RFQ` – request for quotation with its own lifecycle.
- **Value Objects**
  - `Specification` – detailed item description; immutable once created.
  - `BudgetAmount` – monetary limit; immutable.

#### 3.2 Purchase Order & Goods Receipt
- **Entities**
  - `PurchaseOrder` – aggregate root, identifiable and mutable.
  - `PurchaseOrderLine` – line items with quantity and price.
  - `GoodsReceipt` – receipt document linked to a PO.
  - `GRNLine` – individual receipt entries.
- **Value Objects**
  - `Quantity` – amount + unit of measure; immutable.
  - `UnitPrice` – monetary value per unit.
  - `BatchNumber` – immutable identifier for a batch of goods.

#### 3.3 Purchase Return
- **Entities**
  - `PurchaseReturn` – root entity for return to supplier.
  - `ReturnLine` – details of items being returned.
- **Value Objects**
  - `ReturnReason` – descriptive code; equality by value.
  - `RestockingFee` – monetary amount calculated from policy.

---

## 4. Inventory & Warehouse Context
### Modules
#### 4.1 Stock Management
- **Entities**
  - `StockItem` – represents a product’s inventory record; identity is the SKU + location.
  - `Batch` / `SerialNumber` – each batch/serial is an entity because it is tracked individually.
  - `Reservation` – holds a reservation ID and links to a specific order.
- **Value Objects**
  - `QuantityOnHand` – numeric value with unit; immutable snapshot.
  - `LocationCode` – warehouse or bin code; immutable.
  - `Weight` – mass value; immutable.

#### 4.2 Transfer & Adjustment
- **Entities**
  - `TransferOrder` – root entity for moving stock between locations.
  - `TransferLine` – each line of items being moved.
  - `Adjustment` – adjustment document with its own identity.
- **Value Objects**
  - `AdjustmentReason` – description of why adjustment occurred.
  - `CountedQuantity` – result of a physical count; immutable.

---

## 5. Manufacturing & Production Context
### Modules
#### 5.1 Bill of Materials (BOM)
- **Entities**
  - `BOMVersion` – each version is an entity because it has its own lifecycle (draft, released, superseded).
- **Value Objects**
  - `BOMItem` – product + quantity; equality based on contained data.
  - `RevisionNumber` – numeric identifier of the version.

#### 5.2 Production Order & Work Order
- **Entities**
  - `ProductionOrder` – aggregate root, tracked across release, execution, and completion.
  - `ProductionOrderLine` – each scheduled product.
  - `WorkOrder` – sub‑aggregate for a workstation or machine.
  - `JobCard` – detailed labor record belonging to a WorkOrder.
- **Value Objects**
  - `RoutingStep` – operation sequence; immutable description.
  - `MachineSetup` – configuration parameters; value‑based.
  - `LaborHours` – number of hours; immutable.

#### 5.3 Material Issue/Receipt
- **Entities**
  - `MaterialIssue` – record of material taken for production.
  - `MaterialReceipt` – record of produced goods received.
- **Value Objects**
  - `IssueQuantity` / `ReceiptQuantity` – quantity with unit.
  - `LotNumber` – immutable identifier for a batch.

---

## 6. Quality Management Context
### Modules
#### 6.1 Inspection
- **Entities**
  - `Inspection` – root aggregate for a quality check.
  - `InspectionResult` – outcome record.
- **Value Objects**
  - `Measurement` – numeric value + tolerance; immutable.
  - `DefectCode` – standardized code for a defect.

#### 6.2 Non‑Conformance & Corrective Action
- **Entities**
  - `NCR` – non‑conformance report.
  - `CorrectiveActionPlan` – plan attached to an NCR.
- **Value Objects**
  - `RootCause` – description of cause; immutable once captured.
  - `CorrectiveActionStep` – step details; value‑based.

---

## 7. Human Resources & Payroll Context
### Modules
#### 7.1 Employee Master
- **Entities**
  - `Employee` – unique employee ID, persists across transfers, promotions, termination.
  - `JobAssignment` – current assignment to a department/role.
  - `BankAccount` – payroll bank details linked to an employee.
- **Value Objects**
  - `Name` – first, middle, last; immutable representation.
  - `AddressVO` – employee address; value‑based.
  - `Salary` – amount + currency; immutable snapshot for a particular payroll period.

#### 7.2 Attendance & Leave
- **Entities**
  - `AttendanceRecord` – daily record identified by employee + date.
  - `LeaveApplication` – request with its own lifecycle.
- **Value Objects**
  - `TimeStamp` – precise clock‑in/out moment.
  - `LeavePeriod` – start and end dates; immutable.
  - `LeaveBalance` – numeric balance; treated as VO because it is derived.

#### 7.3 Payroll Run
- **Entities**
  - `PayrollRun` – aggregate root for a payroll cycle.
  - `PayrollLine` – individual employee’s pay details.
- **Value Objects**
  - `TaxBracket` – income range + rate; immutable.
  - `DeductionAmount` – money value for a particular deduction.

---

## 8. Accounting & Finance Context
### Modules
#### 8.1 Journal Entry
- **Entities**
  - `JournalEntry` – root with unique ID, status (draft, posted, reversed).
  - `JournalLine` – debit/credit line within an entry.
- **Value Objects**
  - `Money` – amount + currency.
  - `AccountNumber` – chart‑of‑accounts identifier; immutable.

#### 8.2 Tax Return
- **Entities**
  - `TaxReturn` – aggregate root for a filing period.
  - `TaxPeriod` – definition of the fiscal period.
- **Value Objects**
  - `TaxLiability` – amount owed; immutable per period.
  - `Jurisdiction` – tax authority code.

---

## 9. Asset & Maintenance Management Context
### Modules
#### 9.1 Asset Management
- **Entities**
  - `Asset` – fixed asset with unique tag.
  - `DepreciationSchedule` – plan tied to an asset.
  - `AssetLocation` – current location record.
- **Value Objects**
  - `AssetValue` – acquisition cost, immutable snapshot.
  - `SerialNumberVO` – serial identifier; value‑based.
  - `DepreciationRate` – percentage per year.

#### 9.2 Maintenance Work Order
- **Entities**
  - `MaintenanceWorkOrder` – root for a maintenance task.
  - `WorkOrderTask` – individual tasks within the work order.
  - `SparePartIssue` – issue record of a part.
- **Value Objects**
  - `Duration` – planned vs actual time; immutable.
  - `PartNumber` – identifier for a spare part.

---

## 10. Reporting & Analytics Context
### Modules
#### 10.1 Report Definition
- **Entities**
  - `ReportDefinition` – stored report with ID and version.
  - `Schedule` – recurring execution plan.
- **Value Objects**
  - `ReportParameter` – name, type, default value; immutable.
  - `OutputFormat` – PDF, Excel, CSV; value‑based.

---

## 11. Master Data & Multi‑Tenant Context
### Modules
#### 11.1 Product Master
- **Entities**
  - `Product` – unique SKU per tenant.
- **Value Objects**
  - `ProductName` – descriptive name.
  - `ProductAttribute` – key/value pair describing a characteristic.

#### 11.2 Supplier Master
- **Entities**
  - `Supplier` – unique supplier code.
- **Value Objects**
  - `ContactInfoVO` – phone, email, address for the supplier.
  - `PaymentTerms` – net‑30, net‑60 etc.; immutable.

#### 11.3 Attendance Device
- **Entities**
  - `AttendanceDevice` – hardware unit with unique serial.
- **Value Objects**
  - `DeviceConfig` – IP address, timezone; immutable configuration snapshot.

---

## 12. Security & Access Control Context
### Modules
#### 12.1 Identity & Authorization
- **Entities**
  - `User` – unique user ID across tenants.
  - `Role` – collection of permissions, identified by name.
  - `Permission` – individual action entitlement.
- **Value Objects**
  - `EmailAddress` – validated email string.
  - `PasswordHash` – hashed credential; immutable.
  - `JwtToken` – token string containing claims; treated as VO.

---

*The distinction follows DDD fundamentals: **Entities** have a distinct identity that survives changes to their attributes, while **Value Objects** are defined solely by their attributes and are immutable, interchangeable when their values match.*
