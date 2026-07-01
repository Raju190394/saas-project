# Customization Architecture – Multi‑Tenant SaaS Manufacturing ERP

---

## 1. Why a Dedicated Customization Architecture?
- **Tenant heterogeneity** – Indian MSME manufacturers have widely varying processes, regional regulations, and branding needs.
- **Rapid adaptation** – Market‑driven feature requests must be delivered without redeploying the core platform.
- **Isolation & safety** – Custom logic must not jeopardize the stability or security of other tenants.
- **Governance** – Auditable change‑management, versioning, and rollback are mandatory for compliance (GST, ISO, etc.).

## 2. High‑Level Structure
```
Core Platform
├─ Core Business Modules (Sales, Purchase, Inventory, Production, …)
├─ Shared Services (Auth, Billing, Notification, Search, Analytics)
└─ Extension Framework
    ├─ Extension Marketplace (pre‑built industry packs)
    ├─ Tenant‑Scoped Customizations
    │   ├─ UI/UX Customization
    │   ├─ Business Rules / Workflows
    │   ├─ Data Model Extensions
    │   └─ Integration Connectors
    └─ Governance Layer
```
- **Core Platform** stays immutable for the SaaS provider – updates are rolled out globally.
- **Extension Framework** provides a *sandbox* where tenant‑specific artifacts live.

## 3. Customization Types & Their Ownership
| Customization | Owner | Implementation Mechanism | Runtime Impact |
|---------------|-------|--------------------------|----------------|
| **Branding / Theming** | Tenant Admin | JSON theme descriptor + asset bucket | UI rendering only (no DB change) |
| **Dashboard Layout** | Tenant Admin | Low‑code layout engine (drag‑drop) stored as JSON | UI component composition |
| **Business Rules / Validation** | Tenant Admin / Power‑User | Rule Engine (Drools‑like) with DSL, stored in `tenant_rules` table | Intercept service calls, reject/modify payloads |
| **Workflow Orchestration** | Tenant Admin | BPMN‑style modeler, persisted as graph, executed by a lightweight workflow engine | Asynchronous task creation, audit trail |
| **Data Model Extensions** | Tenant Admin (with provider approval) | Dynamic schema – JSON‑Schema stored in `tenant_metadata`, mapped to EAV tables or separate extension tables | Transparent to core services via *Adapter* layer |
| **Integration Connectors** | Tenant Admin / ISV | Connector catalog (REST, SOAP, CSV) defined in metadata, executed by **Integration Service** | External API calls, queue‑based, isolated per tenant |
| **Custom UI Components** | ISV / Provider | Web Components (React/Angular) hosted on CDN, referenced via manifest | Loaded on-demand, sandboxed iframe |
| **Feature Flags / Module Toggles** | Provider (via Subscription Service) | Feature‑Flag store (LaunchDarkly‑style) | Service gating at API‑gateway level |

## 4. Technical Building Blocks
1. **Metadata Store (PostgreSQL‑Citus)** – Stores all tenant‑scoped JSON descriptors (themes, rules, workflows, schema extensions).
2. **Rule Engine Service** – Stateless, receives a rule payload, evaluates against incoming domain events, returns decision.
3. **Workflow Engine (Temporal / Camunda)** – Executes BPMN models, supports human tasks and async timers.
4. **Extension Loader** – Middleware that reads tenant metadata and injects appropriate adapters into the request pipeline (e.g., custom validation, data‑mapper).
5. **Low‑Code UI Builder** – React‑based designer persisting layout JSON; UI renders via a generic component registry.
6. **Connector Runtime** – Container‑isolated workers that run tenant‑specific adapters; each worker consumes a queue (Kafka topic `tenant-{id}-connectors`).
7. **Governance Service** – Version control for all custom artifacts, audit logs, rollback API, and approval workflow for schema extensions.

## 5. Isolation & Security Model
- **Tenant‑ID Propagation** – Every request carries `tenant_id` (JWT claim). All customization look‑ups are scoped by this ID.
- **Sandboxing** – Custom rule DSL, workflow definitions, and connector code are interpreted, never compiled to native code. Execution happens in an **isolated container** with limited CPU/memory quotas.
- **Permission Matrix** – Granular RBAC (`admin`, `customizer`, `viewer`). Only `admin` can publish schema changes; `customizer` can edit UI & rules.
- **Data‑Leak Protection** – Extension services run with **least‑privilege** IAM roles; they can only read/write data belonging to their tenant prefix.

## 6. Lifecycle Management
| Phase | Activities |
|-------|------------|
| **Design** | Tenant admin uses the *Customization Console* to compose UI, rules, workflows, and connectors. Changes are stored as versioned metadata. |
| **Review** | Provider‑owned **Governance Service** validates schema changes (no breaking core contracts) and may require approval for data‑model extensions. |
| **Deploy** | Metadata is published; the **Extension Loader** picks up the new version (zero‑downtime) via feature‑flag rollout. |
| **Monitor** | Telemetry (Prometheus) records rule evaluation latency, workflow success rates, connector error rates per tenant. |
| **Update / Rollback** | Admin can select a previous version from the UI; the Governance Service reverts the metadata and triggers a hot‑swap. |

## 7. Extensibility vs. Core Stability
- **Core stays binary‑only** – Updated via CI/CD pipeline, versioned, backward compatible.
- **Customization is declarative** – No code changes to core; all extensions are data‑driven.
- **Marketplace** – Pre‑built industry extensions (e.g., *Food‑Processing Traceability Pack*) are packaged as metadata bundles and can be installed with a single click.

## 8. Comparison with Existing Platforms
| Platform | Customization Approach |
|----------|------------------------|
| **SAP S/4HANA** | ABAP code extensions, Cloud SDK; heavy, requires SAP‑qualified developers. |
| **Oracle Cloud ERP** | Cloud‑native extensions via *Fusion Apps* and *PaaS* services; still code‑centric. |
| **Odoo** | Python modules installed on server – full code access, risk of tenant bleed. |
| **ERPNext** | Frappe framework – server‑side scripts, limited sandboxing; customization per site. |
| **Our SaaS ERP** | Declarative, sandboxed, tenant‑scoped metadata; zero‑impact on core, rapid UI/logic changes via low‑code.

---

*Prepared by the Chief Software Architect – June 2026*
