# 05-Reference-Data.md

## Reference Data Overview

Reference data (also called lookup or master data) consists of static or slowly‑changing values that are **used throughout the ERP** to drive dropdowns, validations, calculations, and business rules.  The data is generally **system‑defined** (hard‑coded defaults) but can be **configurable** per‑tenant where business flexibility is required.

---

### 1️⃣ Statuses
| Status Category | Example Values | Purpose | Where Used | System‑Defined / Configurable |
|-----------------|----------------|---------|------------|------------------------------|
| **Document Status** | Draft, Submitted, Approved, Rejected, Cancelled, Closed, Archived | Tracks the lifecycle of transaction documents. | All transaction documents (Sales Order, PO, Production Order, Invoice, Work Order, etc.) | System‑defined defaults; tenants can add custom statuses via workflow configuration. |
| **Task / Work Order Status** | Open, In‑Progress, On‑Hold, Completed, Closed | Indicates progress of operational tasks. | Maintenance Work Orders, Production Jobs, Project Tasks | System‑defined; configurable extensions allowed. |
| **Approval Status** | Pending, Under Review, Approved, Rejected | Reflects the approval process state. | Any document that requires multi‑level approval (Purchase Requisition, Expense Claim, Change Requests) | System‑defined; custom states can be introduced via approval workflow templates. |
| **Payment Status** | Unpaid, Partially Paid, Paid, Overdue, Refunded | Shows payment life‑cycle. | Sales Invoice, Purchase Invoice, Payroll Run | System‑defined; tenant can map to custom terms if needed. |
| **Asset Status** | Active, In‑Maintenance, Retired, Disposed | Describes asset lifecycle. | Asset Management, Maintenance | System‑defined; configurable through asset lifecycle settings. |

---

### 2️⃣ Enums & Lookup Values
| Enum / Lookup | Values (sample) | Purpose | Where Used | System‑Defined / Configurable |
|---------------|----------------|---------|------------|------------------------------|
| **Gender** | Male, Female, Other, Not‑Specified | Demographic data for employees and contacts. | HRMS, CRM Contacts | System‑defined; configurable to add custom categories. |
| **Marital Status** | Single, Married, Divorced, Widowed | HR statutory reporting. | HRMS | System‑defined; can be extended. |
| **Payment Terms** | Net 30, Net 45, Cash‑On‑Delivery, 2% 10 Net 30 | Determines invoice due dates. | Sales, Purchase, Finance | System‑defined defaults; tenants can create custom terms. |
| **Delivery Modes** | Standard, Express, FOB Origin, FOB Destination | Influences logistics and costing. | Sales, Logistics | System‑defined; configurable per tenant. |
| **Tax Regime** | GST, Service Tax, VAT (for future expansion) | Select applicable tax calculation logic. | Finance, Sales, Purchase | System‑defined (GST Indian); other regimes can be configured. |
| **Currency** | INR, USD, EUR, GBP, JPY | Monetary calculations, reporting. | All financial modules | System‑defined list of ISO‑4217 currencies; tenants can enable/disable. |
| **UOM (Unit of Measure)** | Pieces, Kilograms, Liters, Meters, Hours, Sets | Quantify items, labor, services. | Inventory, Sales, Purchase, Production, Payroll | System‑defined base units; tenants can add custom units and conversion factors. |
| **Language** | English, Hindi, Marathi, Tamil, Bengali, Telugu | UI localisation, document generation. | Core Platform, Reporting, Notification | System‑defined core languages; additional languages can be added via localisation pack. |
| **Time Zone** | Asia/Kolkata, Asia/Dubai, America/New_York, Europe/London | Timestamp handling for multi‑region tenants. | Core Platform, Scheduler, Reporting | System‑defined list from IANA; tenant selects applicable zone(s). |
| **Payment Method** | Bank Transfer, Credit Card, UPI, Cheque, Cash | Determines how payments are processed. | Finance, Sales, Purchase, Payroll | System‑defined; tenants can configure additional methods or providers. |
| **Approval Type** | Single‑Level, Multi‑Level, Sequential, Parallel, Auto‑Approve | Drives the approval workflow engine. | Purchase Requisition, Expense Claim, Change Requests | System‑defined; configurable workflow templates per tenant. |
| **Priority Level** | Low, Medium, High, Critical | Prioritises tasks, tickets, work orders. | Maintenance, Customer Support, Production Scheduling | System‑defined defaults; tenants can customise ranking values. |

---

### 3️⃣ Country Data
| Data Element | Example Values | Purpose | Where Used | System‑Defined / Configurable |
|--------------|----------------|---------|------------|------------------------------|
| **Country Code** | IN, US, GB, AU, CN | Standard ISO‑3166‑1 alpha‑2 codes for address validation, tax rules, shipping. | CRM (Accounts), Shipping, Tax, Reporting | System‑defined list of all countries; tenant can disable unused countries. |
| **State / Province** | Karnataka, Maharashtra, Delhi, Tamil Nadu (for India) | Sub‑national jurisdiction for tax (GST) and shipping zones. | Address records, Tax calculation, Warehouse location | System‑defined for each supported country; editable for custom regions. |
| **City** | Bengaluru, Mumbai, Chennai, Hyderabad | Fine‑grained address component. | Addresses, Logistics | System‑defined as free‑text; can be linked to standard city list for auto‑complete. |
| **Currency per Country** | IN → INR, US → USD, GB → GBP | Auto‑assign default currency for new customers. | CRM, Finance, Billing | System‑defined mapping; can be overridden per customer. |
| **Time Zone per Country** | India → Asia/Kolkata | Default time‑zone for users/companies. | Core Platform, Scheduler | System‑defined mapping; tenant may set custom default. |

---

### 4️⃣ Tax Types & Tax Rules
| Tax Type | Description | Purpose | Where Used | System‑Defined / Configurable |
|----------|-------------|---------|------------|------------------------------|
| **GST (Goods & Services Tax)** | Indian multi‑rate tax (CGST, SGST, IGST) with state‑wise rates. | Calculate tax on sales/purchases, generate GST filings. | Sales, Purchase, Finance, Reporting | System‑defined core tax type; rates configurable per state & product HSN code. |
| **Cess** | Additional tax for specific goods (e.g., education cess). | Apply extra statutory charge. | Sales, Purchase | System‑defined; rates configurable. |
| **Service Tax** | Legacy tax (if required for legacy customers). | Support legacy contracts. | Sales, Purchase | System‑defined but optional; can be disabled. |
| **VAT** | Value‑Added Tax (for future international expansion). | Provide generic VAT handling. | Sales, Purchase | System‑defined placeholder; configurable when needed. |
| **Excise Duty** | Tax on manufactured goods (specific to some industries). | Industry‑specific compliance. | Manufacturing, Sales | System‑defined; rates configurable per product. |

---

### 5️⃣ Units (UOM) – Expanded Detail
| Unit | Base / Derived | Conversion Factor (to base) | Where Used | System‑Defined / Configurable |
|------|---------------|----------------------------|------------|------------------------------|
| **Piece (pcs)** | Base unit for countable items | 1 | Inventory, Sales, Purchase | System‑defined base unit. |
| **Kilogram (kg)** | Base for weight | 1 | Raw material, Finished goods, Purchase | System‑defined base unit. |
| **Gram (g)** | Derived | 0.001 kg | Materials | Configurable conversion. |
| **Liter (L)** | Base for volume | 1 | Liquids | System‑defined. |
| **Milliliter (mL)** | Derived | 0.001 L | Liquids | Configurable. |
| **Meter (m)** | Base for length | 1 | Raw material (rods, cables) | System‑defined. |
| **Centimeter (cm)** | Derived | 0.01 m | Materials | Configurable. |
| **Hour (h)** | Base for time‑based services | 1 | Labor, Machine runtime | System‑defined. |
| **Minute (min)** | Derived | 1/60 h | Labor | Configurable. |
| **Set** | Abstract grouping | N/A | Kits, Bundles | Configurable (no conversion). |

---

### 6️⃣ Languages & Time Zones
| Element | Values | Purpose | Where Used | System‑Defined / Configurable |
|---------|--------|---------|------------|------------------------------|
| **Language** | en (English), hi (Hindi), mr (Marathi), ta (Tamil), bn (Bengali), te (Telugu) | UI localisation, document templates, notifications. | Core Platform, Reporting, Email templates | System‑defined core set; additional language packs can be added. |
| **Time Zone** | Asia/Kolkata, Asia/Dubai, Europe/London, America/New_York | Correct timestamp handling for users, scheduled jobs, audit logs. | Core Platform, Scheduler, Reporting | System‑defined list from IANA; tenant selects applicable zones. |

---

### 7️⃣ Payment Methods
| Method | Description | Purpose | Where Used | System‑Defined / Configurable |
|--------|-------------|---------|------------|------------------------------|
| **Bank Transfer (NEFT/RTGS/IMPS)** | Direct electronic transfer between bank accounts. | Primary settlement for B2B transactions. | Sales Invoicing, Purchase Payments, Payroll Disbursement | System‑defined; bank details configurable per tenant. |
| **UPI (Unified Payments Interface)** | Real‑time mobile payment system in India. | Fast, low‑cost consumer payments. | Sales Invoicing, Customer Self‑service portal | System‑defined; UPI IDs configurable per customer. |
| **Credit Card** | Visa/MasterCard/Amex processing. | Accepted for smaller B2C sales. | Sales Invoicing, E‑commerce checkout | System‑defined; payment gateway integration configurable. |
| **Cheque** | Physical paper cheque. | Traditional B2B payment. | Purchase Payments, Supplier Settlement | System‑defined; check number tracking is configurable. |
| **Cash** | Manual cash receipt or payout. | Small transactions, field sales. | Sales, Expense Claims | System‑defined; cash handling policies configurable. |
| **Digital Wallet** | Paytm, PhonePe, Google Pay. | Mobile consumer payments. | Sales portal | System‑defined; wallet provider configuration required. |

---

### 8️⃣ Approval Types
| Approval Type | Description | Purpose | Where Used | System‑Defined / Configurable |
|---------------|-------------|---------|------------|------------------------------|
| **Single‑Level** | One approver validates the document. | Simple approvals. | Expense Claim, Purchase Requisition (low value) | System‑defined; approver can be configured per document type. |
| **Multi‑Level Sequential** | Approvers act in a pre‑defined order. | Hierarchical control. | High‑value Purchase Orders, Capital Expenditure Requests | System‑defined; sequence configurable per tenant. |
| **Parallel Approval** | Multiple approvers can act independently; all must approve. | Cross‑functional sign‑off. | Change Requests affecting multiple departments, Vendor On‑boarding | System‑defined; number of parallel approvers configurable. |
| **Auto‑Approve** | System automatically approves based on rules (e.g., amount < threshold). | Reduce manual effort. | Low‑value expense, small purchase orders | System‑defined rule engine; thresholds configurable per tenant. |
| **Conditional Approval** | Approval path changes based on document attributes (category, amount, risk). | Dynamic routing. | Any transaction where policy varies. | System‑defined workflow engine; conditions fully configurable. |

---

### 9️⃣ Priority Levels
| Priority | Description | Purpose | Where Used | System‑Defined / Configurable |
|----------|-------------|---------|------------|------------------------------|
| **Low** | No immediate impact; can be scheduled. | Queuing of routine tasks. | Maintenance Work Orders, Support Tickets | System‑defined; weighting can be customized. |
| **Medium** | Normal business impact; needs timely handling. | Standard SLA enforcement. | Production Jobs, Purchase Requisitions | System‑defined; configurable response times. |
| **High** | Important; may affect operations if delayed. | Escalation triggers. | Critical Production Orders, Stock‑out alerts, High‑value PO | System‑defined; escalation matrix configurable. |
| **Critical** | Must be resolved immediately; may halt production. | Emergency response. | Equipment breakdown, Security incidents, Compliance breaches | System‑defined; emergency procedures configurable. |

---

## How to Use This Reference Data
1. **Default Values** – The system ships with the listed values ready‑to‑use.
2. **Tenant Customisation** – Administrators can enable/disable, rename, or add new entries through the *Reference Data Management* UI.  Changes are versioned for audit.
3. **Internationalisation** – Language and time‑zone settings ensure the same core data works for multi‑region tenants.
4. **Validation** – All modules pull the relevant reference list at runtime, guaranteeing consistent validation and reporting.

---

*Prepared by the Enterprise ERP Architecture team – June 2026.*
