# Domain‑Driven Design – Bounded Contexts for the Multi‑Tenant SaaS Manufacturing ERP

---

## 1. Bounded Contexts (BCs)
| Bounded Context | Primary Business Capability | Core / Supporting / Generic |
|----------------|----------------------------|----------------------------|
| **Sales & Order Management** | Quote creation, order entry, revenue recognition. | Core |
| **CRM & Customer Engagement** | Lead capture, opportunity tracking, communication history. | Supporting |
| **Purchase & Supplier Management** | Requisition, PO, vendor onboarding, inbound logistics. | Core |
| **Inventory & Warehouse** | Stock ledger, bin allocation, reservation, cycle‑count. | Core |
| **Production (Manufacturing)** | BOM explosion, routing, shop‑floor execution, work‑order lifecycle. | Core |
| **Quality Management** | Inspection plans, NCR handling, compliance checks. | Supporting |
| **Maintenance (CMMS)** | Asset register, preventive/corrective work orders, downtime tracking. | Supporting |
| **Finance & Accounting** | GL, AP/AR, GST/TDS, financial reporting, tax filing. | Core |
| **Payroll & HR** | Employee master, attendance, statutory payroll, leave & recruitment. | Supporting |
| **Analytics & Reporting** | KPI dashboards, ad‑hoc queries, trend analysis. | Generic |
| **Master‑Data Service** | Central catalogue of products, customers, vendors, chart of accounts, units. | Generic (Shared Kernel) |
| **Integration Hub** | Connectors to banks, logistics, tax portals, IoT devices. | Generic |
| **Security & Identity** | Authentication, SSO, RBAC, tenant isolation. | Generic |

---

## 2. Domain Classification
- **Core Domain** – The competitive differentiator that directly delivers value to MSME manufacturers: **Sales, Purchase, Inventory, Production, Finance, Accounting**. These contain the most complex business rules (pricing, MRP, cost accounting, GST compliance).
- **Supporting Domains** – Enable and protect the core: **CRM, Quality, Maintenance, Payroll/HR**. They are essential but could be replaced by third‑party SaaS without losing the core value proposition.
- **Generic Domains** – Concerned with technical or cross‑cutting concerns: **Master‑Data, Integration, Security, Analytics**. They are reusable across many applications and often evolve slower.

---

## 3. Context Mapping
### 3.1 Core ↔ Supporting Relationships
- **Sales ↔ CRM** – *Customer‑Supplier* relationship; CRM provides enriched customer data (lead source, contact history) to Sales. **Anti‑Corruption Layer (ACL)** protects Sales from CRM‑specific model changes.
- **Production ↔ Quality** – *Inspection* relationship; Production emits `ProductionCompleted` events that Quality consumes. Quality returns *NCR* events back to Production. **Shared Kernel** for **InspectionResult** entity.
- **Production ↔ Maintenance** – *Asset‑Failure* relationship; Production reports equipment breakdowns → Maintenance schedules work orders. **ACL** isolates maintenance‑specific scheduling logic.
- **Finance ↔ Payroll/HR** – *Salary expense* relationship; Payroll pushes salary journal entries to Finance. **Shared Kernel** for **EmployeeCostCenter**.

### 3.2 Core ↔ Generic Relationships
- **All Core BCs ↔ Master‑Data Service** – *Reference data* (products, customers, chart of accounts). Implemented as a **Shared Kernel** – the same master‑data schema is used by each core service, guaranteeing consistency.
- **All Core BCs ↔ Integration Hub** – *External systems* (banks, GST portal). Each core context communicates through the Integration Hub via **ACL** (adapters translate external message formats to internal events).
- **All Core BCs ↔ Security & Identity** – *Authentication/Authorization* – enforced at API Gateway; contexts receive a **Tenant‑ID** and **Roles** via security token. This is a **Generic Context** providing cross‑cutting services.

### 3.3 Supporting ↔ Generic Relationships
- **CRM ↔ Analytics** – *Campaign performance* – CRM publishes interaction events that the Analytics context consumes for dashboards.
- **Quality ↔ Analytics** – *Yield & defect metrics* – Quality emits defect events; Analytics aggregates for KPIs.

---

## 4. Tactical Patterns
### 4.1 Shared Kernel
- **Master‑Data Service** (Products, Customers, Vendors, Chart of Accounts) is a **Shared Kernel** because every core module must read/write these entities. The kernel is versioned and released together with the platform to avoid breaking changes.
- **EmployeeCostCenter** (used by HR, Payroll, Accounting) is also part of the Shared Kernel.

### 4.2 Anti‑Corruption Layer (ACL)
- **CRM → Sales**: Sales consumes a *Customer DTO* provided by an ACL that maps CRM’s internal model to Sales‑friendly fields (e.g., `crmContactId` → `salesCustomerId`).
- **Integration Hub → Core Contexts**: Each external provider (bank, GST portal) has its own adapter inside the ACL, translating vendor‑specific API responses into domain events (`BankPaymentReceived` → `PaymentReceived`).
- **Maintenance ↔ Production**: Production raises a `MachineFailure` event; an ACL converts it into a `WorkOrderRequest` understood by the Maintenance context.

---

## 5. Visual Summary (textual)
```
[Security & Identity]   ---> (token) ---> All Contexts
[Master‑Data (Shared Kernel)] <--> Core + Supporting Contexts
[Integration Hub (ACL)] <--> Core Contexts

Core Contexts:
  Sales ↔ Purchase ↔ Inventory ↔ Production ↔ Finance/Accounting

Supporting Contexts:
  CRM ↔ Sales (ACL)
  Quality ↔ Production (Shared Kernel + ACL)
  Maintenance ↔ Production (ACL)
  Payroll ↔ HR ↔ Finance (Shared Kernel)

Generic Contexts:
  Analytics consumes events from all contexts.
  Integration Hub provides adapters for external systems.
```

---

## 6. Why This DDD Arrangement Fits a SaaS Manufacturing ERP
1. **Clear business boundaries** – Core manufacturing processes are isolated, enabling independent scaling and evolution without affecting unrelated modules.
2. **Strategic extensibility** – Supporting and generic contexts can be swapped out (e.g., plug‑in a third‑party CRM) via ACLs, preserving the core value.
3. **Tenant‑level isolation** – The Shared Kernel holds only immutable reference data; tenant‑specific extensions are kept in the Customization Engine, preventing cross‑tenant contamination.
4. **Alignment with industry best‑practices** – SAP, Oracle Cloud ERP and Dynamics 365 all separate *order‑to‑cash*, *procure‑to‑pay*, *manufacturing*, and *finance* into distinct bounded contexts with well‑defined interfaces; our mapping mirrors that proven model.
5. **Event‑driven integration** – Enables low‑latency, eventual‑consistent workflows essential for real‑time inventory and production visibility.
6. **Risk mitigation** – ACLs protect core domains from external volatility (regulatory API changes, third‑party UI changes), reducing regression risk and easing upgrades.

---

*Prepared by the Chief Software Architect – June 2026*
