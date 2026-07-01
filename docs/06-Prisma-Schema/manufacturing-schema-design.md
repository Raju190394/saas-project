# Manufacturing Database Schema Design

This document details the logical database design for the **Manufacturing** module (Plan-to-Produce process) of the multi-tenant SaaS ERP. It covers the full production engineering structure from Bill of Materials through to Finished Goods receipt.

---

## 1. Manufacturing Bounded Context Schema Mappings

---

### 1.1 BOM (Bill of Materials)

* **Purpose**: Defines the complete list of raw materials, sub-assemblies, and components required to manufacture one unit of a finished product.
* **Responsibilities**: Acts as the engineering master record for production costing, material planning, and work order generation.
* **Relationships**:
  * Many-to-One with `Product` (the finished product being manufactured).
  * One-to-Many with `BOMVersion` (revision history).
* **Ownership**: Bounded Context Root (BOM Aggregate).
* **Business Rules**:
  * Only one BOM can be marked as the **default** per product within a tenant.
  * A BOM cannot be deactivated if any active Production Orders reference it.
  * Circular BOM relationships are strictly prohibited (a component cannot reference its own parent product).
* **Attributes**:
  * *Mandatory*: `bom_id` (PK), `tenant_id` (FK), `product_id` (FK), `bom_code`, `bom_name`, `uom_code`, `is_default`, `status` (Draft, Active, Obsolete).
  * *Optional*: `description`, `remarks`.
* **Audit Fields**: `created_at`, `updated_at`, `created_by`, `updated_by`.
* **Multi-Tenant Strategy**: Isolated by `tenant_id`.
* **Index Recommendations**: Unique composite index on `(tenant_id, bom_code)`. Index on `(tenant_id, product_id, is_default)`.

---

### 1.2 BOM Version

* **Purpose**: Maintains revision history of a BOM as engineering change orders occur.
* **Responsibilities**: Preserves the exact material configuration used at each production revision, enabling historical costing and traceability.
* **Relationships**:
  * Many-to-One with parent `BOM`.
  * One-to-Many with `BOMLine` (component materials at this version).
* **Ownership**: Part of `BOM` aggregate.
* **Business Rules**:
  * Only one version per BOM can be set as `CURRENT` at any given time.
  * Once a BOM Version is `APPROVED`, its lines are locked and cannot be edited. A new version must be created for further changes.
  * Version numbers must be sequential within a BOM.
* **Attributes**:
  * *Mandatory*: `bom_version_id` (PK), `bom_id` (FK), `tenant_id` (FK), `version_number`, `effective_from_date`, `status` (Draft, UnderReview, Approved, Superseded).
  * *Optional*: `effective_to_date`, `change_reason`, `approved_by`.
* **Audit Fields**: `created_at`, `updated_at`, `created_by`.
* **Multi-Tenant Strategy**: Isolated by `tenant_id`.
* **Index Recommendations**: Unique composite index on `(tenant_id, bom_id, version_number)`. Index on `(tenant_id, bom_id, status)`.

---

### 1.3 BOM Line (BOM Component)

* **Purpose**: Individual material component or sub-assembly at a specific BOM version.
* **Responsibilities**: Specifies quantities, scrap allowances, and substitution flags for each component.
* **Relationships**:
  * Many-to-One with `BOMVersion`.
  * Many-to-One with `Product` (the component material).
* **Ownership**: Part of `BOMVersion` aggregate.
* **Business Rules**:
  * Component quantities must be strictly positive.
  * Scrap percentage must be between 0 and 100.
  * A component and its parent product cannot be the same product (no self-referencing).
* **Attributes**:
  * *Mandatory*: `bom_line_id` (PK), `bom_version_id` (FK), `tenant_id` (FK), `component_product_id` (FK), `qty_required`, `uom_code`, `scrap_pct` (default 0.00).
  * *Optional*: `is_substitute`, `substitute_for_line_id` (FK), `remarks`.
* **Audit Fields**: `created_at`, `updated_at`.
* **Multi-Tenant Strategy**: Isolated by `tenant_id`.
* **Index Recommendations**: Composite index on `(tenant_id, bom_version_id, component_product_id)`.

---

### 1.4 Routing

* **Purpose**: Defines the sequence of manufacturing operations to convert raw materials into a finished product.
* **Responsibilities**: Maps the production path, operation time standards, and work center assignments.
* **Relationships**:
  * Many-to-One with `Product` (finished product).
  * One-to-Many with `RoutingOperation` (ordered operation steps).
* **Ownership**: Bounded Context Root (Routing Aggregate).
* **Business Rules**:
  * Only one Routing can be marked as **default** per product within the tenant.
  * A Routing must have at least one `RoutingOperation` before it can be activated.
* **Attributes**:
  * *Mandatory*: `routing_id` (PK), `tenant_id` (FK), `product_id` (FK), `routing_code`, `routing_name`, `is_default`, `status` (Draft, Active, Obsolete).
  * *Optional*: `description`.
* **Audit Fields**: `created_at`, `updated_at`, `created_by`, `updated_by`.
* **Multi-Tenant Strategy**: Isolated by `tenant_id`.
* **Index Recommendations**: Unique composite index on `(tenant_id, routing_code)`. Index on `(tenant_id, product_id, is_default)`.

---

### 1.5 Operation

* **Purpose**: Master library of manufacturing process steps (e.g., Cutting, Welding, Assembly, Painting).
* **Responsibilities**: Stores standard time norms and cost rates for process costing.
* **Relationships**:
  * One-to-Many with `RoutingOperation` (used in routings).
  * Many-to-One with `WorkCenter` (default work center for this operation type).
* **Ownership**: Master Data (tenant-level).
* **Business Rules**:
  * Operation codes must be unique within the tenant.
  * Standard machine time and labor time must be non-negative values.
* **Attributes**:
  * *Mandatory*: `operation_id` (PK), `tenant_id` (FK), `operation_code`, `operation_name`, `default_work_center_id` (FK), `std_machine_time_min`, `std_labor_time_min`.
  * *Optional*: `setup_time_min`, `cost_rate_per_hour`, `description`.
* **Audit Fields**: `created_at`, `updated_at`, `created_by`, `updated_by`.
* **Multi-Tenant Strategy**: Isolated by `tenant_id`.
* **Index Recommendations**: Unique composite index on `(tenant_id, operation_code)`.

---

### 1.6 Routing Operation

* **Purpose**: Represents a specific operation step within a routing, with defined sequence and work center assignment.
* **Relationships**:
  * Many-to-One with `Routing`.
  * Many-to-One with `Operation`.
  * Many-to-One with `WorkCenter`.
* **Ownership**: Part of `Routing` aggregate.
* **Business Rules**:
  * Sequence numbers must be unique within a routing and must be positive integers.
* **Attributes**:
  * *Mandatory*: `routing_op_id` (PK), `routing_id` (FK), `tenant_id` (FK), `operation_id` (FK), `work_center_id` (FK), `sequence_no`, `planned_machine_time_min`, `planned_labor_time_min`.
  * *Optional*: `setup_time_min`, `overlap_pct`.
* **Audit Fields**: `created_at`, `updated_at`.
* **Multi-Tenant Strategy**: Isolated by `tenant_id`.
* **Index Recommendations**: Unique composite index on `(tenant_id, routing_id, sequence_no)`.

---

### 1.7 Work Center

* **Purpose**: Physical production stations or departments where manufacturing operations are performed.
* **Responsibilities**: Tracks capacity, shift availability, and cost rates for machine loading and scheduling.
* **Relationships**:
  * Many-to-One with `Plant` (Core module).
  * One-to-Many with `Machine` (assets deployed at this center).
  * One-to-Many with `Operation` (operations typically run here).
  * One-to-Many with `WorkOrderOperation` (actual scheduling).
* **Ownership**: Master Data (tenant-level).
* **Business Rules**:
  * An inactive Work Center cannot be assigned to new work orders.
  * Capacity hours per day must be a positive non-zero value.
* **Attributes**:
  * *Mandatory*: `work_center_id` (PK), `tenant_id` (FK), `work_center_code`, `work_center_name`, `plant_id` (FK), `capacity_hours_per_day`, `is_active`.
  * *Optional*: `cost_rate_per_hour`, `efficiency_pct` (default 100), `description`.
* **Audit Fields**: `created_at`, `updated_at`, `created_by`, `updated_by`.
* **Multi-Tenant Strategy**: Isolated by `tenant_id`.
* **Index Recommendations**: Unique composite index on `(tenant_id, work_center_code)`. Index on `(tenant_id, plant_id, is_active)`.

---

### 1.8 Machine

* **Purpose**: Individual machine or equipment asset linked to a Work Center.
* **Responsibilities**: Tracks asset health, capacity, and production assignment for machine-level OEE reporting.
* **Relationships**:
  * Many-to-One with `WorkCenter`.
* **Ownership**: Part of `WorkCenter` aggregate / links to Asset Management module.
* **Business Rules**:
  * Machine codes must be unique within the tenant.
  * A machine under `MAINTENANCE` status cannot be scheduled for new work orders.
* **Attributes**:
  * *Mandatory*: `machine_id` (PK), `tenant_id` (FK), `work_center_id` (FK), `machine_code`, `machine_name`, `status` (Active, UnderMaintenance, Idle, Decommissioned).
  * *Optional*: `manufacturer`, `model_number`, `purchase_date`, `capacity_units_per_hour`.
* **Audit Fields**: `created_at`, `updated_at`, `created_by`.
* **Multi-Tenant Strategy**: Isolated by `tenant_id`.
* **Index Recommendations**: Unique composite index on `(tenant_id, machine_code)`. Index on `(tenant_id, work_center_id, status)`.

---

### 1.9 Production Plan

* **Purpose**: Strategic monthly or weekly production targets derived from Sales Orders or Demand Forecasts.
* **Responsibilities**: Aggregates planned quantities for finished products and drives Work Order generation.
* **Relationships**:
  * One-to-Many with `ProductionPlanLine` (individual product targets).
  * One-to-Many with `ProductionOrder` (generated from plan).
* **Ownership**: Bounded Context Root (ProductionPlan Aggregate).
* **Business Rules**:
  * A Production Plan cannot be edited once its status is `RELEASED`.
  * Planned quantities must be positive non-zero values.
* **Attributes**:
  * *Mandatory*: `plan_id` (PK), `tenant_id` (FK), `plan_number`, `plan_period_start`, `plan_period_end`, `status` (Draft, Released, Completed, Cancelled).
  * *Optional*: `remarks`.
* **Audit Fields**: `created_at`, `updated_at`, `created_by`, `approved_by`.
* **Multi-Tenant Strategy**: Isolated by `tenant_id`.
* **Index Recommendations**: Unique composite index on `(tenant_id, plan_number)`. Index on `(tenant_id, status)`.

---

### 1.10 Production Order

* **Purpose**: Authorization to produce a specific quantity of a finished product.
* **Responsibilities**: Locks BOM Version and Routing for the production run and drives Work Order generation.
* **Relationships**:
  * Many-to-One with `ProductionPlan` (optional source plan).
  * Many-to-One with `BOMVersion` (material specification).
  * Many-to-One with `Routing` (operation sequence).
  * One-to-Many with `WorkOrder` (operation-level tasks).
  * One-to-Many with `MaterialIssue` (raw material withdrawals).
  * One-to-Many with `ProductionEntry` (production reporting).
  * One-to-Many with `FinishedGoodsReceipt` (output to inventory).
* **Ownership**: Bounded Context Root (ProductionOrder Aggregate).
* **Business Rules**:
  * A Production Order cannot be created if the referenced BOM Version is not in `APPROVED` status.
  * Once a Production Order is `RELEASED`, the BOM Version and Routing references are frozen.
  * Closing a Production Order triggers a variance posting between planned and actual material consumption.
* **Attributes**:
  * *Mandatory*: `production_order_id` (PK), `tenant_id` (FK), `product_id` (FK), `bom_version_id` (FK), `routing_id` (FK), `order_number`, `order_date`, `planned_qty`, `actual_produced_qty` (default 0), `planned_start_date`, `planned_end_date`, `status` (Draft, Released, InProgress, Completed, Cancelled).
  * *Optional*: `plan_id` (FK), `actual_start_date`, `actual_end_date`, `sales_order_id`.
* **Audit Fields**: `created_at`, `updated_at`, `created_by`, `approved_by`.
* **Multi-Tenant Strategy**: Isolated by `tenant_id`.
* **Index Recommendations**: Unique composite index on `(tenant_id, order_number)`. Index on `(tenant_id, status)` and `(tenant_id, product_id)`.

---

### 1.11 Work Order

* **Purpose**: Operation-level task card derived from a Production Order for a specific routing step.
* **Responsibilities**: Tracks machine assignment, planned and actual times, and operator details.
* **Relationships**:
  * Many-to-One with `ProductionOrder`.
  * Many-to-One with `RoutingOperation`.
  * Many-to-One with `WorkCenter`.
  * Many-to-One with `Machine` (optional).
* **Ownership**: Part of `ProductionOrder` aggregate.
* **Business Rules**:
  * A Work Order cannot start before its predecessor (based on routing sequence) is completed unless overlap is configured.
  * Actual machine time and labor time are captured upon completion.
* **Attributes**:
  * *Mandatory*: `work_order_id` (PK), `tenant_id` (FK), `production_order_id` (FK), `routing_op_id` (FK), `work_center_id` (FK), `sequence_no`, `planned_qty`, `planned_start_datetime`, `planned_end_datetime`, `status` (Queued, InProgress, Completed, OnHold, Cancelled).
  * *Optional*: `machine_id` (FK), `actual_start_datetime`, `actual_end_datetime`, `actual_machine_time_min`, `actual_labor_time_min`, `operator_employee_id`.
* **Audit Fields**: `created_at`, `updated_at`, `created_by`.
* **Multi-Tenant Strategy**: Isolated by `tenant_id`.
* **Index Recommendations**: Composite index on `(tenant_id, production_order_id, sequence_no)`. Index on `(tenant_id, work_center_id, status)`.

---

### 1.12 Material Issue

* **Purpose**: Records the physical withdrawal of raw materials from the warehouse to the production floor.
* **Responsibilities**: Matches component withdrawals to BOM requirements and triggers inventory deductions.
* **Relationships**:
  * Many-to-One with `ProductionOrder`.
  * One-to-Many with `MaterialIssueLine` (individual component withdrawals).
* **Ownership**: Bounded Context Root (MaterialIssue Aggregate).
* **Business Rules**:
  * Issued quantities cannot exceed the BOM-calculated requirement plus the allowed over-issue tolerance (tenant-configured, default 5%).
  * Posting a Material Issue triggers a `StockMovement` of type `PRODUCTION_ISSUE` in the Inventory module.
* **Attributes**:
  * *Mandatory*: `material_issue_id` (PK), `tenant_id` (FK), `production_order_id` (FK), `issue_number`, `issue_date`, `status` (Draft, Posted, Reversed).
  * *Optional*: `remarks`.
* **Audit Fields**: `created_at`, `updated_at`, `created_by`.
* **Multi-Tenant Strategy**: Isolated by `tenant_id`.
* **Index Recommendations**: Unique composite index on `(tenant_id, issue_number)`. Index on `(tenant_id, production_order_id)`.

---

### 1.13 Production Entry (Production Reporting)

* **Purpose**: Records actual production output quantities per shift or per work order completion.
* **Responsibilities**: Captures good quantities produced, scrap generated, and rework quantities flagged.
* **Relationships**:
  * Many-to-One with `ProductionOrder`.
  * Many-to-One with `WorkOrder` (optional operation-level link).
  * One-to-Many with `ScrapEntry` (scrap detail).
  * One-to-Many with `ReworkEntry` (rework detail).
* **Ownership**: Bounded Context Root (ProductionEntry Aggregate).
* **Business Rules**:
  * `good_qty + scrap_qty + rework_qty` must equal `reported_qty`.
  * Reported quantities cannot exceed the remaining planned quantity of the parent Production Order.
* **Attributes**:
  * *Mandatory*: `production_entry_id` (PK), `tenant_id` (FK), `production_order_id` (FK), `entry_number`, `entry_date`, `reported_qty`, `good_qty`, `scrap_qty`, `rework_qty`, `status` (Draft, Posted, Reversed).
  * *Optional*: `work_order_id` (FK), `shift`, `operator_employee_id`, `remarks`.
* **Audit Fields**: `created_at`, `updated_at`, `created_by`.
* **Multi-Tenant Strategy**: Isolated by `tenant_id`.
* **Index Recommendations**: Unique composite index on `(tenant_id, entry_number)`. Index on `(tenant_id, production_order_id)`.

---

### 1.14 Scrap

* **Purpose**: Records quantities and materials declared as scrap during manufacturing.
* **Responsibilities**: Tracks scrap reason codes and triggers inventory deduction and cost variance.
* **Relationships**:
  * Many-to-One with `ProductionEntry`.
  * Many-to-One with `ProductionOrder`.
* **Ownership**: Part of `ProductionEntry` aggregate.
* **Business Rules**:
  * Scrap quantities cannot be negative.
  * Scrap entries trigger a `StockMovement` deduction from WIP inventory.
  * Scrap value is expensed to the Production Variance account in the General Ledger.
* **Attributes**:
  * *Mandatory*: `scrap_id` (PK), `tenant_id` (FK), `production_entry_id` (FK), `production_order_id` (FK), `scrap_product_id` (FK), `scrap_qty`, `scrap_reason_code`, `scrap_uom`.
  * *Optional*: `scrap_value`, `batch_id`.
* **Audit Fields**: `created_at`, `created_by`.
* **Multi-Tenant Strategy**: Isolated by `tenant_id`.
* **Index Recommendations**: Composite index on `(tenant_id, production_entry_id)`.

---

### 1.15 Rework

* **Purpose**: Tracks items requiring additional processing before they qualify as finished goods.
* **Responsibilities**: Creates re-routing tasks and monitors rework completion rates.
* **Relationships**:
  * Many-to-One with `ProductionEntry`.
  * Many-to-One with `ProductionOrder`.
  * Many-to-One with `WorkCenter` (rework station).
* **Ownership**: Part of `ProductionEntry` aggregate.
* **Business Rules**:
  * Rework quantities must result in either `good_qty` or `scrap_qty` upon closure.
  * A rework record cannot remain open once the parent Production Order is closed.
* **Attributes**:
  * *Mandatory*: `rework_id` (PK), `tenant_id` (FK), `production_entry_id` (FK), `production_order_id` (FK), `rework_qty`, `rework_reason`, `rework_work_center_id` (FK), `status` (Pending, InProgress, Completed, Scrapped).
  * *Optional*: `converted_good_qty`, `converted_scrap_qty`, `completed_at`.
* **Audit Fields**: `created_at`, `updated_at`, `created_by`.
* **Multi-Tenant Strategy**: Isolated by `tenant_id`.
* **Index Recommendations**: Composite index on `(tenant_id, production_order_id, status)`.

---

### 1.16 Finished Goods Receipt

* **Purpose**: Records the formal transfer of manufactured finished goods from the production floor into the warehouse.
* **Responsibilities**: Triggers inventory stock increase and links to the Production Order for variance analysis.
* **Relationships**:
  * Many-to-One with `ProductionOrder`.
  * Many-to-One with `ProductionEntry` (source reporting record).
  * Many-to-One with `Location` (target warehouse bin, Inventory module).
* **Ownership**: Bounded Context Root (FinishedGoodsReceipt Aggregate).
* **Business Rules**:
  * Received quantities cannot exceed the `good_qty` reported in linked Production Entries.
  * Posting a Finished Goods Receipt triggers a `StockMovement` of type `PRODUCTION_RECEIPT` in the Inventory module.
  * Batch numbers are automatically assigned per tenant numbering rules upon receipt posting.
* **Attributes**:
  * *Mandatory*: `fg_receipt_id` (PK), `tenant_id` (FK), `production_order_id` (FK), `receipt_number`, `receipt_date`, `product_id` (FK), `received_qty`, `dest_location_id` (FK), `status` (Draft, Posted, Reversed).
  * *Optional*: `production_entry_id` (FK), `batch_id` (FK), `unit_cost_at_receipt`.
* **Audit Fields**: `created_at`, `updated_at`, `created_by`.
* **Multi-Tenant Strategy**: Isolated by `tenant_id`.
* **Index Recommendations**: Unique composite index on `(tenant_id, receipt_number)`. Index on `(tenant_id, production_order_id)`.

---

## 2. Manufacturing Module Relationship Summary

```
BOM ──────────────────► BOMVersion ──► BOMLine ──► Component Product
 │
 └──► Product (Finished Good)
                │
                └──► Routing ──► RoutingOperation ──► Operation
                                        │
                                        └──► WorkCenter ──► Machine

ProductionPlan ──► ProductionOrder ──┬──► WorkOrder
                        │            ├──► MaterialIssue ──► MaterialIssueLine
                        │            ├──► ProductionEntry ──┬──► ScrapEntry
                        │            │                      └──► ReworkEntry
                        │            └──► FinishedGoodsReceipt ──► Inventory (StockMovement)
                        │
                        ├── BOMVersion (frozen at release)
                        └── Routing (frozen at release)
```

---

## 3. Key Business Rules Summary

| Entity | Critical Rule |
|---|---|
| BOM | One default per product. No circular component references. |
| BOM Version | Approved versions are immutable. One CURRENT version per BOM. |
| Routing | At least one operation required before activation. |
| Work Center | Inactive centers cannot receive new work orders. |
| Production Order | BOM Version must be APPROVED before order creation. Frozen on release. |
| Work Order | Predecessor must be complete unless overlap is configured. |
| Material Issue | Cannot exceed BOM requirement + over-issue tolerance. |
| Production Entry | `good_qty + scrap_qty + rework_qty = reported_qty`. |
| Scrap | Triggers GL variance expense posting. |
| Rework | Must result in good or scrap upon closure. |
| Finished Goods Receipt | Cannot exceed reported `good_qty`. Triggers stock increase. |

---

*Prepared by the Manufacturing ERP Solution Architecture team – June 2026.*
