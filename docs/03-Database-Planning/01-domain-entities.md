# 01-domain-entities.md

---

# Domain Entities – Multi‑Tenant SaaS Manufacturing ERP
*Prepared by the Chief Software Architect & DDD Specialist – June 2026*

The following table‑driven catalogue enumerates **all business‑level domain entities** required for the ERP.  For each entity we list:
- **Purpose** – what the entity represents in the ubiquitous language.
- **Why it exists** – the business problem it solves.
- **Category** – Master Data (MD), Transaction Data (TX), Reference Data (RD) or System Data (SD).
- **Modules that use it** – primary bounded‑contexts that read/write the entity.

---

## 1️⃣ Core Platform

| Entity | Purpose | Why It Exists | Category | Modules Using It |
|--------|---------|---------------|----------|-------------------|
| **Tenant** | Logical container for a customer organisation. | Provides strict multi‑tenant isolation, configuration, and billing scoping. | SD | All modules (primary foreign‑key). |
| **User** | Human or service identity that authenticates to the system. | Centralised authentication & authorisation across the suite. | SD | All modules (RBAC). |
| **Role** | Named collection of permissions. | Implements least‑privilege security model. | SD | Core, all functional modules. |
| **Permission** | Atomic right (e.g., `sales:order:create`). | Enables fine‑grained access control. | SD | Core, all functional modules. |
| **FeatureFlag** | Toggle that enables/disables a module or capability per tenant. | Supports subscription‑based licensing and phased roll‑outs. | SD | Core, Billing, every functional module. |
| **Locale** | Language, region, date‑format settings. | Drives localisation (UI, tax rules, number formats). | RD | UI layer, Reporting, Notification. |
| **AuditLog** | Immutable record of critical system actions. | Satisfies compliance, forensic, and troubleshooting needs. | SD | Core (write‑only), all modules (write). |
| **SystemConfiguration** | Tenant‑scoped global settings (e.g., default time‑zone, GST rates). | Central place for configuration that is not business master data. | SD | Core, Finance, Tax, Reporting. |
| **ApiClient** | Credential set for external applications (client‑id/secret). | Enables secure API integration for partners and ISVs. | SD | Integration Hub, Notification, Reporting. |

---

## 2️⃣ CRM

| Entity | Purpose | Why It Exists | Category | Modules Using It |
|--------|---------|---------------|----------|-------------------|
| **Lead** | Prospect that has shown interest but is not yet qualified. | Captures the first entry point of the sales pipeline; supports marketing‑to‑sales hand‑off. | MD | CRM, Sales (conversion). |
| **Contact** | Individual person linked to a Lead or Account. | Enables personal communication, task assignment, and relationship mapping. | MD | CRM, Sales, Marketing. |
| **Account** | Company or organisation (customer) that may have many contacts. | Provides a consolidated view of a business relationship; critical for B2B manufacturing sales. | MD | CRM, Sales, Finance (billing). |
| **Opportunity** | Qualified sales potential with estimated revenue & expected close date. | Drives forecasting, pipeline management and quota tracking. | MD | CRM, Sales, Reporting. |
| **Campaign** | Marketing effort (email blast, event, webinar) targeting leads/contacts. | Provides structured ROI measurement for acquisition activities. | MD | CRM, Notification. |
| **InteractionLog** | Record of any touch‑point (call, email, meeting). | Guarantees a full audit trail of communications for compliance and customer service. | TX | CRM, Sales. |

---

## 3️⃣ Sales

| Entity | Purpose | Why It Exists | Category | Modules Using It |
|--------|---------|---------------|----------|-------------------|
| **SalesOrder** | Commitment from a customer to purchase goods/services. | Core revenue‑generating transaction; drives downstream processes (inventory, production, accounting). | TX | Sales, Inventory, Production, Accounting, Reporting. |
| **SalesOrderLine** | Individual line item on a SalesOrder. | Captures product, quantity, price and discounts per item. | TX | Sales, Inventory, Production. |
| **Quotation** | Formal price proposal presented to a prospect. | Enables price negotiation before order conversion. | MD | Sales, CRM. |
| **PriceList** | Set of product prices, possibly tiered or time‑bound. | Supports dynamic pricing, regional variations and promotional pricing. | MD | Sales, Inventory, Reporting. |
| **DiscountPolicy** | Rules governing discounts (percentage, volume, promotion). | Centralises discount logic for consistency across orders. | RD | Sales, Accounting. |
| **PaymentTerm** | Agreement on payment schedule (e.g., Net 30). | Drives receivables ageing and cash‑flow forecasting. | RD | Sales, Accounting. |
| **Invoice** | Bill generated from a SalesOrder. | Legal request for payment; triggers accounting entries. | TX | Accounting, Reporting. |
| **CreditMemo** | Document that reduces amount owed by a customer. | Handles returns, adjustments and customer credits. | TX | Accounting, Sales. |

---

## 4️⃣ Purchase

| Entity | Purpose | Why It Exists | Category | Modules Using It |
|--------|---------|---------------|----------|-------------------|
| **PurchaseRequisition** | Internal request to acquire goods/services. | Formalises need before supplier engagement; feeds approval workflow. | TX | Purchase, Approval Workflow. |
| **PurchaseOrder** | Formal order sent to a supplier. | Guarantees commitment, triggers receipt, and accounts‑payable. | TX | Purchase, Inventory, Accounting. |
| **PurchaseOrderLine** | Line item on a PurchaseOrder. | Captures product, quantity, price and tax per supplier item. | TX | Purchase, Inventory. |
| **Supplier** | External organisation providing goods/services. | Centralises vendor data, performance metrics and contracts. | MD | Purchase, Accounting, Quality. |
| **SupplierContact** | Contact person at a supplier. | Enables direct communication for order fulfilment. | MD | Purchase. |
| **GoodsReceipt** | Confirmation of goods received against a PO. | Triggers inventory increase, quality checks and invoice matching. | TX | Inventory, Quality, Accounting. |
| **PurchaseAgreement** | Long‑term contract with a supplier (frame agreement). | Supports recurring purchases, negotiated terms and volume discounts. | MD | Purchase, Accounting. |
| **VendorRating** | Scoring of supplier performance (lead‑time, quality). | Drives supplier selection and strategic sourcing. | RD | Purchase, Quality. |

---

## 5️⃣ Inventory

| Entity | Purpose | Why It Exists | Category | Modules Using It |
|--------|---------|---------------|----------|-------------------|
| **Item** | Stock‑keeping unit (SKU) – physical or virtual product. | Core master data for all inventory movements. | MD | Inventory, Sales, Purchase, Production, Reporting. |
| **ItemCategory** | Hierarchical classification of items (raw, component, finished). | Enables grouping, reporting and valuation rules. | RD | Inventory, Production, Reporting. |
| **Warehouse** | Physical location where items are stored. | Supports multi‑site inventory management. | MD | Inventory, Production, Dispatch. |
| **Bin** | Sub‑location within a warehouse. | Enables fine‑grained pick‑and‑pack operations. | MD | Inventory, Dispatch. |
| **StockLevel** | Current quantity on hand per Item/Warehouse. | Provides real‑time view for replenishment & order fulfilment. | TX | Inventory, Production, Sales, Reporting. |
| **Batch** | Group of items with same production lot/expiry. | Critical for traceability (food, pharma, chemicals). | MD | Inventory, Quality, Production. |
| **SerialNumber** | Unique identifier for a single unit (e.g., equipment). | Supports warranty, service and asset tracking. | MD | Inventory, Maintenance, Sales. |
| **InventoryTransaction** | Any movement (receipt, issue, transfer, adjustment). | Auditable record of stock changes. | TX | Inventory, Production, Quality. |
| **ReorderRule** | Min/Max/EOQ settings per Item. | Automates replenishment planning. | RD | Inventory, Purchase. |
| **CycleCountPlan** | Scheduled physical count activity. | Maintains inventory accuracy and statutory compliance. | TX | Inventory, Audit. |

---

## 6️⃣ Manufacturing

| Entity | Purpose | Why It Exists | Category | Modules Using It |
|--------|---------|---------------|----------|-------------------|
| **BillOfMaterials (BOM)** | Hierarchical definition of components required to produce a Product. | Enables production planning, costing and material allocation. | MD | Production, Purchasing, Inventory, Costing. |
| **Product** | Finished good sold to customers (may also be an Item). | Distinguishes sellable output from raw components. | MD | Sales, Production, Inventory, Reporting. |
| **ProductionOrder** | Request to manufacture a quantity of a Product. | Drives shop‑floor execution and material consumption. | TX | Production, Inventory, Quality, Reporting. |
| **ProductionOrderLine** | Step or operation within a ProductionOrder. | Captures routing, work‑center, labour and time data. | TX | Production, Maintenance, HR (labour tracking). |
| **WorkCenter** | Physical location or machine group where operations are performed. | Enables capacity planning and scheduling. | MD | Production, Maintenance. |
| **Routing** | Sequence of operations required to build a Product. | Provides the manufacturing process definition. | MD | Production, WorkCenter, Quality. |
| **Operation** | Individual step in a Routing (e.g., machining, painting). | Allows tracking of labour, machine time and quality checks. | MD | Production, Maintenance. |
| **MaterialReservation** | Temporary allocation of inventory to a ProductionOrder. | Prevents overall‑stock‑out during execution. | TX | Production, Inventory. |
| **ProductionYield** | Record of actual vs. planned output for an order. | Supports OEE (Overall Equipment Effectiveness) analysis. | TX | Production, Quality, Reporting. |
| **CostSheet** | Calculated cost components for a Product (material, labour, overhead). | Provides accurate product costing for pricing and margin analysis. | TX | Production, Accounting, Reporting. |

---

## 7️⃣ Quality

| Entity | Purpose | Why It Exists | Category | Modules Using It |
|--------|---------|---------------|----------|-------------------|
| **QualityPlan** | Set of inspection criteria and test methods for a product or batch. | Ensures compliance with industry standards (ISO, FSSAI, etc.) and customer specifications. | MD | Quality, Production, Purchasing. |
| **Inspection** | Record of a single quality check (incoming, in‑process, final). | Captures defect data, passes/fails and corrective actions. | TX | Quality, Production, Purchasing. |
| **Defect** | Specific non‑conformance identified during inspection. | Enables root‑cause analysis and trend reporting. | TX | Quality, Maintenance, Production. |
| **NonConformanceReport (NCR)** | Formal report of a deviation from quality standards. | Drives corrective‑and‑preventive actions (CAPA). | TX | Quality, Maintenance, Management. |
| **CalibrationRecord** | Certificate that a measuring instrument is within tolerance. | Guarantees reliability of test results. | MD | Quality, Maintenance. |
| **TestCertificate** | Issued when a product passes final quality inspection. | Provides proof for customers and regulators. | TX | Quality, Sales, Reporting. |

---

## 8️⃣ HRMS (Human Resources Management System)

| Entity | Purpose | Why It Exists | Category | Modules Using It |
|--------|---------|---------------|----------|-------------------|
| **Employee** | Core master record for each staff member. | Centralises personal, employment and tax details required across payroll, attendance and benefits. | MD | HRMS, Attendance, Leave, Payroll, Maintenance (asset allocation). |
| **JobPosition** | Defined role within the organisation (e.g., `Production Engineer`). | Provides a structure for workforce planning, salary bands and reporting hierarchy. | MD | HRMS, Payroll, Attendance. |
| **Department** | Logical grouping of positions (e.g., `Manufacturing`, `Quality`). | Enables cost allocation, reporting and access control. | MD | HRMS, Payroll, Reporting. |
| **CompensationPlan** | Salary structure, allowances, bonuses for a JobPosition. | Drives payroll calculations and legal compliance (PF, ESIC). | MD | Payroll, HRMS. |
| **BenefitPolicy** | Definitions of statutory and voluntary benefits (PF, Gratuity, Health). | Standardises benefit calculation across employees. | RD | Payroll, HRMS. |

---

## 9️⃣ Attendance

| Entity | Purpose | Why It Exists | Category | Modules Using It |
|--------|---------|---------------|----------|-------------------|
| **AttendanceRecord** | Punch‑in / punch‑out timestamps for an Employee. | Provides the basis for working‑hour calculations, overtime and compliance with labour laws. | TX | Attendance, Payroll, HRMS. |
| **Shift** | Scheduled work period (e.g., `Morning Shift 08:00‑16:00`). | Enables shift‑based attendance rules and production planning. | MD | Attendance, Production, Payroll. |
| **Device** | Physical or virtual time‑clock (biometric, RFID, mobile app). | Associates raw clock‑in data with a source for audit. | MD | Attendance. |

---

## 🔟 Leave Management

| Entity | Purpose | Why It Exists | Category | Modules Using It |
|--------|---------|---------------|----------|-------------------|
| **LeaveType** | Definition of leave categories (Annual, Sick, Maternity, Unpaid). | Provides policy‑driven entitlement calculations and statutory compliance. | RD | Leave, HRMS, Payroll. |
| **LeaveRequest** | Employee‑initiated request for time off. | Captures approval workflow, dates and reason. | TX | Leave, HRMS, Approval Workflow. |
| **LeaveBalance** | Remaining entitlement per Employee and LeaveType. | Enables validation during request and accrual calculations. | TX | Leave, Payroll. |

---

## 1️⃣1️⃣ Payroll

| Entity | Purpose | Why It Exists | Category | Modules Using It |
|--------|---------|---------------|----------|-------------------|
| **PayrollRun** | Batch execution that calculates salaries for a pay‑period. | Consolidates earnings, deductions, taxes and generates payslips. | TX | Payroll, Accounting, HRMS. |
| **EarningComponent** | Individual earning line (basic, HRA, bonus). | Allows granular configuration of salary structure. | MD | Payroll, CompensationPlan. |
| **DeductionComponent** | Individual deduction line (PF, tax, loan). | Enables statutory and voluntary deductions per employee. | MD | Payroll, BenefitPolicy. |
| **Payslip** | Finalised statement of earnings & deductions for an employee. | Provides legal proof of remuneration and serves as input for accounting. | TX | Payroll, Accounting, Employee Self‑Service. |
| **StatutoryContribution** | Employer‑side contributions (PF, ESIC, gratuity). | Ensures compliance with Indian labour legislation. | TX | Payroll, Accounting. |

---

## 1️⃣2️⃣ Accounting

| Entity | Purpose | Why It Exists | Category | Modules Using It |
|--------|---------|---------------|----------|-------------------|
| **ChartOfAccounts** | Hierarchical list of ledger accounts (assets, liabilities, equity, revenue, expense). | Provides the backbone for financial reporting and compliance. | MD | Accounting, Reporting, Tax. |
| **JournalEntry** | Double‑entry record of a financial transaction. | Captures the accounting impact of sales, purchases, payroll, taxes etc. | TX | Accounting, Reporting, Audit. |
| **Ledger** | Aggregated view of debits/credits per account over a period. | Enables balance‑sheet and profit‑and‑loss generation. | TX | Accounting, Reporting. |
| **TaxRule** | Definition of tax rates, GST slabs, exemptions. | Drives automatic tax calculation on sales, purchases and payroll. | RD | Accounting, Sales, Purchase, Payroll. |
| **PeriodClose** | Process that seals a financial period (month/quarter). | Ensures no further postings are allowed, supporting auditability. | TX | Accounting, Reporting. |
| **AssetDepreciationSchedule** | Planned depreciation amounts per fiscal period for a fixed asset. | Automates asset value reduction and compliance with accounting standards. | TX | Accounting, Assets. |

---

## 1️⃣3️⃣ Assets (Fixed Asset Management)

| Entity | Purpose | Why It Exists | Category | Modules Using It |
|--------|---------|---------------|----------|-------------------|
| **Asset** | Physical or intangible resource owned by the tenant (machines, vehicles, software). | Enables tracking, depreciation, maintenance scheduling and insurance. | MD | Assets, Maintenance, Accounting, Insurance Integration. |
| **AssetCategory** | Classification of assets (Machinery, Furniture, IT). | Drives depreciation method selection and reporting. | RD | Assets, Accounting. |
| **AssetLocation** | Physical site where an asset resides (plant, office). | Supports asset tracking and allocation to cost‑centers. | MD | Assets, Maintenance, Inventory. |
| **DepreciationMethod** | Rule (Straight‑Line, Declining Balance) used to compute depreciation. | Provides flexibility to comply with Indian tax norms. | RD | Assets, Accounting. |
| **AssetAssignment** | Link between an Asset and an Employee or Department. | Enables cost allocation and responsibility tracking. | TX | Assets, HRMS, Maintenance. |

---

## 1️⃣4️⃣ Maintenance

| Entity | Purpose | Why It Exists | Category | Modules Using It |
|--------|---------|---------------|----------|-------------------|
| **MaintenanceWorkOrder** | Request to service, repair or inspect an Asset. | Formalises maintenance activities, tracks cost and downtime. | TX | Maintenance, Assets, Production (downtime), Quality. |
| **PreventiveSchedule** | Recurring plan (e.g., monthly lubrication) for an Asset. | Reduces breakdowns and extends asset life. | MD | Maintenance, Assets. |
| **FailureReport** | Record of an unexpected asset failure. | Drives root‑cause analysis and corrective actions. | TX | Maintenance, Quality, AssetManagement. |
| **SparePart** | Consumable component used in maintenance activities. | Enables inventory tracking of maintenance supplies. | MD | Maintenance, Inventory. |
| **MaintenanceTask** | Individual step within a WorkOrder (e.g., `Replace Belt`). | Provides granular execution and time‑tracking. | TX | Maintenance, WorkOrder. |

---

## 1️⃣5️⃣ Reporting

| Entity | Purpose | Why It Exists | Category | Modules Using It |
|--------|---------|---------------|----------|-------------------|
| **ReportDefinition** | Metadata that describes a report (data source, filters, layout). | Allows self‑service creation of operational, MIS and executive dashboards. | MD | Reporting, UI, User‑Customisation. |
| **KPI** | Named metric (e.g., `InventoryTurnover`, `OrderToCashDays`). | Provides real‑time insight for dashboards and alerts. | MD | Reporting, Notification, Dashboard. |
| **Dashboard** | Collection of visual widgets (charts, tables) for a user or role. | Enables personalised executive views. | MD | Reporting, UI. |
| **ScheduledReport** | Definition of a report that runs on a cron‑like schedule and is delivered via Notification. | Automates regular distribution of MIS and compliance reports. | TX | Reporting, Notification. |
| **DataView** | Pre‑aggregated analytical view (materialised) used by BI tools. | Improves query performance for heavy analytics. | MD | Reporting, Analytics Engine. |

---

## 1️⃣6️⃣ Notifications

| Entity | Purpose | Why It Exists | Category | Modules Using It |
|--------|---------|---------------|----------|-------------------|
| **NotificationTemplate** | Parameterised message skeleton for a channel (email, SMS, WhatsApp, in‑app). | Guarantees consistent branding and localisation. | MD | Notification, Workflow, Reporting. |
| **NotificationChannel** | Enum of possible delivery mechanisms (Email, SMS, WhatsApp, Push, In‑App). | Enables multi‑modal communication. | RD | Notification, all modules generating alerts. |
| **NotificationQueue** | Persistent queue of pending notifications awaiting delivery. | Provides reliability, retry and ordering guarantees. | TX | Notification Service, Scheduler. |
| **UserPreference** | Tenant‑level setting for a user’s preferred channels and frequencies. | Allows users to opt‑in/out of certain alerts. | MD | Notification, UI. |
| **Alert** | Real‑time trigger generated by rule engine (e.g., stock below safety level). | Drives immediate attention via Notification channels. | TX | Notification, Inventory, Production, Quality. |

---

### New Entities Added

#### Sales Return
| Entity | Purpose | Why It Exists | Category | Modules Using It |
|--------|---------|---------------|----------|-------------------|
| **SalesReturn** | Documented return of sold goods from a customer. | Handles refunds, inventory adjustments, and credit memos. | TX | Sales, Inventory, Accounting, Customer Service |

#### Purchase Return
| Entity | Purpose | Why It Exists | Category | Modules Using It |
|--------|---------|---------------|----------|-------------------|
| **PurchaseReturn** | Documented return of purchased goods to a supplier. | Manages supplier refunds, inventory decrements, and quality re‑inspection. | TX | Purchase, Inventory, Accounting, Quality |

#### Employee Bank Account
| Entity | Purpose | Why It Exists | Category | Modules Using It |
|--------|---------|---------------|----------|-------------------|
| **EmployeeBankAccount** | Stores employee banking details for payroll disbursement. | Enables direct deposit of salaries and compliance with statutory payment methods. | MD | Payroll, HRMS |

#### Attendance Device Log
| Entity | Purpose | Why It Exists | Category | Modules Using It |
|--------|---------|---------------|----------|-------------------|
| **AttendanceDeviceLog** | Raw log entries from time‑clock devices. | Provides audit trail for attendance data integrity and device troubleshooting. | MD | Attendance, Audit |

#### Maintenance Contract
| Entity | Purpose | Why It Exists | Category | Modules Using It |
|--------|---------|---------------|----------|-------------------|
| **MaintenanceContract** | Agreement for periodic maintenance services with a vendor. | Formalises service level agreements, scheduling, and cost tracking. | MD | Maintenance, Asset, Procurement |

#### BOM Version
| Entity | Purpose | Why It Exists | Category | Modules Using It |
|--------|---------|---------------|----------|-------------------|
| **BOMVersion** | Versioned record of a Bill of Materials. | Supports change management, version control, and impact analysis for product revisions. | MD | Manufacturing, Production Planning |

#### Work Order
| Entity | Purpose | Why It Exists | Category | Modules Using It |
|--------|---------|---------------|----------|-------------------|
| **WorkOrder** | Instruction set for executing a production or maintenance task. | Coordinates resources, tracks progress, and records labor/machine usage. | TX | Manufacturing, Maintenance |

## How to Use This Document
- Treat each table as the **source of truth** for the ubiquitous language across teams.  
- When extending the product (new industry pack, custom ISV module) reference the *Category* column to decide if a new entity belongs to **Master Data** (add to existing master) or **Transaction Data** (new process).  
- The **Modules Using It** column is the primary bounded‑context ownership; cross‑context access should be mediated through **Domain Services** or **Anti‑Corruption Layers**.  
- All entities are **tenant‑scoped**; the `tenant_id` is implicit in every record.  
- System‑level entities (e.g., `Tenant`, `User`, `FeatureFlag`) live in the **Core Platform** and are shared by every bounded‑context.

---

*Prepared by the Chief Software Architect & DDD Expert – June 2026*
