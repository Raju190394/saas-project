# 04 – Domain Services

---

## 1. **Customer Relationship Management (CRM) Context**
### CustomerClassificationService
- **Purpose**: Classify customers into segments (e.g., SMB, Enterprise, Prospect) based on revenue, industry, and activity.
- **Responsibilities**: Apply business rules for segment assignment, maintain historical segment changes, trigger re‑segmentations when key attributes change.
- **Modules Using It**: Lead Management, Opportunity Management, Contact Management.
- **Business Logic Handled**: Threshold calculations, rule‑based scoring, segment‑specific discount eligibility.

### LeadScoringService
- **Purpose**: Compute a numeric score for each lead to prioritize sales effort.
- **Responsibilities**: Aggregate attributes (source, activity, firmographics), apply weighted scoring model, update score on attribute changes.
- **Modules Using It**: Lead Management, Opportunity Management.
- **Business Logic Handled**: Weight configuration, score decay over time, threshold for qualification.

---

## 2. **Sales Order Management Context**
### PricingEngineService
- **Purpose**: Determine the final price for a sales line item.
- **Responsibilities**: Resolve product price from price lists, apply discounts, taxes, volume rebates, and contract‑specific pricing.
- **Modules Using It**: Sales Order, Quote, Sales Return.
- **Business Logic Handled**: Tiered pricing, promotional rules, tax jurisdiction lookup, currency conversion.

### CreditCheckService
- **Purpose**: Evaluate the creditworthiness of a customer before order confirmation.
- **Responsibilities**: Retrieve credit limits, compute exposure, enforce credit hold rules, integrate with external credit bureaus.
- **Modules Using It**: Sales Order.
- **Business Logic Handled**: Limit calculations, risk thresholds, escalation workflow.

### OrderReservationService
- **Purpose**: Reserve inventory for a sales order atomically.
- **Responsibilities**: Check stock availability, create reservation records, handle back‑order logic, release reservation on cancellation.
- **Modules Using It**: Sales Order, Delivery Note.
- **Business Logic Handled**: Allocation strategies (FIFO, LIFO, location‑based), partial fulfillment rules.

---

## 3. **Procurement (Purchase) Context**
### SupplierSelectionService
- **Purpose**: Recommend the most suitable supplier for a purchase requisition or RFQ.
- **Responsibilities**: Evaluate supplier performance, cost, lead‑time, and compliance criteria; rank suppliers; suggest winner.
- **Modules Using It**: Purchase Requisition, RFQ.
- **Business Logic Handled**: Scoring matrix, dynamic weighting, historical delivery metrics.

### BudgetValidationService
- **Purpose**: Verify that a purchase request does not exceed allocated budgets.
- **Responsibilities**: Retrieve budget data, calculate remaining amount, enforce department‑level limits, raise validation errors.
- **Modules Using It**: Purchase Requisition, Purchase Order.
- **Business Logic Handled**: Periodic budget roll‑over, multi‑currency conversion, exception handling.

---

## 4. **Inventory & Warehouse Context**
### StockReconciliationService
- **Purpose**: Reconcile physical count results with system‑recorded quantities.
- **Responsibilities**: Compare counted vs. recorded quantities, generate adjustment entries, flag variances beyond tolerance.
- **Modules Using It**: Cycle Count, Inventory Reconciliation.
- **Business Logic Handled**: Tolerance thresholds, variance categorisation (shrinkage, damage), automatic adjustment posting rules.

### LocationAllocationService
- **Purpose**: Determine the optimal storage location for incoming stock.
- **Responsibilities**: Apply slotting rules, capacity checks, ABC‑classification logic, suggest location.
- **Modules Using It**: Goods Receipt, Transfer Order.
- **Business Logic Handled**: Bin‑level capacity, picking efficiency criteria, temperature or hazard constraints.

---

## 5. **Manufacturing & Production Context**
### ProductionSchedulingService
- **Purpose**: Generate feasible production schedules based on capacity and demand.
- **Responsibilities**: Load demand (sales orders, forecasts), evaluate work‑center capacity, create production runs, resolve conflicts.
- **Modules Using It**: Production Order, Work Order, Production Schedule.
- **Business Logic Handled**: Finite‑capacity planning, priority rules, lead‑time optimisation, overtime handling.

### CostingEngineService
- **Purpose**: Calculate production cost for a finished good.
- **Responsibilities**: Accumulate material, labor, machine costs, apply overhead rates, generate cost variance reports.
- **Modules Using It**: Production Order, Work Order, Asset Maintenance (downtime cost).
- **Business Logic Handled**: Standard vs. actual costing, activity‑based costing, variance analysis.

---

## 6. **Quality Management Context**
### InspectionRuleEngineService
- **Purpose**: Determine applicable inspection plans for a product or batch.
- **Responsibilities**: Lookup inspection templates, evaluate criticality, generate inspection tasks, enforce sampling rules.
- **Modules Using It**: Inspection Report, Goods Receipt (incoming quality), Production Inspection.
- **Business Logic Handled**: Conditional inspection based on risk, statistical sampling, regulatory compliance checks.

### NCRResolutionService
- **Purpose**: Guide the workflow for non‑conformance resolution.
- **Responsibilities**: Assign root‑cause owners, schedule corrective actions, track status, enforce SLA deadlines.
- **Modules Using It**: Non‑Conformance Report, Corrective Action Plan.
- **Business Logic Handled**: Escalation matrix, impact assessment, closure criteria.

---

## 7. **Human Resources & Payroll Context**
### PayrollCalculationService
- **Purpose**: Compute gross, deductions, and net pay for each employee.
- **Responsibilities**: Apply salary structures, tax tables, statutory contributions, benefits, and overtime rules.
- **Modules Using It**: Payroll Run, Statutory Compliance Return.
- **Business Logic Handled**: Progressive tax calculations, pro‑rated leave payouts, multi‑currency payroll.

### AttendanceValidationService
- **Purpose**: Validate raw device logs against attendance policies.
- **Responsibilities**: Detect missing punches, apply shift rules, calculate worked hours, flag anomalies.
- **Modules Using It**: Attendance Record, Attendance Device Log.
- **Business Logic Handled**: Grace periods, flexible shift patterns, overtime thresholds.

---

## 8. **Accounting & Finance Context**
### TaxComputationService
- **Purpose**: Compute tax liabilities for invoices, purchase bills, and payroll.
- **Responsibilities**: Determine applicable tax rates by jurisdiction, apply exemptions, aggregate tax amounts, generate tax ledger entries.
- **Modules Using It**: Invoice, Purchase Invoice, Payroll Run, Tax Return.
- **Business Logic Handled**: GST/VAT registration, tax‑exempt customer handling, tax rounding rules.

### CurrencyConversionService
- **Purpose**: Convert monetary values between currencies at appropriate rates.
- **Responsibilities**: Retrieve exchange rates, apply conversion margins, handle historic rates for posted transactions.
- **Modules Using It**: Sales Order, Purchase Order, Journal Entry.
- **Business Logic Handled**: Rate source selection, rounding conventions, re‑valuation of open items.

---

## 9. **Asset & Maintenance Management Context**
### DepreciationService
- **Purpose**: Compute periodic depreciation for fixed assets.
- **Responsibilities**: Apply depreciation method (straight‑line, reducing balance), respect useful life, generate depreciation journal entries.
- **Modules Using It**: Asset Management, Accounting.
- **Business Logic Handled**: Fiscal year alignment, partial‑period calculations, tax‑friendly methods.

### MaintenancePlanningService
- **Purpose**: Generate preventive maintenance work orders based on schedules and usage.
- **Responsibilities**: Evaluate maintenance contracts, calculate next due dates, create work orders, notify responsible teams.
- **Modules Using It**: Preventive Maintenance Schedule, Asset Maintenance Work Order.
- **Business Logic Handled**: Mileage‑based triggers, calendar‑based triggers, priority assignment.

---

## 10. **Reporting & Analytics Context**
### ReportGenerationService
- **Purpose**: Execute ad‑hoc and scheduled reports.
- **Responsibilities**: Resolve data sources, apply filters, format output, enforce security masking.
- **Modules Using It**: Report Request, Scheduled Report Definition.
- **Business Logic Handled**: Parameter substitution, aggregation rules, KPI calculations.

### AlertEvaluationService
- **Purpose**: Evaluate alert rules against real‑time events.
- **Responsibilities**: Monitor event streams, match conditions, trigger notifications, manage escalation levels.
- **Modules Using It**: Alert / Notification Rule.
- **Business Logic Handled**: Threshold handling, repeat‑alert suppression, multi‑channel delivery.

---

## 11. **Master Data & Multi‑Tenant Context**
### TenantProvisioningService
- **Purpose**: Onboard a new tenant and initialise tenant‑scoped master data.
- **Responsibilities**: Create tenant record, allocate default modules, seed reference data, enforce isolation.
- **Modules Using It**: Tenant Management, Subscription Service.
- **Business Logic Handled**: Default configuration selection, data‑ownership mapping, license enforcement.

### SKUGenerationService
- **Purpose**: Generate globally unique, tenant‑scoped product codes.
- **Responsibilities**: Apply naming conventions, ensure uniqueness across tenant, embed branch/plant prefixes if configured.
- **Modules Using It**: Product Master, BOM Version.
- **Business Logic Handled**: Pattern rules, collision detection, sequential number allocation.

---

## 12. **Security & Access Control Context**
### AuthorizationPolicyService
- **Purpose**: Evaluate whether a user’s request satisfies RBAC and tenant‑level policies.
- **Responsibilities**: Resolve user roles, map permissions, enforce data‑classification constraints, audit decisions.
- **Modules Using It**: All bounded contexts (as a cross‑cutting concern).
- **Business Logic Handled**: Role hierarchy, attribute‑based rules, segregation of duties.

### DataClassificationService
- **Purpose**: Determine the sensitivity level of a data element for handling and encryption.
- **Responsibilities**: Classify entities (PII, Financial, Operational), assign encryption requirements, enforce retention policies.
- **Modules Using It**: Payroll, Accounting, HR, Asset Management.
- **Business Logic Handled**: Regulation mapping (GDPR, GST), dynamic re‑classification on attribute change.

---

*All services are pure domain concepts; they encapsulate business rules that cannot naturally belong to a single entity or value object, and they are orchestrated by application services or use‑case handlers.*
