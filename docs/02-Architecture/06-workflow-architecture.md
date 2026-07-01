# Workflow Architecture – Multi‑Tenant SaaS Manufacturing ERP

---

## 1. Overview
A **workflow engine** drives all long‑running business processes (purchase requisition, production order, quality inspection, payroll run, etc.).
The engine is built around a **declarative state‑machine model** that is **tenant‑scoped**, **versioned**, and **fully auditable**.

## 2. Core Concepts
| Concept | Description |
|---------|-------------|
| **State Machine** | A directed graph where each node = *state*, each edge = *transition*.
| **Transition** | Moves a workflow instance from one state to the next; can be **automatic** (event‑driven) or **manual** (user action).
| **Condition** | Guard evaluated before a transition – can be a data predicate, rule‑engine outcome, or external event.
| **Approval** | A special transition that requires one or more authenticated users to explicitly **approve** or **reject**.
| **Escalation** | Timeout‑based path that triggers when a transition is not completed within a configured SLA.
| **Notification** | Event emitted on state change, approval request, escalation, or completion; delivered via email, in‑app, or webhook.
| **Audit** | Immutable log entry for every transition, condition evaluation, and user action.
| **History** | Re‑playable sequence of audit entries that can be queried to reconstruct the exact workflow execution path.

## 3. Architectural Components
```
Workflow Service (stateless)
├─ State‑Machine Definition Store (PostgreSQL‑Citus, JSONB)
├─ Runtime Engine (Temporal / Camunda) – executes instances
├─ Condition Evaluator (Rule Engine Service)
├─ Approval Service (RBAC‑aware, integrates with Auth)
├─ Escalation Scheduler (Kafka‑based timer)
├─ Notification Hub (SMTP, Push, Webhook adapters)
└─ Audit Log (Append‑only Kafka topic + immutable S3 archive)
```
- **Stateless** micro‑service – scales horizontally; each instance reads definitions from the shared store.
- **Tenant‑ID Propagation** – every request includes `tenant_id`; all look‑ups are scoped.
- **Versioning** – definitions are immutable; a new version gets a new `definition_id` and can be hot‑swapped.

## 4. State‑Machine Definition
```json
{
  "definitionId": "wf-purchase-requisition-v1",
  "tenantId": "tenant‑123",
  "name": "Purchase Requisition",
  "states": ["Draft","Submitted","ManagerApproval","FinanceApproval","Approved","Rejected","Cancelled"],
  "transitions": [
    {"from":"Draft","to":"Submitted","trigger":"Submit","condition":"amount<=5000"},
    {"from":"Submitted","to":"ManagerApproval","trigger":"Auto"},
    {"from":"ManagerApproval","to":"FinanceApproval","trigger":"Approve","approvers":["role:Manager"]},
    {"from":"FinanceApproval","to":"Approved","trigger":"Approve","approvers":["role:Finance"]},
    {"from":"*","to":"Rejected","trigger":"Reject","approvers":"any"},
    {"from":"*","to":"Cancelled","trigger":"Cancel"}
  ],
  "escalation": {
    "state":"ManagerApproval",
    "slaHours":48,
    "escalateTo":"role:SeniorManager",
    "notificationTemplate":"manager_approval_escalation"
  },
  "notifications": {
    "onEnter":"Submitted":"requisition_submitted",
    "onApprove":"FinanceApproval":"finance_approval_requested"
  }
}
```
- **`trigger`** can be *Auto* (system event) or *User* (action button).
- **`condition`** uses the **Rule Engine DSL** (e.g., `amount<=5000 && vendor.isPreferred`).
- **`approvers`** resolves to users/roles via the **Auth Service**.

## 5. Transition Execution Flow
1. **Event** – UI or external system invokes `/workflow/trigger` with `transitionKey`.
2. **Workflow Service** validates `tenant_id` and loads the **definition**.
3. **Condition Evaluator** runs any guard logic.
4. If the transition is **approval‑type**, the request is forwarded to **Approval Service** which creates a pending task and notifies the approvers.
5. Upon **approval** or **rejection**, the engine records the decision, updates the instance state, and emits a **StateChanged** event.
6. **Escalation Scheduler** watches pending approvals; on timeout it fires the *escalation* path.
7. **Notification Hub** consumes the *StateChanged* event and sends configured messages (email, in‑app, webhook).
8. **Audit Log** writes a immutable entry containing:
   - workflow_instance_id
   - previous_state / new_state
   - trigger, condition result, user id (if any)
   - timestamp, correlation id

## 6. Approvals & Escalations
- **Multi‑Level Approvals** – a transition can specify an ordered list of approver groups; the engine proceeds only after the last required approval.
- **Parallel Approvals** – list can include `anyOf` semantics; the first completed approval satisfies the transition.
- **Escalation Policies** – defined per state; on SLA breach the engine automatically:
  - moves the instance to an *Escalated* state (or a designated alternative state)
  - notifies the escalation target(s)
  - logs an audit entry with `escalation=true`.
- **Dynamic SLA** – condition can reference tenant‑specific SLA settings stored in *Tenant Settings*.

## 7. Notifications
| Event | Channels | Example Template |
|-------|----------|------------------|
| State entered | Email, In‑app, Webhook | `{{workflow.name}} entered {{state}}` |
| Approval request | Email, Push, In‑app | `Approval needed: {{transition}}` |
| Escalation | Email (high priority), SMS (optional) | `Escalation: {{state}} pending > {{sla}} hrs` |
| Completion (Approved/Rejected) | Email, PDF attachment, Webhook | `Workflow {{id}} completed with status {{state}}` |

Templates are tenant‑scoped and stored in the **Notification Template Store** (JSON). The engine substitutes variables at runtime.

## 8. Audit & History
- **Immutable Append‑Only Log** – each entry is written to a *Kafka compacted topic* (`workflow-audit`) and persisted to an **S3 audit lake** (Parquet) for long‑term retention.
- **Schema**
```json
{
  "workflowInstanceId": "uuid",
  "definitionId": "string",
  "tenantId": "string",
  "fromState": "string",
  "toState": "string",
  "trigger": "string",
  "conditionResult": true,
  "approvedBy": "userId | null",
  "escalated": false,
  "timestamp": "ISO8601"
}
```
- **History API** – `/workflow/{id}/history` returns a chronologically ordered list; supports pagination, filtering by user, state, or date.
- **Compliance** – Retention policies (e.g., 7 years for financial workflows) are enforced by a **Retention Service** that archives older audit files.

## 9. Governance & Extensibility
- **Versioned Definitions** – New workflow versions are deployed without affecting running instances. Existing instances keep a reference to their original `definitionId`.
- **Marketplace** – Pre‑built workflow bundles (e.g., *GST Compliance Approval*, *Production Order Release*) are packaged as JSON definitions and can be installed with a single click.
- **Sandboxed DSL** – Business‑rule expressions run inside a sandboxed interpreter; no arbitrary code execution.
- **Admin UI** – Low‑code designer lets tenant admins model states, transitions, conditions, approvers, escalation, and notification mapping visually; the designer persists the JSON definition.

## 10. Scaling & Performance
- **Stateless Runtime** – multiple replicas behind a load balancer; each instance reads definitions from the shared store (cached in Redis).
- **Event‑Driven** – state changes are published to Kafka; downstream services (notification, audit) consume asynchronously, ensuring low request latency.
- **SLA Guarantees** – Critical paths (approval routing, notification) are backed by high‑throughput Kafka partitions and auto‑scaled worker pools.
- **Tenant Isolation** – All queries are scoped by `tenant_id`; sharding keys ensure balanced load across the PostgreSQL‑Citus cluster.

---

*Prepared by the Chief Software Architect – June 2026*
