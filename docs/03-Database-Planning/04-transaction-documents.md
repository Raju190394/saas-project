# 04-Transaction Documents

## Overview
This document catalogs every **transaction‑level document** that flows through the multi‑tenant SaaS Manufacturing ERP.  Transaction documents capture business events, drive financial impact, and trigger downstream processes.  For each document we describe:
- **Purpose** – what business event it records
- **Created By** – primary role/user that originates the document
- **Reviewed By** – role responsible for validation before approval
- **Approved By** – role that gives final sign‑off (often a manager or automated rule)
- **Updated By** – roles that may amend the document after creation
- **Status Lifecycle** – typical state diagram from draft to closed/archived
- **Related Modules** – ERP modules that read/write the document
- **Business Dependencies** – master data or other documents required
- **Business Outputs** – reports, journal entries, notifications, etc.

---

## 1. CRM (Customer Relationship Management)
| Document | Purpose | Created By | Reviewed By | Approved By | Updated By | Status Lifecycle | Related Modules | Business Dependencies | Business Outputs |
|---|---|---|---|---|---|---|---|---|---|
| **Lead** | Capture prospective customer information before qualification. | Sales Rep / Marketing Agent | Sales Manager | Sales Manager (auto‑approve if auto‑capture) | Sales Rep (edit) | Draft → Qualified / Disqualified → Converted to Opportunity → Closed | CRM, Sales | Lead Source Master, Campaign | Lead Funnel Report, Activity Log |
| **Opportunity** | Record qualified sales chance with expected revenue & probability. | Sales Rep | Sales Manager | Sales Manager / Director | Sales Rep (stage updates) | Draft → Qualification → Proposal → Won / Lost → Closed | CRM, Sales, Finance | Account Master, Product Master, Price List | Opportunity Pipeline, Forecasting Report |
| **Quote / Sales Quote** | Formal price proposal offered to a customer. | Sales Rep | Sales Manager | Sales Manager / Director | Sales Rep (price updates) | Draft → Sent → Accepted / Rejected → Expired | CRM, Sales, Inventory | Account, Product, Price List, Tax Rules | Quote Document, Revenue Forecast |
| **Contract** | Legal agreement governing recurring sales or services. | Sales Ops / Legal | Sales Ops | Legal / Finance | Sales Ops (renewal) | Draft → Active → Amended → Expired / Terminated | CRM, Sales, Finance | Account, Product, Pricing Terms | Contract Register, Revenue Recognition |
| **Activity / Interaction Log** | Log calls, emails, meetings with customers. | Sales Rep / Support Agent | N/A | N/A | Sales Rep / Support | Draft → Completed → Archived | CRM, Support | Account, Contact | Interaction History, Activity Dashboard |

---

## 2. Sales
| Document | Purpose | Created By | Reviewed By | Approved By | Updated By | Status Lifecycle | Related Modules | Business Dependencies | Business Outputs |
|---|---|---|---|---|---|---|---|---|---|
| **Sales Order** | Capture customer order for products/services. | Sales Rep / Sales Agent | Sales Manager | Sales Manager / Director | Sales Rep (order changes) | Draft → Confirmed → Partially Fulfilled → Fulfilled → Closed / Cancelled | Sales, Inventory, Finance, Shipping | Customer Account, Product, Pricing, Tax Rule, Warehouse | Order Confirmation, Picking List, Invoice Trigger |
| **Delivery Note / Goods Issue** | Document physical dispatch of goods to customer. | Warehouse Operator | Inventory Manager | Inventory Manager | Warehouse Operator (status) | Draft → Picked → Packed → Shipped → Delivered | Inventory, Sales, Shipping | Sales Order, Warehouse, Transport Provider | Shipping Manifest, Invoice Generation |
| **Sales Invoice** | Bill the customer for delivered goods/services. | Finance Clerk | Finance Manager | Finance Manager / CFO | Finance Clerk (corrections) | Draft → Approved → Sent → Paid → Closed | Finance, Sales, Accounting | Sales Order, Delivery Note, Tax Rule, Currency | Financial Ledger Entry, GST Return, AR Aging Report |
| **Credit Note** | Adjustments for returns, discounts, or errors in invoice. | Finance Clerk | Finance Manager | Finance Manager | Finance Clerk | Draft → Approved → Applied → Closed | Finance, Sales, Accounting | Original Invoice, Tax Rule | Reversed Ledger Entry, Updated AR Balance |
| **Sales Return Order** | Record customer‑initiated return of delivered goods. | Customer Service | Sales Manager | Sales Manager | Customer Service | Draft → Approved → Received → Refunded / Restocked | Sales, Inventory, Finance | Original Sales Order, Delivery Note | Return Report, Inventory Adjustment |
| **Proforma Invoice** | Preliminary invoice for customs or advance payment. | Sales Rep | Sales Manager | Sales Manager | Sales Rep | Draft → Issued → Converted to Invoice | Sales, Finance | Sales Order, Tax Rule | Proforma Document, Advance Payment Entry |

---

## 3. Purchase (Procurement)
| Document | Purpose | Created By | Reviewed By | Approved By | Updated By | Status Lifecycle | Related Modules | Business Dependencies | Business Outputs |
|---|---|---|---|---|---|---|---|---|---|
| **Purchase Requisition** | Internal request for procuring goods/services. | Department User | Department Head | Department Head | Requester (edit) | Draft → Submitted → Approved → Converted to PO | Purchase, Inventory, Finance | Item Master, Supplier Master, Budget | Requisition Report, Budget Consumption |
| **Request for Quotation (RFQ)** | Solicit price quotes from suppliers. | Procurement Officer | Procurement Manager | Procurement Manager | Procurement Officer | Draft → Sent → Received → Evaluated → Closed | Purchase, Supplier | Item, Supplier, Price List | RFQ Document, Supplier Comparison |
| **Purchase Order (PO)** | Formal order sent to a supplier. | Procurement Officer | Procurement Manager | Procurement Manager / Finance (for high value) | Procurement Officer (amend) | Draft → Issued → Confirmed → Partially Received → Received → Closed / Cancelled | Purchase, Inventory, Finance | Supplier, Item, Pricing, Tax Rule | PO Document, Goods Receipt Trigger |
| **Goods Receipt Note (GRN)** | Record receipt of goods from supplier into warehouse. | Warehouse Operator | Inventory Manager | Inventory Manager | Warehouse Operator | Draft → Inspected → Accepted → Rejected | Inventory, Purchase, Quality | PO, Supplier, Inspection Template | Stock Entry, Quality Inspection Record |
| **Purchase Invoice** | Bill from supplier for received goods/services. | Finance Clerk | Finance Manager | Finance Manager / CFO | Finance Clerk | Draft → Approved → Paid → Closed | Finance, Accounting, Purchase | PO, GRN, Tax Rule, Currency | AP Ledger Entry, GST Input Credit |
| **Vendor Credit Note** | Adjustments for supplier returns or price corrections. | Finance Clerk | Finance Manager | Finance Manager | Finance Clerk | Draft → Approved → Applied → Closed | Finance, Accounting | Original Invoice, Tax Rule | Reversed AP Entry |
| **Purchase Return Order** | Return of purchased goods back to supplier. | Procurement Officer | Procurement Manager | Procurement Manager | Procurement Officer | Draft → Approved → Dispatched → Received by Vendor | Purchase, Inventory | PO, GRN, Supplier | Return Report, Inventory Decrease |

---

## 4. Inventory & Warehouse
| Document | Purpose | Created By | Reviewed By | Approved By | Updated By | Status Lifecycle | Related Modules | Business Dependencies | Business Outputs |
|---|---|---|---|---|---|---|---|---|---|
| **Stock Transfer Order** | Move inventory between warehouses/locations. | Warehouse Operator | Inventory Manager | Inventory Manager | Warehouse Operator | Draft → Approved → In‑Transit → Received → Closed | Inventory, Production | Source & Destination Warehouse, Item, Batch/Serial | Transfer Report, Updated Stock Levels |
| **Stock Adjustment (Miscellaneous Entry)** | Manual correction of stock levels due to shrinkage, damage, or audit. | Inventory Clerk | Inventory Manager | Inventory Manager | Inventory Clerk | Draft → Approved → Applied → Closed | Inventory | Item, Warehouse, Reason Code | Adjustment Journal, Inventory Discrepancy Report |
| **Cycle Count Sheet** | Planned periodic physical count of inventory. | Inventory Planner | Inventory Manager | Inventory Manager | Inventory Clerk | Draft → Executed → Verified → Approved | Inventory | Item, Warehouse, Count Frequency | Cycle Count Report, Variance Analysis |
| **Inventory Reconciliation** | Reconcile system stock with physical count. | Finance/Inventory Analyst | Finance Manager | Finance Manager | Analyst | Draft → Reconciled → Approved | Finance, Inventory | Cycle Count, Stock Ledger | Reconciliation Journal, Audit Trail |
| **Material Issue** (for Production) | Issue raw material to a production order. | Production Planner | Production Manager | Production Manager | Planner | Draft → Issued → Consumed → Closed | Manufacturing, Inventory | Production Order, BOM, Warehouse | Issue Log, Cost Allocation |
| **Material Receipt** (for Production) | Record receipt of finished goods from production. | Production Scheduler | Production Manager | Production Manager | Scheduler | Draft → Received → Put‑away → Closed | Manufacturing, Inventory | Production Order, BOM, Warehouse | Receipt Log, Stock Increase |

---

## 5. Manufacturing & Production
| Document | Purpose | Created By | Reviewed By | Approved By | Updated By | Status Lifecycle | Related Modules | Business Dependencies | Business Outputs |
|---|---|---|---|---|---|---|---|---|---|
| **Production Order** | Authorize execution of a manufacturing process for a product. | Production Planner | Production Manager | Production Manager / Plant Manager | Planner | Draft → Released → In‑Process → Completed → Closed / Cancelled | Manufacturing, Inventory, Costing | BOM, Routing, Material Availability, WorkCenter | Production Schedule, Workload Graph |
| **Work Order (Shop Floor)** | Detailed instruction for a workstation or machine. | Scheduler / Production Engineer | Production Manager | Production Manager | Operator | Draft → Assigned → Started → Completed → Closed | Manufacturing, Maintenance | Production Order, WorkCenter, Operation | Labor & Machine Utilisation Report |
| **Job Card** | Record of labor, time, and material consumption on a work order. | Operator | Production Supervisor | Production Supervisor | Operator | Draft → In‑Progress → Completed → Closed | Manufacturing, HR, Costing | Work Order, Employee, SkillSet | Labor Cost Allocation, Production Tracking |
| **Bill of Materials (BOM) Revision)** *Transaction* | Change request to a BOM version (e.g., engineering change). | Engineer | Engineering Lead | Engineering Lead | Engineer | Draft → Reviewed → Approved → Released | Manufacturing, Engineering | Product, Item Master, Revision Control | Updated BOM, Impact Analysis Report |
| **Routing Change Request** | Update to operation sequence or timings. | Engineer | Production Manager | Production Manager | Engineer | Draft → Reviewed → Approved → Implemented | Manufacturing, Planning | Product, WorkCenter, Operation | Updated Routing, Lead‑Time Re‑calculation |
| **Production Schedule** | Master plan allocating resources across multiple production orders. | Planning Scheduler | Production Manager | Plant Manager | Scheduler | Draft → Published → Adjusted → Closed | Manufacturing, Inventory, HR | Production Orders, WorkCenter Capacity | Capacity Utilisation Dashboard |
| **Quality Inspection Result** | Record outcome of an inspection tied to a production batch. | Quality Inspector | Quality Manager | Quality Manager | Inspector | Draft → Approved → Closed | Quality, Manufacturing, Inventory | Inspection Template, Batch, Product | QC Report, Non‑Conformance Trigger |

---

## 6. Quality Management
| Document | Purpose | Created By | Reviewed By | Approved By | Updated By | Status Lifecycle | Related Modules | Business Dependencies | Business Outputs |
|---|---|---|---|---|---|---|---|---|---|
| **Inspection Report** (Incoming / Outgoing) | Capture findings of material inspection. | Quality Inspector | Quality Manager | Quality Manager | Inspector | Draft → Approved → Closed | Quality, Purchase, Inventory | Inspection Template, Supplier, Item, Batch | Inspection Certificate, NCR Trigger |
| **Non‑Conformance Report (NCR)** | Document deviation from quality standards. | Inspector / Production Operator | Quality Manager | Quality Manager | Inspector | Draft → Reviewed → Approved → Closed | Quality, Production, Maintenance | Inspection Report, Defect Code, Batch | NCR Register, CAP Initiation |
| **Corrective Action Plan (CAP)** | Define steps to resolve an NCR. | Quality Engineer | Quality Manager | Quality Manager | Engineer | Draft → Approved → Implemented → Verified → Closed | Quality, Maintenance, Production | NCR, WorkCenter, SkillSet | CAP Log, Follow‑up Report |
| **Calibration Certificate** | Record calibration of measurement equipment. | Metrology Technician | Calibration Lead | Calibration Lead | Technician | Draft → Approved → Validated → Expired | Quality, Maintenance | Equipment, Calibration Schedule | Calibration Register, Compliance Report |
| **Test Result Sheet** | Capture results of laboratory or field tests. | Test Engineer | Test Lead | Test Lead | Engineer | Draft → Approved → Archived | Quality, R&D, Production | Test Procedure, Sample, Standard | Test Report, Product Certification |

---

## 7. Human Resources (HRMS)
| Document | Purpose | Created By | Reviewed By | Approved By | Updated By | Status Lifecycle | Related Modules | Business Dependencies | Business Outputs |
|---|---|---|---|---|---|---|---|---|---|
| **Employee Master Record** (Transaction when hired) | Capture personal, contractual, and statutory info for a new hire. | HR Recruiter | HR Manager | HR Manager / Legal | HR Admin | Draft → Verified → Active → Updated → Terminated | HR, Payroll, Attendance, Leave | JobTitle, Department, Salary Structure, Tax IDs | Employee Directory, Statutory Reporting |
| **Employee Transfer / Promotion** | Record internal movement or promotion. | HR Officer | HR Manager | HR Manager | HR Officer | Draft → Approved → Effective → Closed | HR, Payroll, CostCenter | Existing Employee, New Department/JobTitle | Updated Org Chart, Salary Revision |
| **Leave Application** | Request time off (annual, sick, casual, etc.). | Employee | Reporting Manager | HR Manager | Employee | Draft → Submitted → Approved → Taken → Closed | HR, Payroll, Attendance | Leave Policy, Calendar | Leave Balance Update, Payroll Deduction |
| **Attendance Record** | Daily clock‑in/out and shift logs. | Employee (self‑service) / Biometric Device | Attendance Supervisor | Attendance Supervisor | Employee | Draft → Verified → Approved → Closed | HR, Payroll, Shift Management | Shift, WorkCenter, Holiday Calendar | Attendance Summary, Overtime Calculation |
| **Payroll Run** | Process salary, statutory deductions, and generate payslips. | Payroll Officer | Payroll Manager | CFO / Finance Director | Payroll Officer | Draft → Calculated → Approved → Disbursed → Closed | Payroll, Finance, HR, Tax | Employee Master, Attendance, Salary Structure, Tax Rate | Payroll Journal, Payslip PDFs, Statutory Returns |
| **Statutory Compliance Return** (e.g., PF, ESI) | Submit government‑mandated payroll contributions. | Payroll Officer | Compliance Officer | Compliance Officer / CFO | Payroll Officer | Draft → Validated → Filed → Acknowledged | Payroll, Finance, HR | Payroll Run, Employee Master | Filing Acknowledgement, Audit Trail |
| **Expense Claim** | Employee reimbursement for business expenses. | Employee | Finance Manager | Finance Manager | Employee | Draft → Approved → Reimbursed → Closed | Finance, HR | Expense Policy, CostCenter, Tax Rule | Expense Report, AP Entry |

---

## 8. Accounting & Finance
| Document | Purpose | Created By | Reviewed By | Approved By | Updated By | Status Lifecycle | Related Modules | Business Dependencies | Business Outputs |
|---|---|---|---|---|---|---|---|---|---|
| **Journal Entry** | Record any financial transaction not captured by other documents. | Accountant | Finance Manager | Finance Manager / CFO | Accountant | Draft → Reviewed → Approved → Posted → Closed | Finance, Accounting | Chart of Accounts, Tax Rule, Currency | GL Posting, Financial Statements |
| **Payment Voucher** | Authorise out‑going payment to supplier or employee. | Accounts Payable Clerk | Finance Manager | CFO | Clerk | Draft → Approved → Executed → Cleared → Closed | Finance, Banking, Purchase | Vendor Invoice, Bank Account, Tax Rule | Bank Transfer, AP Clearing |
| **Receipt Voucher** | Record receipt of cash/bank from customer or other source. | Accounts Receivable Clerk | Finance Manager | CFO | Clerk | Draft → Approved → Deposited → Cleared → Closed | Finance, Banking, Sales | Customer Invoice, Bank Account | Cash Receipt, AR Clearing |
| **Bank Reconciliation** | Match bank statement lines with system transactions. | Accountant | Finance Manager | CFO | Accountant | Draft → Matched → Adjusted → Closed | Finance, Banking | Payment/Receipt Vouchers, Journal Entries | Reconciliation Report, Exception List |
| **Tax Return (GST / VAT)** | File periodic tax filing with government. | Tax Officer | Tax Manager | Tax Manager / CFO | Officer | Draft → Validated → Filed → Acknowledged → Closed | Finance, Sales, Purchase | Taxable Sales, Taxable Purchases, Tax Rates | GST Return, Tax Liability Report |
| **Financial Statement (Balance Sheet, P&L)** *Generated* | Consolidated view of financial health for a period. | Finance Analyst | Finance Manager | CFO | Analyst | Draft → Reviewed → Approved → Published | Finance, Accounting, Management | Journal Entries, Closing Entries | Financial Reports, Dashboard |
| **Depreciation Run** | Compute periodic depreciation for fixed assets. | Asset Accountant | Finance Manager | CFO | Accountant | Draft → Calculated → Posted → Closed | Accounting, Assets | Asset Register, Depreciation Method | Depreciation Journal, Tax Schedule |
| **Audit Trail Log** *System* | Immutable record of changes to critical financial documents. | System (automated) | N/A | N/A | N/A | Immutable | Finance, Compliance | All financial documents | Audit Log Export, Regulatory Report |

---

## 9. Asset Management
| Document | Purpose | Created By | Reviewed By | Approved By | Updated By | Status Lifecycle | Related Modules | Business Dependencies | Business Outputs |
|---|---|---|---|---|---|---|---|---|---|
| **Asset Acquisition Request** | Initiate purchase or addition of a new fixed asset. | Asset Manager | Finance Manager | CFO | Asset Manager | Draft → Approved → Procured → Recorded → Active | Assets, Finance, Purchase | Asset Category, Supplier, Cost Center | Asset Register Entry, Capital Budget Update |
| **Asset Transfer** | Relocate an asset between locations or cost centers. | Asset Custodian | Asset Manager | Asset Manager | Custodian | Draft → Approved → Executed → Closed | Assets, Inventory, Finance | Source & Destination Location, Asset ID | Updated Asset Location, Transfer Log |
| **Asset Retirement / Disposal** | Remove asset from service and record disposal details. | Asset Manager | Finance Manager | CFO | Asset Manager | Draft → Approved → Disposed → Closed | Assets, Finance | Asset Register, Disposal Reason | Disposal Journal, Tax Gain/Loss Report |
| **Asset Maintenance Work Order** (see Maintenance) | Schedule/track service activity on an asset. | Maintenance Planner | Maintenance Manager | Maintenance Manager | Technician | Draft → Scheduled → In‑Progress → Completed → Closed | Maintenance, Assets, Finance | Asset ID, Maintenance Task, Spare Parts | Maintenance Cost Allocation, Updated Asset Condition |

---

## 10. Maintenance Management
| Document | Purpose | Created By | Reviewed By | Approved By | Updated By | Status Lifecycle | Related Modules | Business Dependencies | Business Outputs |
|---|---|---|---|---|---|---|---|---|---|
| **Maintenance Work Order** | Formal request to perform preventive or corrective maintenance. | Maintenance Planner | Maintenance Manager | Maintenance Manager | Technician | Draft → Planned → In‑Progress → Completed → Closed | Maintenance, Assets, Production | Asset, Failure Mode, Spare Part, SkillSet | Maintenance Log, Downtime Reduction Report |
| **Preventive Maintenance Schedule** (master, but changes are transaction) | Generate periodic work orders based on calendar or usage. | Maintenance Planner | Maintenance Manager | Maintenance Manager | Planner | Draft → Generated → Executed → Closed | Maintenance, Assets | Asset, Maintenance Task, Frequency | Scheduled Work Orders, KPI Dashboard |
| **Failure Report** | Capture unexpected breakdown details. | Operator | Maintenance Manager | Maintenance Manager | Operator | Draft → Reviewed → Approved → Closed | Maintenance, Production | Asset, Failure Mode, Shift | Root‑Cause Analysis, CAP Trigger |
| **Spare Part Issue** | Issue consumable part for a maintenance job. | Technician | Maintenance Supervisor | Maintenance Supervisor | Technician | Draft → Issued → Consumed → Closed | Maintenance, Inventory | Spare Part Item, Stock Level | Inventory Adjustment, Cost Tracking |

---

## 11. Reporting & Analytics (Transactional Triggers)
| Document | Purpose | Created By | Reviewed By | Approved By | Updated By | Status Lifecycle | Related Modules | Business Dependencies | Business Outputs |
|---|---|---|---|---|---|---|---|---|---|
| **Report Request** | User‑initiated generation of a custom report or dashboard. | Analyst / Business User | Data Owner | Data Owner | Analyst | Draft → Scheduled → Generated → Delivered → Closed | Reporting, All Modules | Required data sources, security roles | PDF/Excel/BI Dashboard |
| **Scheduled Report Definition** | Define recurring report runs (daily, weekly, monthly). | Reporting Admin | Reporting Manager | Reporting Manager | Admin | Draft → Active → Executed → Archived | Reporting, All Modules | Report Template, Recurrence, Recipients | Automated Email, Dashboard Refresh |
| **Alert / Notification Rule** | Business condition that triggers a real‑time notification (e.g., low stock, overdue invoice). | Business Analyst | Operations Manager | Operations Manager | Analyst | Draft → Active → Triggered → Resolved | Notification Engine, All Modules | Event source (document status change, KPI breach) | In‑App Alert, Email/SMS, Escalation Log |

---

## 12. Cross‑Module Transaction Summary
| Cross‑Module Document | Core Business Impact | Primary Owner | Key Modules Involved |
|---|---|---|---|
| **Sales Order → Delivery → Invoice → Payment** | End‑to‑end order‑to‑cash cycle. | Sales Operations | Sales, Inventory, Finance, Accounting |
| **Purchase Order → GRN → Purchase Invoice → Payment** | Procure‑to‑pay cycle. | Procurement | Purchase, Inventory, Finance, Accounting |
| **Production Order → Material Issue/Receipt → Costing → Inventory Update** | Manufacturing execution & cost capture. | Production Planning | Manufacturing, Inventory, Costing, Finance |
| **Asset Acquisition → Depreciation Run → Disposal** | Fixed asset lifecycle. | Asset Management | Assets, Finance, Accounting |
| **Leave Application → Payroll Deduction → Statutory Reporting** | HR to Finance integration. | HR Operations | HR, Payroll, Finance |
| **Maintenance Work Order → Asset Condition Update → Production Downtime Impact** | Asset reliability management. | Maintenance | Maintenance, Assets, Production, Finance |

---

**Note:**  All transaction documents follow a **status lifecycle** that moves from an editable **Draft** state, through one or more **Review/Approval** stages, to a **Posted/Closed** state where the record becomes immutable (or archived) for audit purposes.  System‑generated documents (e.g., journal entries, financial statements) are created automatically by the ERP engine when prerequisite business events are posted.

---

*Prepared for the multi‑tenant SaaS Manufacturing ERP.*
