# Maintenance Management Database Schema Design

This document details the logical database design for the **Maintenance Management** module of the multi-tenant SaaS ERP. It covers machine maintenance requests, preventive maintenance templates, breakdown logging (MTTR/MTBF metrics), annual maintenance contracts (AMC), and technician service logs.

---

## 1. Maintenance Bounded Context Schema Mappings

---

### 1.1 Machine (Equipment Master)

* **Purpose**: Represents physical machinery, tools, or production lines on the shop floor that require calibration, servicing, or repair.
* **Responsibilities**: Serves as the master catalog for critical equipment, storing operating thresholds, warranty info, and tracking status.
* **Relationships**:
  * Many-to-One with `WorkCenter` (Manufacturing module — location on the floor).
  * One-to-Many with `MaintenanceRequest` (problems reported).
  * One-to-Many with `PreventiveMaintenance` (scheduled checks).
  * One-to-Many with `Breakdown` (unplanned failures).
  * Many-to-One with `Asset` (optional — links to the Fixed Asset registry for depreciation/capitalised maintenance).
* **Ownership**: Bounded Context Root (Machine Aggregate). Shared with Manufacturing.
* **Business Rules**:
  * Machine codes must be unique within the tenant.
  * Status changes (e.g., `Active` to `Breakdown`) must be triggered automatically upon posting a Breakdown log or resolved via Service Log.
  * A machine cannot be retired if it has active open maintenance requests.
* **Attributes**:
  * *Mandatory*: `machine_id` (PK), `tenant_id` (FK), `machine_code`, `machine_name`, `status` (Active, Breakdown, UnderMaintenance, Idle, Retired).
  * *Optional*: `work_center_id` (FK), `asset_id` (FK), `serial_number`, `manufacturer`, `model_no`, `installation_date`, `warranty_expiry`, `criticality` (Low, Medium, High).
* **Audit Fields**: `created_at`, `updated_at`, `created_by`, `updated_by`.
* **Multi-Tenant Strategy**: Isolated by `tenant_id`.
* **Index Recommendations**: Unique composite index on `(tenant_id, machine_code)`. Index on `(tenant_id, status)`.

---

### 1.2 Maintenance Request

* **Purpose**: Records a request for machine inspection or repair raised by shop floor operators or automated monitoring systems.
* **Responsibilities**: Tracks the reported problem, priority level, reported time, and assigns technicians.
* **Relationships**:
  * Many-to-One with `Machine` (affected equipment).
  * Many-to-One with `Employee` (HRMS module — operator raising request).
  * One-to-Many with `ServiceLog` (actions taken to resolve the request).
* **Ownership**: Bounded Context Root (MaintenanceRequest Aggregate).
* **Business Rules**:
  * Request priority controls the response SLA window (e.g., Critical = 1 hour, Low = 24 hours).
  * Cannot close a request without at least one completed `ServiceLog` record.
  * Assigning a technician shifts the status to `Assigned`.
* **Attributes**:
  * *Mandatory*: `request_id` (PK), `tenant_id` (FK), `machine_id` (FK), `request_number`, `request_date`, `description`, `priority` (Low, Medium, High, Critical), `status` (Open, Assigned, InProgress, Resolved, Cancelled).
  * *Optional*: `reported_by_employee_id` (FK), `assigned_technician_id` (FK — employee), `target_resolution_date`.
* **Audit Fields**: `created_at`, `updated_at`.
* **Multi-Tenant Strategy**: Isolated by `tenant_id`.
* **Index Recommendations**: Unique composite index on `(tenant_id, request_number)`. Index on `(tenant_id, machine_id, status)`.

---

### 1.3 Maintenance Contract (AMC - Annual Maintenance Contract)

* **Purpose**: Manages service contracts (AMCs) signed with external equipment manufacturers or specialized service vendors.
* **Responsibilities**: Tracks validity periods, cost terms, SLA terms, coverage boundaries, and renewal notices.
* **Relationships**:
  * Many-to-One with `Supplier` (Purchase module — service provider).
  * One-to-Many with `Machine` (machines covered under the contract).
* **Ownership**: Bounded Context Root (MaintenanceContract Aggregate).
* **Business Rules**:
  * Contract start date must be earlier than the end date.
  * Must support notification alerts 30 days before contract expiry.
  * Cannot link retired machines to an active AMC.
* **Attributes**:
  * *Mandatory*: `contract_id` (PK), `tenant_id` (FK), `supplier_id` (FK), `contract_number`, `contract_name`, `start_date`, `end_date`, `contract_value`, `status` (Draft, Active, Expired, Terminated).
  * *Optional*: `sla_terms`, `renewal_terms`, `remarks`.
* **Audit Fields**: `created_at`, `updated_at`, `created_by`.
* **Multi-Tenant Strategy**: Isolated by `tenant_id`.
* **Index Recommendations**: Unique composite index on `(tenant_id, contract_number)`. Index on `(tenant_id, supplier_id, status)`.

---

### 1.4 Preventive Maintenance

* **Purpose**: Standard schedule definitions for routine, periodic machine checks (e.g., lubrication, calibration, filter changes).
* **Responsibilities**: Controls service frequency, generates maintenance checklists, and schedules the next service date.
* **Relationships**:
  * Many-to-One with `Machine`.
  * One-to-Many with `ServiceLog` (actual service instances generated from this plan).
* **Ownership**: Part of `Machine` aggregate / Preventive Maintenance.
* **Business Rules**:
  * Frequency can be days-based (e.g., every 30 days) or run-hour based (e.g., every 500 operating hours).
  * Next due date must be automatically updated upon completion of the current cycle's `ServiceLog`.
  * Auto-generation: The system auto-triggers a Maintenance Request in `OPEN` status 5 days prior to the `next_due_date`.
* **Attributes**:
  * *Mandatory*: `preventive_id` (PK), `tenant_id` (FK), `machine_id` (FK), `task_name`, `frequency_type` (Days, OperatingHours), `frequency_value`, `status` (Active, Suspended).
  * *Optional*: `last_service_date`, `next_due_date`, `checklist_json` (structural validation items), `assigned_employee_id` (FK).
* **Audit Fields**: `created_at`, `updated_at`, `created_by`.
* **Multi-Tenant Strategy**: Isolated by `tenant_id`.
* **Index Recommendations**: Composite index on `(tenant_id, machine_id, next_due_date)`.

---

### 1.5 Breakdown

* **Purpose**: Records unplanned machine failures and track key reliability metrics like MTTR (Mean Time to Repair) and MTBF (Mean Time Between Failures).
* **Responsibilities**: Captures failure causes, exact downtime start/end times, and calculates total machinery stoppage costs.
* **Relationships**:
  * Many-to-One with `Machine` (failed equipment).
  * Many-to-One with `MaintenanceRequest` (reconciliation link).
  * One-to-Many with `ServiceLog` (repair activity).
* **Ownership**: Bounded Context Root (Breakdown Aggregate).
* **Business Rules**:
  * **Downtime Calculation**: `total_downtime_minutes = downtime_end - downtime_start`.
  * Posting a breakdown automatically forces the machine status to `BREAKDOWN`.
  * Machine status is restored to `ACTIVE` only when the breakdown is marked `RESOLVED` and repair work is signed off.
  * Breakdown logs are immutable once marked `RESOLVED` to preserve compliance and calculation accuracy.
* **Attributes**:
  * *Mandatory*: `breakdown_id` (PK), `tenant_id` (FK), `machine_id` (FK), `breakdown_number`, `downtime_start`, `failure_reason`, `status` (Reported, InRepair, Resolved).
  * *Optional*: `request_id` (FK), `downtime_end`, `total_downtime_minutes`, `root_cause_analysis`, `production_loss_cost`.
* **Audit Fields**: `created_at`, `updated_at`, `reported_by_employee_id` (FK).
* **Multi-Tenant Strategy**: Isolated by `tenant_id`.
* **Index Recommendations**: Unique composite index on `(tenant_id, breakdown_number)`. Index on `(tenant_id, machine_id, status)`.

---

### 1.6 Service Log

* **Purpose**: Records the actual service, inspection, or repair work completed on a machine.
* **Responsibilities**: Tracks technician time, spares consumed, actual costs, and calibration signatures.
* **Relationships**:
  * Many-to-One with `Machine`.
  * Many-to-One with `MaintenanceRequest` (optional).
  * Many-to-One with `PreventiveMaintenance` (optional).
  * Many-to-One with `Breakdown` (optional).
* **Ownership**: Part of the maintenance activity execution.
* **Business Rules**:
  * Service logs are **immutable records** once finalized (no edits allowed to spare parts or hours worked).
  * Calibration/service must record whether the machine passed or failed safety parameters.
  * If spare parts are consumed: must record batch numbers and trigger stock issue requests from inventory.
* **Attributes**:
  * *Mandatory*: `service_log_id` (PK), `tenant_id` (FK), `machine_id` (FK), `service_date`, `service_type` (Preventive, BreakdownRepair, Calibration, RegularService), `technician_employee_id` (FK), `work_hours_spent`, `status` (Draft, Finalized).
  * *Optional*: `request_id` (FK), `preventive_id` (FK), `breakdown_id` (FK), `spares_consumed_json` (parts details for stock mapping), `service_cost`, `calibration_passed`, `remarks`.
* **Audit Fields**: `created_at`, `finalized_at`, `finalized_by`.
* **Multi-Tenant Strategy**: Isolated by `tenant_id`.
* **Index Recommendations**: Composite index on `(tenant_id, machine_id, service_date DESC)`. Index on `(tenant_id, technician_employee_id)`.

---

## 2. Maintenance Module Relationship Summary

```
Supplier (AMC Provider) ────────┐
                                │
Machine ◄── MaintenanceContract ┘
  │  │
  │  ├──► PreventiveMaintenance (1:N schedules)
  │  │
  │  ├──► MaintenanceRequest ──► ServiceLog (resolution)
  │  │
  │  └──► Breakdown ───────────► ServiceLog (resolution & repair)
  │
  └──► ServiceLog ──► Inventory Spares (Stock Issue)
```

---

## 3. Reliability Metrics Calculations (OEE Feed)

* **Mean Time to Repair (MTTR)**:
  $$\text{MTTR} = \frac{\sum \text{Total Downtime Minutes}}{\text{Number of Breakdown Incidents}}$$
* **Mean Time Between Failures (MTBF)**:
  $$\text{MTBF} = \frac{\text{Total Operating Minutes} - \sum \text{Total Downtime Minutes}}{\text{Number of Breakdown Incidents}}$$

---

## 4. Key Business Rules Summary

| Entity | Critical Rule |
|---|---|
| `Machine` | Status linked to breakdown postings. Cannot retire with open requests. |
| `MaintenanceRequest` | Close requires at least one completed service log. Priorities dictate SLA target dates. |
| `MaintenanceContract` | Renewal warnings triggered 30 days prior to end date. |
| `PreventiveMaintenance` | Schedules auto-generate requests 5 days before due date. Frequency updates on service completion. |
| `Breakdown` | Immutable once resolved. Forces machine status to `BREAKDOWN`. |
| `ServiceLog` | Immutable once finalized. Triggers stock issues for spares consumed. |

---

*Prepared by the Maintenance Management ERP Solution Architecture team – June 2026.*
