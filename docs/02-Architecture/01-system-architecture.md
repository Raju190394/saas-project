# System Architecture – Multi‑Tenant SaaS Manufacturing ERP

---

## 1. Overall System Architecture
The solution is a **cloud‑native, multi‑tenant SaaS platform** hosted on a managed public‑cloud (AWS/Azure). Each tenant (a manufacturing MSME) gets an isolated logical partition while sharing the same application runtime, database clusters and shared services. The architecture follows a **domain‑driven, micro‑service** style built on containers (Kubernetes) with a **API‑gateway** exposing REST/GraphQL endpoints to all front‑ends (web, mobile, partner systems).

---

## 2. Architectural Style
- **Micro‑service / Service‑Oriented** – Each core business capability (Sales, Purchase, Inventory, Production, Finance, HR, etc.) is a separate service with its own data schema and versioning.
- **Event‑Driven** – Domain events (e.g., *OrderCreated*, *StockAdjusted*, *ProductionCompleted*) flow through a central **message bus** (Kafka / Azure Event Hubs) to guarantee eventual consistency and enable decoupled extensions.
- **Layered (Clean) Architecture** – Presentation → Application → Domain → Infrastructure, enabling testability and clear separation of concerns.
- **Zero‑Trust Security** – Each request is authenticated via OAuth2/JWT and authorized with fine‑grained RBAC.

---

## 3. Layered Architecture
| Layer | Responsibility | Typical Components |
|------|----------------|--------------------|
| **Presentation** | UI/UX, responsive web, mobile apps, partner portals | React SPA, React Native, theme engine |
| **API Layer** | Request validation, routing, throttling, tenant resolution | API‑Gateway (Kong/Envoy), GraphQL server |
| **Application Services** | Orchestrates use‑cases, invokes domain logic, transaction coordination | Service modules (SalesService, ProductionService, FinanceService) |
| **Domain Layer** | Business rules, aggregates, invariants, validation | Entities (Order, BOM, PayrollRun), Domain Services |
| **Infrastructure** | Persistence, external adapters, messaging, logging | PostgreSQL‑Citus cluster (shared), Redis cache, Kafka, S3, Email/SMS providers |

---

## 4. High‑Level Components
1. **Tenant Management Service** – Provisioning, subscription lifecycle, feature‑flag evaluation.
2. **Authentication & Identity Service** – SSO, LDAP, MFA, token issuance.
3. **Core Business Services** – Sales, CRM, Purchase, Inventory, Warehouse, Production, Quality, Dispatch, Finance, HR/Payroll, Management Dashboards.
4. **Shared Services** – Master‑Data Service, Document Store, Workflow Engine, Notification Hub, Analytics Data Lake, Localization Service.
5. **Industry Extension Host** – Plug‑in runtime that loads vertical modules (Batch, Serial, Export Docs, etc.) on demand.
6. **Customization Engine** – Low‑code rule builder, custom field metadata, tenant‑specific UI theming.
7. **Integration Hub** – API connectors for banks, logistics, GST portal, third‑party IoT devices.
8. **Observability Stack** – Centralized logging (ELK), metrics (Prometheus/Grafana), distributed tracing (Jaeger), alerting (PagerDuty).
9. **Security & Compliance Service** – Data encryption, audit trail, GDPR/Indian data‑privacy compliance.

---

## 5. Component Responsibilities
- **Tenant Management**: Create logical isolation (schema per tenant or row‑level security), allocate resources, enforce quota.
- **Auth Service**: Issue JWTs containing tenant‑id and role, validate on each request.
- **Core Business Services**: Implement the **Order‑to‑Cash**, **Procure‑to‑Pay**, **Production‑to‑Delivery** flows; expose CRUD APIs; publish domain events.
- **Shared Services**: Provide reusable capabilities (e.g., approval workflow) consumed by multiple business services.
- **Industry Extension Host**: Dynamically registers vertical modules; each extension may add new entities, UI screens, and event listeners without touching core services.
- **Customization Engine**: Stores per‑tenant metadata (custom fields, scripts); runtime interprets them via a sandboxed rule engine.
- **Integration Hub**: Handles outbound/inbound webhooks, file transfers, and periodic sync jobs with external partners.
- **Observability**: Collects logs/metrics per tenant, supports multi‑tenant dashboards for SLA monitoring.

---

## 6. Communication Between Components
- **Synchronous**: API‑Gateway → Business Service (HTTP/HTTPS). Used for UI actions that require immediate response (e.g., create sales order).
- **Asynchronous**: Domain Events published to **Message Bus**; interested services (core or extensions) consume them for eventual consistency (e.g., Inventory service reduces stock after *OrderConfirmed* event).
- **Shared Data Access**: Services access their own **bounded‑context database**; cross‑context queries are performed via **CQRS read‑model** (materialized views) built from event streams.
- **Integration**: Integration Hub pulls/pushes data through **REST API adapters** or **SFTP** connectors, decoupled via scheduled background workers.

---

## 7. Separation of Concerns
- **Domain Logic** lives exclusively in the **Domain Layer** of each service – no UI or infrastructure code.
- **Cross‑cutting concerns** (logging, tracing, security) are applied centrally via **middleware** in the API Gateway and service base classes.
- **Tenant isolation** is enforced at the infrastructure layer (schema/row‑level security) and reinforced in the application layer (tenant‑id in every request).
- **Extensions** never modify core service code; they hook via event listeners or the plug‑in API.

---

## 8. Scalability Considerations
- **Horizontal Pod Autoscaling** per micro‑service based on CPU, request latency, or custom metrics (queue depth).
- **Stateless Services** – All state stored in databases or distributed caches, enabling rapid scaling and zero‑downtime deployments.
- **Database Sharding** – Use a Citus or Hyperscale PostgreSQL cluster; tenant data is distributed across shards automatically.
- **Event‑Driven Back‑Pressure** – Kafka partitions per tenant allow independent scaling of consumers.
- **Cache Layer** – Redis for frequently accessed master data (product master, price lists) reduces DB load.
- **CDN** – Static assets (UI bundles, generated PDFs) served via edge network for global latency reduction.

---

## 9. Extensibility Strategy
1. **Plug‑in Architecture** – Each industry extension is a Docker image that registers its API endpoints, data models, and event handlers at runtime. The core platform discovers them via a **catalog service**.
2. **Low‑Code Customization** – Tenant administrators use a **rule‑engine UI** to define calculated fields, approval workflows, and UI layout changes. These definitions are stored as metadata and interpreted safely.
3. **API‑First** – All core and extension capabilities are exposed via versioned OpenAPI specs; partners can build additional SaaS add‑ons.
4. **Feature Flags** – Enable/disable modules per tenant without redeployment, supporting gradual roll‑out of new capabilities.
5. **Versioning Policy** – Backward‑compatible API evolution; breaking changes released under a new major version with migration tooling.

---

## 10. Why This Architecture Fits a SaaS ERP
- **Multi‑Tenant Isolation** ensures cost‑effective shared infrastructure while meeting Indian data‑privacy and compliance mandates.
- **Micro‑service decomposition** mirrors the modular nature of ERP (sales, finance, production) and aligns with how SAP S/4HANA Cloud, Oracle ERP Cloud, and Dynamics 365 structure their services.
- **Event‑driven communication** provides eventual consistency needed for high‑volume transactional workloads (order processing, inventory updates) without tightly coupling services.
- **Extensible plug‑in model** permits vertical‑specific features (batch traceability, serial‑number tracking) without bloating the core, a pattern used by Odoo and ERPNext.
- **Low‑code customization** gives each MSME the flexibility to adapt workflows (approval matrices, custom fields) while preserving a single upgrade path—critical for SaaS sustainability.
- **Scalable cloud‑native foundations** (Kubernetes, auto‑scaling, distributed caching) guarantee the platform can grow from a handful of tenants to tens of thousands, matching the market‑share ambition.
- **Observability and security** built‑in meet enterprise‑grade expectations of SAP and Oracle while remaining lightweight enough for MSMEs.

---

*Prepared by the Chief Software Architect – June 2026*
