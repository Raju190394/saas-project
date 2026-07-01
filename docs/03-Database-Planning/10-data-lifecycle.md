# Data Lifecycle Strategy

## Overview

A **data lifecycle** defines the progressive states a business record traverses from its creation to its eventual archival or deletion.  The lifecycle enforces governance, auditability, and consistent user experience across all ERP modules while supporting multi‑tenant, multi‑company, and multi‑branch environments.

---

## Core Lifecycle States
| State | Definition | Typical Trigger |
|-------|------------|-----------------|
| **Draft** | Record is being created or edited; not yet visible to downstream processes. | User clicks **New** or **Save as Draft**. |
| **Submitted** | Record is complete enough for processing and enters the workflow engine. | User clicks **Submit** / **Send for Approval**. |
| **Approved** | Record has passed required approvals and is now actionable (e.g., inventory reserved, payment scheduled). | Approver clicks **Approve**. |
| **Rejected** | Record failed approval; may be edited and resubmitted or abandoned. | Approver clicks **Reject**. |
| **Cancelled** | Record is intentionally stopped before completion (e.g., order cancelled by customer). | User clicks **Cancel** or system cancels due to policy (e.g., credit limit breach). |
| **Completed** | Record has fulfilled its business purpose (e.g., invoice paid, production order finished). | System or user marks **Complete** after all dependent steps are finished. |
| **Archived** | Record is read‑only, retained for audit/compliance, and excluded from active screens. | Scheduled archival job runs after a configurable retention period. |
| **Deleted** | Soft‑delete flag is set; data is hidden from UI but retained for possible recovery. | User or admin invokes **Delete**; hard delete occurs only after legal retention expires. |

---

## Module‑Specific Lifecycle Flows

### 1. Sales
1. **Draft** – Sales quotation created.
2. **Submitted** – Quotation sent to customer.
3. **Approved** – Customer accepts; quotation converts to **Sales Order**.
4. **Rejected** – Customer declines; sales rep may edit and resubmit.
5. **Cancelled** – Order cancelled before shipment.
6. **Completed** – Goods shipped and invoice paid.
7. **Archived** – After statutory retention (e.g., 7 years).
8. **Deleted** – Soft‑delete for admin cleanup; hard delete after compliance window.

### 2. Purchase
1. **Draft** – Purchase request / RFQ.
2. **Submitted** – Request forwarded to approvers.
3. **Approved** – RFQ approved; PO generated.
4. **Rejected** – Approver rejects request; can be revised.
5. **Cancelled** – PO cancelled before receipt.
6. **Completed** – Goods received, invoice matched, payment made.
7. **Archived** – Retain per tax law.
8. **Deleted** – Soft‑delete for housekeeping.

### 3. Manufacturing
1. **Draft** – Production plan / work order draft.
2. **Submitted** – Plan submitted to shop floor.
3. **Approved** – Master scheduler approves; material reservation occurs.
4. **Rejected** – Capacity conflict; planner revises.
5. **Cancelled** – Order stopped due to quality issue or demand change.
6. **Completed** – All operations finished, inventory updated.
7. **Archived** – After production records retention period.
8. **Deleted** – Limited to admin‑initiated clean‑up; never before audit lock.

### 4. HR (Employee Records)
1. **Draft** – New employee profile created.
2. **Submitted** – HR submits for manager approval.
3. **Approved** – Employee onboarded; record becomes **Active**.
4. **Rejected** – Missing documents; HR revises.
5. **Cancelled** – Job requisition withdrawn.
6. **Completed** – Employee terminated; off‑boarding tasks done.
7. **Archived** – Retain for statutory period (e.g., 7 years).
8. **Deleted** – Soft‑delete after retention; hard delete only if legally permissible.

### 5. Payroll
1. **Draft** – Payroll run prepared.
2. **Submitted** – Run submitted for finance approval.
3. **Approved** – Payroll approved, payments scheduled.
4. **Rejected** – Discrepancy found; payroll edited.
5. **Cancelled** – Run aborted before disbursement.
6. **Completed** – Payments executed; payslips generated.
7. **Archived** – Retain per labor law.
8. **Deleted** – Soft‑delete after retention window.

### 6. Inventory
1. **Draft** – Stock adjustment draft (e.g., cycle count).
2. **Submitted** – Adjustment submitted for verification.
3. **Approved** – Adjustment applied to stock ledger.
4. **Rejected** – Count mismatch; recount required.
5. **Cancelled** – Adjustment withdrawn before approval.
6. **Completed** – Inventory levels reconciled; transaction sealed.
7. **Archived** – Periodic archiving of historic stock movements.
8. **Deleted** – Soft‑delete for obsolete adjustment records.

### 7. Accounting
1. **Draft** – Journal entry preparation.
2. **Submitted** – Entry sent to accounting manager.
3. **Approved** – Entry posted to ledger.
4. **Rejected** – Errors identified; entry revised.
5. **Cancelled** – Entry voided before posting.
6. **Completed** – Financial period closed; entry immutable.
7. **Archived** – Long‑term storage for audit.
8. **Deleted** – Soft‑delete only for draft entries; never after posting.

---

## Cross‑Module Consistency Rules
- **State Propagation**: When a parent document (e.g., Sales Order) reaches **Cancelled**, all dependent child documents (e.g., Delivery Order, Invoice) must transition to **Cancelled** automatically.
- **Approval Chains**: All modules share a configurable approval matrix (role‑based) that enforces the **Approved** state before any financial impact.
- **Audit Lock**: Once a record reaches **Completed**, it becomes immutable; only **Archived** or **Deleted** (soft) actions are permitted, and they must be logged.
- **Retention Policies**: Each module defines a minimum retention period (often regulated by tax, labor, or industry standards). After this period, records become eligible for **Deleted**.

---

## Governance & Operational Controls
| Control | Description |
|--------|-------------|
| **State Validation** | System validates allowed transitions; illegal jumps raise an error.
| **User Permissions** | Only users with the appropriate role can move a record to **Submitted**, **Approved**, **Cancelled**, or **Deleted**.
| **Change Log** | Every state change creates an immutable audit entry with timestamp, user, and rationale.
| **Notification** | Stakeholders receive notifications on critical transitions (e.g., **Approved**, **Cancelled**, **Completed**).
| **Recovery** | Soft‑deleted records can be restored within the retention window via a **Restore** operation that reverts the state to **Draft** or the previous state.
| **Compliance Review** | Periodic reports list records pending archival or deletion to ensure legal compliance.

---

## Visual Summary (State Diagram)
```
Draft → Submitted → Approved → Completed → Archived
        ↓            ↓
   Rejected      Cancelled → Deleted (soft) → Restore → Draft
```
*Arrows indicate permissible transitions. Branches specific to each module may add extra steps (e.g., **Production Planning** before **Submitted** in Manufacturing).* 

---

## Conclusion
A unified data‑lifecycle strategy ensures **consistency**, **auditability**, and **regulatory compliance** across the ERP while allowing each module to tailor the flow to its business realities. By standardizing states, transition rules, and retention policies, the system delivers predictable behavior for users and a clear audit trail for auditors.
