# HRMS Database Schema Design

This document details the logical database design for the **Human Resource Management System (HRMS)** module of the multi-tenant SaaS ERP. It covers the core workforce management structure from employee onboarding through attendance tracking, supporting payroll processing and workforce analytics.

---

## 1. HRMS Bounded Context Schema Mappings

---

### 1.1 Department

* **Purpose**: Organizational grouping of employees for cost center allocation, reporting hierarchy, and workforce planning.
* **Responsibilities**: Defines reporting chains, department heads, and budget cost center codes.
* **Relationships**:
  * Many-to-One with `Branch` (Core module — which company branch the department belongs to).
  * One-to-Many with `Employee` (employees assigned to this department).
  * One-to-Many with `Designation` (job titles classified under this department).
  * Self-referencing Many-to-One with `Department` (`parent_department_id` for nested org charts).
* **Ownership**: Master Data (tenant-level).
* **Business Rules**:
  * Department codes must be unique within the tenant.
  * A department cannot be deactivated if it has active employees assigned.
  * Circular parent-child relationships are strictly prohibited.
* **Attributes**:
  * *Mandatory*: `department_id` (PK), `tenant_id` (FK), `branch_id` (FK), `department_code`, `department_name`, `cost_center_code`, `is_active`.
  * *Optional*: `parent_department_id` (FK — self), `head_employee_id` (FK), `description`.
* **Audit Fields**: `created_at`, `updated_at`, `created_by`, `updated_by`.
* **Multi-Tenant Strategy**: Isolated by `tenant_id`.
* **Index Recommendations**: Unique composite index on `(tenant_id, department_code)`. Index on `(tenant_id, branch_id, is_active)`.

---

### 1.2 Designation

* **Purpose**: Job title or role classification within the organizational hierarchy.
* **Responsibilities**: Defines grade levels, employment category, and links to payroll grade bands.
* **Relationships**:
  * Many-to-One with `Department` (the department this designation primarily belongs to).
  * One-to-Many with `Employee` (employees holding this designation).
* **Ownership**: Master Data (tenant-level).
* **Business Rules**:
  * Designation codes must be unique within the tenant.
  * A designation cannot be deleted if employees are currently assigned to it.
* **Attributes**:
  * *Mandatory*: `designation_id` (PK), `tenant_id` (FK), `department_id` (FK), `designation_code`, `designation_name`, `grade_level`, `is_active`.
  * *Optional*: `employment_category` (Permanent, Contractual, Probation, Apprentice), `description`.
* **Audit Fields**: `created_at`, `updated_at`, `created_by`, `updated_by`.
* **Multi-Tenant Strategy**: Isolated by `tenant_id`.
* **Index Recommendations**: Unique composite index on `(tenant_id, designation_code)`.

---

### 1.3 Employee

* **Purpose**: Core employee identity record representing every person employed within the organization.
* **Responsibilities**: Houses the official employment record, joining date, reporting structure, and employment lifecycle status.
* **Relationships**:
  * Many-to-One with `Department` (current posting).
  * Many-to-One with `Designation` (current job title).
  * Many-to-One with `Shift` (assigned work schedule).
  * Many-to-One with `Employee` (self-referencing `reporting_manager_id`).
  * One-to-One with `EmployeeProfile` (extended personal details).
  * One-to-Many with `EmployeeBank` (bank disbursement accounts).
  * One-to-Many with `AttendanceDeviceLog` (biometric punch records).
* **Ownership**: Bounded Context Root (Employee Aggregate).
* **Business Rules**:
  * Employee code must be unique within the tenant.
  * Date of joining cannot be a future date.
  * An employee cannot report to themselves (self-referencing manager blocked).
  * Deactivating an employee (resigned / terminated) must trigger a separation workflow and block payroll processing.
  * PAN must be unique per tenant to prevent duplicate tax profiles.
* **Attributes**:
  * *Mandatory*: `employee_id` (PK), `tenant_id` (FK), `department_id` (FK), `designation_id` (FK), `shift_id` (FK), `employee_code`, `first_name`, `last_name`, `personal_email`, `official_email`, `mobile`, `gender` (Male, Female, Other), `date_of_birth`, `date_of_joining`, `employment_status` (Active, Probation, Suspended, Resigned, Terminated).
  * *Optional*: `reporting_manager_id` (FK — self), `pan`, `aadhaar_masked`, `uan` (PF Universal Account Number).
* **Audit Fields**: `created_at`, `updated_at`, `created_by`, `updated_by`.
* **Multi-Tenant Strategy**: Isolated by `tenant_id`.
* **Index Recommendations**: Unique composite index on `(tenant_id, employee_code)` and `(tenant_id, pan)`. Index on `(tenant_id, department_id, employment_status)`.

---

### 1.4 Employee Profile

* **Purpose**: Extended personal, statutory, and qualification details of an employee.
* **Responsibilities**: Stores PF, ESI, MLWF statutory identifiers, address details, emergency contact, and education qualifications.
* **Relationships**:
  * One-to-One with `Employee` (each employee has exactly one profile).
* **Ownership**: Part of `Employee` aggregate.
* **Business Rules**:
  * Only one profile record is allowed per employee.
  * Blood group and emergency contact are recommended to be filled during onboarding.
  * PF account number must be validated against the UAN format (12 digits).
* **Attributes**:
  * *Mandatory*: `profile_id` (PK), `employee_id` (FK — unique), `tenant_id` (FK), `permanent_address`, `current_address`.
  * *Optional*: `blood_group`, `marital_status` (Single, Married, Divorced, Widowed), `nationality`, `emergency_contact_name`, `emergency_contact_phone`, `highest_qualification`, `pf_account_number`, `esi_number`, `mlwf_applicable`, `disability_status`, `profile_photo_url`.
* **Audit Fields**: `created_at`, `updated_at`.
* **Multi-Tenant Strategy**: Isolated by `tenant_id`.
* **Index Recommendations**: Unique index on `employee_id`.

---

### 1.5 Employee Bank

* **Purpose**: Records employee bank account details for salary disbursement.
* **Responsibilities**: Maintains bank account numbers, IFSC codes, and primary account flags.
* **Relationships**:
  * Many-to-One with `Employee`.
* **Ownership**: Part of `Employee` aggregate.
* **Business Rules**:
  * Only one bank account per employee can be designated as `is_primary = true` for salary disbursement.
  * Bank account numbers and IFSC codes are stored securely (masked display, encrypted at rest).
  * A minimum of one active bank account is required for payroll processing.
* **Attributes**:
  * *Mandatory*: `bank_id` (PK), `employee_id` (FK), `tenant_id` (FK), `account_holder_name`, `account_number`, `ifsc_code`, `bank_name`, `branch_name`, `account_type` (Savings, Current), `is_primary`, `is_verified`.
  * *Optional*: `verification_date`, `cancelled_cheque_url`.
* **Audit Fields**: `created_at`, `updated_at`, `created_by`.
* **Multi-Tenant Strategy**: Isolated by `tenant_id`.
* **Index Recommendations**: Composite index on `(tenant_id, employee_id, is_primary)`.

---

### 1.6 Shift

* **Purpose**: Defines work schedule templates including standard hours, break durations, and overtime eligibility.
* **Responsibilities**: Assigns shift timing parameters used to calculate attendance hours and overtime wages.
* **Relationships**:
  * One-to-Many with `Employee` (employees following this shift schedule).
* **Ownership**: Master Data (tenant-level).
* **Business Rules**:
  * Shift codes must be unique within the tenant.
  * `shift_end_time` must be greater than `shift_start_time`; overnight shifts are represented by setting `is_overnight = true`.
  * Grace period minutes define the allowed late arrival tolerance before marking absent.
  * A shift cannot be deleted if active employees are assigned to it.
* **Attributes**:
  * *Mandatory*: `shift_id` (PK), `tenant_id` (FK), `shift_code`, `shift_name`, `shift_start_time`, `shift_end_time`, `work_hours_per_day`, `break_duration_min`, `grace_period_min`, `is_overnight`, `is_active`.
  * *Optional*: `overtime_applicable`, `minimum_hours_for_halfday`.
* **Audit Fields**: `created_at`, `updated_at`, `created_by`, `updated_by`.
* **Multi-Tenant Strategy**: Isolated by `tenant_id`.
* **Index Recommendations**: Unique composite index on `(tenant_id, shift_code)`.

---

### 1.7 Holiday

* **Purpose**: Defines the official holiday calendar for the organization per year and branch.
* **Responsibilities**: Controls public holidays, optional holidays, and restricted holidays mapped to specific branches or plants.
* **Relationships**:
  * Many-to-One with `Branch` (Core module — holidays can be branch-specific).
* **Ownership**: Master Data (tenant-level).
* **Business Rules**:
  * The same date cannot be listed twice for the same tenant and branch combination.
  * `Restricted Holiday` requires employees to apply and get it approved; it is not automatically granted.
  * Holiday calendars should be created and locked before the start of the applicable calendar year.
* **Attributes**:
  * *Mandatory*: `holiday_id` (PK), `tenant_id` (FK), `holiday_name`, `holiday_date`, `holiday_type` (National, Regional, Optional, Restricted), `applicable_year`.
  * *Optional*: `branch_id` (FK — null means applicable to all branches), `description`.
* **Audit Fields**: `created_at`, `updated_at`, `created_by`.
* **Multi-Tenant Strategy**: Isolated by `tenant_id`.
* **Index Recommendations**: Unique composite index on `(tenant_id, branch_id, holiday_date)`. Index on `(tenant_id, applicable_year)`.

---

### 1.8 Attendance Device

* **Purpose**: Registers physical biometric punch machines or mobile attendance systems deployed at company locations.
* **Responsibilities**: Maps devices to specific locations, stores device credentials, and tracks sync timestamps.
* **Relationships**:
  * Many-to-One with `Branch` or `Plant` (Core module).
  * One-to-Many with `AttendanceDeviceLog` (raw punch records from this device).
* **Ownership**: Master Data (tenant-level).
* **Business Rules**:
  * Device serial numbers must be unique within the tenant.
  * An inactive device must stop accepting new punch records.
  * Devices must successfully sync within a configurable interval (e.g., 24 hours); delayed sync triggers an alert.
* **Attributes**:
  * *Mandatory*: `device_id` (PK), `tenant_id` (FK), `device_serial_number`, `device_name`, `device_type` (Biometric, RFID, MobileApp, FaceRecognition), `location_type` (Branch, Plant), `location_id`, `is_active`.
  * *Optional*: `ip_address`, `last_synced_at`, `firmware_version`.
* **Audit Fields**: `created_at`, `updated_at`, `created_by`.
* **Multi-Tenant Strategy**: Isolated by `tenant_id`.
* **Index Recommendations**: Unique composite index on `(tenant_id, device_serial_number)`. Index on `(tenant_id, is_active)`.

---

### 1.9 Attendance Device Log

* **Purpose**: Raw, immutable punch event record captured from biometric or RFID attendance devices.
* **Responsibilities**: Stores every IN/OUT punch timestamp per employee per device and serves as the source truth for attendance processing.
* **Relationships**:
  * Many-to-One with `AttendanceDevice`.
  * Many-to-One with `Employee`.
* **Ownership**: Append-only Audit Log (tenant-level).
* **Business Rules**:
  * Device logs are strictly immutable once recorded — corrections are applied at the processed attendance layer, never at the raw log layer.
  * Duplicate punch suppression: consecutive IN punches or consecutive OUT punches within a configurable window (e.g., 5 minutes) are automatically deduplicated.
  * Unrecognized device IDs (punches from unregistered devices) are logged separately for investigation.
* **Attributes**:
  * *Mandatory*: `log_id` (PK), `tenant_id` (FK), `device_id` (FK), `employee_id` (FK), `punch_time`, `punch_type` (IN, OUT), `is_processed`.
  * *Optional*: `raw_device_code`, `is_duplicate`.
* **Audit Fields**: `punch_time` (serves as the immutable timestamp — no `created_at` override needed).
* **Multi-Tenant Strategy**: Isolated by `tenant_id`.
* **Index Recommendations**: Composite index on `(tenant_id, employee_id, punch_time DESC)`. Index on `(tenant_id, device_id, punch_time)` and `(tenant_id, is_processed)`.

---

## 2. HRMS Module Relationship Summary

```
Branch ───────────────────────┐
                              │
Department ◄── Designation    │
    │               │         │
    └──── Employee ─┘         │
              │               │
              ├── EmployeeProfile (1:1)
              ├── EmployeeBank (1:N)
              └── Shift (assigned)
                      │
                      └── AttendanceDeviceLog ◄── AttendanceDevice
                                                          │
Holiday ─────────────────────────────────── Branch / Plant

```

---

## 3. Key Business Rules Summary

| Entity | Critical Rule |
|---|---|
| `Department` | No circular parent-child. Cannot deactivate with active employees. |
| `Designation` | Cannot delete if employees assigned. |
| `Employee` | PAN unique per tenant. Cannot self-report. Deactivation blocks payroll. |
| `EmployeeProfile` | Exactly one per employee. |
| `EmployeeBank` | Exactly one `is_primary` per employee. Min one verified account for payroll. |
| `Shift` | Cannot delete if employees assigned. Overnight flag for cross-day shifts. |
| `Holiday` | No duplicate date per tenant + branch. Restricted holidays need approval. |
| `AttendanceDevice` | Serial number unique per tenant. Inactive device blocks new punches. |
| `AttendanceDeviceLog` | Immutable raw log. Corrections only at processed attendance layer. |

---

## 4. Downstream Module Dependencies

| HRMS Entity | Used By |
|---|---|
| `Employee` | Manufacturing (Work Orders), Quality (CAPA), Purchase (Purchase Request) |
| `Department` | Purchase (Purchase Request cost center), Payroll (salary heads) |
| `Shift` | Payroll (OT calculation), Attendance Processing |
| `Holiday` | Attendance Processing, Payroll (LOP calculation) |
| `AttendanceDeviceLog` | Attendance Processing → Payroll |

---

*Prepared by the HRMS ERP Solution Architecture team – June 2026.*
