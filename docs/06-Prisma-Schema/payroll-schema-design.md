# Payroll Database Schema Design

This document details the logical database design for the **Payroll** module of the multi-tenant SaaS ERP. It covers the complete monthly payroll computation cycle — from salary structure definition through payslip generation, statutory compliance (PF, ESI, PT, TDS), loans, bonuses, and reimbursements — aligned to Indian MSME payroll requirements.

---

## 1. Payroll Bounded Context Schema Mappings

---

### 1.1 Salary Component

* **Purpose**: Master library of all individual earning and deduction heads used in salary computation (e.g., Basic, HRA, TA, PF Employee, ESIC Employee, TDS, Professional Tax).
* **Responsibilities**: Defines calculation types (Fixed, Percentage, Formula), applicable statutory category, and whether the component is system-managed or user-defined.
* **Relationships**:
  * One-to-Many with `SalaryStructureLine` (used in structure templates).
  * One-to-Many with `PayslipLine` (actual values in payslips).
* **Ownership**: Master Data (tenant-level).
* **Business Rules**:
  * Component codes must be unique within the tenant.
  * System-locked components (e.g., `PF_EMPLOYEE`, `ESI_EMPLOYEE`, `TDS`, `PT`) cannot be deleted or renamed by the tenant.
  * Percentage-type components must specify the reference base component (e.g., HRA = 40% of Basic).
  * Only one component per `statutory_type` can be active (e.g., only one `PF_EMPLOYEE` component per tenant).
* **Attributes**:
  * *Mandatory*: `component_id` (PK), `tenant_id` (FK), `component_code`, `component_name`, `component_type` (Earning, Deduction, StatutoryEarning, StatutoryDeduction), `calculation_type` (Fixed, Percentage, Formula, Slab), `is_taxable`, `is_system_locked`, `is_active`.
  * *Optional*: `statutory_type` (PF_EMPLOYEE, PF_EMPLOYER, ESI_EMPLOYEE, ESI_EMPLOYER, PT, TDS, MLWF), `percentage_of_component_id` (FK — self), `percentage_value`, `description`.
* **Audit Fields**: `created_at`, `updated_at`, `created_by`, `updated_by`.
* **Multi-Tenant Strategy**: Isolated by `tenant_id`.
* **Index Recommendations**: Unique composite index on `(tenant_id, component_code)`. Index on `(tenant_id, component_type, is_active)`.

---

### 1.2 Salary Structure

* **Purpose**: Named template defining the complete set of earning and deduction components applicable to a group of employees.
* **Responsibilities**: Assigns a salary template to employees based on their designation grade or employee category.
* **Relationships**:
  * One-to-Many with `SalaryStructureLine` (component entries in this structure).
  * One-to-Many with `EmployeeSalaryAssignment` (employees assigned to this structure).
* **Ownership**: Bounded Context Root (SalaryStructure Aggregate).
* **Business Rules**:
  * Structure codes must be unique within the tenant.
  * A structure must include at least one Earning component and one Deduction component before activation.
  * An active structure cannot be deleted if employees are assigned to it.
  * Modifications to an active structure do not affect payslips already generated; they apply from the next payroll cycle.
* **Attributes**:
  * *Mandatory*: `structure_id` (PK), `tenant_id` (FK), `structure_code`, `structure_name`, `is_active`, `effective_from_date`.
  * *Optional*: `effective_to_date`, `description`.
* **Audit Fields**: `created_at`, `updated_at`, `created_by`, `updated_by`.
* **Multi-Tenant Strategy**: Isolated by `tenant_id`.
* **Index Recommendations**: Unique composite index on `(tenant_id, structure_code)`. Index on `(tenant_id, is_active)`.

---

### 1.3 Salary Structure Line

* **Purpose**: Individual component entry within a Salary Structure, defining order and computation rules.
* **Responsibilities**: Carries the default amount or percentage for each component within the structure template.
* **Relationships**:
  * Many-to-One with `SalaryStructure`.
  * Many-to-One with `SalaryComponent`.
* **Ownership**: Part of `SalaryStructure` aggregate.
* **Business Rules**:
  * The same component cannot appear twice in the same structure.
  * Sequence numbers must be positive and unique within a structure (controls display order on payslip).
* **Attributes**:
  * *Mandatory*: `structure_line_id` (PK), `structure_id` (FK), `component_id` (FK), `tenant_id` (FK), `sequence_no`, `default_amount`, `is_overridable`.
  * *Optional*: `override_percentage`, `remarks`.
* **Audit Fields**: `created_at`, `updated_at`.
* **Multi-Tenant Strategy**: Isolated by `tenant_id`.
* **Index Recommendations**: Unique composite index on `(tenant_id, structure_id, component_id)`.

---

### 1.4 Employee Salary Assignment

* **Purpose**: Links an employee to a specific salary structure with a CTC (Cost to Company) amount and effective date.
* **Responsibilities**: Captures the agreed compensation package, applicable from a specific date, for payroll computation.
* **Relationships**:
  * Many-to-One with `Employee` (HRMS module).
  * Many-to-One with `SalaryStructure`.
* **Ownership**: Part of `Employee` aggregate / Payroll context.
* **Business Rules**:
  * Each employee can have only one active salary assignment at a time.
  * Salary revisions require creating a new assignment record with a new effective date — old records are retained for historical payslips.
  * CTC amount must be strictly positive.
* **Attributes**:
  * *Mandatory*: `assignment_id` (PK), `employee_id` (FK), `structure_id` (FK), `tenant_id` (FK), `ctc_amount`, `effective_from_date`, `is_active`.
  * *Optional*: `effective_to_date`, `revision_reason`.
* **Audit Fields**: `created_at`, `updated_at`, `created_by`.
* **Multi-Tenant Strategy**: Isolated by `tenant_id`.
* **Index Recommendations**: Composite index on `(tenant_id, employee_id, is_active)`.

---

### 1.5 Payroll Run

* **Purpose**: Represents a single payroll processing cycle for a specific month and year across the organization.
* **Responsibilities**: Orchestrates attendance data fetch, leave deduction calculations, statutory computations, and payslip generation.
* **Relationships**:
  * One-to-Many with `Payslip` (individual payslips generated in this run).
* **Ownership**: Bounded Context Root (PayrollRun Aggregate).
* **Business Rules**:
  * Only one Payroll Run can be active per tenant per payroll period (month + year combination).
  * A Payroll Run in `LOCKED` status cannot be modified; corrections require creating a supplementary run.
  * Payroll cannot be run unless the attendance data for the period is marked as finalized.
  * Reversing a Payroll Run voids all payslips in that run and requires re-approval.
* **Attributes**:
  * *Mandatory*: `run_id` (PK), `tenant_id` (FK), `payroll_month` (1–12), `payroll_year`, `run_number`, `pay_period_start`, `pay_period_end`, `status` (Draft, Processing, Computed, Approved, Locked, Reversed).
  * *Optional*: `payment_date`, `remarks`, `approved_by`.
* **Audit Fields**: `created_at`, `updated_at`, `created_by`.
* **Multi-Tenant Strategy**: Isolated by `tenant_id`.
* **Index Recommendations**: Unique composite index on `(tenant_id, payroll_year, payroll_month)`. Index on `(tenant_id, status)`.

---

### 1.6 Payslip

* **Purpose**: Individual employee salary statement for a specific payroll period, documenting all earnings, deductions, and net pay.
* **Responsibilities**: Archives the complete computation result for each employee per payroll run.
* **Relationships**:
  * Many-to-One with `PayrollRun`.
  * Many-to-One with `Employee` (HRMS module).
  * One-to-Many with `PayslipLine` (component-level breakdown).
* **Ownership**: Bounded Context Root (Payslip Aggregate).
* **Business Rules**:
  * Only one payslip is allowed per employee per payroll run.
  * A payslip is immutable once the parent Payroll Run is in `LOCKED` status.
  * `net_pay = total_earnings - total_deductions`.
  * Negative net pay (e.g., due to loan deductions) requires a warning flag and manager authorization.
* **Attributes**:
  * *Mandatory*: `payslip_id` (PK), `tenant_id` (FK), `run_id` (FK), `employee_id` (FK), `payroll_month`, `payroll_year`, `paid_days`, `lop_days` (Loss of Pay), `total_earnings`, `total_deductions`, `net_pay`, `status` (Draft, Finalized, Paid).
  * *Optional*: `is_negative_pay_flagged`, `payment_reference`.
* **Audit Fields**: `created_at`, `updated_at`.
* **Multi-Tenant Strategy**: Isolated by `tenant_id`.
* **Index Recommendations**: Unique composite index on `(tenant_id, run_id, employee_id)`. Index on `(tenant_id, employee_id, payroll_year, payroll_month)`.

---

### 1.7 Payslip Line

* **Purpose**: Component-level breakdown of a payslip — each row represents one salary component and its calculated value.
* **Responsibilities**: Records computed amounts for each earning and deduction head, enabling transparent pay breakdowns.
* **Relationships**:
  * Many-to-One with `Payslip`.
  * Many-to-One with `SalaryComponent`.
* **Ownership**: Part of `Payslip` aggregate.
* **Business Rules**:
  * The same component cannot appear twice on the same payslip.
  * Payslip lines are immutable once the parent Payroll Run is `LOCKED`.
* **Attributes**:
  * *Mandatory*: `payslip_line_id` (PK), `payslip_id` (FK), `component_id` (FK), `tenant_id` (FK), `component_type` (Earning, Deduction, StatutoryEarning, StatutoryDeduction), `computed_amount`.
  * *Optional*: `override_amount`, `is_overridden`, `remarks`.
* **Audit Fields**: `created_at`.
* **Multi-Tenant Strategy**: Isolated by `tenant_id`.
* **Index Recommendations**: Unique composite index on `(tenant_id, payslip_id, component_id)`.

---

### 1.8 Bonus

* **Purpose**: Records ad-hoc or periodic bonus payments to employees (Performance Bonus, Festival Bonus, Statutory Bonus under the Bonus Act 1965).
* **Responsibilities**: Tracks bonus type, applicable period, tax treatment, and disbursement status.
* **Relationships**:
  * Many-to-One with `Employee`.
  * Many-to-One with `PayrollRun` (optional — disbursed through payroll or separately).
* **Ownership**: Bounded Context Root (Bonus Aggregate).
* **Business Rules**:
  * **Statutory Bonus (Bonus Act 1965)**: Applicable to employees earning up to ₹21,000/month. Minimum 8.33% and maximum 20% of annual Basic Salary.
  * Bonus marked as `IS_TAXABLE` must be included in the TDS computation of the linked payroll month.
  * Approvals are required from the HR Manager before disbursement.
* **Attributes**:
  * *Mandatory*: `bonus_id` (PK), `tenant_id` (FK), `employee_id` (FK), `bonus_type` (Performance, Festival, Statutory, Referral, Retention), `bonus_amount`, `applicable_period_year`, `is_taxable`, `status` (Pending, Approved, Disbursed, Cancelled).
  * *Optional*: `run_id` (FK), `applicable_period_month`, `remarks`, `approved_by`.
* **Audit Fields**: `created_at`, `updated_at`, `created_by`.
* **Multi-Tenant Strategy**: Isolated by `tenant_id`.
* **Index Recommendations**: Composite index on `(tenant_id, employee_id, status)`. Index on `(tenant_id, applicable_period_year)`.

---

### 1.9 Deduction

* **Purpose**: Records one-time or recurring non-statutory deductions from employee salary (e.g., salary advance recovery, club membership, uniform cost).
* **Responsibilities**: Tracks deduction schedules and remaining balances.
* **Relationships**:
  * Many-to-One with `Employee`.
* **Ownership**: Bounded Context Root (Deduction Aggregate).
* **Business Rules**:
  * Monthly deduction amount cannot exceed the employee's net pay (excluding statutory deductions).
  * Deductions are applied automatically during payroll processing until `remaining_amount = 0`.
  * Deductions can only be cancelled by HR Manager authorization.
* **Attributes**:
  * *Mandatory*: `deduction_id` (PK), `tenant_id` (FK), `employee_id` (FK), `deduction_type` (SalaryAdvance, UniformCost, ClubMembership, Other), `total_amount`, `monthly_installment_amount`, `remaining_amount`, `start_from_month`, `start_from_year`, `status` (Active, Completed, Cancelled).
  * *Optional*: `reason`, `approved_by`.
* **Audit Fields**: `created_at`, `updated_at`, `created_by`.
* **Multi-Tenant Strategy**: Isolated by `tenant_id`.
* **Index Recommendations**: Composite index on `(tenant_id, employee_id, status)`.

---

### 1.10 Loan

* **Purpose**: Manages company loans disbursed to employees with scheduled EMI repayments through payroll deductions.
* **Responsibilities**: Tracks principal, outstanding balance, EMI schedule, and interest (if applicable).
* **Relationships**:
  * Many-to-One with `Employee`.
  * One-to-Many with `LoanRepayment` (monthly repayment records).
* **Ownership**: Bounded Context Root (Loan Aggregate).
* **Business Rules**:
  * Loan amount cannot exceed the configurable maximum loan ceiling per tenant (e.g., 6 months Basic Salary).
  * A new loan cannot be sanctioned if the employee has an existing active loan with an outstanding balance.
  * EMI deductions are automatically scheduled during payroll processing.
  * Prepayment is allowed but requires HR approval.
* **Attributes**:
  * *Mandatory*: `loan_id` (PK), `tenant_id` (FK), `employee_id` (FK), `loan_type` (PersonalLoan, VehicleLoan, HousingLoan, SpecialPurpose), `principal_amount`, `outstanding_amount`, `emi_amount`, `tenure_months`, `interest_rate_pct` (default 0.00), `disbursement_date`, `emi_start_month`, `emi_start_year`, `status` (Active, Closed, Cancelled).
  * *Optional*: `interest_type` (Simple, Compound), `remarks`, `sanctioned_by`.
* **Audit Fields**: `created_at`, `updated_at`, `created_by`.
* **Multi-Tenant Strategy**: Isolated by `tenant_id`.
* **Index Recommendations**: Composite index on `(tenant_id, employee_id, status)`.

---

### 1.11 Loan Repayment

* **Purpose**: Records individual monthly loan EMI repayment events linked to a payslip.
* **Relationships**:
  * Many-to-One with `Loan`.
  * Many-to-One with `Payslip` (deducted in this payslip).
* **Ownership**: Part of `Loan` aggregate.
* **Business Rules**:
  * One repayment record per loan per payroll month.
  * Outstanding balance is updated after each repayment is posted.
* **Attributes**:
  * *Mandatory*: `repayment_id` (PK), `loan_id` (FK), `payslip_id` (FK), `tenant_id` (FK), `repayment_month`, `repayment_year`, `principal_paid`, `interest_paid`, `total_emi_paid`, `outstanding_after_repayment`.
* **Audit Fields**: `created_at`.
* **Multi-Tenant Strategy**: Isolated by `tenant_id`.
* **Index Recommendations**: Unique composite index on `(tenant_id, loan_id, repayment_month, repayment_year)`.

---

### 1.12 Reimbursement

* **Purpose**: Tracks employee expense claims for business expenditures to be reimbursed through payroll (e.g., travel, medical, telephone, fuel).
* **Responsibilities**: Records claim categories, submission proof references, approval status, and disbursement linkage.
* **Relationships**:
  * Many-to-One with `Employee`.
  * Many-to-One with `PayrollRun` (optional — paid through payroll or direct transfer).
* **Ownership**: Bounded Context Root (Reimbursement Aggregate).
* **Business Rules**:
  * Reimbursement claims must be submitted with proof document references (receipt or invoice).
  * Tax-exempt reimbursements (Medical up to ₹15,000, LTA per IT Rules) must be tagged with the correct exemption category to avoid TDS inclusion.
  * Claims cannot be approved retrospectively beyond 90 days from the expenditure date (tenant-configurable).
  * Approved claims are included in the next available payroll run disbursement.
* **Attributes**:
  * *Mandatory*: `reimbursement_id` (PK), `tenant_id` (FK), `employee_id` (FK), `claim_type` (Medical, Travel, Telephone, Fuel, LTA, Other), `claim_amount`, `expenditure_date`, `submission_date`, `is_tax_exempt`, `status` (Submitted, Approved, Rejected, Paid).
  * *Optional*: `run_id` (FK), `proof_document_url`, `approved_by`, `rejection_reason`, `remarks`.
* **Audit Fields**: `created_at`, `updated_at`, `created_by`.
* **Multi-Tenant Strategy**: Isolated by `tenant_id`.
* **Index Recommendations**: Composite index on `(tenant_id, employee_id, status)`. Index on `(tenant_id, expenditure_date)`.

---

## 2. Payroll Module Relationship Summary

```
SalaryComponent ────────────────────────────────┐
       │                                         │
SalaryStructure ──► SalaryStructureLine ─────────┤
       │                                         │
EmployeeSalaryAssignment ◄── Employee            │
                                │                │
                                └──► PayrollRun ─┤
                                          │      │
                                          └──► Payslip ──► PayslipLine ──► SalaryComponent
                                                  │
                          ┌───────────────────────┤
                          │                       │
                        Loan ──► LoanRepayment    │
                        Bonus                     │
                        Deduction                 │
                        Reimbursement             │
```

---

## 3. Indian Statutory Payroll Components Reference

| Component | Statutory Basis | Applicability |
|---|---|---|
| PF (Employee) | EPF Act 1952 | 12% of Basic (Salary ≤ ₹15,000 mandatory) |
| PF (Employer) | EPF Act 1952 | 12% of Basic (Employer contribution) |
| ESI (Employee) | ESIC Act 1948 | 0.75% of Gross (Salary ≤ ₹21,000) |
| ESI (Employer) | ESIC Act 1948 | 3.25% of Gross (Employer contribution) |
| Professional Tax | State PT Acts | Slab-based per state (max ₹2,500/year) |
| TDS | Income Tax Act | Slab-based on projected annual taxable income |
| MLWF | State MLWF Acts | State-specific contribution amounts |
| Statutory Bonus | Bonus Act 1965 | 8.33%–20% of Basic (Salary ≤ ₹21,000) |

---

## 4. Key Business Rules Summary

| Entity | Critical Rule |
|---|---|
| `SalaryComponent` | System-locked statutory components cannot be deleted. One per statutory type. |
| `SalaryStructure` | Cannot delete if employees assigned. Changes apply next cycle only. |
| `EmployeeSalaryAssignment` | One active assignment per employee. Revisions create new records. |
| `PayrollRun` | One per month per tenant. Locked runs require supplementary run for corrections. |
| `Payslip` | One per employee per run. Immutable on Lock. Negative pay requires authorization. |
| `Bonus` | Statutory Bonus eligibility capped at ₹21,000 monthly gross. |
| `Deduction` | Monthly installment cannot exceed net pay. Auto-applied until balance zero. |
| `Loan` | No new loan if active outstanding balance. EMI auto-scheduled in payroll. |
| `Reimbursement` | Proof document mandatory. Tax-exempt claims tagged for TDS exclusion. |

---

*Prepared by the Payroll ERP Solution Architecture team – June 2026.*
