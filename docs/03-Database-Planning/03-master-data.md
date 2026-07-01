# 03-master-data.md

---

# Master‑Data Catalogue – Multi‑Tenant Manufacturing ERP
*Prepared by the ERP Functional Consultant – June 2026*

The tables below enumerate **every master‑data entity** required for the ERP.  For each master we capture:
- **Purpose** – what business concept it represents.
- **Used By** – functional modules that read it.
- **Managed By** – role or team responsible for its lifecycle.
- **Business Rules** – key validation, uniqueness, or governance constraints.
- **Scope** – where the master lives (global, company‑specific, branch‑specific, plant‑specific).

> **Note** – All masters are *tenant‑scoped*; the `tenant_id` is implicit on every record.  When we speak of *Company‑specific* we mean the tenant’s primary legal entity. *Branch* or *Plant* refers to a subsidiary location defined within the tenant.

---

## 1️⃣ Organization Masters
| Master | Purpose | Used By | Managed By | Business Rules | Scope |
|--------|---------|---------|------------|----------------|-------|
| **Company** | Legal entity that subscribes to the SaaS platform. | Core, Billing, HR, Accounting, Reporting | Tenant Admin (Owner) | Must have unique GSTIN, PAN; status = Active/Inactive; cannot be deleted while dependent data exists. | Global (one per tenant) |
| **Branch** | Physical/business location of a company (e.g., regional office). | HR, Payroll, Accounting, Inventory, Production | Branch Manager / HR Admin | Unique `code` per tenant; must belong to a `Company`; address mandatory. | Branch‑specific |
| **Plant** | Manufacturing site (factory floor). | Production, Inventory, Maintenance, Quality | Plant Manager / Production Lead | Unique `plant_code`; linked to a `Branch`; capacity attributes defined; cannot be de‑activated if active work orders exist. | Plant‑specific |
| **Department** | Logical grouping of employees and cost‑centers (e.g., Production, Sales). | HR, Payroll, Accounting, Reporting | HR Admin / Finance Admin | Unique name per tenant; hierarchy allowed (parent‑child); mandatory cost‑center mapping. | Company‑specific |
| **CostCenter** | Accounting dimension for expense allocation. | Accounting, Payroll, Reporting | Finance Admin | Must be linked to a `Department`; budget limits optional; cannot be removed if postings exist. | Company‑specific |
| **Currency** | Accepted monetary unit (e.g., INR, USD). | Finance, Sales, Purchase, Reporting | Finance Admin | Single currency per tenant is typical, but multi‑currency allowed with exchange‑rate tables. | Global (tenant‑wide) |
| **TaxRegime** | GST/Tax configuration (rates, exemptions). | Sales, Purchase, Accounting | Finance Admin | Must contain valid GST slab percentages; effective dates for change‑over. | Company‑specific |
| **BusinessUnit** | High‑level grouping for multi‑division enterprises (e.g., Automotive, Textile). | Reporting, Accounting, HR | Enterprise Admin | Unique per tenant; can own separate `CostCenter` hierarchies. | Company‑specific |

---

## 2️⃣ HR Masters
| Master | Purpose | Used By | Managed By | Business Rules | Scope |
|--------|---------|---------|------------|----------------|-------|
| **Employee** | Core record for every staff member (personal, employment, statutory). | HR, Payroll, Attendance, Leave, Maintenance (asset allocation) | HR Admin / Recruiter | Unique employee‑code; mandatory PAN/Aadhar; employment dates cannot overlap; status = Active/Terminated. | Company‑specific |
| **JobPosition** | Definition of a role (title, grade, hierarchy). | HR, Payroll, Attendance, Reporting | HR Admin | Unique position code; linked to a `Department`; salary‑grade range enforced. | Company‑specific |
| **CompensationPlan** | Salary structure (basic, allowances, bonuses). | Payroll, HR | HR Admin / Finance | One plan per `JobPosition`; effective date range; cannot be deleted while payroll runs exist. | Company‑specific |
| **BenefitPolicy** | Statutory and voluntary benefits (PF, Gratuity, Health). | Payroll, HR | HR Admin / Finance | Must comply with Indian labour statutes; eligibility rules (full‑time vs part‑time). | Company‑specific |
| **EmployeeDocument** | Scanned copies of contracts, IDs, certifications. | HR, Compliance | HR Admin | Document type enum; expiration dates for licences; access controlled via permission. | Company‑specific |
| **WorkShift** | Scheduled work period (e.g., 1st Shift 6‑2). | Attendance, Payroll, Production | HR Admin / Production | Shift start/end times; must not overlap for same employee; max 12 h per shift per labor law. | Plant‑specific |
| **PayrollCalendar** | Pay‑period schedule (monthly, bi‑weekly). | Payroll, Accounting | Finance Admin | Period start/end dates; cutoff dates for timesheets. | Company‑specific |

---

## 3️⃣ CRM Masters
| Master | Purpose | Used By | Managed By | Business Rules | Scope |
|--------|---------|---------|------------|----------------|-------|
| **Account** | Business customer (company or organisation). | CRM, Sales, Accounting, Reporting | Sales Admin / Account Manager | Unique `account_code`; mandatory GSTIN for Indian customers; address required; cannot duplicate tax IDs. | Company‑specific |
| **Contact** | Individual person linked to an `Account`. | CRM, Sales, Marketing | Sales Admin / Account Manager | Email must be unique per tenant; phone format validation; primary contact flag. | Company‑specific |
| **LeadSource** | Origin of a lead (Trade Show, Referral, Web). | CRM, Marketing | Marketing Admin | Fixed list; can be extended but not deleted if used. | Global (tenant‑wide) |
| **IndustryClassification** | NAICS / SIC code for an `Account`. | CRM, Reporting | Sales Admin | Must be selected from approved list; used for segmentation. | Global (tenant‑wide) |
| **Territory** | Geographic sales region (e.g., North India). | CRM, Sales, Reporting | Sales Ops | Hierarchical; each `Account` assigned to a territory; cannot exceed defined region boundaries. | Company‑specific |
| **Campaign** | Marketing effort with target audience. | CRM, Notification | Marketing Admin | Start/End dates; status enum; cannot overlap for same name. | Company‑specific |
| **OpportunityStage** | Stages of an opportunity (Qualified, Proposal, Negotiation, Won, Lost). | CRM, Sales | Sales Ops | Ordered list; stage transition rules (e.g., cannot move from Lost back to Won). | Global (tenant‑wide) |

---

## 4️⃣ Sales Masters
| Master | Purpose | Used By | Managed By | Business Rules | Scope |
|--------|---------|---------|------------|----------------|-------|
| **PriceList** | Collection of product prices (may be regional or customer‑group specific). | Sales, Inventory, Reporting | Sales Admin / Pricing Manager | Effective dates; priority ordering; cannot have overlapping active periods for same customer group. | Company‑specific |
| **DiscountPolicy** | Rules governing discounts (percentage, volume, promotional). | Sales, Accounting | Pricing Manager | Mutually exclusive with other discount types; thresholds must be numeric; cannot reduce price below cost. | Company‑specific |
| **PaymentTerm** | Credit terms (Net 30, Immediate) and penalties. | Sales, Accounting | Finance Admin | Must include due‑days integer; late‑fee percentage; default term per tenant. | Global (tenant‑wide) |
| **SalesRegion** | Logical sales territory (may map to `Territory`). | Sales, Reporting | Sales Ops | Unique code; can be hierarchical; linked to sales teams. | Company‑specific |
| **SalesTeam** | Group of sales reps with assigned region/target. | Sales, CRM | Sales Manager | Team members must belong to same tenant; target amounts validated against historical data. | Company‑specific |
| **CommissionPlan** | Calculation rules for sales commissions. | Sales, Payroll | Finance / Sales Ops | Percentage or tiered; linked to `SalesTeam` or `JobPosition`; cannot exceed regulatory caps. | Company‑specific |
| **TaxCategory** (Sales) | GST classification per product/service (HSN code). | Sales, Accounting | Finance Admin | Must conform to Indian GST schedule; one‑to‑one mapping with `Item`. | Global (tenant‑wide) |

---

## 5️⃣ Purchase Masters
| Master | Purpose | Used By | Managed By | Business Rules | Scope |
|--------|---------|---------|------------|----------------|-------|
| **Supplier** | External vendor providing goods or services. | Purchase, Quality, Accounting | Procurement Admin | Unique `supplier_code`; GSTIN mandatory; bank details validated; cannot be deleted with pending PO. | Company‑specific |
| **SupplierContact** | Point of contact at a supplier. | Purchase, Quality | Procurement Admin | Email unique per supplier; phone format validation. | Company‑specific |
| **PurchaseCategory** | Classification of spend (Raw Material, Services, CAPEX). | Purchase, Accounting | Finance Admin | Hierarchical; used for budgeting and reporting. | Global (tenant‑wide) |
| **PaymentTerm** (Purchase) | Credit conditions offered by supplier. | Purchase, Accounting | Finance Admin | Must include discount days (e.g., 2% 10 days). | Global (tenant‑wide) |
| **ApprovalMatrix** | Workflow rules for PO approval based on amount and department. | Purchase, Workflow | Procurement Lead | Thresholds numeric; escalations defined; cannot have circular dependencies. | Company‑specific |
| **TaxCategory** (Purchase) | GST rate applicable to purchased goods (based on HSN). | Purchase, Accounting | Finance Admin | Must match supplier’s tax registration; validated against GST schedule. | Global (tenant‑wide) |

---

## 6️⃣ Inventory Masters
| Master | Purpose | Used By | Managed By | Business Rules | Scope |
|--------|---------|---------|------------|----------------|-------|
| **Item** | Master record for every SKU (raw, component, finished). | Inventory, Sales, Purchase, Production, Quality, Reporting | Inventory Manager / Product Owner | Unique `item_code`; must have unit of measure; mandatory HSN for GST; cannot be deleted if stock exists. | Company‑specific |
| **ItemCategory** | Hierarchical grouping of items (e.g., Raw Material → Plastic). | Inventory, Production, Reporting | Inventory Manager | Parent‑child relationship; at least one leaf category for transaction use. | Global (tenant‑wide) |
| **UOM (Unit of Measure)** | Definitions of measurement units (kg, pcs). | Inventory, Sales, Purchase | Inventory Manager | Conversion factors defined for multi‑UOM items; base UOM required. | Global (tenant‑wide) |
| **Warehouse** | Physical storage location (regional hub). | Inventory, Production, Dispatch | Logistics Admin | Unique `warehouse_code`; address mandatory; cannot be de‑activated while stock present. | Branch‑specific |
| **Bin** | Sub‑location inside a warehouse. | Inventory, Dispatch | Logistics Admin | Bin code unique within warehouse; hierarchical if needed (rack → shelf). | Warehouse‑specific |
| **ReorderRule** | Min/Max/EOQ parameters for automatic purchase proposals. | Inventory, Purchase | Inventory Planner | Must reference a valid `Item`; safety stock cannot exceed max stock. | Company‑specific |
| **BatchPolicy** | Rules for lot creation (expiry, traceability). | Inventory, Quality, Production | Quality Manager | Mandatory for regulated items (Food, Pharma); expiry date required. | Company‑specific |
| **SerialNumberPolicy** | Rules for serialised items (warranty, lifecycle). | Inventory, Maintenance, Sales | Product Owner | Must be unique globally; warranty period defined. | Company‑specific |

---

## 7️⃣ Manufacturing Masters
| Master | Purpose | Used By | Managed By | Business Rules | Scope |
|--------|---------|---------|------------|----------------|-------|
| **Product** | Finished good offered to customers (may also be an `Item`). | Sales, Production, Reporting | Product Manager | Must map to a `BOM`; HSN mandatory; cannot be de‑activated with open work orders. | Company‑specific |
| **BillOfMaterials (BOM)** | Definition of component hierarchy for a product. | Production, Purchase, Inventory | Production Engineer | Versioned – new BOM version on change; cannot contain circular references; all components must be active `Item`s. | Company‑specific |
| **WorkCenter** | Machine or group of machines where operations are performed. | Production, Maintenance, Scheduling | Production Manager | Capacity (units per hour) defined; unique `wc_code`; maintenance window schedule required. | Plant‑specific |
| **Routing** | Sequenced list of operations required to build a product. | Production, Quality | Production Engineer | Must reference existing `WorkCenter`s; lead‑time per operation validated; cannot be circular. | Plant‑specific |
| **Operation** | Atomic step within a routing (e.g., Cutting, Painting). | Production, Maintenance | Production Engineer | Standard time defined; required skill level (linked to HR `JobPosition`). | Plant‑specific |
| **Machine** | Physical asset used in a workcenter. | Production, Maintenance | Maintenance Manager | Linked to `Asset`; must have unique serial; downtime schedule maintained. | Plant‑specific |
| **ProductionShift** | Shift pattern for manufacturing (e.g., 3‑shift 24 h). | Production, HR, Attendance | Production Scheduler | Shift length must respect labor law; start/end times immutable for a given date range. | Plant‑specific |
| **ProductionLine** | Logical grouping of workcenters forming a line. | Production, Maintenance | Production Manager | Assigned to a `Plant`; capacity defined. | Plant‑specific |

---

## 8️⃣ Quality Masters
| Master | Purpose | Used By | Managed By | Business Rules | Scope |
|--------|---------|---------|------------|----------------|-------|
| **QualityPlan** | Set of inspection criteria for a product or batch. | Quality, Production, Purchase | Quality Manager | Must reference `Item` or `Batch`; frequency (per lot, per shift) defined. | Company‑specific |
| **InspectionType** | Category of inspection (Incoming, In‑Process, Final). | Quality, Production, Purchase | Quality Manager | Unique code; mandatory for each `Inspection`. | Global (tenant‑wide) |
| **DefectCode** | Standardised list of non‑conformance reasons. | Quality, Maintenance | Quality Manager | Hierarchical; must map to root‑cause categories for reporting. | Global (tenant‑wide) |
| **NonConformanceCategory** | Types of NCR (Safety, Compliance, Process). | Quality, Maintenance | Quality Manager | Used in escalation workflows; severity levels defined. | Global (tenant‑wide) |
| **CalibrationStandard** | Reference standards for measurement equipment. | Quality, Maintenance | Calibration Lab Lead | Validity period required; must be linked to a `Device`. | Global (tenant‑wide) |
| **TestCertificateTemplate** | Layout/template for certificates issued after successful inspection. | Quality, Sales | Quality Manager | Must include issuer, date, HSN, and QR code for verification. | Global (tenant‑wide) |

---

## 9️⃣ Finance (Accounting) Masters
| Master | Purpose | Used By | Managed By | Business Rules | Scope |
|--------|---------|---------|------------|----------------|-------|
| **ChartOfAccounts** | Hierarchical ledger structure (assets, liabilities, equity, revenue, expense). | Accounting, Reporting, Tax | Finance Admin | Must balance (total debits = total credits); code hierarchy must follow numeric convention. | Company‑specific |
| **AccountCategory** | Grouping of ledger accounts for reporting (e.g., Current Assets). | Reporting, Accounting | Finance Admin | Must map to SAP‑like categories for statutory reporting. | Global (tenant‑wide) |
| **TaxRule** | GST slabs, exemptions, and tax‑jurisdiction mapping. | Sales, Purchase, Accounting | Finance Admin | Effective date range; cannot overlap for same HSN. | Company‑specific |
| **BankAccount** | Tenant’s bank account details for payments/receipts. | Accounting, Payroll, Payments | Finance Admin | IFSC code validation; must be active for transactions. | Company‑specific |
| **FiscalYear** | Definition of the financial reporting period (start‑end dates). | Accounting, Reporting | Finance Admin | Only one active fiscal year at a time; closed years are read‑only. | Company‑specific |
| **JournalTemplate** | Pre‑defined journal entries for recurring transactions (e.g., rent). | Accounting | Finance Admin | Must balance; approved workflow before posting. | Company‑specific |
| **CurrencyRate** | Exchange rates for multi‑currency transactions. | Accounting, Reporting, Purchasing | Finance Admin | Daily validity; source reference required. | Global (tenant‑wide) |

---

## 🔟 Asset Masters
| Master | Purpose | Used By | Managed By | Business Rules | Scope |
|--------|---------|---------|------------|----------------|-------|
| **Asset** | Physical or intangible asset owned by the tenant (machines, vehicles, software). | Accounting, Maintenance, HR, Reporting | Asset Manager | Unique `asset_tag`; depreciation method mandatory; cannot be deleted with open work orders. | Company‑specific |
| **AssetCategory** | Classification for depreciation (Machinery, Furniture, IT). | Accounting, Maintenance | Asset Manager | Determines default depreciation method; hierarchical. | Global (tenant‑wide) |
| **DepreciationMethod** | Calculation rule (Straight‑Line, WDV). | Accounting, Asset | Finance Admin | Must comply with Indian tax rules; lifespan range validated. | Global (tenant‑wide) |
| **AssetLocation** | Physical site where an asset resides (plant, office). | Maintenance, Inventory, HR | Facility Manager | Linked to a `Plant` or `Warehouse`; cannot exceed capacity constraints. | Plant‑specific |
| **AssetAssignment** | Allocation of an asset to an employee or department. | HR, Maintenance | HR Admin / Asset Manager | One‑to‑one relationship; start and end dates required; cannot assign if asset under maintenance. | Company‑specific |

---

## 1️⃣1️⃣ Maintenance Masters
| Master | Purpose | Used By | Managed By | Business Rules | Scope |
|--------|---------|---------|------------|----------------|-------|
| **MaintenanceWorkOrder** | Request to service or repair an asset. | Maintenance, Production, Accounting | Maintenance Supervisor | Must reference an active `Asset`; priority levels defined; SLA times enforced. | Plant‑specific |
| **PreventiveSchedule** | Recurring maintenance plan (e.g., monthly lubrication). | Maintenance, Production | Maintenance Planner | Frequency (days/months) defined; auto‑generation of work orders enabled. | Plant‑specific |
| **SparePart** | Consumable component used in maintenance activities. | Maintenance, Inventory | Maintenance Store Keeper | Stocked in inventory; must have re‑order rule. | Company‑specific |
| **FailureMode** | Catalog of possible asset failure types (mechanical, electrical). | Maintenance, Quality | Maintenance Engineer | Linked to `AssetCategory`; severity rating required. | Global (tenant‑wide) |
| **MaintenanceTaskTemplate** | Standardised list of tasks for a work order type. | Maintenance | Maintenance Planner | Must include estimated labor hours; cannot be empty. | Global (tenant‑wide) |

---

## 1️⃣2️⃣ Global Masters (Shared Across All Tenants)
| Master | Purpose | Used By | Managed By | Business Rules | Scope |
|--------|---------|---------|------------|----------------|-------|
| **UOM (Unit of Measure)** | Standard measurement units (kg, pcs, litre). | Inventory, Sales, Purchase, Production | System Admin (global) | Conversion factors must be numeric; base unit defined per measurement family. | Global (system‑wide) |
| **Currency** | ISO‑coded currencies (INR, USD). | Finance, Sales, Purchase, Reporting | System Admin | Exchange‑rate source required; ISO 4217 compliance. | Global (system‑wide) |
| **Country** | List of countries with ISO codes (for address validation). | All modules (address fields) | System Admin | Must include GST‑state mapping for India. | Global (system‑wide) |
| **TaxAuthority** | Government tax bodies (GST Council, State Tax Office). | Accounting, Reporting | System Admin | Identifier used for e‑way‑bill generation; jurisdiction mapping. | Global (system‑wide) |
| **HSNCode** | Harmonized System of Nomenclature codes for GST. | Sales, Purchase, Accounting, Reporting | Finance Admin (tenant‑wide) | Must be 4‑8 digit; mapped to default tax rate. | Global (tenant‑wide) |
| **NotificationChannel** | Enum of delivery mechanisms (Email, SMS, WhatsApp, Push, In‑App). | Notification, all functional modules | System Admin | Channel availability may depend on tenant subscription tier. | Global (system‑wide) |
| **DocumentTemplate** | Generic document layout (Invoice, PO, Delivery Note). | Accounting, Purchase, Sales, Reporting | System Admin (global) | Must contain merge fields; versioned. | Global (system‑wide) |

---

## 📌 How to Apply This Catalogue
1. **On‑board a new tenant** – provision the *Company* master, then cascade creation of default *Branch*, *Plant*, *Currency*, *TaxRegime*, and *FiscalYear*.
2. **Maintain data integrity** – enforce the business‑rules listed (uniqueness, mandatory fields, lifecycle constraints) via validation services in the application layer.
3. **Scope awareness** – when configuring UI screens, expose only the masters that belong to the tenant’s chosen scope (e.g., a plant‑manager should only see plant‑specific masters).
4. **Governance** – changes to *global* masters (UOM, Currency) require system‑admin privilege and may trigger tenant‑wide notifications.  Changes to *company‑specific* masters should be audited and optionally require approval workflow for high‑impact items (e.g., Chart of Accounts).

---

*Prepared by the ERP Functional Consultant – June 2026*
