# Chief Database Architect Review Report: Prisma Schemas Audit

This report presents a thorough structural audit of all 13 generated Prisma schema files for the multi-tenant SaaS ERP. It highlights compilation conflicts, structural inconsistencies, and circular dependency risks, providing concrete recommendations for physical database unification.

---

## 1. Compile-Breaking Duplications

If these individual module files are merged or compiled together into a single schema block, the compiler will error due to duplicate model and enum names.

### 1.1 Duplicate Models
* **`Notification`**: Declared in both `core-platform-prisma-schema.md` and `shared-prisma-schema.md`.
  * *Correction*: Delete `Notification` from the core platform schema. The Shared Platform model is more comprehensive (supports channels like WhatsApp, Push, and tracks delivery status).
* **`Machine`**: Declared in both `manufacturing-prisma-schema.md` and `maintenance-prisma-schema.md`.
  * *Correction*: Retain the master declaration in `manufacturing-prisma-schema.md` (which maps to work centers and has serials). In `maintenance-prisma-schema.md`, reference it using a relation fields link to the Manufacturing `Machine` table.

### 1.2 Duplicate Enums (Name Collisions)
* **`AccountType`**: Declared in `accounting-prisma-schema.md` (`ASSET`, `LIABILITY`, etc.) and `hrms-prisma-schema.md` (`SAVINGS`, `CURRENT`).
  * *Correction*: Rename the HRMS enum to `BankAccountType` to prevent compilation collision.
* **`PaymentMode`**: Declared in `accounting-prisma-schema.md` (NEFT, RTGS, Cash, Cheque) and `sales-prisma-schema.md` (includes Card and Net Banking).
  * *Correction*: Consolidate into a shared enum in the Core/Accounting schema, or rename the sales one to `SalesPaymentMode`.
* **`PaymentStatus`**: Declared in `accounting-prisma-schema.md` (Ledger clearing status) and `sales-prisma-schema.md` (Invoice payment transaction status).
  * *Correction*: Rename the sales enum to `InvoicePaymentStatus` or `GatewayPaymentStatus`.
* **`NotificationChannel`**: Declared in `core-platform-prisma-schema.md` and `shared-prisma-schema.md`.
  * *Correction*: Standardize on the Shared module's enum (supports WhatsApp and Web Push).
* **`MachineStatus`**: Declared in `manufacturing-prisma-schema.md` and `maintenance-prisma-schema.md`.
  * *Correction*: Consolidate into a single enum under the Manufacturing module.

---

## 2. Multi-Tenant Consistency & Index Safeguards

* **Missing Tenant Scopes**:
  * `UserSetting` is missing the `tenantId` field. Since settings are scoped per tenant user, `tenantId` must be present to allow query partitioning.
* **Global Table Exceptions (Valid)**:
  * `Permission` and `Module` do not contain `tenantId` because they represent global static reference libraries. This is correct.
* **Unique Constraints**:
  * Tenant-level business identifiers (like `PrimaryEmail` on `User`, `employeeCode` on `Employee`, `ledgerCode` on `Ledger`, `voucherNumber` on `Voucher`) correctly include `tenantId` in their unique indices, e.g., `@@unique([tenantId, ledgerCode])`. This prevents multi-tenant key collisions.
* **Index Coverage**:
  * Ensure all foreign key columns (like `categoryId` on `Asset`, `runId` on `Payslip`, `companyId` on `Branch`) have corresponding indexes containing `tenantId` as the leading column to optimize query performance, e.g., `@@index([tenantId, categoryId])`.

---

## 3. Soft Delete & Immutability Audit

* **Technical Mapping/Join Table Exceptions**:
  * Technical mapping tables (e.g., `UserRole`, `RolePermission`, `EntityTagMap`, `TenantSetting`, `SequenceTracker`) do not have soft-delete fields (`isDeleted`/`deletedAt`). Since these tables store key relations rather than business transactions, physical deletes are acceptable during clean-up.
* **Immutable Logs & Ledgers**:
  * Models representing transactional logs (`AuditLog`, `ActivityLog`, `AttendanceDeviceLog`, `Timeline`) and ledger entries (`Depreciation`, `Disposal`, `ServiceLog`, `LoanRepayment`, `StockMovement`, `Scrap`) correctly omit soft-delete fields and are set as append-only.
* **Inconsistencies**:
  * `Breakdown` is marked as an immutable audit record once resolved, but it is currently missing a locking flag or state control field at the DB level. Consider adding a state field to manage this constraint.
  * `EmployeeProfile` is missing soft-delete fields. Since `Employee` has soft-delete support, the cascade delete behavior must be managed at the application layer to keep the profile synchronized.

---

## 4. Circular Dependencies

Prisma allows circular relations but flags warning or cascade errors if delete behaviors are not explicitly controlled.

* **`Department` ↔ `Employee`**: `Department.headEmployeeId` references `Employee.id`, and `Employee.departmentId` references `Department.id`.
  * *Resolution*: Ensure `headEmployeeId` remains nullable and use `onDelete: SetNull` to prevent cascading delete loops.
* **Self-Referencing Hierarchies (Correctly Designed)**:
  * `Department.parentDepartmentId`
  * `Employee.reportingManagerId`
  * `Ledger.parentLedgerId`
  * `Comment.parentCommentId`
  * *Resolution*: These correctly use nullable self-relations with named relation mappings, which is the recommended Prisma pattern.

---

## 5. Financial & Statutory Integrity

* **Decimal Precision**:
  * `AssetCategory.residualValuePctCo` is missing its decimal precision declaration.
    * *Correction*: Modify to `Decimal @db.Decimal(5, 2)` to prevent database default truncation.
  * All financial columns (such as `purchaseCost` on `Asset`, `totalAmount` on `Voucher`, `computedAmount` on `PayslipLine`) are correctly configured as `Decimal(14, 2)` or `(12, 2)` for precision.
* **GST Fields**:
  * `TaxEntry` correctly supports HSN/SAC codes, state code tracking, and B2B/B2C supply types to feed GSTR reporting.

---

## 6. Recommended Action Plan

1. **Enum Renaming**: Update HRMS and Sales schemas to rename conflicting enums (`BankAccountType`, `GatewayPaymentStatus`, etc.).
2. **Model Consolidation**: Consolidate `Notification` and `Machine` into their owner modules, updating foreign key references.
3. **Decimal Annotations**: Add missing `@db.Decimal` annotations on percentage fields.
4. **Tenant Scopes**: Add `tenantId` to the `UserSetting` model.

---
*Prepared by the Chief Database Architect – June 2026.*
