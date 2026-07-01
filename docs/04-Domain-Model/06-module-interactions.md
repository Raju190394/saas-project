# 06 – Module Interactions

---

## Overview
The ERP is composed of twelve logical modules (bounded contexts).  The table below captures **every meaningful interaction** between them.  For each interaction we record:
- **Trigger** – the event or action that initiates the exchange.
- **Data exchanged** – the payload (business entities, value objects, or documents) that is transferred.
- **Ownership** – which module owns the primary source of truth for the data.
- **Direction** – which way the data flows (source → target).
- **Business reason** – why the interaction is required for the end‑to‑end process.

---

## 1. Customer Relationship Management (CRM) ↔ Other Modules
| Target Module | Trigger | Data Exchanged | Owner | Direction | Business Reason |
|---------------|---------|----------------|-------|-----------|-----------------|
| **Sales Order Management** | Customer created / updated, Segment changed | Customer master (ID, name, address, segment), Contact list | CRM (master data) | CRM → Sales | Sales needs up‑to‑date customer identity, billing address and segment for pricing and credit rules. |
| **Procurement (Purchase)** | Supplier onboarding may reference existing Customer (partner) for joint ventures | Partner/customer reference (shared partner ID) | CRM (partner data) | CRM → Procurement | Enables joint procurement contracts and visibility of partner relationships. |
| **Reporting & Analytics** | Funnel metrics updated (LeadQualified, OpportunityClosed) | Event summaries, counts, conversion rates | CRM (analytics events) | CRM → Reporting | Provides KPI dashboards for sales effectiveness and marketing ROI. |
| **Security & Access Control** | New user (customer portal) created, role assignment based on customer segment | User identity, role mapping, tenant ID | CRM (identity) | CRM → Security | Ensures customers can access their portal with appropriate permissions. |
| **Master Data & Multi‑Tenant** | New tenant registers a CRM schema (custom fields) | Tenant‑specific CRM configuration | Multi‑Tenant | Multi‑Tenant → CRM | Allows tenant‑level customization of CRM fields and validation rules. |

---

## 2. Sales Order Management ↔ Other Modules
| Target Module | Trigger | Data Exchanged | Owner | Direction | Business Reason |
|---------------|---------|----------------|-------|-----------|-----------------|
| **Inventory & Warehouse** | SalesOrderConfirmed (reservation) | SKU, quantity, location preference | Sales (order) | Sales → Inventory | Reserve stock, allocate inventory for fulfillment. |
| **Accounting & Finance** | InvoicePosted, SalesOrderShipped | Invoice details, revenue amount, tax amount | Sales (financial document) | Sales → Finance | Record revenue, generate GL entries, calculate tax liabilities. |
| **Customer Relationship Management** | Customer segment change due to order volume | Updated segment, purchase history | Sales (analytics) | Sales → CRM | Adjust customer classification for future pricing and marketing. |
| **Reporting & Analytics** | Order status change (created, confirmed, shipped) | Order lifecycle events, KPI metrics | Sales (event) | Sales → Reporting | Populate order‑to‑cash dashboards, monitor order fulfillment rates. |
| **Security & Access Control** | Role‑based permission check for order creation | Permission request (CreateOrder) | Security (policy) | Security → Sales (validation) | Enforce RBAC before allowing order entry. |
| **Master Data & Multi‑Tenant** | SKU lookup for pricing | Product master (SKU, price list ID) | Master Data | Master Data → Sales | Resolve product pricing and tax rules. |

---

## 3. Procurement (Purchase) ↔ Other Modules
| Target Module | Trigger | Data Exchanged | Owner | Direction | Business Reason |
|---------------|---------|----------------|-------|-----------|-----------------|
| **Inventory & Warehouse** | GoodsReceiptPosted | Received SKU, quantity, batch/serial, location | Procurement (receipt) | Procurement → Inventory | Update on‑hand stock, trigger put‑away processes. |
| **Accounting & Finance** | PurchaseOrderApproved, GoodsReceiptPosted | PO details, invoice amount, tax, payment terms | Procurement (financial) | Procurement → Finance | Create AP liability, schedule payment, calculate input tax. |
| **Supplier Management (part of Master Data)** | Supplier selected for PO | Supplier ID, contract terms | Procurement (reference) | Procurement → Master Data | Persist supplier relationship and contract details. |
| **Reporting & Analytics** | PO status change (created, approved,_received) | PO lifecycle events, spend metrics | Procurement (event) | Procurement → Reporting | Track procurement cycle time, spend analysis, compliance. |
| **Security & Access Control** | Permission check for PO creation/approval | Permission request (CreatePO/ApprovePO) | Security (policy) | Security → Procurement | Enforce segregation of duties. |
| **Master Data & Multi‑Tenant** | New item added to catalog for purchase | Item master (SKU, description) | Master Data | Master Data → Procurement | Ensure procurement can reference up‑to‑date product information. |

---

## 4. Inventory & Warehouse ↔ Other Modules
| Target Module | Trigger | Data Exchanged | Owner | Direction | Business Reason |
|---------------|---------|----------------|-------|-----------|-----------------|
| **Sales Order Management** | InventoryReserved (successful) | Reservation ID, SKU, quantity, location | Inventory (stock) | Inventory → Sales | Confirms availability, allows order confirmation. |
| **Manufacturing & Production** | MaterialIssue / MaterialReceipt | Material issue record (SKU, qty, batch), receipt record | Inventory (stock) | Inventory → Production | Provide raw material for production, reflect finished‑goods receipt. |
| **Procurement (Purchase)** | GoodsReceiptPosted | Updated stock levels, batch numbers | Inventory (stock) | Inventory → Procurement | Close PO cycle, trigger payment. |
| **Quality Management** | Incoming inspection request | Inspection plan (SKU, batch, required tests) | Inventory (stock) | Inventory → Quality | Ensure received goods meet quality standards. |
| **Reporting & Analytics** | Stock level change (adjustment, transfer) | Stock delta, location, reason code | Inventory (stock) | Inventory → Reporting | Drive inventory KPIs, shrinkage analysis. |
| **Security & Access Control** | Access check for inventory transaction | Permission request (UpdateStock) | Security (policy) | Security → Inventory | Enforce role‑based control over stock movements. |
| **Master Data & Multi‑Tenant** | New location or bin created | Location code, attributes | Master Data | Master Data → Inventory | Extend warehouse topology, enable storage allocation. |

---

## 5. Manufacturing & Production ↔ Other Modules
| Target Module | Trigger | Data Exchanged | Owner | Direction | Business Reason |
|---------------|---------|----------------|-------|-----------|-----------------|
| **Inventory & Warehouse** | ProductionOrderReleased (material allocation) | Material issue request (SKU, qty, batch) | Production (plan) | Production → Inventory | Consume raw material, ensure availability before start. |
| **Quality Management** | WorkOrderCompleted | Inspection request (product, batch) | Production (execution) | Production → Quality | Verify finished goods meet quality specs before stock entry. |
| **Accounting & Finance** | ProductionCompleted | Cost breakdown (material, labor, overhead) | Production (costing) | Production → Finance | Post cost of goods sold, update asset depreciation where applicable. |
| **Reporting & Analytics** | Production schedule update, capacity utilization | Production metrics, OEE, lead times | Production (metrics) | Production → Reporting | Provide manufacturing performance dashboards. |
| **Asset & Maintenance Management** | Equipment usage logged (work order) | Equipment ID, runtime, wear indicators | Production (usage) | Production → Maintenance | Schedule preventive maintenance, track downtime. |
| **Security & Access Control** | Permission check for work order creation | Permission request (CreateWorkOrder) | Security (policy) | Security → Production | Enforce who can schedule and start production. |
| **Master Data & Multi‑Tenant** | New BOM version created | BOMVersion ID, component list | Production (BOM) | Production → Master Data | Store versioned BOM for future releases and change tracking. |

---

## 6. Quality Management ↔ Other Modules
| Target Module | Trigger | Data Exchanged | Owner | Direction | Business Reason |
|---------------|---------|----------------|-------|-----------|-----------------|
| **Manufacturing & Production** | InspectionPerformed (failure) | NCR reference, defect code, affected work order | Quality (inspection) | Quality → Production | Halt production, trigger corrective actions. |
| **Procurement (Purchase)** | InspectionPerformed on inbound goods | Inspection result, acceptance/rejection flag | Quality (inspection) | Quality → Procurement | Accept or reject goods receipt, trigger supplier alerts. |
| **Asset & Maintenance Management** | NCRCreated for equipment failure | Asset ID, failure description, corrective plan | Quality (NCR) | Quality → Maintenance | Schedule repair work, update maintenance backlog. |
| **Reporting & Analytics** | Inspection or NCR event logged | KPI data (defect rate, CAP closure time) | Quality (events) | Quality → Reporting | Feed quality dashboards, compliance reporting. |
| **Security & Access Control** | Access check for viewing inspection records | Permission request (ViewInspection) | Security (policy) | Security → Quality | Protect sensitive inspection data. |

---

## 7. Human Resources & Payroll ↔ Other Modules
| Target Module | Trigger | Data Exchanged | Owner | Direction | Business Reason |
|---------------|---------|----------------|-------|-----------|-----------------|
| **Payroll Run** (within same module) | AttendanceRecord validated, LeaveApproved | Worked hours, leave deductions, salary components | HR (master) | HR → Payroll | Calculate accurate gross/net pay. |
| **Accounting & Finance** | PayrollProcessed | Payroll journal entries, tax withholdings | Payroll (financial) | Payroll → Finance | Record salary expense, statutory liabilities. |
| **Security & Access Control** | New employee hired, role assignment | User account, role mapping, tenant ID | HR (employee) | HR → Security | Grant system access based on position. |
| **Reporting & Analytics** | Employee lifecycle events (Hire, Termination) | Employee demographics, turnover metrics | HR (events) | HR → Reporting | Provide workforce analytics, headcount trends. |
| **Master Data & Multi‑Tenant** | New employee bank account added | Bank account details (masked) | HR (employee data) | HR → Master Data | Store bank account as part of master reference for payroll. |
| **Asset & Maintenance Management** | Employee assigned to maintenance task | Technician ID, skill set | HR (resource) | HR → Maintenance | Match qualified staff to work orders. |

---

## 8. Accounting & Finance ↔ Other Modules
| Target Module | Trigger | Data Exchanged | Owner | Direction | Business Reason |
|---------------|---------|----------------|-------|-----------|-----------------|
| **Sales Order Management** | InvoicePosted | Invoice data, revenue amount, tax | Finance (ledger) | Finance → Sales | Close order, update financial status. |
| **Procurement (Purchase)** | PurchaseOrderClosed / GoodsReceiptPosted | AP invoice, tax input credit | Finance (ledger) | Finance → Procurement | Record liability, schedule payment. |
| **Payroll & HR** | PayrollProcessed | Salary expense, tax deductions | Finance (expenses) | Finance → Payroll | Post payroll expense, generate statutory filings. |
| **Asset & Maintenance Management** | AssetAcquired, DepreciationScheduled | Asset cost, depreciation schedule | Finance (assets) | Finance → Asset | Capitalise asset, calculate depreciation. |
| **Reporting & Analytics** | JournalEntryPosted, TaxReturnFiled | Financial statements, tax reports | Finance (reports) | Finance → Reporting | Supply data for dashboards, regulatory compliance. |
| **Security & Access Control** | AuditLog entry creation (financial) | Audit event, user ID | Finance (audit) | Finance → Security | Ensure tamper‑evidence and compliance monitoring. |
| **Master Data & Multi‑Tenant** | Currency conversion request | Exchange rate, source/target currency | Finance (service) | Finance → Master Data | Centralised currency master for conversion. |

---

## 9. Asset & Maintenance Management ↔ Other Modules
| Target Module | Trigger | Data Exchanged | Owner | Direction | Business Reason |
|---------------|---------|----------------|-------|-----------|-----------------|
| **Manufacturing & Production** | Equipment downtime logged | Asset condition, downtime hours | Maintenance (asset) | Maintenance → Production | Adjust production schedule, calculate lost capacity. |
| **Inventory & Warehouse** | SparePartIssue | Part number, quantity deducted | Maintenance (work order) | Maintenance → Inventory | Reserve and consume spare parts for repairs. |
| **Accounting & Finance** | DepreciationRun, AssetAcquired | Depreciation expense, asset cost | Maintenance (asset) | Maintenance → Finance | Record depreciation, reflect asset value. |
| **Reporting & Analytics** | MaintenanceWorkOrderCreated / Completed | Work order metrics, MTTR | Maintenance (events) | Maintenance → Reporting | Provide maintenance KPI, asset reliability reports. |
| **Security & Access Control** | Permission check for work order creation | Permission request (CreateMaintenanceWO) | Security (policy) | Security → Maintenance | Enforce who can schedule maintenance. |
| **Master Data & Multi‑Tenant** | New asset type added | Asset classification, depreciation rules | Asset (master) | Asset → Master Data | Extend asset taxonomy for future acquisitions. |

---

## 10. Reporting & Analytics ↔ All Modules
| Target Module | Trigger | Data Exchanged | Owner | Direction | Business Reason |
|---------------|---------|----------------|-------|-----------|-----------------|
| **All modules** | ReportRequested (ad‑hoc or scheduled) | Query definition, parameters, result set | Reporting (engine) | Reporting → Requesting Module (optional) | Deliver insight to end‑users, enable data‑driven decisions. |
| **All modules** | AlertTriggered | Alert definition, event payload | Reporting (alert engine) | Reporting → Notification (UI/Email/SMS) | Real‑time awareness of thresholds, exceptions. |
| **All modules** | KPI Updated (event) | Metric name, value, timestamp | Source module | Source → Reporting | Populate dashboards, support executive view. |

---

## 11. Master Data & Multi‑Tenant ↔ All Modules
| Target Module | Trigger | Data Exchanged | Owner | Direction | Business Reason |
|---------------|---------|----------------|-------|-----------|-----------------|
| **Every functional module** | Master data read (product, customer, supplier, currency) | Entity definitions, attributes, version | Master Data | Master Data → Consumer | Provide reference data for validation, pricing, inventory, etc. |
| **Every functional module** | Master data change (create/update) | Updated entity, audit info | Owner module (e.g., HR for EmployeeBankAccount) | Owner → Master Data | Centralise governance, ensure single source of truth. |
| **Security & Access Control** | TenantProvisioned | Tenant configuration, module entitlements | Multi‑Tenant | Multi‑Tenant → Security | Enforce tenant‑level isolation and permission sets. |
| **Reporting & Analytics** | Master data version change | Change log, impact analysis | Master Data | Master Data → Reporting | Track data lineage, support impact analysis. |

---

## 12. Security & Access Control ↔ All Modules
| Target Module | Trigger | Data Exchanged | Owner | Direction | Business Reason |
|---------------|---------|----------------|-------|-----------|-----------------|
| **All modules** | API / command invocation | Auth token, user ID, role list | Security (auth) | Security → Module | Authenticate request, attach user context. |
| **All modules** | Permission check | Permission name, resource ID | Security (policy) | Security → Module (validation) | Authorise operation, enforce segregation of duties. |
| **All modules** | AccessDenied event | User ID, attempted action, reason | Security (policy) | Security → Module (feedback) | Notify caller, trigger audit logging. |
| **All modules** | DataClassification applied | Classification label (PII, Financial, etc.) | Security (classification) | Security → Module | Ensure appropriate handling, encryption, retention. |
| **Reporting & Analytics** | AuditLog entry creation | Event details, user, timestamp | Security (audit) | Security → Reporting | Enable audit trails for compliance dashboards. |

---

## Interaction Summary
- **Directionality** is predominantly **source → target**, but many events are **published** and **subscribed** by multiple consumers (pub/sub).  
- **Ownership** always remains with the originating bounded context; other contexts treat the data as **read‑only** or **derived** copies.  
- **Triggers** can be **state changes** (e.g., OrderConfirmed), **explicit service calls** (e.g., SKUGenerated), or **scheduled jobs** (e.g., DepreciationRun).  
- The **business reasons** tie back to end‑to‑end processes: order‑to‑cash, procure‑to‑pay, plan‑to‑produce, employee‑to‑pay, and governance/compliance.

---

*This matrix provides a clear, architecture‑level view of how every ERP module collaborates, ensuring traceability, data‑ownership discipline, and alignment with the overall business processes.*
