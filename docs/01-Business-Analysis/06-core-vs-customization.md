# Architecture Philosophy for Multi‑Tenant SaaS ERP (Indian MSME Manufacturing)

## 1. Core Platform
**Purpose**: Provide the foundational SaaS infrastructure that guarantees scalability, security, tenancy isolation, and operational reliability for all customers.

**Responsibilities**
- Multi‑tenant cloud hosting (Kubernetes / serverless)
- Identity & Access Management (OAuth2, SSO, RBAC)
- Billing & subscription lifecycle management
- Global configuration, versioning, and feature‑flag service
- Auditing, logging, and monitoring (metrics, alerts)
- Data isolation & encryption at rest/in‑flight

**Examples**
- Tenant provisioning service
- Centralized API gateway
- Common UI shell (theme, navigation framework)
- Notification engine (email, SMS, push)

**Why Core**: These capabilities are universal, non‑domain‑specific, and must be consistent across all tenants to maintain SaaS reliability and compliance.

---

## 2. Core Business Modules
**Purpose**: Deliver the essential ERP functionality required by every manufacturing organization, regardless of vertical.

**Responsibilities**
- **Sales & CRM**: Lead management, quotation, order entry, pricing rules.
- **Purchase**: Requisition, PO creation, vendor catalog.
- **Inventory & Warehouse**: Stock ledger, bin location, FIFO/LIFO.
- **Production**: Routing, work‑order scheduling, shop‑floor execution.
- **Quality**: Inspection plans, NCR handling, compliance checks.
- **Finance**: General ledger, accounts payable/receivable, tax handling (GST).
- **HR & Payroll**: Employee master, attendance, statutory payroll.
- **Management Dashboards**: KPI visualisation, multi‑tenant reporting.

**Examples**
- Order‑to‑Cash workflow engine
- Bill‑of‑Materials (BOM) manager (generic hierarchical BOM)
- Standard chart of accounts template

**Why Core**: These modules constitute the baseline ERP value proposition; they are required for any manufacturing SME and must be maintained centrally to ensure uniform upgrades and data integrity.

---

## 3. Shared Services
**Purpose**: Offer cross‑module utilities that are reusable but not part of the core platform runtime.

**Responsibilities**
- **Master Data Service**: Central repository for products, customers, vendors, units of measure.
- **Document Management**: Attachments, versioned PDFs, e‑sign integration.
- **Workflow Engine**: Configurable, declarative process orchestration used by core modules.
- **Analytics Service**: Data lake ingestion, pre‑built reports, ad‑hoc query API.
- **Localization Service**: Language packs, regional tax rules, currency conversion.

**Examples**
- Centralized approval routing (e.g., purchase‑order approval matrix)
- Unified search across all entities

**Why Shared**: They are leveraged by many modules but can evolve independently; keeping them separate avoids tight coupling while still providing a consistent experience.

---

## 4. Industry Extensions
**Purpose**: Provide vertical‑specific enhancements that address unique regulatory, process, or product requirements of a particular manufacturing sector.

**Responsibilities**
- Extend core data models (e.g., add **lot/serial traceability** for food, chemicals, electronics)
- Add industry‑specific compliance reports (e.g., FSSAI for food, REACH for chemicals)
- Introduce specialized production techniques (e.g., **batch rolling** for steel, **color‑mix** for plastics, **job‑shop routing** for engineering).
- Offer industry‑specific integrations (e.g., export documentation for automobile components, print‑shop RIP integration).

**Examples**
- Food & Beverage: Batch management, expiry dates, HACCP checklists.
- Textile: Color/size variants, weave patterns, yardage calculations.
- Electronics: Serial‑number tracking, warranty registration, PCB BOM nesting.
- Heavy‑Industry (steel): Multi‑stage heat‑treatment routing, scrap accounting.

**Why Extension**: These features are not needed by every tenant; packaging them as plug‑in modules enables optional activation and keeps the core lightweight.

---

## 5. Customer Customization Layer
**Purpose**: Allow each tenant to tailor the ERP to its specific business rules without altering the core code base.

**Responsibilities**
- **Configuration UI**: Define custom fields, validation rules, workflow triggers.
- **Scripting/Low‑code**: Business‑rule engine (e.g., JavaScript/DSL) for computed fields, auto‑discounts.
- **Branding**: Logo, colour palette, domain‑specific UI tweaks.
- **Integration Builder**: Point‑to‑point connectors via API gateway, webhook manager.
- **Report Builder**: Drag‑and‑drop dashboard creation per tenant.

**Examples**
- Adding a “Batch Number” custom field for a niche agro‑process client.
- Defining a custom approval matrix for large equipment purchases.
- Mapping to a regional bank’s proprietary payment API.

**Why Customizable**: true **tenant‑specific variance** is inevitable; exposing a safe customization surface protects the core from fragmentation while delivering unique value.

---

## 6. How Leading Vendors Approach Customization
| Vendor | Core vs. Extension Strategy | Customization Model |
|--------|----------------------------|---------------------|
| **SAP** | Very large **core** (SAP S/4HANA) with **Industry Solutions** (e.g., SAP for Manufacturing, SAP IS‑Food). | Extensible via **ABAP** code, **BAdIs**, and **In‑App Extensibility** (Fiori UI, key‑user config). Heavy on **on‑premise** custom code, but cloud S/4 encourages **model‑driven extensions**. |
| **Oracle** | Core ERP platform with **Industry Cloud Apps**; deep functional core plus modular industry packs. | **Declarative** (App Builder, Page Composer) and **Java/REST** extensions; encourages **PaaS** for custom logic while keeping core upgrades safe. |
| **Odoo** | Monolithic **core modules** (Sales, Purchase, Manufacturing) and **apps** for industry (e.g., Odoo Manufacturing Extension). | **Python** modules can be added; **Studio** allows low‑code UI/custom fields. Open‑source nature makes core vs. custom relatively fluid. |
| **ERPNext** | Core ERP with **Industry Packages** (e.g., ERPNext Manufacturing). | **Custom Scripts**, **Custom Fields**, and **App** plugins; relatively lightweight; encourages tenant‑level custom fields while core stays stable. |

**Take‑away**: All incumbents separate a **stable core** from **vertical extensions** and expose a **low‑code/plug‑in** layer for tenant customizations. Our architecture mirrors this proven pattern, emphasizing multi‑tenant SaaS operability and rapid onboarding for Indian MSMEs.
