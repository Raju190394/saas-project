# 08‑Audit‑Strategy.md

## 1. Audit Scope

| Dimension | Description |
|-----------|-------------|
| **Tenant Isolation** | All audit data is stored per‑tenant (logical schema or partition) so that a tenant can only view its own audit trails. |
| **Cross‑Module Coverage** | Every bounded context (Core Platform, CRM, Sales, Purchase, Inventory, Manufacturing, Quality, HRMS, Payroll, Accounting, Assets, Maintenance, Reporting, Notifications) is included. |
| **Data Sensitivity Tiering** | **Tier 1 – Critical** (financial transactions, approvals, security events) – immutable, long‑term retention. **Tier 2 – Operational** (activity logs, UI actions) – shorter retention, may be archived. |
| **Regulatory Horizon** | Aligns with Indian GST law, Companies Act, ISO‑9001, ISO‑27001, and GDPR‑style data‑privacy requirements for any global tenant. |

---

## 2. Activity Logs

- **What is captured**: Every UI interaction that changes state (Create, Update, Delete) along with the user, timestamp, tenant ID, IP address, and the *entity* affected.
- **Purpose**: Enables tracing of who did what and when, supporting troubleshooting, forensic analysis, and compliance reporting.
- **Granularity**: Field‑level change details are stored for **Tier 1** entities (e.g., invoices, purchase orders) and record‑level for **Tier 2**.
- **Retention**: Tier 1 – 7 years (mandatory for tax); Tier 2 – 180 days (archived after 30 days).

---

## 3. Change History

- **Definition**: Immutable snapshots of an entity’s state before and after each modification.
- **Implementation**: Event‑sourcing‑style version table per entity (e.g., `Invoice_Version`). Each version records the full payload, user, and transaction ID.
- **Business Reason**: Provides complete auditability for financial and contractual documents, supports roll‑back, and satisfies statutory audit requirements.
- **Retention**: Same as Activity Logs – 7 years for financial entities, 2 years for operational entities.

---

## 4. Approval History

- **Captured Elements**: Approver ID, role, decision (Approve/Reject), comments, timestamp, and the associated workflow step.
- **Why it Exists**: Critical for segregation of duties (SoD), demonstrates that high‑value or high‑risk actions have been vetted by authorized personnel.
- **Retention**: 7 years (financial), 3 years (HR/maintenance approvals).
- **Visibility**: Accessible to auditors via a dedicated *Approval Trail* UI per tenant.

---

## 5. Login History

- **Data Points**: User ID, tenant ID, login timestamp, source IP, device fingerprint, MFA outcome, success/failure flag.
- **Purpose**: Detect unauthorized access, support breach investigations, enforce security policies.
- **Retention**: 1 year of detailed logs; aggregated monthly summaries kept for 5 years.
- **Alerting**: Suspicious patterns (e.g., multiple failed attempts, login from new location) trigger real‑time security alerts.

---

## 6. Security Logs

- **Scope**: All security‑related events – privilege elevation, API key creation/revocation, configuration changes to firewalls/ACLs, data‑export requests, and system‑level errors.
- **Compliance**: Meets ISO‑27001 Annex A.12.4 and Indian IT Act requirements for log management.
- **Retention**: 3 years (immutable) with cryptographic hash chaining to guarantee integrity.

---

## 7. Data Retention Policy

| Data Category | Minimum Retention | Maximum Retention | Reason |
|---------------|-------------------|-------------------|--------|
| **Financial Transactions** (Invoices, Payments, Journal Entries) | 7 years | 10 years (optional legal hold) | GST, Companies Act, audit readiness |
| **HR Records** (Employee master, Payroll runs, Attendance) | 7 years | 15 years (statutory employee records) | Labor law, PF/ESI compliance |
| **Manufacturing & Quality** (BOM versions, Production Orders, Inspection Reports) | 5 years | 10 years | Traceability, product liability |
| **Operational Logs** (Activity, Change, Login) | 180 days | 2 years (archived) | Performance monitoring, forensic analysis |
| **Security Logs** | 1 year | 3 years | Security compliance |

**Archival**: After the minimum period, logs are moved to cost‑effective cold storage (e.g., Azure Blob Archive) with immutable write‑once‑read‑many (WORM) protection.

---

## 8. Soft Delete Strategy

- **Approach**: Deleting a record sets a `DeletedFlag` and moves the row to a *soft‑delete* table per tenant. The original data remains intact for audit and restore purposes.
- **When Used**: UI‑initiated deletions (e.g., obsolete contacts, draft purchase requisitions) where business users expect “undo”.
- **Audit Impact**: Soft‑delete actions are logged as a *Delete* activity with the original payload attached, preserving full traceability.
- **Retention of Soft‑Deleted Data**: Same as the underlying entity’s retention schedule; permanently purged only after the statutory period or explicit tenant request with legal approval.

---

## 9. Restore Strategy

1. **Point‑In‑Time Restore (PITR)** – For each tenant, daily snapshots of the primary database are taken. Combined with transaction logs, a tenant can be restored to any moment within the retention window.
2. **Entity‑Level Undo** – Via the Change History table, a user with *Data Restoration* role can revert an entity to a previous version (e.g., restore a mistakenly cancelled Sales Order).
3. **Soft‑Delete Recovery** – A simple “Undelete” operation restores the `DeletedFlag` and reintegrates the record into the active dataset.
4. **Disaster Recovery** – Geo‑redundant backups are available in a separate region; restoration drills are performed quarterly.

**Verification**: After any restore, an audit entry of type **Restore** is created, indicating source snapshot, target date, and the user who performed the operation.

---

## 10. Compliance Considerations

| Standard / Regulation | Relevant Audit Requirement | ERP Implementation Notes |
|------------------------|----------------------------|--------------------------|
| **GST (India)** | Retain invoices, credit notes, and related tax calculations for 7 years. | All financial documents are Tier 1 logs; immutable, searchable by GSTIN and HSN.
| **Companies Act 2013** | Maintain books of accounts and supporting documents for 8 years. | Extend retention for accounting entries to 8 years; legal hold flag can extend further.
| **ISO‑9001** | Traceability of quality inspections and corrective actions. | Inspection results, failure reasons, and CAP approvals are stored in the Approval History.
| **ISO‑27001** | Log all security‑related events, protect log integrity. | Use hash‑chained write‑once storage; restrict log access to *Security Analyst* role.
| **GDPR / Data‑Privacy** | Right to erasure, but audit logs must retain enough information for compliance. | Soft‑delete retains minimal personal data; personal identifiers are pseudonymised in audit logs after 1 year.
| **PCI‑DSS (if credit‑card processing is enabled)** | Log all payment card processing events and retain for 1 year. | Payment processing logs are stored separately with encryption and strict access control.

---

## 11. Business Events that Must Always be Audited (Why)

| Event | Reason for Mandatory Audit |
|-------|----------------------------|
| **Create/Update/Delete of Financial Documents** (Invoices, Payments, Journal Entries, Tax Returns) | Legal requirement for tax filing and financial audits; enables reconstruction of financial statements. |
| **Approval Actions** (Order approval, expense claim, production change) | Demonstrates segregation of duties, critical for internal control and regulator scrutiny. |
| **User Login / Logout & MFA Events** | Detects unauthorized access, supports breach investigations, fulfills security standards. |
| **Privilege Escalation / Role Assignment Changes** | Protects against insider threats and ensures accountability for permission changes. |
| **Data Export / Report Generation** (especially containing PII or financial data) | Enables auditing of data leakage risk and compliance with data‑privacy laws. |
| **Security Alerts & Incident Responses** (firewall rule change, intrusion detection) | Required for security incident management and ISO‑27001 audit trails. |
| **Configuration Changes** (tax rates, currency tables, workflow templates) | Guarantees that any change affecting calculations or compliance can be traced back. |
| **Soft‑Delete / Undelete Operations** | Provides evidence of intentional data removal or restoration, crucial for forensic analysis. |
| **System‑Generated Scheduled Jobs** (batch billing, ledger closing) | Confirms that automated processes ran successfully and produced expected outcomes. |

---

## 12. Summary

The audit strategy combines **comprehensive coverage**, **tenant isolation**, **immutable storage**, and **configurable retention** to meet both **business governance** and **regulatory** obligations.  By capturing the full lifecycle of critical business events—creation, modification, approval, and deletion—while providing robust restore capabilities, the ERP can satisfy auditors, regulators, and internal risk‑management teams alike.

---

*Prepared by the Chief Software Architecture team – June 2026.*
