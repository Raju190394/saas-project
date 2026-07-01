# 02-entity-relationships.md

---

# Business Relationships Between Domain Entities
*Prepared by the Chief Software Architect – June 2026*

The following sections describe **conceptual business relationships** among the domain entities identified in *01‑domain‑entities.md*.  The focus is on **ownership, parent‑child hierarchies, lifecycle dependencies, cross‑module interactions, and data‑flow** from a business‑process perspective.  No technical schema, foreign‑key definitions, or code artifacts are included.

---

## 1️⃣ Core Platform

| Relationship | Description (Business View) |
|--------------|------------------------------|
| **Tenant ↔ User** | **Tenant** is the aggregate root for a customer organisation. **User** objects belong to a single **Tenant** (one‑to‑many). A user cannot exist without a tenant – creation of a tenant triggers a default admin **User**. De‑provisioning a tenant archives all its users. |
| **Tenant ↔ FeatureFlag** | Feature flags are scoped to a **Tenant**. The tenant’s subscription plan determines which flags are enabled. Changing a plan updates the flag set; flags are read‑only for the tenant (only the platform owns them). |
| **Tenant ↔ SystemConfiguration** | Configuration settings are owned by the **Tenant** aggregate. Changes are versioned; the platform treats them as immutable snapshots for audit. |
| **User ↔ Role ↔ Permission** | **User** holds one or more **Role** assignments. **Role** aggregates a collection of **Permission** values. Permissions are defined centrally (system data) and referenced by roles; roles are tenant‑scoped. |
| **AuditLog ↔ All Entities** | Every write operation on any business entity emits an **AuditLog** entry. The log is a *cross‑cutting* concern, owned by the Core platform but reflecting activity on all aggregates. |
| **ApiClient ↔ Tenant** | External integrations register an **ApiClient** under a specific **Tenant**. The tenant owns the client credentials; revoking the tenant automatically revokes its clients. |

---

## 2️⃣ CRM

| Relationship | Business Explanation |
|--------------|----------------------|
| **Account ↔ Contact** | **Account** is the aggregate root; **Contact** is a child entity (one‑to‑many). A contact cannot exist without its parent account. Deleting an account archives its contacts. |
| **Lead → Opportunity** | A **Lead** may be *converted* into an **Opportunity** (and eventually an **Account**). This is a *lifecycle transition* – the lead record is typically marked *Converted* while the opportunity becomes the active sales driver. |
| **Opportunity ↔ SalesOrder** | When an **Opportunity** is won, a **SalesOrder** is created and linked to the originating **Opportunity** (optional). The order’s lifecycle (draft → confirmed → invoiced) is independent, but the origin reference is retained for forecasting. |
| **Campaign ↔ Lead / Contact** | A **Campaign** *targets* many leads/contacts (many‑to‑many). The relationship is captured by a subscription list; removal from a campaign does not delete the lead/contact. |
| **InteractionLog ↔ (Lead/Contact/Account/Opportunity)** | Each interaction log entry references the *parent* business object it concerns. It is a child of the parent aggregate and lives as long as the parent exists (archived with the parent). |

***Cross‑module***: CRM entities feed the **Sales** module (Opportunity → SalesOrder) and the **Marketing** channel of the **Notification** module (Campaign triggers). Data flows from CRM to Sales via the *opportunity conversion* process.

---

## 3️⃣ Sales

| Relationship | Business Explanation |
|--------------|----------------------|
| **SalesOrder ↔ SalesOrderLine** | **SalesOrder** is the aggregate root; **SalesOrderLine** is a child (one‑to‑many). Lines cannot exist without a parent order. Adding/removing lines updates the order’s totals and triggers inventory reservations. |
| **SalesOrder ↔ Customer (Account)** | A **SalesOrder** references an **Account** as the *billing* and *shipping* party. The relationship is *reference only* – the order stores a snapshot of the account’s address and tax details at creation time. |
| **Quotation ↔ SalesOrder** | A **Quotation** may be *accepted* and converted into a **SalesOrder**. The quotation becomes read‑only after conversion; the order keeps a back‑reference to the source quotation for audit. |
| **PriceList ↔ Item** | **PriceList** contains price entries per **Item** (many‑to‑many via price lines). Price selection occurs at order entry time; price data is copied into the order line to freeze the price. |
| **DiscountPolicy ↔ SalesOrderLine** | Discount rules are *applied* when a line is created. The policy itself remains immutable; the resulting discount amount is persisted on the line. |
| **Invoice ↔ SalesOrder** | An **Invoice** is generated from a *fully shipped* **SalesOrder**. The linkage is *one‑to‑one* for each invoice; partial invoicing is represented by multiple invoices referencing the same order. |
| **CreditMemo ↔ Invoice** | A **CreditMemo** links back to the original **Invoice** it adjusts. The credit reduces the invoice’s outstanding balance. |
| **SalesReturn ↔ SalesOrder** | A **SalesReturn** references the original **SalesOrder** (one‑to‑many). Returns are tied to the order they correct. |
| **SalesReturn ↔ Invoice** | A **SalesReturn** may be linked to the related **Invoice** for refund processing. |

***Cross‑module***: Sales orders trigger **Inventory** reservations, **Production** orders (when the product is make‑to‑order), **Accounting** journal entries, and **Notification** alerts (order confirmation, payment reminders).

---

## 4️⃣ Purchase

| Relationship | Business Explanation |
|--------------|----------------------|
| **PurchaseRequisition ↔ PurchaseOrder** | A requisition is *approved* and then *converted* into a **PurchaseOrder**. The requisition is archived after conversion; the order holds a reference to its source requisition for audit. |
| **PurchaseOrder ↔ PurchaseOrderLine** | **PurchaseOrder** is the aggregate root; lines are its children. Line changes affect the PO’s total amount and trigger **GoodsReceipt** creation. |
| **PurchaseOrder ↔ Supplier** | Each PO references a **Supplier** as the vendor. Supplier details (address, tax IDs) are snapshot into the PO at creation. |
| **GoodsReceipt ↔ PurchaseOrder** | A **GoodsReceipt** belongs to a single **PurchaseOrder** (one‑to‑many receipts possible for split deliveries). Receipt updates **StockLevel** and may trigger **Quality** inspections. |
| **Supplier ↔ VendorRating** | **VendorRating** is a child of **Supplier**; ratings are recorded over time but the supplier entity remains the owner. |
| **PurchaseReturn ↔ PurchaseOrder** | A **PurchaseReturn** references the originating **PurchaseOrder** (one‑to‑many). |
| **PurchaseReturn ↔ GoodsReceipt** | A **PurchaseReturn** may reference the **GoodsReceipt** that delivered the goods being returned. |

***Cross‑module***: Purchase activities affect **Inventory** (stock increases), **Accounting** (accounts‑payable entries), **Quality** (incoming inspection), and **Notification** (receipt alerts, rating updates).

---

## 5️⃣ Inventory

| Relationship | Business Explanation |
|--------------|----------------------|
| **Warehouse ↔ Bin** | **Bin** is a child of a **Warehouse**; bins cannot exist outside a warehouse. |
| **Item ↔ Batch / SerialNumber** | **Batch** and **SerialNumber** are child entities of **Item**. A batch groups many items sharing the same production lot; a serial number uniquely identifies a single item. |
| **StockLevel** (derived) *depends on* **InventoryTransaction** records. The stock level is a *read‑model* that is recomputed from inbound/outbound transactions. |
| **InventoryTransaction ↔ (Item, Warehouse, Bin)** | Each transaction records the *source* and *destination* of the movement (e.g., receipt to a warehouse/bin, issue from a bin). The transaction is the definitive source of truth for stock changes. |
| **ReorderRule ↔ Item** | **ReorderRule** belongs to an **Item**; changes to a rule impact the procurement process (automatic PO generation). |
| **CycleCountPlan ↔ Warehouse** | A count plan is scoped to a **Warehouse** (or a subset of bins). The plan creates **InventoryTransaction** entries of type *adjustment* after physical count reconciliation. |

***Cross‑module***: Inventory is the sink for **Purchase** receipts, the source for **Sales** shipments, and the consumer for **Production** material reservations. It also supplies data to **Reporting** (stock ageing, turnover) and **Notification** (low‑stock alerts).

---

## 6️⃣ Manufacturing

| Relationship | Business Explanation |
|--------------|----------------------|
| **Product ↔ BOM** | A **Product** aggregates one or more **BOM** definitions (often a *default* BOM). The BOM is owned by the product; versioning of the BOM leads to a new *BOM* instance while the product remains unchanged. |
| **BOM ↔ Item** | Each BOM line references an **Item** (component). The relationship is many‑to‑many via BOM lines. Components are *read‑only* for the BOM; changes require a new BOM version. |
| **ProductionOrder ↔ ProductionOrderLine** | **ProductionOrder** is the aggregate root; lines represent operations or work‑center assignments. |
| **ProductionOrder ↔ Product** | The order references a **Product** to be manufactured. The product’s current BOM is resolved at order creation time. |
| **ProductionOrderLine ↔ WorkCenter / Operation** | Each line is scheduled to a specific **WorkCenter** and implements an **Operation**. The line’s lifecycle (planned → in‑progress → completed) drives work‑center capacity updates. |
| **MaterialReservation ↔ ProductionOrder** | Reservations are child records of a **ProductionOrder**, locking required **Item** quantities until consumption. If the order is cancelled, reservations are released. |
| **ProductionYield ↔ ProductionOrder** | Yield data is attached to the order after completion; it does not affect the order’s existence but enriches reporting. |
| **CostSheet ↔ ProductionOrder** | Cost sheet is *generated* at order completion and stored for the order; it is immutable thereafter. |
| **BOM ↔ BOMVersion** | A **BOMVersion** represents a specific version of a **BOM**; versions are immutable once released. |
| **ProductionOrder ↔ WorkOrder** | A **ProductionOrder** can spawn multiple **WorkOrder** records to execute its operations; work orders are child records. |

***Cross‑module***: Production consumes **Inventory** (via reservations), updates **Quality** (inspection results), creates **Maintenance** work‑orders for equipment downtime, and pushes data to **Accounting** (work‑in‑process valuation) and **Reporting** (OEE, yield).

---

## 7️⃣ Quality

| Relationship | Business Explanation |
|--------------|----------------------|
| **QualityPlan ↔ Item / Batch** | A plan can be attached to an **Item** or a specific **Batch**. The plan defines the inspection steps to be executed. |
| **Inspection ↔ QualityPlan** | An **Inspection** is created from a **QualityPlan** execution. The inspection is the child record; it stores results and links back to the originating plan. |
| **Inspection ↔ ProductionOrder / GoodsReceipt** | Inspections can be *in‑process* (linked to a **ProductionOrder**) or *incoming* (linked to a **GoodsReceipt**). The relationship determines the source of the material being inspected. |
| **Defect ↔ Inspection** | Defects are child entities of an **Inspection**; each defect describes a specific non‑conformance. |
| **NonConformanceReport (NCR) ↔ Defect** | An NCR aggregates one or more defects that require corrective action. The NCR is owned by the Quality bounded‑context but may reference **MaintenanceWorkOrder** for remedial work. |
| **CalibrationRecord ↔ Device** | Calibration records are children of measurement devices used during inspections. |
| **TestCertificate ↔ Inspection** | A certificate is issued when an inspection passes; it is linked to the inspected **Item/Batch** for downstream visibility (e.g., to customers). |

***Cross‑module***: Quality outcomes affect **Production** (re‑work or scrap), **Inventory** (quarantine of defective stock), **Maintenance** (triggered by recurring defects), and **Notification** (alerting stakeholders). Data also flows to **Reporting** for defect trends.

---

## 8️⃣ HRMS (Human Resources)

| Relationship | Business Explanation |
|--------------|----------------------|
| **Employee ↔ Department** | An employee belongs to a single **Department** (many‑to‑one). Department ownership defines cost‑centers for payroll and asset allocation. |
| **Employee ↔ JobPosition** | Employees hold a **JobPosition**; position hierarchy defines reporting lines and salary bands. |
| **Employee ↔ CompensationPlan** | The compensation plan is linked to the employee’s job position; it determines earnings components during **PayrollRun**. |
| **Employee ↔ BenefitPolicy** | Benefits are assigned based on the employee’s eligibility (e.g., full‑time vs part‑time). |
| **Employee ↔ AssetAssignment** | An **Asset** may be assigned to an employee; the assignment is a child of **Asset** but references the employee for accountability. |
| **Employee ↔ AttendanceRecord / LeaveRequest** | Attendance and leave are transactional records that belong to the employee aggregate. They are created, modified, and archived together with the employee’s lifecycle. |
| **Employee ↔ EmployeeBankAccount** | One employee can have multiple bank accounts for payroll credit. Bank account details are stored securely. |

***Cross‑module***: HR data supplies **Payroll** (earnings, deductions), **Maintenance** (asset responsibility), **Reporting** (headcount, turnover), and **Notification** (absence alerts, onboarding messages).

---

## 9️⃣ Attendance

| Relationship | Business Explanation |
|--------------|----------------------|
| **AttendanceRecord ↔ Employee** | Child of **Employee**; each punch‑in/out belongs to a single employee. |
| **AttendanceRecord ↔ Shift** | Records are evaluated against the assigned **Shift** to determine punctuality, overtime, and eligibility for alerts. |
| **Device ↔ AttendanceRecord** | The source device ID is stored with each record for audit and fraud detection. |
| **Device ↔ AttendanceDeviceLog** | Each device generates immutable logs of its operational status and error events. |

***Cross‑module***: Attendance aggregates feed into **Payroll** (working hours, overtime) and **Reporting** (attendance dashboards). Alerts are emitted via **Notification** when anomalies (missed punches) occur.

---

## 🔟 Leave Management

| Relationship | Business Explanation |
|--------------|----------------------|
| **LeaveRequest ↔ Employee** | Child of **Employee**; the request holds the employee’s intent and status (pending, approved, rejected). |
| **LeaveRequest ↔ LeaveType** | Each request specifies a **LeaveType** (annual, sick, etc.). |
| **LeaveBalance ↔ Employee & LeaveType** | Balance is a derived view (or materialised record) that aggregates accrued and consumed leave for each employee‑type pair. |
| **LeaveRequest ↔ Approval Workflow** | The request enters the generic workflow engine; approvals are recorded as workflow events linked to the request. |

***Cross‑module***: Approved leaves reduce **Payroll** payable days, affect **Attendance** reporting, and surface in **Reporting** dashboards (leave utilisation). Notifications are sent to managers and HR.

---

## 1️⃣1️⃣ Payroll

| Relationship | Business Explanation |
|--------------|----------------------|
| **PayrollRun ↔ Employee** | The run processes a batch of employees; each employee’s earnings/deductions are calculated based on their **CompensationPlan**, **BenefitPolicy**, **AttendanceRecord**, and **LeaveBalance**. |
| **PayrollRun ↔ EarningComponent / DeductionComponent** | Components define the calculation rules; they are referenced (read‑only) during a run. |
| **Payslip ↔ PayrollRun** | Payslip is a child of the run, providing an immutable statement for each employee. |
| **StatutoryContribution ↔ PayrollRun** | Employer‑side contributions are generated per run and posted to **Accounting**. |
| **PayrollRun ↔ Accounting (JournalEntry)** | After a run, corresponding journal entries are created to reflect salary expense, taxes, and liabilities. |

***Cross‑module***: Payroll consumes data from **HR**, **Attendance**, **Leave**, and produces outputs for **Accounting**, **Reporting**, and **Notification** (salary slip delivery). 

---

## 1️⃣2️⃣ Accounting

| Relationship | Business Explanation |
|--------------|----------------------|
| **ChartOfAccounts ↔ JournalEntry** | Journal entries are posted against accounts defined in the chart. The chart is immutable for a fiscal period (once closed). |
| **JournalEntry ↔ Ledger** | Ledger entries are derived from journal entries; they represent the running totals per account. |
| **JournalEntry ↔ Invoice / CreditMemo / PurchaseOrder / PayrollRun** | Accounting entries are created as a result of these transactional entities. The source reference is stored for audit but the entry is independent thereafter. |
| **TaxRule ↔ SalesOrder / PurchaseOrder / PayrollRun** | Tax calculations reference the applicable **TaxRule** (GST, income tax). The rule itself is reference data owned by Accounting. |
| **PeriodClose ↔ Ledger** | Closing a period locks ledger balances, preventing further postings to that period. |
| **AssetDepreciationSchedule ↔ Asset** | Depreciation schedules are generated from the asset’s cost, useful life, and **DepreciationMethod**. They produce periodic **JournalEntry** records. |

***Cross‑module***: Accounting receives data from **Sales**, **Purchase**, **Payroll**, **Assets**, and provides financial statements to **Reporting**. It also triggers **Notification** for overdue payments or period‑close reminders.

---

## 1️⃣3️⃣ Assets (Fixed Asset Management)

| Relationship | Business Explanation |
|--------------|----------------------|
| **Asset ↔ AssetCategory** | An asset belongs to a category that defines depreciation method and tax treatment. |
| **Asset ↔ AssetLocation** | Physical placement; location can change over time (transfer). |
| **Asset ↔ DepreciationMethod** | Determines how the **AssetDepreciationSchedule** is calculated. |
| **Asset ↔ AssetAssignment** | Assignment links an asset to an **Employee** or **Department** for accountability. The assignment is a child record of the asset. |
| **Asset ↔ MaintenanceWorkOrder** | Maintenance activities reference the asset they service. |
| **Asset ↔ Accounting (DepreciationSchedule)** | Depreciation entries are posted to the ledger; the schedule is generated from the asset. |

***Cross‑module***: Assets tie into **Maintenance** (service), **HR** (assignment), **Accounting** (depreciation), and **Reporting** (asset register, depreciation analysis). Notifications are sent for upcoming maintenance or warranty expirations.

---

## 1️⃣4️⃣ Maintenance

| Relationship | Business Explanation |
|--------------|----------------------|
| **MaintenanceWorkOrder ↔ Asset** | Work order is created for a specific asset. The asset is the aggregate root; work orders are child processes. |
| **PreventiveSchedule ↔ Asset** | Defines recurring work orders; the schedule is owned by the asset. |
| **Asset ↔ MaintenanceContract** | A **MaintenanceContract** links an asset to service terms, start/end dates, and provider details. |
| **MaintenanceWorkOrder ↔ MaintenanceTask** | Each work order consists of one or more tasks (child records). |
| **FailureReport ↔ Asset** | A failure report is linked to the asset that failed; it can auto‑generate a work order. |
| **SparePart ↔ Inventory** | Spare parts are tracked in inventory; consumption of a spare part creates an **InventoryTransaction** of type *consumption* linked to the work order. |

***Cross‑module***: Maintenance interacts with **Inventory** (spare parts), **Production** (downtime events), **Accounting** (maintenance expense), and **Notification** (downtime alerts, work‑order assignments).

---

## 1️⃣5️⃣ Reporting

| Relationship | Business Explanation |
|--------------|----------------------|
| **ReportDefinition ↔ Module Entities** | A report definition references underlying business entities (e.g., SalesOrder, InventoryTransaction). The definition is owned by the Reporting module but may be scoped per tenant. |
| **KPI ↔ Business Entities** | Each KPI is calculated from one or more transactional aggregates (e.g., `InventoryTurnover` from **StockLevel**/sales). KPIs are stored as metadata and refreshed by analytical jobs. |
| **Dashboard ↔ KPI / ReportDefinition** | Dashboards compose widgets that point to KPI definitions or report queries. |
| **ScheduledReport ↔ ReportDefinition** | Scheduler triggers the execution of a report definition on a defined cadence; the output is persisted and sent via **Notification**. |
| **DataView ↔ Analytical Warehouse** | Pre‑aggregated views are built from transaction data (sales, purchases, production) to optimise query performance for reporting. |

***Cross‑module***: Reporting consumes data from virtually every functional module, consolidates it, and feeds back insights that influence **Sales**, **Production**, **HR**, **Finance**, etc. Alerts based on KPI thresholds are emitted through the **Notification** subsystem.

---

## 1️⃣6️⃣ Notifications

| Relationship | Business Explanation |
|--------------|----------------------|
| **NotificationTemplate ↔ (Module) Events** | Templates are authored in the Notification module but are referenced by other modules when they emit an event (e.g., order placed, low stock). |
| **NotificationQueue ↔ NotificationTemplate** | The queue stores pending notifications with a pointer to the template used for rendering. |
| **UserPreference ↔ NotificationChannel** | Preferences determine which channels a user receives for a given template/event type. |
| **Alert ↔ Business Entity** | Alerts are generated by rule engines that evaluate business entities (e.g., **InventoryTransaction** crossing safety stock). The alert records the source entity reference. |
| **Notification ↔ User** | The final delivery is directed to a **User** (or group) based on preferences. |

***Cross‑module***: Every functional module emits domain events that become notifications. The flow is: *Event* → *Alert/Template* → *Queue* → *Channel* → *User*. This decouples business logic from delivery mechanisms.

---

# Summary of Relationship Patterns

| Pattern | Typical Owner | Example | Business Impact |
|--------|---------------|---------|-----------------|
| **Aggregate Root → Child** | Root entity (e.g., **SalesOrder**) | **SalesOrderLine** | Guarantees transactional integrity; child cannot outlive parent. |
| **Reference (Snapshot)** | Source entity (e.g., **Account**) | **SalesOrder** stores snapshot of address/tax at time of order. | Prevents later changes from corrupting historic transactions. |
| **Lifecycle Transition** | Source entity evolves (e.g., **Lead → Opportunity → SalesOrder**) | Enables pipeline tracking and conversion metrics. |
| **Cross‑Boundary Invocation** | Producer module emits event → Consumer module reacts (e.g., **SalesOrder** → **Inventory** reservation). | Drives eventual consistency and decoupled design. |
| **Derived / Read‑Model** | Calculated from transactions (e.g., **StockLevel**, **KPI**) | Provides performant queries for UI and reporting. |
| **Policy / Rule Application** | Centralised rule engine (e.g., **DiscountPolicy**, **TaxRule**) | Ensures consistent application across all transactions. |
| **Workflow‑Driven** | Workflow engine controls state changes (e.g., **LeaveRequest** approval). | Provides auditability and flexible process configuration. |

---

*Prepared by the Chief Software Architect – June 2026*
