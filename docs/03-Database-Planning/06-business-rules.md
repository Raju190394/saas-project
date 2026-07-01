# 06‑Business‑Rules.md

## Introduction
This document enumerates the **core business rules** that govern the operation of the multi‑tenant SaaS Manufacturing ERP.  The rules are expressed in plain language and focus on **business logic**, not technical validation code.  For each rule we provide:
- **Rule Description** – what the rule states.
- **Why it Exists** – business rationale.
- **Business Impact** – effect on processes, compliance, finance, or operations.
- **Exception Cases** – documented situations where the rule may be overridden or altered.
- **Related Modules** – ERP bounded contexts that are directly affected.

---

## 1️⃣ Core Platform
| # | Rule Description | Why it Exists | Business Impact | Exception Cases | Related Modules |
|---|------------------|--------------|----------------|----------------|-----------------|
| C‑1 | **Tenant Isolation** – Data for each tenant must be stored in a logically separate schema or partition and never be visible to other tenants. | Ensure multi‑tenant security and compliance with data‑privacy regulations. | Guarantees data confidentiality, simplifies audit, prevents cross‑tenant leakage. | System‑admin may perform a **global data migration** with explicit encryption keys; requires elevated privileges and audit logging. | Core Platform, Security, Reporting |
| C‑2 | **Subscription Enforcement** – All functional access is limited by the tenant’s subscribed plan (e.g., modules enabled, user count, API limits). | Align revenue with usage, prevent over‑consumption of resources. | Controls licensing revenue, avoids performance degradation, triggers upsell opportunities. | **Trial extension**: admin can temporarily lift limits for a defined period. | Core Platform, Billing, Module Architecture |
| C‑3 | **Audit Log Immutability** – Every critical transaction must generate an immutable audit entry that cannot be edited or deleted. | Regulatory compliance (e.g., GST, SOX) and forensic capability. | Provides traceability for all financial and operational actions; supports audit. | **System purge** after statutory retention period (e.g., 7 years) is allowed with archive‑only access. | All modules, Security |

---

## 2️⃣ CRM (Customer Relationship Management)
| # | Rule Description | Why it Exists | Business Impact | Exception Cases | Related Modules |
|---|------------------|--------------|----------------|----------------|-----------------|
| CRM‑1 | **Unique Customer Code** – Every Customer Account must have a globally unique code within the tenant. | Prevent duplicate records and ensure unambiguous referencing in downstream documents. | Improves data quality, avoids invoice mis‑routing, supports analytics. | **Mergers**: duplicate accounts can be merged, preserving a single code. | CRM, Sales, Finance |
| CRM‑2 | **Lead Qualification Threshold** – A Lead is automatically promoted to Opportunity only when its *Score* ≥ 70 % and at least one *Interest* flag is set. | Standardise lead conversion criteria and improve pipeline accuracy. | Reduces false opportunities, improves forecasting. | **Strategic Account**: sales director may override threshold for key accounts. | CRM, Sales |
| CRM‑3 | **Contact‑Account Relationship** – A Contact must be linked to exactly one active Account; one Contact cannot belong to multiple active Accounts simultaneously. | Maintain clear ownership and communication channels. | Guarantees accurate call‑scripts, marketing attribution, compliance with data‑privacy. | **Agency Relationships**: a contact can be marked as “Shared” with multiple accounts via a separate *SharedContact* entity (exception). | CRM, Marketing, Support |

---

## 3️⃣ Sales
| # | Rule Description | Why it Exists | Business Impact | Exception Cases | Related Modules |
|---|------------------|--------------|----------------|----------------|-----------------|
| S‑1 | **Credit Limit Enforcement** – Sales Orders whose total credit exposure exceeds the Customer’s approved credit limit must be placed on *Hold* and require Manager approval. | Mitigate bad‑debt risk. | Prevents revenue loss, protects cash flow, ensures compliance with credit policy. | **Strategic Deal**: CFO can override hold for a high‑margin deal with documented justification. | Sales, Finance, Credit Management |
| S‑2 | **Order‑to‑Cash Sequence** – A Sales Order cannot be invoiced before the corresponding Delivery Note is posted. | Ensure revenue is recognised only after goods/services are delivered (accounting standards). | Maintains accurate revenue timing, avoids premature tax liability. | **Digital Service**: for instantly deliverable services, the Delivery step is auto‑generated, allowing immediate invoicing. | Sales, Inventory, Accounting |
| S‑3 | **Price List Validity** – The Price List applied to a Sales Order must be *effective* on the Order Date; otherwise the system rejects the order. | Prevents pricing errors and ensures correct discounts are applied. | Guarantees compliance with contractually agreed pricing, protects margins. | **Back‑dated Order**: admin can enable *Force Price* with audit log for historical orders. | Sales, Pricing, Finance |
| S‑4 | **Taxability Based on HSN Code** – GST tax calculation must use the HSN/SAC code of the product; if missing, the order is blocked. | Legal requirement for Indian GST filing. | Avoids filing errors, fines, and rework. | **Custom Service**: for services without HSN, a default *SAC* can be assigned by Finance. | Sales, Tax, Accounting |

---

## 4️⃣ Purchase (Procurement)
| # | Rule Description | Why it Exists | Business Impact | Exception Cases | Related Modules |
|---|------------------|--------------|----------------|----------------|-----------------|
| P‑1 | **Budget Validation** – A Purchase Requisition must reference a Cost Center with sufficient remaining budget; otherwise it is rejected. | Enforce fiscal discipline and prevent overspend. | Keeps departmental spending within approved limits, aids variance analysis. | **Emergency Procurement**: Procurement Head can bypass budget with a documented *Emergency* flag. | Purchase, Finance, Cost Management |
| P‑2 | **Two‑Way Matching** – A Purchase Invoice can be posted only when both the PO and the corresponding GRN exist and match quantity/price within a 2 % tolerance. | Ensure goods received match what was ordered and billed. | Reduces over‑payment risk, improves supplier trust. | **Partial Delivery**: tolerance can be increased for long‑lead‑time items with prior agreement. | Purchase, Inventory, Accounting |
| P‑3 | **Supplier Compliance** – Suppliers flagged as *Non‑Compliant* (e.g., pending audit) cannot receive new POs until compliance status is cleared. | Maintain quality and regulatory standards. | Prevents procurement from using risky vendors, reduces defect rates. | **Critical Component**: exception allowed with senior management sign‑off and risk mitigation plan. | Purchase, Quality, Compliance |
| P‑4 | **Lead‑Time Buffer** – Expected delivery date on PO must be **Order Date + Supplier Lead Time + 5 days buffer**. | Account for variability and avoid stock‑outs. | Improves production scheduling reliability. | **Expedited Order**: buffer can be reduced to 1 day with *Expedite* flag and additional cost approval. | Purchase, Production Planning, Inventory |

---

## 5️⃣ Inventory & Warehouse
| # | Rule Description | Why it Exists | Business Impact | Exception Cases | Related Modules |
|---|------------------|--------------|----------------|----------------|-----------------|
| I‑1 | **FIFO Issue for Perishables** – When issuing inventory for items with an *Expiry Date*, the system must select the batch with the **earliest expiry** (First‑In‑First‑Out). | Minimise waste, comply with food‑safety regulations. | Reduces spoilage costs, ensures product freshness. | **Lot‑Specific Order**: customer may request a later batch; system permits with *Lot Override* flag and audit. | Inventory, Production, Quality |
| I‑2 | **Minimum Stock Threshold** – If on‑hand quantity drops below the *Reorder Point* for any stocked item, an *Automatic Purchase Requisition* is generated. | Prevent stock‑outs and maintain service level. | Continuous availability, lower emergency procurement cost. | **Zero‑Stock Policy**: certain items (e.g., custom‑made) are exempt; no auto‑reorder is created. | Inventory, Purchase, Production Planning |
| I‑3 | **Location Capacity Enforcement** – A Warehouse Bin cannot receive more units than its defined *Maximum Capacity*. | Avoid physical overflow and safety hazards. | Ensures accurate storage planning, reduces labor for reshuffling. | **Overflow Exception**: temporary overload allowed for a *Receiving Surge* period; flagged for later audit. | Inventory, Logistics |
| I‑4 | **Serial Number Uniqueness** – Serial numbers must be unique across the tenant and immutable after assignment. | Traceability for warranty, recall, compliance. | Enables accurate after‑sales service, regulatory reporting. | **Legacy Assets**: duplicate serials can be merged under a *Legacy Mapping* table with justification. | Inventory, Maintenance, Sales, Quality |

---

## 6️⃣ Manufacturing & Production
| # | Rule Description | Why it Exists | Business Impact | Exception Cases | Related Modules |
|---|------------------|--------------|----------------|----------------|-----------------|
| M‑1 | **BOM Version Lock** – Once a Production Order is released, the associated BOM version cannot be altered; any change creates a new BOM revision. | Preserve production consistency and auditability. | Guarantees that material consumption matches the approved recipe. | **Engineering Change Order (ECO)**: if an urgent change is required, a *BOM Override* can be applied with engineering sign‑off. | Manufacturing, Engineering, Costing |
| M‑2 | **Work Center Capacity Constraint** – Total scheduled minutes on a Work Center in a shift cannot exceed its *Available Capacity* (hours × efficiency). | Prevent over‑booking and downtime. | Improves on‑time delivery, reduces bottlenecks. | **Overtime Shift**: capacity can be extended with manager approval and overtime cost calculation. | Manufacturing, Scheduling, HR (Shift) |
| M‑3 | **Quality Hold on Failure** – If an In‑Process Inspection records a *Failed* result, the Production Order is automatically placed on *Quality Hold* until a CAP is approved. | Ensure non‑conforming products are not further processed. | Reduces rework cost, protects product quality. | **Minor Defect**: for low‑severity defects, manager may allow *Continue with Rework* flag. | Manufacturing, Quality, Production Control |
| M‑4 | **Material Allocation Rule** – Raw material must be *reserved* for a Production Order before production can start; reservation fails if insufficient stock. | Prevents mid‑run stock‑outs. | Improves production reliability, reduces idle time. | **Just‑In‑Time Production**: for JIT items, reservation is optional and material is pulled in real time. | Manufacturing, Inventory, Planning |

---

## 7️⃣ Quality Management
| # | Rule Description | Why it Exists | Business Impact | Exception Cases | Related Modules |
|---|------------------|--------------|----------------|----------------|-----------------|
| Q‑1 | **Zero Defect Acceptance** – For regulated products (e.g., medical devices), any *Critical* defect results in automatic *Reject* of the batch. | Meet statutory quality standards. | Guarantees compliance, avoids costly recalls. | **Waiver**: regulatory authority may grant a *Defect Waiver* for a one‑off batch, logged with justification. | Quality, Manufacturing, Compliance |
| Q‑2 | **Calibration Validity** – Measurement equipment must have a *valid* calibration certificate (not expired) before any inspection can be recorded. | Ensure measurement accuracy. | Prevents invalid test results, maintains certification. | **Urgent Inspection**: if no calibrated device is available, a * provisional* inspection can be performed, flagged for later re‑inspection. | Quality, Maintenance |
| Q‑3 | **Supplier Quality Score** – Suppliers whose *Quality Score* falls below 70 % for three consecutive months are automatically *Black‑Listed* for new PO generation. | Drive supplier performance improvement. | Reduces incoming defects, enforces supplier accountability. | **Strategic Supplier**: can be reinstated after a *Corrective Action Plan* is approved by Procurement Head. | Purchase, Quality, Supplier Management |

---

## 8️⃣ Human Resources (HRMS) & Payroll
| # | Rule Description | Why it Exists | Business Impact | Exception Cases | Related Modules |
|---|------------------|--------------|----------------|----------------|-----------------|
| HR‑1 | **Maximum Working Hours** – An employee’s total logged hours per week cannot exceed **48 hours** unless an *Overtime* request is approved. | Compliance with Indian labour law (Factories Act). | Prevents legal penalties, controls labour cost. | **Seasonal Spike**: overtime may be pre‑approved for a defined period with additional compensation. | HR, Attendance, Payroll |
| HR‑2 | **Leave Balance Check** – Leave applications are rejected if the employee’s *available balance* for the requested leave type is insufficient. | Enforce leave policies and accurate accrual. | Maintains fairness, avoids negative balances. | **Unpaid Leave**: employee may request *Unpaid* leave, which bypasses balance check but is recorded separately. | HR, Payroll, Attendance |
| HR‑3 | **Statutory Deductions Auto‑Apply** – PF, ESI, and Professional Tax deductions are automatically calculated based on employee salary slabs and enrolment status. | Legal compliance and accurate payroll processing. | Guarantees timely statutory filings, avoids penalties. | **Exempt Employees**: senior executives may be exempt per company policy; system must allow exclusion flag. | Payroll, Finance, HR |
| HR‑4 | **Salary Revision Effective Date** – Any change to an employee’s salary structure becomes effective **first day of next payroll cycle**; retroactive changes are disallowed unless flagged as *Back‑dated* with CFO approval. | Simplify payroll processing and maintain audit trail. | Prevents mid‑cycle payroll errors, ensures clear period‑based accounting. | **Promotion Mid‑Cycle**: CFO can approve retroactive increase for critical promotions. | Payroll, HR, Finance |

---

## 9️⃣ Accounting & Finance
| # | Rule Description | Why it Exists | Business Impact | Exception Cases | Related Modules |
|---|------------------|--------------|----------------|----------------|-----------------|
| F‑1 | **GST Input Credit Eligibility** – Input tax credit can be claimed only if the supplier’s GSTIN is valid and the invoice contains a correct *HSN*/**SAC** code. | Legal requirement for Indian GST returns. | Accurate tax filing, maximises credit recovery. | **Invalid GSTIN**: a manual *Credit Adjustment* can be made with tax officer sign‑off. | Finance, Purchase, Sales |
| F‑2 | **Revenue Recognition Rule** – Revenue from a Sales Order is recognised **only after** the Delivery Note is posted and the invoice is generated (or at the point of service for instant‑delivery). | Align with IFRS 15 / Indian Accounting Standards. | Correct P&L representation, avoids premature revenue. | **Long‑Term Contracts**: revenue may be recognized over time based on milestones (configurable). | Sales, Inventory, Accounting |
| F‑3 | **Segregation of Duties (SoD)** – No single user may have the ability to *Create*, *Approve*, and *Post* a journal entry above the **₹1,00,000** threshold. | Prevent fraud and ensure internal controls. | Reduces risk of unauthorized financial manipulation. | **Emergency Posting**: CFO can temporarily grant *Override* with audit log. | Accounting, Finance, Security |
| F‑4 | **Expense Policy Enforcement** – Expense claims exceeding the *Maximum Allowable Amount* for a category (e.g., travel per day) are auto‑rejected. | Control travel and entertainment spend. | Keeps costs within policy, simplifies audit. | **Senior Management**: can submit *Exception* request with justification, reviewed by Finance Manager. | HR, Finance, Payroll |

---

## 🔟 Asset Management & Maintenance
| # | Rule Description | Why it Exists | Business Impact | Exception Cases | Related Modules |
|---|------------------|--------------|----------------|----------------|-----------------|
| A‑1 | **Depreciation Method Consistency** – An asset must retain its original depreciation method for its entire useful life; changes require *Asset Re‑valuation* approval. | Maintain consistent asset accounting and tax treatment. | Prevents manipulation of expense timing, ensures compliance. | **Policy Change**: CFO can approve a method change after a re‑valuation study. | Asset, Accounting, Finance |
| A‑2 | **Critical Asset Maintenance Frequency** – Assets classified as *Critical* must have a *Preventive Maintenance* schedule of at most **30 days**. | Reduce unexpected downtime for mission‑critical equipment. | Improves uptime, lowers corrective maintenance cost. | **Low‑Utilisation**: frequency can be extended with risk assessment approval. | Maintenance, Production, Finance |
| A‑3 | **Asset Disposal Approval** – Disposal of an asset with a book value > ₹50,000 requires dual approval from Finance Controller and Operations Director. | Ensure proper valuation and prevent asset loss. | Guarantees appropriate gain/loss recognition, asset traceability. | **Scrap Below Threshold**: assets below ₹50,000 can be disposed with a single approval. | Asset, Accounting, Operations |

---

## 1️⃣1️⃣ Reporting & Analytics
| # | Rule Description | Why it Exists | Business Impact | Exception Cases | Related Modules |
|---|------------------|--------------|----------------|----------------|-----------------|
| R‑1 | **Data Retention Policy** – Transactional data must be retained for **7 years** for financial and tax purposes; after this period it is archived and read‑only. | Legal compliance with Indian tax law and audit requirements. | Guarantees availability for audits, reduces storage cost for active data. | **Legal Hold**: data may be retained longer if litigation is pending; flagged by Legal team. | All modules, Reporting |
| R‑2 | **KPI Calculation Consistency** – All KPI calculations must use the **same fiscal period definitions** across modules (e.g., fiscal year starts on 1 April). | Ensure comparability of reports. | Prevents mis‑aligned performance metrics, aids decision‑making. | **Custom Fiscal Calendar**: subsidiaries can define alternative calendars with CFO approval. | Finance, Sales, Production, HR |
| R‑3 | **Report Access Control** – Access to financial reports is restricted to users with the *Finance Viewer* role; other roles can request *ad‑hoc* extracts via a controlled *Data Export* process. | Protect sensitive financial information. | Reduces data leakage risk, complies with data‑privacy policies. | **Audit Team**: temporary read‑only access granted via *Audit* role with expiration date. | Reporting, Security |

---

## 12️⃣ Cross‑Module Rules
| # | Rule Description | Why it Exists | Business Impact | Exception Cases | Related Modules |
|---|------------------|--------------|----------------|----------------|-----------------|
| X‑1 | **Master Data Change Propagation** – Any change to a Master (e.g., Product code, Customer address) must trigger **synchronisation jobs** to update all dependent transaction documents within **24 hours**. | Maintain data consistency across the ERP. | Prevents mismatched records, ensures downstream processes use latest data. | **Critical Change Freeze**: during month‑end close, master changes are blocked unless emergency. | All modules |
| X‑2 | **Currency Conversion Consistency** – All foreign‑currency transactions on a given day must use the **same exchange rate** fetched from the authorised source at **09:00 IST**. | Avoids profit‑margin distortion and compliance issues. | Guarantees uniform financial reporting, simplifies audit. | **Rate Spike**: if rate deviation > 5 %, finance can lock a custom rate for high‑value transactions. | Finance, Sales, Purchase, Reporting |
| X‑3 | **Multi‑Currency Rounding Rule** – Monetary amounts must be rounded to the **nearest paisa** for INR and to **two decimal places** for other currencies, using *half‑up* rounding. | Ensure legal tender compliance and accounting precision. | Prevents cumulative rounding errors, aligns with statutory standards. | **Cash Transactions**: can be rounded to nearest rupee for simplicity, flagged as *Cash Round‑Off*. | Finance, Sales, Purchase |

---

## How to Use This Catalog
1. **Reference** each rule when designing UI validation, workflow configuration, or custom extensions.  
2. **Map** rules to the *RACI* matrix of your organisation to assign owners and approvers.  
3. **Document Exceptions** in the system’s *Audit Log* whenever a rule is overridden.  
4. **Periodically Review** rules during quarterly governance meetings to ensure they still align with business objectives and regulatory changes.

---

*Prepared by the Senior ERP Functional Consulting team – June 2026.*
