# Quality Management Database Schema Design

This document details the logical database design for the **Quality Management** module of the multi-tenant SaaS ERP. It covers inbound quality inspection at goods receipt, in-process quality checks during production, and outbound quality validation before dispatch — including structured rejection handling and corrective action tracking.

---

## 1. Quality Bounded Context Schema Mappings

---

### 1.1 QC Parameter (Quality Parameter Master)

* **Purpose**: Master library of measurable quality attributes used across inspection plans (e.g., Tensile Strength, Diameter, Surface Finish, pH Level).
* **Responsibilities**: Defines measurement types, acceptable value ranges, and units of measure for each quality characteristic.
* **Relationships**:
  * One-to-Many with `InspectionPlanLine` (where the parameter is applied).
  * One-to-Many with `InspectionResult` (actual measurements against this parameter).
* **Ownership**: Master Data (tenant-level).
* **Business Rules**:
  * Parameter codes must be unique within the tenant.
  * Numeric parameters must define both a minimum and maximum acceptable value. Attribute parameters (Pass/Fail) do not require range values.
  * Deleting a parameter is blocked if it is referenced in any active Inspection Plan.
* **Attributes**:
  * *Mandatory*: `parameter_id` (PK), `tenant_id` (FK), `parameter_code`, `parameter_name`, `measurement_type` (Numeric, Attribute, Visual), `uom` (unit of measure), `is_active`.
  * *Optional*: `min_value`, `max_value`, `target_value`, `description`.
* **Audit Fields**: `created_at`, `updated_at`, `created_by`, `updated_by`.
* **Multi-Tenant Strategy**: Isolated by `tenant_id`.
* **Index Recommendations**: Unique composite index on `(tenant_id, parameter_code)`. Index on `(tenant_id, is_active)`.

---

### 1.2 Inspection Plan

* **Purpose**: Defines which quality parameters must be checked for a specific product at a specific inspection stage.
* **Responsibilities**: Serves as the quality control template that drives auto-creation of Inspection records during GRN posting or Production Entry.
* **Relationships**:
  * Many-to-One with `Product` (product being inspected).
  * One-to-Many with `InspectionPlanLine` (parameter checkpoints per plan).
  * One-to-Many with `Inspection` (inspections executed using this plan).
* **Ownership**: Bounded Context Root (InspectionPlan Aggregate).
* **Business Rules**:
  * Only one Inspection Plan can be set as `ACTIVE` per product per inspection stage within a tenant.
  * An Inspection Plan must have at least one `InspectionPlanLine` before activation.
  * An active Inspection Plan cannot be deleted if open Inspections reference it.
* **Attributes**:
  * *Mandatory*: `plan_id` (PK), `tenant_id` (FK), `product_id` (FK), `plan_code`, `plan_name`, `inspection_stage` (InboundGRN, InProcess, OutboundDispatch), `sampling_type` (FullInspection, AQLSampling), `is_active`, `status` (Draft, Active, Obsolete).
  * *Optional*: `aql_level`, `sample_size_pct`, `description`.
* **Audit Fields**: `created_at`, `updated_at`, `created_by`, `updated_by`.
* **Multi-Tenant Strategy**: Isolated by `tenant_id`.
* **Index Recommendations**: Unique composite index on `(tenant_id, plan_code)`. Index on `(tenant_id, product_id, inspection_stage, is_active)`.

---

### 1.3 Inspection Plan Line

* **Purpose**: Represents a single quality parameter checkpoint within an Inspection Plan.
* **Responsibilities**: Overrides global parameter ranges with product-specific acceptable limits.
* **Relationships**:
  * Many-to-One with `InspectionPlan`.
  * Many-to-One with `QCParameter`.
* **Ownership**: Part of `InspectionPlan` aggregate.
* **Business Rules**:
  * The same parameter cannot appear twice on the same Inspection Plan.
  * Product-specific overrides for `min_value` and `max_value` take precedence over the global parameter defaults.
  * At least one `InspectionPlanLine` must be marked as a `critical_parameter` to activate the plan.
* **Attributes**:
  * *Mandatory*: `plan_line_id` (PK), `plan_id` (FK), `tenant_id` (FK), `parameter_id` (FK), `sequence_no`, `is_critical_parameter`.
  * *Optional*: `override_min_value`, `override_max_value`, `override_target_value`, `instructions`.
* **Audit Fields**: `created_at`, `updated_at`.
* **Multi-Tenant Strategy**: Isolated by `tenant_id`.
* **Index Recommendations**: Unique composite index on `(tenant_id, plan_id, parameter_id)`.

---

### 1.4 Inspection

* **Purpose**: An individual quality inspection event triggered for a specific batch or lot during inbound receipt, in-process operation, or outbound dispatch.
* **Responsibilities**: Tracks the inspection officer, sample quantities, outcome verdict, and links to the source document triggering the check.
* **Relationships**:
  * Many-to-One with `InspectionPlan` (template used).
  * Many-to-One with `Product`.
  * Many-to-One with `Batch` (optional, Inventory module).
  * One-to-Many with `InspectionResult` (parameter-level measurements).
  * One-to-One with `Rejection` (created when inspection fails).
* **Ownership**: Bounded Context Root (Inspection Aggregate).
* **Business Rules**:
  * An Inspection is automatically created by the system when a GRN is posted (Inbound) or a Work Order operation is marked complete (In-Process).
  * The overall verdict (`PASS` / `FAIL`) is auto-calculated based on whether all critical parameter results are within acceptable limits.
  * A failed Inspection must result in a `Rejection` record before the lot can be returned or scrapped.
* **Attributes**:
  * *Mandatory*: `inspection_id` (PK), `tenant_id` (FK), `plan_id` (FK), `product_id` (FK), `inspection_stage` (InboundGRN, InProcess, OutboundDispatch), `inspection_number`, `inspection_date`, `sample_qty`, `status` (Pending, InProgress, Passed, Failed, Waived).
  * *Optional*: `batch_id` (FK), `inspector_employee_id`, `source_doc_type` (GRN, WorkOrder, Dispatch), `source_doc_id`, `verdict_overridden_by`, `verdict_override_reason`.
* **Audit Fields**: `created_at`, `updated_at`, `created_by`.
* **Multi-Tenant Strategy**: Isolated by `tenant_id`.
* **Index Recommendations**: Unique composite index on `(tenant_id, inspection_number)`. Index on `(tenant_id, status)`, `(tenant_id, product_id)`, and `(tenant_id, source_doc_type, source_doc_id)`.

---

### 1.5 Inspection Result

* **Purpose**: Records the actual measured value for a single quality parameter within an Inspection.
* **Responsibilities**: Compares measured values against plan limits and flags individual parameter outcomes.
* **Relationships**:
  * Many-to-One with `Inspection`.
  * Many-to-One with `InspectionPlanLine`.
  * Many-to-One with `QCParameter`.
* **Ownership**: Part of `Inspection` aggregate.
* **Business Rules**:
  * Each result must correspond to a parameter defined in the linked Inspection Plan Line.
  * For `Numeric` parameters: the result is `PASS` if `min_value <= measured_value <= max_value`.
  * For `Attribute` parameters: the result is stored as a text value (`Pass` / `Fail` / `Acceptable`).
  * For `Visual` parameters: a textual observation and a pass/fail judgement are recorded.
  * Results are immutable once the parent Inspection is closed.
* **Attributes**:
  * *Mandatory*: `result_id` (PK), `inspection_id` (FK), `plan_line_id` (FK), `tenant_id` (FK), `parameter_id` (FK), `result_status` (Pass, Fail, Marginal).
  * *Optional*: `numeric_value`, `attribute_value`, `visual_observation`, `remarks`.
* **Audit Fields**: `created_at`, `recorded_by`.
* **Multi-Tenant Strategy**: Isolated by `tenant_id`.
* **Index Recommendations**: Composite index on `(tenant_id, inspection_id, parameter_id)`.

---

### 1.6 Rejection

* **Purpose**: Formally records the rejection decision for a batch or lot that has failed quality inspection.
* **Responsibilities**: Determines the disposition action (Return to Supplier, Scrap, Rework, Use As Is under deviation approval) and links to downstream processes.
* **Relationships**:
  * One-to-One with `Inspection` (source failed inspection).
  * Many-to-One with `Batch` (optional, Inventory module).
  * One-to-One with `CAPA` (corrective action raised post-rejection).
* **Ownership**: Bounded Context Root (Rejection Aggregate).
* **Business Rules**:
  * A Rejection can only be raised against an Inspection in `FAILED` status.
  * Disposition action must be confirmed before the rejected stock can be moved from the quarantine location.
  * `UseAsIs` disposition requires a written deviation approval from an authorized manager.
  * Once `CLOSED`, a Rejection is immutable.
* **Attributes**:
  * *Mandatory*: `rejection_id` (PK), `tenant_id` (FK), `inspection_id` (FK), `rejection_number`, `rejection_date`, `rejected_qty`, `disposition_action` (ReturnToSupplier, Scrap, Rework, UseAsIs), `status` (Open, DispositionPending, Closed).
  * *Optional*: `batch_id` (FK), `deviation_approval_by`, `deviation_remarks`.
* **Audit Fields**: `created_at`, `updated_at`, `created_by`, `approved_by`.
* **Multi-Tenant Strategy**: Isolated by `tenant_id`.
* **Index Recommendations**: Unique composite index on `(tenant_id, rejection_number)`. Index on `(tenant_id, status)`.

---

### 1.7 CAPA (Corrective and Preventive Action)

* **Purpose**: Tracks formal root cause analysis and corrective/preventive actions taken in response to quality failures.
* **Responsibilities**: Records investigation findings, assigned responsibilities, action plans, target dates, and effectiveness review outcomes.
* **Relationships**:
  * Many-to-One with `Rejection` (optional trigger source).
  * Many-to-One with `Inspection` (optional trigger source — for systemic patterns not tied to a single rejection).
  * One-to-Many with `CAPAAction` (individual corrective/preventive action tasks).
* **Ownership**: Bounded Context Root (CAPA Aggregate).
* **Business Rules**:
  * A CAPA must be raised if the same product fails inspection more than a configurable threshold (e.g., 3 consecutive failures) within a tenant.
  * CAPA cannot be closed until all child `CAPAAction` tasks are marked `COMPLETED`.
  * An effectiveness review is mandatory within 30 days of CAPA closure.
* **Attributes**:
  * *Mandatory*: `capa_id` (PK), `tenant_id` (FK), `capa_number`, `capa_type` (Corrective, Preventive, Both), `title`, `raised_date`, `root_cause_description`, `assigned_to_employee_id`, `target_closure_date`, `status` (Open, InProgress, PendingReview, Closed, Overdue).
  * *Optional*: `rejection_id` (FK), `inspection_id` (FK), `product_id` (FK), `effectiveness_review_date`, `effectiveness_review_notes`, `closed_by`.
* **Audit Fields**: `created_at`, `updated_at`, `created_by`.
* **Multi-Tenant Strategy**: Isolated by `tenant_id`.
* **Index Recommendations**: Unique composite index on `(tenant_id, capa_number)`. Index on `(tenant_id, status)` and `(tenant_id, target_closure_date)`.

---

### 1.8 CAPA Action (Action Task)

* **Purpose**: Individual task items within a CAPA — each representing a specific corrective or preventive step.
* **Responsibilities**: Tracks task ownership, due dates, and completion status.
* **Relationships**:
  * Many-to-One with `CAPA`.
* **Ownership**: Part of `CAPA` aggregate.
* **Business Rules**:
  * Each action must have an assigned employee and a due date.
  * Overdue actions automatically trigger email notifications to the assigned employee and their department head.
* **Attributes**:
  * *Mandatory*: `action_id` (PK), `capa_id` (FK), `tenant_id` (FK), `action_description`, `action_type` (Corrective, Preventive), `assigned_employee_id`, `due_date`, `status` (Pending, InProgress, Completed, Overdue).
  * *Optional*: `completion_notes`, `completed_at`.
* **Audit Fields**: `created_at`, `updated_at`.
* **Multi-Tenant Strategy**: Isolated by `tenant_id`.
* **Index Recommendations**: Composite index on `(tenant_id, capa_id, status)`. Index on `(tenant_id, due_date)`.

---

## 2. Quality Module Relationship Summary

```
QCParameter ──────────────────────────────┐
                                          │
InspectionPlan ──► InspectionPlanLine ────┘
      │
      └──► Inspection ──► InspectionResult ──► QCParameter
                │
                └──► Rejection ──► CAPA ──► CAPAAction
                         │
                         └── Disposition: ReturnToSupplier
                                          Scrap
                                          Rework
                                          UseAsIs (Deviation)

Trigger Sources for Inspection:
  ├── GRN Posted           (Inbound Stage)
  ├── WorkOrder Completed  (In-Process Stage)
  └── Dispatch Requested   (Outbound Stage)
```

---

## 3. Key Business Rules Summary

| Entity | Critical Rule |
|---|---|
| `QCParameter` | Unique per tenant. Deletion blocked if referenced in active plan. |
| `InspectionPlan` | One active plan per product per stage. Min one critical parameter. |
| `InspectionPlanLine` | Same parameter cannot repeat in a plan. |
| `Inspection` | Auto-created on GRN post or Work Order completion. Verdict auto-calculated. |
| `InspectionResult` | Immutable once parent Inspection is closed. |
| `Rejection` | Only raised on `FAILED` inspections. UseAsIs requires deviation approval. |
| `CAPA` | Cannot close until all action tasks are completed. Effectiveness review mandatory. |
| `CAPAAction` | Overdue triggers automated notifications to assignee and department head. |

---

## 4. Inspection Stage Trigger Map

| Stage | Triggered By | Source Document |
|---|---|---|
| InboundGRN | GRN status → `UNDER_INSPECTION` | `GoodsReceipt` |
| InProcess | WorkOrder status → `COMPLETED` | `WorkOrder` |
| OutboundDispatch | Dispatch status → `DRAFT` | `Dispatch` |

---

*Prepared by the Quality Management ERP Solution Architecture team – June 2026.*
