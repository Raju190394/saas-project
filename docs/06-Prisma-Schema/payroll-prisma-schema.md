# Payroll Prisma Schema Models

This document presents the production-ready Prisma schema models for the **Payroll** module, configured for a PostgreSQL database.

---

## 1. Payroll Prisma Schema Definition

```prisma
// ==========================================
// PAYROLL ENUMS
// ==========================================

enum ComponentType {
  EARNING
  DEDUCTION
  STATUTORY_EARNING
  STATUTORY_DEDUCTION
}

enum CalculationType {
  FIXED
  PERCENTAGE
  FORMULA
  SLAB
}

enum StatutoryType {
  PF_EMPLOYEE
  PF_EMPLOYER
  ESI_EMPLOYEE
  ESI_EMPLOYER
  PROFESSIONAL_TAX
  TDS
  MLWF
}

enum PayrollRunStatus {
  DRAFT
  PROCESSING
  COMPUTED
  APPROVED
  LOCKED
  REVERSED
}

enum PayslipStatus {
  DRAFT
  FINALIZED
  PAID
}

enum BonusType {
  PERFORMANCE
  FESTIVAL
  STATUTORY
  REFERRAL
  RETENTION
}

enum BonusStatus {
  PENDING
  APPROVED
  DISBURSED
  CANCELLED
}

enum DeductionType {
  SALARY_ADVANCE
  UNIFORM_COST
  CLUB_MEMBERSHIP
  OTHER
}

enum DeductionStatus {
  ACTIVE
  COMPLETED
  CANCELLED
}

enum LoanType {
  PERSONAL_LOAN
  VEHICLE_LOAN
  HOUSING_LOAN
  SPECIAL_PURPOSE
}

enum LoanStatus {
  ACTIVE
  CLOSED
  CANCELLED
}

enum InterestType {
  SIMPLE
  COMPOUND
}

enum ClaimType {
  MEDICAL
  TRAVEL
  TELEPHONE
  FUEL
  LTA
  OTHER
}

enum ReimbursementStatus {
  SUBMITTED
  APPROVED
  REJECTED
  PAID
}

// ==========================================
// SALARY COMPONENT MASTER
// ==========================================

model SalaryComponent {
  id                      String          @id @default(cuid()) @map("component_id")
  tenantId                String          @map("tenant_id")
  componentCode           String          @map("component_code")
  componentName           String          @map("component_name")
  componentType           ComponentType   @map("component_type")
  calculationType         CalculationType @map("calculation_type")
  isTaxable               Boolean         @default(false) @map("is_taxable")
  isSystemLocked          Boolean         @default(false) @map("is_system_locked")
  isActive                Boolean         @default(true) @map("is_active")
  description             String?         @map("description")

  // Statutory classification
  statutoryType           StatutoryType?  @map("statutory_type")

  // For percentage-type components: which component is the base
  percentageOfComponentId String?         @map("percentage_of_component_id")
  percentageOfComponent   SalaryComponent? @relation("ComponentPercentageBase", fields: [percentageOfComponentId], references: [id])
  dependentComponents     SalaryComponent[] @relation("ComponentPercentageBase")
  percentageValue         Decimal?        @map("percentage_value") @db.Decimal(5, 2)

  // Relations
  structureLines          SalaryStructureLine[]
  payslipLines            PayslipLine[]

  // Audits and Soft Delete
  isDeleted               Boolean         @default(false) @map("is_deleted")
  deletedAt               DateTime?       @map("deleted_at")
  createdAt               DateTime        @default(now()) @map("created_at")
  updatedAt               DateTime        @updatedAt @map("updated_at")
  createdBy               String?         @map("created_by")
  updatedBy               String?         @map("updated_by")

  @@unique([tenantId, componentCode])
  @@unique([tenantId, statutoryType])           // One statutory component per type per tenant
  @@index([tenantId, componentType, isActive])
  @@map("salary_components")
}

// ==========================================
// SALARY STRUCTURE
// ==========================================

model SalaryStructure {
  id                String              @id @default(cuid()) @map("structure_id")
  tenantId          String              @map("tenant_id")
  structureCode     String              @map("structure_code")
  structureName     String              @map("structure_name")
  isActive          Boolean             @default(true) @map("is_active")
  effectiveFromDate DateTime            @map("effective_from_date")
  effectiveToDate   DateTime?           @map("effective_to_date")
  description       String?             @map("description")

  // Relations
  structureLines    SalaryStructureLine[]
  assignments       EmployeeSalaryAssignment[]

  // Audits and Soft Delete
  isDeleted         Boolean             @default(false) @map("is_deleted")
  deletedAt         DateTime?           @map("deleted_at")
  createdAt         DateTime            @default(now()) @map("created_at")
  updatedAt         DateTime            @updatedAt @map("updated_at")
  createdBy         String?             @map("created_by")
  updatedBy         String?             @map("updated_by")

  @@unique([tenantId, structureCode])
  @@index([tenantId, isActive])
  @@map("salary_structures")
}

model SalaryStructureLine {
  id                  String          @id @default(cuid()) @map("structure_line_id")
  tenantId            String          @map("tenant_id")
  structureId         String          @map("structure_id")
  structure           SalaryStructure @relation(fields: [structureId], references: [id])
  componentId         String          @map("component_id")
  component           SalaryComponent @relation(fields: [componentId], references: [id])
  sequenceNo          Int             @map("sequence_no")
  defaultAmount       Decimal         @default(0.00) @map("default_amount") @db.Decimal(12, 2)
  isOverridable       Boolean         @default(false) @map("is_overridable")
  overridePercentage  Decimal?        @map("override_percentage") @db.Decimal(5, 2)
  remarks             String?         @map("remarks")

  // Audits and Soft Delete
  isDeleted           Boolean         @default(false) @map("is_deleted")
  deletedAt           DateTime?       @map("deleted_at")
  createdAt           DateTime        @default(now()) @map("created_at")
  updatedAt           DateTime        @updatedAt @map("updated_at")

  @@unique([tenantId, structureId, componentId])
  @@index([tenantId, structureId, sequenceNo])
  @@map("salary_structure_lines")
}

// ==========================================
// EMPLOYEE SALARY ASSIGNMENT
// ==========================================

model EmployeeSalaryAssignment {
  id                String          @id @default(cuid()) @map("assignment_id")
  tenantId          String          @map("tenant_id")
  employeeId        String          @map("employee_id")          // Links to HRMS Employee
  structureId       String          @map("structure_id")
  structure         SalaryStructure @relation(fields: [structureId], references: [id])
  ctcAmount         Decimal         @map("ctc_amount") @db.Decimal(14, 2)
  effectiveFromDate DateTime        @map("effective_from_date")
  effectiveToDate   DateTime?       @map("effective_to_date")
  isActive          Boolean         @default(true) @map("is_active")
  revisionReason    String?         @map("revision_reason")

  // Audits and Soft Delete
  isDeleted         Boolean         @default(false) @map("is_deleted")
  deletedAt         DateTime?       @map("deleted_at")
  createdAt         DateTime        @default(now()) @map("created_at")
  updatedAt         DateTime        @updatedAt @map("updated_at")
  createdBy         String?         @map("created_by")

  @@index([tenantId, employeeId, isActive])
  @@index([tenantId, effectiveFromDate])
  @@map("employee_salary_assignments")
}

// ==========================================
// PAYROLL RUN
// ==========================================

model PayrollRun {
  id               String           @id @default(cuid()) @map("run_id")
  tenantId         String           @map("tenant_id")
  payrollMonth     Int              @map("payroll_month")        // 1–12
  payrollYear      Int              @map("payroll_year")
  runNumber        String           @map("run_number")
  payPeriodStart   DateTime         @map("pay_period_start")
  payPeriodEnd     DateTime         @map("pay_period_end")
  paymentDate      DateTime?        @map("payment_date")
  status           PayrollRunStatus @default(DRAFT) @map("status")
  remarks          String?          @map("remarks")
  approvedBy       String?          @map("approved_by")

  // Relations
  payslips         Payslip[]
  bonuses          Bonus[]
  reimbursements   Reimbursement[]

  // Audits and Soft Delete
  isDeleted        Boolean          @default(false) @map("is_deleted")
  deletedAt        DateTime?        @map("deleted_at")
  createdAt        DateTime         @default(now()) @map("created_at")
  updatedAt        DateTime         @updatedAt @map("updated_at")
  createdBy        String?          @map("created_by")

  @@unique([tenantId, payrollYear, payrollMonth])
  @@index([tenantId, status])
  @@map("payroll_runs")
}

// ==========================================
// PAYSLIP
// ==========================================

model Payslip {
  id                    String        @id @default(cuid()) @map("payslip_id")
  tenantId              String        @map("tenant_id")
  runId                 String        @map("run_id")
  run                   PayrollRun    @relation(fields: [runId], references: [id])
  employeeId            String        @map("employee_id")        // Links to HRMS Employee
  payrollMonth          Int           @map("payroll_month")
  payrollYear           Int           @map("payroll_year")
  paidDays              Decimal       @map("paid_days") @db.Decimal(5, 2)
  lopDays               Decimal       @default(0.00) @map("lop_days") @db.Decimal(5, 2)  // Loss of Pay days
  totalEarnings         Decimal       @map("total_earnings") @db.Decimal(14, 2)
  totalDeductions       Decimal       @map("total_deductions") @db.Decimal(14, 2)
  netPay                Decimal       @map("net_pay") @db.Decimal(14, 2)
  status                PayslipStatus @default(DRAFT) @map("status")
  isNegativePayFlagged  Boolean       @default(false) @map("is_negative_pay_flagged")
  paymentReference      String?       @map("payment_reference")

  // Relations
  payslipLines          PayslipLine[]
  loanRepayments        LoanRepayment[]

  // Audits and Soft Delete
  isDeleted             Boolean       @default(false) @map("is_deleted")
  deletedAt             DateTime?     @map("deleted_at")
  createdAt             DateTime      @default(now()) @map("created_at")
  updatedAt             DateTime      @updatedAt @map("updated_at")

  @@unique([tenantId, runId, employeeId])
  @@index([tenantId, employeeId, payrollYear, payrollMonth])
  @@index([tenantId, status])
  @@map("payslips")
}

model PayslipLine {
  id              String          @id @default(cuid()) @map("payslip_line_id")
  tenantId        String          @map("tenant_id")
  payslipId       String          @map("payslip_id")
  payslip         Payslip         @relation(fields: [payslipId], references: [id])
  componentId     String          @map("component_id")
  component       SalaryComponent @relation(fields: [componentId], references: [id])
  componentType   ComponentType   @map("component_type")
  computedAmount  Decimal         @map("computed_amount") @db.Decimal(12, 2)
  overrideAmount  Decimal?        @map("override_amount") @db.Decimal(12, 2)
  isOverridden    Boolean         @default(false) @map("is_overridden")
  remarks         String?         @map("remarks")

  // Immutable once PayrollRun is LOCKED
  createdAt       DateTime        @default(now()) @map("created_at")

  @@unique([tenantId, payslipId, componentId])
  @@map("payslip_lines")
}

// ==========================================
// BONUS
// ==========================================

model Bonus {
  id                    String      @id @default(cuid()) @map("bonus_id")
  tenantId              String      @map("tenant_id")
  employeeId            String      @map("employee_id")          // Links to HRMS Employee
  bonusType             BonusType   @map("bonus_type")
  bonusAmount           Decimal     @map("bonus_amount") @db.Decimal(12, 2)
  applicablePeriodYear  Int         @map("applicable_period_year")
  applicablePeriodMonth Int?        @map("applicable_period_month")
  isTaxable             Boolean     @default(true) @map("is_taxable")
  status                BonusStatus @default(PENDING) @map("status")
  remarks               String?     @map("remarks")
  approvedBy            String?     @map("approved_by")

  // Optional link to disbursement run
  runId                 String?     @map("run_id")
  run                   PayrollRun? @relation(fields: [runId], references: [id])

  // Audits and Soft Delete
  isDeleted             Boolean     @default(false) @map("is_deleted")
  deletedAt             DateTime?   @map("deleted_at")
  createdAt             DateTime    @default(now()) @map("created_at")
  updatedAt             DateTime    @updatedAt @map("updated_at")
  createdBy             String?     @map("created_by")

  @@index([tenantId, employeeId, status])
  @@index([tenantId, applicablePeriodYear])
  @@map("bonuses")
}

// ==========================================
// DEDUCTION
// ==========================================

model Deduction {
  id                      String          @id @default(cuid()) @map("deduction_id")
  tenantId                String          @map("tenant_id")
  employeeId              String          @map("employee_id")    // Links to HRMS Employee
  deductionType           DeductionType   @map("deduction_type")
  totalAmount             Decimal         @map("total_amount") @db.Decimal(12, 2)
  monthlyInstallmentAmount Decimal        @map("monthly_installment_amount") @db.Decimal(12, 2)
  remainingAmount         Decimal         @map("remaining_amount") @db.Decimal(12, 2)
  startFromMonth          Int             @map("start_from_month")
  startFromYear           Int             @map("start_from_year")
  status                  DeductionStatus @default(ACTIVE) @map("status")
  reason                  String?         @map("reason")
  approvedBy              String?         @map("approved_by")

  // Audits and Soft Delete
  isDeleted               Boolean         @default(false) @map("is_deleted")
  deletedAt               DateTime?       @map("deleted_at")
  createdAt               DateTime        @default(now()) @map("created_at")
  updatedAt               DateTime        @updatedAt @map("updated_at")
  createdBy               String?         @map("created_by")

  @@index([tenantId, employeeId, status])
  @@map("deductions")
}

// ==========================================
// LOAN
// ==========================================

model Loan {
  id                  String       @id @default(cuid()) @map("loan_id")
  tenantId            String       @map("tenant_id")
  employeeId          String       @map("employee_id")           // Links to HRMS Employee
  loanType            LoanType     @map("loan_type")
  principalAmount     Decimal      @map("principal_amount") @db.Decimal(14, 2)
  outstandingAmount   Decimal      @map("outstanding_amount") @db.Decimal(14, 2)
  emiAmount           Decimal      @map("emi_amount") @db.Decimal(12, 2)
  tenureMonths        Int          @map("tenure_months")
  interestRatePct     Decimal      @default(0.00) @map("interest_rate_pct") @db.Decimal(5, 2)
  interestType        InterestType @default(SIMPLE) @map("interest_type")
  disbursementDate    DateTime     @map("disbursement_date")
  emiStartMonth       Int          @map("emi_start_month")
  emiStartYear        Int          @map("emi_start_year")
  status              LoanStatus   @default(ACTIVE) @map("status")
  remarks             String?      @map("remarks")
  sanctionedBy        String?      @map("sanctioned_by")

  // Relations
  repayments          LoanRepayment[]

  // Audits and Soft Delete
  isDeleted           Boolean      @default(false) @map("is_deleted")
  deletedAt           DateTime?    @map("deleted_at")
  createdAt           DateTime     @default(now()) @map("created_at")
  updatedAt           DateTime     @updatedAt @map("updated_at")
  createdBy           String?      @map("created_by")

  @@index([tenantId, employeeId, status])
  @@index([tenantId, disbursementDate])
  @@map("loans")
}

model LoanRepayment {
  id                        String  @id @default(cuid()) @map("repayment_id")
  tenantId                  String  @map("tenant_id")
  loanId                    String  @map("loan_id")
  loan                      Loan    @relation(fields: [loanId], references: [id])
  payslipId                 String  @map("payslip_id")
  payslip                   Payslip @relation(fields: [payslipId], references: [id])
  repaymentMonth            Int     @map("repayment_month")
  repaymentYear             Int     @map("repayment_year")
  principalPaid             Decimal @map("principal_paid") @db.Decimal(12, 2)
  interestPaid              Decimal @default(0.00) @map("interest_paid") @db.Decimal(12, 2)
  totalEmiPaid              Decimal @map("total_emi_paid") @db.Decimal(12, 2)
  outstandingAfterRepayment Decimal @map("outstanding_after_repayment") @db.Decimal(14, 2)

  // Immutable repayment ledger
  createdAt                 DateTime @default(now()) @map("created_at")

  @@unique([tenantId, loanId, repaymentMonth, repaymentYear])
  @@index([tenantId, loanId])
  @@map("loan_repayments")
}

// ==========================================
// REIMBURSEMENT
// ==========================================

model Reimbursement {
  id                  String                @id @default(cuid()) @map("reimbursement_id")
  tenantId            String                @map("tenant_id")
  employeeId          String                @map("employee_id")   // Links to HRMS Employee
  claimType           ClaimType             @map("claim_type")
  claimAmount         Decimal               @map("claim_amount") @db.Decimal(12, 2)
  expenditureDate     DateTime              @map("expenditure_date")
  submissionDate      DateTime              @map("submission_date")
  isTaxExempt         Boolean               @default(false) @map("is_tax_exempt")
  status              ReimbursementStatus   @default(SUBMITTED) @map("status")
  proofDocumentUrl    String?               @map("proof_document_url")
  approvedBy          String?               @map("approved_by")
  rejectionReason     String?               @map("rejection_reason")
  remarks             String?               @map("remarks")

  // Optional link to disbursement run
  runId               String?               @map("run_id")
  run                 PayrollRun?           @relation(fields: [runId], references: [id])

  // Audits and Soft Delete
  isDeleted           Boolean               @default(false) @map("is_deleted")
  deletedAt           DateTime?             @map("deleted_at")
  createdAt           DateTime              @default(now()) @map("created_at")
  updatedAt           DateTime              @updatedAt @map("updated_at")
  createdBy           String?               @map("created_by")

  @@index([tenantId, employeeId, status])
  @@index([tenantId, expenditureDate])
  @@map("reimbursements")
}
```

---

## 2. Model Summary Table

| Model | Type | Soft Delete | Immutable | Key Unique Constraint |
|---|---|---|---|---|
| `SalaryComponent` | Master | ✅ | ❌ | `(tenantId, componentCode)`, `(tenantId, statutoryType)` |
| `SalaryStructure` | Master | ✅ | ❌ | `(tenantId, structureCode)` |
| `SalaryStructureLine` | Detail | ❌ | ❌ | `(tenantId, structureId, componentId)` |
| `EmployeeSalaryAssignment` | Mapping | ✅ | ❌ | — |
| `PayrollRun` | Transaction | ✅ | ❌ | `(tenantId, payrollYear, payrollMonth)` |
| `Payslip` | Transaction | ✅ | ❌ | `(tenantId, runId, employeeId)` |
| `PayslipLine` | Detail | ❌ | ✅ on Lock | `(tenantId, payslipId, componentId)` |
| `Bonus` | Transaction | ✅ | ❌ | — |
| `Deduction` | Transaction | ✅ | ❌ | — |
| `Loan` | Transaction | ✅ | ❌ | — |
| `LoanRepayment` | Ledger | ❌ | ✅ | `(tenantId, loanId, repaymentMonth, repaymentYear)` |
| `Reimbursement` | Transaction | ✅ | ❌ | — |

> [!NOTE]
> `LoanRepayment` and `PayslipLine` (once `PayrollRun` is LOCKED) are treated as immutable records. `LoanRepayment` has no `updatedAt` by design.

> [!IMPORTANT]
> `SalaryComponent` has a **dual unique constraint** on `(tenantId, statutoryType)` — enforcing only one PF, one ESI, one TDS component per tenant at the database level, preventing mis-configuration.

---
*Prepared by the Payroll Schema Engineering team – June 2026.*
