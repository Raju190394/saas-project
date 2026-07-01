# Bounded Contexts for the Multi‑Tenant SaaS Manufacturing ERP

---

## 1. **Customer Relationship Management (CRM) Context**
**Purpose**: Manage prospect and customer lifecycle before a sales transaction.
**Responsibilities**:
- Capture leads, opportunities, contacts, and activities.
- Enrich customer master data and maintain interaction history.
- Provide segmentation and marketing data.
**Modules Included**: Lead Management, Opportunity Management, Activity Log, Contact Management.
**Data Ownership**: Owns Lead, Opportunity, Contact, Activity entities.
**Public Interfaces**:
- `LeadService` (create, qualify, convert to Opportunity).
- `OpportunityService` (quote generation, pipeline reporting).
- `ActivityService` (log interactions).
**Interaction with Other Contexts**:
- Supplies **Customer** master data to Sales Order Management.
- Emits domain events (LeadQualified, OpportunityWon) consumed by Sales and Marketing contexts.
- Reads shared reference data (LeadSource, Campaign) from Master Data Context.

---

## 2. **Sales Order Management Context**
**Purpose**: Execute order‑to‑cash cycle.
**Responsibilities**:
- Create, validate, and process Sales Orders, Quotes, Contracts.
- Handle order approvals, pricing, tax, and inventory reservation.
- Generate downstream documents: Delivery Notes, Invoices, Credit Notes, Sales Return Orders.
**Modules Included**: Sales Order, Quote, Contract, Sales Return, Pricing, Tax Calculation.
**Data Ownership**: Owns Sales Order, Quote, Contract, Sales Return, related financial lines.
**Public Interfaces**:
- `SalesOrderService` (create, amend, confirm, cancel).
- `PricingService` (price lookup, discount rules).
- `TaxService` (tax determination per jurisdiction).
**Interaction with Other Contexts**:
- Calls Inventory Context to reserve stock.
- Publishes `SalesOrderCompleted` event for Accounting.
- Consumes Customer data from CRM.
- Uses Product master data from Master Data Context.

---

## 3. **Procurement (Purchase) Context**
**Purpose**: Manage procure‑to‑pay cycle.
**Responsibilities**:
- Create Purchase Requisitions, RFQs, Purchase Orders.
- Process Goods Receipt Notes, Purchase Returns, Vendor Credit Notes.
- Perform approval workflows and budget checks.
**Modules Included**: Purchase Requisition, RFQ, Purchase Order, Goods Receipt, Purchase Return.
**Data Ownership**: Owns Purchase Requisition, PO, GRN, Purchase Return, Vendor Credit.
**Public Interfaces**:
- `PurchaseOrderService` (create, amend, confirm, cancel).
- `ReceivingService` (record GRN, perform quality checks).
**Interaction with Other Contexts**:
- Pulls Supplier master data from Master Data Context.
- Updates Inventory Context on receipt.
- Emits `PurchaseOrderClosed` for Accounting.
- Validates budget via Finance Context.

---

## 4. **Inventory & Warehouse Context**
**Purpose**: Track physical stock and location movements.
**Responsibilities**:
- Maintain stock levels, locations, and batches/serials.
- Process Stock Transfer, Adjustment, Cycle Count, Material Issue/Receipt.
- Provide real‑time availability for Sales and Production.
**Modules Included**: Stock Transfer, Stock Adjustment, Cycle Count, Material Issue/Receipt, Inventory Reconciliation.
**Data Ownership**: Owns Stock Ledger, Location, Bin, Batch, Serial information.
**Public Interfaces**:
- `InventoryService` (query on‑hand, reserve, allocate).
- `TransferService` (create and execute transfers).
**Interaction with Other Contexts**:
- Receives inbound goods from Procurement.
- Supplies inventory availability to Sales and Manufacturing.
- Emits inventory change events for Reporting.
- Shares master product data via Master Data Context.

---

## 5. **Manufacturing & Production Context**
**Purpose**: Plan and execute conversion of raw material into finished goods.
**Responsibilities**:
- Manage BOMs, Routings, Production Orders, Work Orders, Job Cards.
- Schedule capacity, issue material, record receipts, track labor/machine usage.
- Handle production order lifecycle and quality inspections.
**Modules Included**: BOM Management, Routing, Production Order, Work Order, Job Card, Quality Inspection Result, Production Schedule.
**Data Ownership**: Owns BOM versions, Production Orders, Work Orders, Job Cards, Inspection Results.
**Public Interfaces**:
- `ProductionPlanningService` (create/release orders, schedule).
- `MaterialAllocationService` (issue/receive material).
- `ShopFloorService` (manage work orders, capture labor).
**Interaction with Other Contexts**:
- Consumes inventory allocations from Inventory Context.
- Updates inventory on material issue/receipt.
- Publishes production completion events for Accounting (costing) and Asset Management (machine utilization).
- Uses master product data from Master Data Context.

---

## 6. **Quality Management Context**
**Purpose**: Ensure product and process quality throughout the lifecycle.
**Responsibilities**:
- Define inspection templates, capture inspection results, manage NCRs and corrective actions.
- Perform calibration management and test result recording.
**Modules Included**: Inspection Report, Non‑Conformance Report, Corrective Action Plan, Calibration Certificate, Test Result Sheet.
**Data Ownership**: Owns Inspection Records, NCRs, CAPs, Calibration data.
**Public Interfaces**:
- `InspectionService` (record results, trigger NCR).
- `CorrectiveActionService` (manage CAP lifecycle).
**Interaction with Other Contexts**:
- Consumes production data from Manufacturing.
- Updates status of affected work orders or purchase receipts.
- Emits quality events for Reporting and Maintenance.

---

## 7. **Human Resources & Payroll Context**
**Purpose**: Manage employee lifecycle, attendance, leave, and payroll.
**Responsibilities**:
- Store employee master data, bank accounts, transfers, promotions.
- Process attendance device logs, leave applications, expense claims.
- Run payroll calculations, statutory filings.
**Modules Included**: Employee Master, Transfer/Promotion, Attendance Record, Attendance Device Log, Leave Application, Payroll Run, Expense Claim, Statutory Return.
**Data Ownership**: Owns Employee records, Attendance logs, Payroll runs, Bank account details.
**Public Interfaces**:
- `EmployeeService` (hire, transfer, terminate).
- `AttendanceService` (record, validate device logs).
- `PayrollService` (calculate, generate payslips).
**Interaction with Other Contexts**:
- Provides cost center allocations to Accounting.
- Consumes leave balances for approval in HR workflows.
- Publishes payroll run events for Finance.
- Shares employee master data with Security for RBAC.

---

## 8. **Accounting & Finance Context**
**Purpose**: Record, reconcile, and report financial transactions.
**Responsibilities**:
- Manage journal entries, vouchers, invoices, tax returns, depreciation.
- Perform bank reconciliation, financial statement generation.
- Enforce financial controls and audit trails.
**Modules Included**: Journal Entry, Payment Voucher, Receipt Voucher, Tax Return, Financial Statement, Depreciation Run, Audit Trail Log.
**Data Ownership**: Owns General Ledger, Financial documents, Tax filings.
**Public Interfaces**:
- `LedgerService` (post, query entries).
- `TaxService` (calculate, file returns).
- `ReportingService` (generate financial statements).
**Interaction with Other Contexts**:
- Receives sales & purchase financial impacts from Sales and Procurement.
- Consumes payroll expense data from HR.
- Updates asset depreciation from Asset Management.
- Emits financial events for Reporting.

---

## 9. **Asset & Maintenance Management Context**
**Purpose**: Track fixed assets lifecycle and schedule maintenance.
**Responsibilities**:
- Manage asset acquisition, transfer, retirement, and depreciation.
- Create and execute maintenance work orders, preventive schedules, spare‑part issues.
**Modules Included**: Asset Acquisition Request, Asset Transfer, Asset Retirement, Asset Maintenance Work Order, Preventive Maintenance Schedule, Failure Report, Spare Part Issue.
**Data Ownership**: Owns Asset master, Maintenance work orders, contracts.
**Public Interfaces**:
- `AssetService` (register, transfer, retire assets).
- `MaintenanceService` (plan, execute work orders).
**Interaction with Other Contexts**:
- Consumes inventory for spare‑part issuance.
- Updates production downtime impact for Manufacturing.
- Provides depreciation data to Accounting.
- Shares maintenance contracts with Supplier data from Master Data.

---

## 10. **Reporting & Analytics Context**
**Purpose**: Provide ad‑hoc and scheduled insights across the ERP.
**Responsibilities**:
- Execute report requests, schedule recurring reports, define alert rules.
- Aggregate data from all bounded contexts for dashboards and KPI monitoring.
**Modules Included**: Report Request, Scheduled Report Definition, Alert/Notification Rule.
**Data Ownership**: Owns report definitions, alert configurations.
**Public Interfaces**:
- `ReportEngine` (run, schedule reports).
- `AlertEngine` (define, evaluate rules).
**Interaction with Other Contexts**:
- Subscribes to domain events from all contexts.
- Queries read‑only views provided by each context (via public APIs).
- Sends notifications to Notification Context (if separate) or directly to UI.

---

## 11. **Master Data & Multi‑Tenant Context**
**Purpose**: Centralised, tenant‑scoped master/reference data management.
**Responsibilities**:
- Store global masters (Product, Customer, Supplier, Bank, Currency, Tax Rate, BOM Version, Maintenance Contract, Device Type, etc.).
- Enforce tenant isolation and branch/plant ownership rules.
- Provide versioning and governance for shared master data.
**Modules Included**: Product Master, Customer Master, Supplier Master, Bank Master, Currency Master, Tax Master, BOM Version, Maintenance Contract, Attendance Device, Employee Bank Account.
**Data Ownership**: Owns all reference/master entities; each tenant has its own scoped records.
**Public Interfaces**:
- `MasterDataService` (CRUD for each master entity with tenant context).
- `VersioningService` (manage BOM versions, contract revisions).
**Interaction with Other Contexts**:
- Supplied as read‑only data to all functional bounded contexts.
- Receives updates from Administration UI and validates against business rules.
- Enforces cross‑tenant security via Security Context.

---

## 12. **Security & Access Control Context**
**Purpose**: Centralised authentication, authorization, and data‑classification enforcement.
**Responsibilities**:
- Classify sensitive data (PII, payroll, financial, contract).
- Manage role‑based access controls, tenant isolation, and encryption policies.
- Issue and validate JWT / SAML tokens for API calls.
**Modules Included**: Role Management, Permission Matrix, Data Classification, Encryption Keys Management.
**Data Ownership**: Owns users, roles, permissions, encryption keys.
**Public Interfaces**:
- `AuthService` (login, token issuance).
- `AuthzService` (policy evaluation for API calls).
**Interaction with Other Contexts**:
- All bounded contexts invoke `AuthzService` to verify access to their public APIs.
- Provides audit data to Audit Strategy.

---

*All contexts are designed to expose well‑defined, technology‑agnostic APIs (REST/GraphQL or messaging) and to communicate via asynchronous domain events where appropriate, following DDD tactical patterns.*
