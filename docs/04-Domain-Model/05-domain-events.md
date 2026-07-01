# 05 – Domain Events

---

## 1. **Customer Relationship Management (CRM) Context**
### LeadCreated
- **Publisher**: `LeadService` when a new lead record is persisted.
- **Subscribers**:
  - `LeadScoringService` – calculates initial lead score.
  - `MarketingAutomation` – adds lead to nurture campaigns.
  - `OpportunityService` – may auto‑create a qualifying opportunity.
- **Business Impact**: Starts the prospect‑to‑customer funnel, enables prioritisation and early engagement.

### LeadQualified
- **Publisher**: `LeadService` after qualification rules are satisfied.
- **Subscribers**:
  - `OpportunityService` – creates a linked opportunity.
  - `CRMAnalytics` – updates funnel metrics.
- **Business Impact**: Moves lead to sales pipeline, triggers resource allocation.

### OpportunityClosed (Won / Lost)
- **Publisher**: `OpportunityService` when an opportunity reaches a final stage.
- **Subscribers**:
  - `SalesOrderService` – auto‑creates a sales order for **Won**.
  - `RevenueForecasting` – records actual outcome.
- **Business Impact**: Provides revenue certainty, drives downstream order processing.

### CustomerSegmentChanged
- **Publisher**: `CustomerClassificationService` when segment rules re‑evaluate a customer.
- **Subscribers**:
  - `PricingEngineService` – may adjust discount tiers.
  - `MarketingAutomation` – updates campaign targeting.
- **Business Impact**: Aligns pricing and marketing with current customer value.

---

## 2. **Sales Order Management Context**
### SalesOrderCreated
- **Publisher**: `SalesOrderService` on order creation (draft stage).
- **Subscribers**:
  - `OrderReservationService` – attempts inventory reservation.
  - `CreditCheckService` – validates credit limits.
  - `AuditLogService` – records creation event.
- **Business Impact**: Initiates fulfillment chain, ensures financial risk is evaluated.

### SalesOrderConfirmed
- **Publisher**: `SalesOrderService` after all validations pass.
- **Subscribers**:
  - `InventoryService` – deducts reserved stock.
  - `Finance` – creates provisional ledger entries.
  - `ShippingService` – generates delivery tasks.
- **Business Impact**: Commits stock, triggers logistics, and creates financial exposure.

### SalesOrderShipped
- **Publisher**: `DeliveryService` when goods are dispatched.
- **Subscribers**:
  - `Finance` – posts invoice.
  - `CustomerNotificationService` – sends shipment notice.
  - `Analytics` – updates order‑to‑cash KPI.
- **Business Impact**: Recognises revenue, informs customer, and updates performance metrics.

### SalesReturnCreated
- **Publisher**: `SalesReturnService` when a customer initiates a return.
- **Subscribers**:
  - `InventoryService` – creates a inbound receipt reservation.
  - `Finance` – creates a credit memo.
  - `QualityManagement` – may trigger inspection.
- **Business Impact**: Adjusts stock levels, refunds customer, and tracks return reasons.

### InvoicePosted
- **Publisher**: `InvoiceService` after posting to ledger.
- **Subscribers**:
  - `AccountsReceivable` – opens payment tracking.
  - `TaxComputationService` – records tax liability.
  - `Reporting` – updates financial dashboards.
- **Business Impact**: Recognises revenue, creates receivable, and surfaces tax obligations.

---

## 3. **Procurement (Purchase) Context**
### PurchaseRequisitionCreated
- **Publisher**: `RequisitionService` when a department raises a need.
- **Subscribers**:
  - `BudgetValidationService` – checks departmental budget.
  - `ApprovalWorkflow` – routes for manager sign‑off.
- **Business Impact**: Starts procure‑to‑pay process, ensures budget compliance.

### PurchaseOrderApproved
- **Publisher**: `PurchaseOrderService` after managerial and budget approval.
- **Subscribers**:
  - `SupplierNotificationService` – sends PO to vendor.
  - `InventoryService` – pre‑allocates expected receipt.
  - `AuditLogService` – records approval.
- **Business Impact**: Commits procurement commitment, informs supplier, and reserves budget.

### GoodsReceiptPosted
- **Publisher**: `ReceivingService` when goods are received and inspected.
- **Subscribers**:
  - `InventoryService` – updates on‑hand quantity.
  - `Finance` – creates AP invoice entry.
  - `QualityManagement` – may trigger inspection workflow.
- **Business Impact**: Increases stock, triggers payment process, and validates quality.

### PurchaseReturnCreated
- **Publisher**: `PurchaseReturnService` when returning goods to supplier.
- **Subscribers**:
  - `InventoryService` – reduces on‑hand quantity.
  - `Finance` – creates vendor credit.
  - `Logistics` – schedules pickup.
- **Business Impact**: Adjusts inventory, compensates supplier, and records logistics.

---

## 4. **Inventory & Warehouse Context**
### InventoryReserved
- **Publisher**: `OrderReservationService` after successful reservation for a sales order.
- **Subscribers**:
  - `SalesOrderService` – proceeds to confirmation.
  - `Analytics` – tracks allocation efficiency.
- **Business Impact**: Guarantees stock availability, reduces stock‑out risk.

### StockTransferCreated
- **Publisher**: `TransferService` when a transfer order is entered.
- **Subscribers**:
  - `LocationAllocationService` – selects destination bins.
  - `InventoryAudit` – logs movement for traceability.
- **Business Impact**: Enables inter‑warehouse balancing and accurate location tracking.

### CycleCountCompleted
- **Publisher**: `CycleCountService` after a physical count.
- **Subscribers**:
  - `StockReconciliationService` – creates adjustment entries.
  - `InventoryAudit` – records variances.
- **Business Impact**: Maintains inventory accuracy, identifies shrinkage.

---

## 5. **Manufacturing & Production Context**
### ProductionOrderReleased
- **Publisher**: `ProductionPlanningService` when the order is released to shop floor.
- **Subscribers**:
  - `MaterialIssueService` – allocates raw material.
  - `WorkOrderService` – creates work orders.
  - `CapacityPlanning` – updates resource load.
- **Business Impact**: Starts manufacturing execution, locks material, schedules capacity.

### WorkOrderStarted / Completed
- **Publisher**: `ShopFloorService` on status change.
- **Subscribers**:
  - `CostingEngineService` – records labor and machine usage.
  - `QualityManagement` – may trigger inspection on completion.
  - `MaintenancePlanning` – flags equipment usage.
- **Business Impact**: Captures production progress, calculates cost, and drives quality checks.

### ProductionCompleted
- **Publisher**: `ProductionOrderService` when all work orders are closed.
- **Subscribers**:
  - `InventoryService` – posts finished‑goods receipt.
  - `CostingEngineService` – finalises product cost.
  - `Finance` – posts cost of goods sold entry.
- **Business Impact**: Updates inventory, recognises manufacturing cost, and closes order.

---

## 6. **Quality Management Context**
### InspectionPerformed
- **Publisher**: `InspectionService` after a quality check.
- **Subscribers**:
  - `NCRService` – creates an NCR if inspection fails.
  - `Analytics` – updates defect KPIs.
- **Business Impact**: Ensures product compliance, triggers corrective actions when needed.

### NCRCreated
- **Publisher**: `NCRService` when a non‑conformance is recorded.
- **Subscribers**:
  - `CorrectiveActionService` – initiates CAP.
  - `MaintenanceService` – may schedule equipment repair.
  - `Reporting` – logs deviation.
- **Business Impact**: Captures defects, drives remediation, supports compliance reporting.

### CAPClosed
- **Publisher**: `CorrectiveActionService` after corrective action is verified.
- **Subscribers**:
  - `WorkOrderService` – may release blocked production work orders.
  - `Analytics` – records closure time for KPI.
- **Business Impact**: Signals resolution, enables resumed operations, and provides performance data.

---

## 7. **Human Resources & Payroll Context**
### EmployeeHired
- **Publisher**: `EmployeeService` when a new employee record becomes **Active**.
- **Subscribers**:
  - `PayrollService` – creates payroll master entry.
  - `AccessControl` – assigns default roles.
  - `OrgChartService` – updates hierarchy.
- **Business Impact**: Brings new staff into payroll, security, and organisational planning.

### LeaveApproved
- **Publisher**: `LeaveService` after manager approval.
- **Subscribers**:
  - `AttendanceService` – blocks days from attendance calculations.
  - `PayrollService` – adjusts payable for unpaid leave.
  - `ResourcePlanning` – updates capacity forecasts.
- **Business Impact**: Adjusts workforce availability and payroll calculations.

### PayrollProcessed
- **Publisher**: `PayrollService` after a payroll run is posted.
- **Subscribers**:
  - `Finance` – posts salary expense journal entry.
  - `BankTransferService` – triggers salary payments.
  - `StatutoryReporting` – generates tax filings.
- **Business Impact**: Completes remuneration cycle, fulfills statutory obligations, and updates financials.

---

## 8. **Accounting & Finance Context**
### JournalEntryPosted
- **Publisher**: `LedgerService` when a journal entry reaches **Posted** status.
- **Subscribers**:
  - `FinancialReporting` – updates balance sheet & P&L.
  - `AuditLogService` – records immutable trail.
  - `TaxComputationService` – may recalculate tax exposure.
- **Business Impact**: Provides definitive financial state, supports reporting and compliance.

### TaxReturnFiled
- **Publisher**: `TaxReturnService` after filing with authorities.
- **Subscribers**:
  - `ComplianceAudit` – verifies filing correctness.
  - `Finance` – records tax liability settlement.
- **Business Impact**: Meets regulatory deadlines, reflects tax obligations.

---

## 9. **Asset & Maintenance Management Context**
### AssetAcquired
- **Publisher**: `AssetService` when a new fixed asset is capitalised.
- **Subscribers**:
  - `DepreciationService` – creates depreciation schedule.
  - `Finance` – posts acquisition journal entry.
  - `InsuranceService` – may trigger policy creation.
- **Business Impact**: Brings asset onto balance sheet, starts depreciation, and ensures coverage.

### MaintenanceWorkOrderCreated
- **Publisher**: `MaintenancePlanningService` when a preventive or corrective work order is generated.
- **Subscribers**:
  - `WorkOrderExecutionService` – schedules technician.
  - `InventoryService` – reserves spare parts.
  - `Analytics` – tracks maintenance backlog.
- **Business Impact**: Initiates equipment upkeep, secures parts, and updates maintenance metrics.

### MaintenanceCompleted
- **Publisher**: `MaintenanceService` after work order closure.
- **Subscribers**:
  - `AssetService` – updates asset condition.
  - `CostingEngineService` – records maintenance cost.
  - `ProductionScheduling` – may adjust capacity due to downtime.
- **Business Impact**: Improves asset reliability, captures cost, and informs production planning.

---

## 10. **Reporting & Analytics Context**
### ReportGenerated
- **Publisher**: `ReportEngine` when a scheduled or ad‑hoc report finishes.
- **Subscribers**:
  - `NotificationService` – emails report link to stakeholders.
  - `AuditLogService` – records generation for compliance.
- **Business Impact**: Delivers insights, ensures auditability of reporting.

### AlertTriggered
- **Publisher**: `AlertEvaluationService` when a condition meets threshold.
- **Subscribers**:
  - `NotificationService` – pushes UI/email/SMS alerts.
  - `EscalationWorkflow` – may open a ticket.
- **Business Impact**: Provides real‑time visibility into exceptions, supports rapid response.

---

## 11. **Master Data & Multi‑Tenant Context**
### TenantProvisioned
- **Publisher**: `TenantProvisioningService` when a new tenant is set up.
- **Subscribers**:
  - `SubscriptionService` – assigns module entitlements.
  - `MasterDataSeeder` – populates default reference data.
  - `SecurityService` – creates tenant‑scoped admin user.
- **Business Impact**: Enables onboarding of a new customer, ensures isolation and proper configuration.

### SKUGenerated
- **Publisher**: `SKUGenerationService` whenever a new product code is created.
- **Subscribers**:
  - `ProductCatalog` – stores the new SKU.
  - `PricingEngine` – creates default price list entry.
- **Business Impact**: Guarantees unique product identification across tenants, supports downstream pricing and inventory.

---

## 12. **Security & Access Control Context**
### UserLoggedIn
- **Publisher**: `AuthService` after successful authentication.
- **Subscribers**:
  - `SessionManagement` – creates session token.
  - `AuditLogService` – records login event.
- **Business Impact**: Starts user session, provides audit trail for security.

### AccessDenied
- **Publisher**: `AuthorizationPolicyService` when a permission check fails.
- **Subscribers**:
  - `SecurityMonitoring` – may trigger alert.
  - `AuditLogService` – records denial.
- **Business Impact**: Enforces security policy, alerts potential misuse.

### DataRetentionExpired
- **Publisher**: `DataClassificationService` when retention period elapses.
- **Subscribers**:
  - `ArchivalService` – moves data to archive.
  - `DeletionService` – purges if required.
- **Business Impact**: Ensures compliance with legal retention requirements, reduces storage footprint.

---

*All events are immutable facts that capture a state transition. They are published by the owning aggregate or domain service and consumed by any interested bounded context through asynchronous messaging or event‑sourcing pipelines.*
