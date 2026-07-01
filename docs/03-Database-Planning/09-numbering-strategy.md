# 09‑Numbering‑Strategy.md

## Overview

A **configurable document‑numbering strategy** provides a unified yet flexible way to generate unique identifiers for every business entity in a multi‑tenant, multi‑company, multi‑branch ERP.  The strategy is driven by a **Numbering Schema** that can be customised per tenant, per company, and per branch without code changes.  All numbers are stored as plain text to preserve leading zeros and any non‑numeric characters.

---

## 1. Core Concepts

| Concept | Description |
|---------|-------------|
| **Prefix** | Optional string placed at the start of the number (e.g., `EMP`, `CUST`, `PO`). Frequently used to indicate entity type, company, or branch. |
| **Suffix** | Optional string placed at the end (e.g., `/FY23`, `-A`). Often used for versioning or special flags. |
| **Sequence** | Auto‑incrementing numeric part. Configurable **length**, **padding** (leading zeros), and **reset cadence** (monthly, yearly, fiscal‑year, or custom). |
| **Financial Year Logic** | ERP works with a fiscal year that may start on any month (commonly 1 April in India). The fiscal year identifier (`FY23/24`) can be injected into the prefix or suffix, or used as a reset trigger for the sequence. |
| **Scope** | Numbering can be scoped at three hierarchical levels – **Tenant → Company → Branch**.  The scope determines whether the sequence is shared across all branches of a company, shared across companies of a tenant, or unique per branch. |
| **Manual vs Automatic** | *Automatic* – system generates the next number when the document is saved. *Manual* – user can type a number; the system validates uniqueness and format. Manual entry is typically allowed only for legacy migration or special cases, and is logged as a **“Manual Override”** activity. |

---

## 2. Numbering Formats per Entity

### 2.1 Employee Codes
| Component | Example | Description |
|-----------|---------|-------------|
| **Prefix** | `EMP` or `<CompanyCode>-EMP` | Identifies the record as an employee. |
| **Financial Year** | Not used (static code). |
| **Sequence** | `00001` (5‑digit, zero‑padded). |
| **Suffix** | Optional branch code (e.g., `-B01`). |
| **Full Format** | `EMP-00001` **or** `ABC-EMP-00001-B01` |
| **Scope** | **Company‑specific** – each company maintains its own employee sequence; optionally branch‑scoped if the organisation wants separate employee pools per location. |
| **Manual/Auto** | Auto‑generated for new hires; manual entry allowed for legacy employee IDs after validation. |

### 2.2 Customer Codes
| Component | Example | Description |
|-----------|---------|-------------|
| **Prefix** | `CUST` or `<TenantCode>-CUST` |
| **Financial Year** | Not typical; can be added for year‑based segmentation (e.g., `CUST23-`). |
| **Sequence** | 6‑digit (e.g., `000123`). |
| **Suffix** | Optional market segment code (e.g., `-SME`). |
| **Full Format** | `CUST-000123` **or** `T01-CUST-000123-SME` |
| **Scope** | **Tenant‑wide** – customer codes are unique across all companies of a tenant, unless the tenant configures **company‑specific** customer namespaces. |
| **Manual/Auto** | Auto‑generated; manual override allowed for migrated customers. |

### 2.3 Vendor (Supplier) Codes
| Component | Example |
|-----------|---------|
| **Prefix** | `VEND` or `<CompanyCode>-VEND` |
| **Sequence** | 5‑digit (`00123`). |
| **Suffix** | Optional country code (e.g., `-IN`). |
| **Full Format** | `VEND-00123` **or** `ABC-VEND-00123-IN` |
| **Scope** | **Company‑specific** – each legal entity maintains its own supplier registry. |
| **Manual/Auto** | Auto‑generated; manual for legacy vendors. |

### 2.4 Product Codes (Items)
| Component | Example |
|-----------|---------|
| **Prefix** | `PRD` or `<CompanyCode>-PRD` |
| **Sequence** | 8‑digit (`00001234`). |
| **Suffix** | Optional product family code (e.g., `-RAW`). |
| **Full Format** | `PRD-00001234` **or** `XYZ-PRD-00001234-RAW` |
| **Scope** | **Company‑specific**, because inventory, pricing, and BOMs are usually company‑level. |
| **Manual/Auto** | Auto‑generated; manual allowed for SKU migration. |

### 2.5 Sales Documents (Quotations, Orders, Invoices)
| Document Type | Prefix | FY Logic | Sequence Length | Branch Scope | Example |
|---------------|--------|----------|----------------|--------------|---------|
| Quotation | `QT` | FY suffix (e.g., `/FY23`) | 5 (`00001`) | **Branch‑specific** (optional) | `QT/2023-2024/00001` |
| Sales Order | `SO` | FY prefix (e.g., `FY23-`) | 6 (`000001`) | **Company‑wide** (shared across branches) | `FY23-SO-000001` |
| Invoice | `INV` | FY suffix OR embedded year (`INV23`) | 7 (`0000001`) | **Branch‑specific** if required for tax filing per location | `INV23/0000001-B02` |
| Credit Note | `CN` | FY suffix | 5 | Company‑wide | `CN/2023-2024/00012` |
| Delivery Note | `DN` | No FY needed | 4 | Branch‑specific | `DN-B01-0012` |

**Key points**:
- The **Financial Year** token can be either a prefix (`FY23-`) or suffix (`/FY23`).  It is derived from the document **date**; if the date falls in the period `1‑Apr‑2023` to `31‑Mar‑2024`, FY is `23/24`.
- Branch‑specific numbering is useful where tax authorities require sequential numbers per GST registration.
- Company‑wide numbering simplifies reporting across branches.

### 2.6 Purchase Documents (Requisitions, PO, Goods Receipt, Invoice)
| Document Type | Prefix | FY Logic | Sequence Length | Branch Scope | Example |
|---------------|--------|----------|----------------|--------------|---------|
| Purchase Requisition | `PRQ` | FY suffix | 5 | Company‑wide | `PRQ/2023-2024/00045` |
| Purchase Order | `PO` | FY prefix (`FY23-`) | 6 | Branch‑specific (GST registration) | `FY23-PO-000123-B03` |
| Goods Receipt Note | `GRN` | No FY (date already in PO) | 4 | Branch‑specific | `GRN-B02-0123` |
| Purchase Invoice | `PINV` | FY suffix | 7 | Company‑wide | `PINV/2023-2024/0012345` |

### 2.7 Manufacturing Documents (BOM, Production Order, Work Order, QC Report)
| Document Type | Prefix | FY Logic | Sequence Length | Scope | Example |
|---------------|--------|----------|----------------|-------|---------|
| Bill of Materials | `BOM` | No FY (static) | 5 | Company‑wide | `BOM-00123` |
| Production Order | `PROD` | FY suffix | 6 | Branch‑specific (plant level) | `PROD/2023-2024/000567` |
| Work Order | `WO` | FY prefix | 5 | Plant‑specific | `FY23-WO-00123` |
| Quality Inspection Report | `QIR` | FY suffix | 5 | Company‑wide | `QIR/2023-2024/00456` |

### 2.8 Payroll Documents (Payslip, Payroll Run, Tax Deduction Statement)
| Document Type | Prefix | FY Logic | Sequence Length | Scope | Example |
|---------------|--------|----------|----------------|-------|---------|
| Payslip | `PSL` | FY suffix (pay period year) | 4 | Employee‑specific (generated per employee) | `PSL/2023-2024/0012` |
| Payroll Run | `PRUN` | FY prefix | 3 | Company‑wide (one run per month) | `FY23-PRUN-001` |
| Tax Deduction Statement | `TDS` | FY suffix | 5 | Company‑wide | `TDS/2023-2024/00012` |

### 2.9 Accounting Documents (Journal Entry, Ledger, Tax Return)
| Document Type | Prefix | FY Logic | Sequence Length | Scope | Example |
|---------------|--------|----------|----------------|-------|---------|
| Journal Entry | `JE` | FY prefix | 6 | Company‑wide | `FY23-JE-000123` |
| Ledger Transaction | `LT` | No FY (date embedded) | 7 | Company‑wide | `LT-0012345` |
| GST Return | `GST` | FY suffix | 4 | Company‑wide (per GSTIN) | `GST/2023-2024/0012` |

---

## 3. Configurability Details

1. **Tenant Configuration UI** – Admin can create a *Numbering Scheme* record with fields:
   - `Entity` (Employee, Customer, SalesOrder, …)
   - `PrefixTemplate` (supports placeholders: `{CompanyCode}`, `{BranchCode}`, `{FY}`)
   - `SuffixTemplate` (placeholders: `{FY}`, `{Year}`, `{Month}`)
   - `SequenceLength` (numeric, e.g., 5 → `00001`)
   - `ResetPolicy` (`None`, `Monthly`, `FiscalYear`, `CustomDate`)
   - `ScopeLevel` (`Tenant`, `Company`, `Branch`)
   - `AllowManualEntry` (boolean)
2. **Placeholders** – The engine replaces placeholders at runtime:
   - `{CompanyCode}` – short code of the legal entity (e.g., `ABC`).
   - `{BranchCode}` – identifier of the branch/plant (e.g., `B01`).
   - `{FY}` – fiscal year string `23/24` (derived from document date).
   - `{Year}` – calendar year `2023`.
   - `{Month}` – two‑digit month `04`.
3. **Sequence Storage** – Each scheme has its own **counter table** keyed by tenant, company, branch, and year (if reset policy is FY). The counter is incremented atomically to guarantee uniqueness.
4. **Manual Override Logging** – When a user enters a number manually, the system records an *Audit* entry of type `ManualNumberOverride` with old‑value = null, new‑value = provided number, and a reason field.
5. **Collision Handling** – If a manually entered number clashes with an existing one, the system rejects it with a clear message: *“Number already in use. Choose another or request a gap‑fill.”*

---

## 4. Example Configurations

### 4.1 Multi‑Company, Multi‑Branch Retail Scenario
- **Tenant**: `RetailGroup`
- **Companies**: `MetroMart (MM)`, `CityShop (CS)`
- **Branches**: `MM‑B01`, `MM‑B02`, `CS‑B01`
- **Numbering Example**:
  - **Customer**: `{TenantCode}-CUST-{Sequence:6}` → `RG-CUST-000123`
  - **Sales Order** (branch‑specific): `{CompanyCode}-{BranchCode}-SO-{FY}-{Sequence:5}` → `MM-B01-SO-23/24-00123`
  - **Purchase Order** (GST per branch): `{BranchCode}/PO/{FY}/{Sequence:4}` → `B02/PO/23/24/0123`

### 4.2 Manufacturing Plant with Strict Traceability
- **Company**: `InduMfg`
- **Plants**: `Plant‑A (PA)`, `Plant‑B (PB)`
- **Numbering**:
  - **Production Order**: `PROD-{PlantCode}-{FY}-{Seq:6}` → `PROD-PA-23/24-000456`
  - **Work Order**: `WO-{PlantCode}-{FY}{Month}{Seq:3}` → `WO-PB-23-07-012`
  - **Batch/Lot** (item‑level): `LOT-{ItemCode}-{YYMMDD}-{Seq:2}` → `LOT-PRD000123-230731-01`

---

## 5. Manual vs Automatic Numbering Guidance

| Situation | Recommended Mode |
|-----------|-------------------|
| Routine transaction entry (e.g., daily sales orders) | **Automatic** – ensures sequential integrity and eliminates human error. |
| Migration from legacy ERP where historic numbers must be preserved | **Manual** – allow import of existing numbers; enforce uniqueness and format validation. |
| Extraordinary documents (e.g., credit notes for tax adjustments) where a specific external reference is required | **Manual** – let the accountant enter the external reference; system still logs the override. |
| High‑volume batch jobs (e.g., nightly ledger posting) | **Automatic** – generated by the batch engine using the same scheme to keep audit continuity. |

---

## 6. Governance and Auditing

- **Change Management** – Adjustments to any numbering scheme are treated as a *configuration change* and recorded in the **Configuration Change Log** with user, timestamp, and diff of the scheme.
- **Versioned Schemes** – When a scheme is edited, the previous version is retained. New documents use the **active** version; historic documents keep the numbering they were assigned at creation.
- **Gap‑Fill Policy** – Gaps in sequences (e.g., cancelled documents) are **not** reused by default. A tenant can enable a *gap‑fill* feature for low‑volume entities after a 90‑day waiting period.
- **Audit Trail** – Every generated number is stored alongside the **Document ID**, **CreatedBy**, **CreatedAt**, and **NumberingSchemeId**. This makes it possible to reconstruct the exact scheme used for any record.

---

## 7. Summary

The proposed numbering strategy:
- Provides **clear, human‑readable identifiers** with meaningful prefixes/suffixes.
- Supports **financial‑year aware** sequences and **branch/company specific** scoping.
- Is **configurable at runtime** through a tenant‑level UI, eliminating the need for code changes.
- Balances **automatic generation** for efficiency with **manual override** capability for legacy migration and special cases.
- Guarantees **uniqueness**, **auditability**, and **compliance** across all ERP modules.

---

*Prepared by the ERP Functional Architecture team – June 2026.*
