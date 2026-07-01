# Module Communication & Dependency Overview

## Overview
The ERP is composed of a set of **loosely coupled micro‑services** that communicate **synchronously via the API Gateway** for request‑/response interactions and **asynchronously via the Event Bus** (Kafka) for domain events. Each module owns its data but shares a **Master‑Data Service** for reference entities (Products, Customers, Vendors, Chart of Accounts, Employees).

---

## Modules & Primary Responsibilities
| Module | Core Responsibility |
|--------|----------------------|
| **Sales** | Quote creation, order entry, pricing, revenue recognition. |
| **Purchase** | Requisition, PO creation, vendor management, goods receipt. |
| **Inventory** | Stock ledger, bin allocation, stock reservation, valuation. |
| **Manufacturing** | BOM explosion, production scheduling, shop‑floor execution, material issue/completion. |
| **Quality** | Inspection plans, NCR handling, test result recording. |
| **Maintenance** | Asset register, preventive/corrective work orders, downtime tracking. |
| **Payroll** | Attendance aggregation, statutory deductions, payslip generation. |
| **HR** | Employee master, recruitment, leave management, policy administration. |
| **Accounting** | General ledger, AP/AR, tax (GST/TDS) calculation, financial reporting. |
| **CRM** | Lead capture, opportunity tracking, customer interaction history. |

---

## Communication Patterns
### 1. Synchronous API Calls (Request‑Response)
- **UI → API Gateway → Target Service** – used for CRUD operations where the user needs an immediate response (e.g., create a sales order, approve a purchase order).
- **Service‑to‑Service** – occasional direct calls when a module needs data that is not part of an event (e.g., Manufacturing service queries the Product master for routing information).

### 2. Asynchronous Event‑Driven Flow
All business‑critical state changes emit a **domain event** to the **Event Bus**. Other modules subscribe to the events they care about and react accordingly.

**Typical event flow:**
1. **Sales** creates an Order → emits `OrderCreated`.
2. **Inventory** consumes `OrderCreated`, reserves stock, emits `StockReserved`.
3. **Manufacturing** consumes `StockReserved`, creates a Production Order → emits `ProductionPlanned`.
4. **Quality** may listen to `ProductionCompleted` to trigger inspection.
5. **Accounting** consumes `InvoiceGenerated` (from Sales) to post to GL.
6. **Payroll** consumes `TimesheetSubmitted` (from HR) to calculate wages.
7. **Maintenance** consumes `AssetFailureReported` (could be raised by Production) to schedule a work order.

---

## Dependency Matrix
```
+----------------+----------+----------+----------+-----------+----------+----------+----------+----------+----------+----------+
| From \ To      | Sales    | Purchase | Inventory| Manufacturing| Quality | Maintenance| Payroll | HR       | Accounting| CRM      |
+----------------+----------+----------+----------+-----------+----------+----------+----------+----------+----------+----------+
| Sales          |   –      |   ↔      |   ↔      |    ↔      |   ↔     |   –      |   –      |   –      |   ↔      |   ↔     |
| Purchase       |   ↔      |   –      |   ↔      |    –      |   –     |   –      |   –      |   –      |   ↔      |   –     |
| Inventory      |   ↔      |   ↔      |   –      |    ↔      |   ↔     |   –      |   –      |   –      |   ↔      |   –     |
| Manufacturing  |   ↔      |   –      |   ↔      |    –      |   ↔     |   ↔      |   –      |   –      |   ↔      |   –     |
| Quality        |   ↔      |   –      |   ↔      |    ↔      |   –     |   –      |   –      |   –      |   –      |   –     |
| Maintenance    |   –      |   –      |   –      |    ↔      |   –     |   –      |   –      |   –      |   –      |   –     |
| Payroll        |   –      |   –      |   –      |    –      |   –     |   –      |   –      |   ↔      |   –      |   –     |
| HR             |   –      |   –      |   –      |    –      |   –     |   –      |   ↔      |   –      |   –      |   –     |
| Accounting     |   ↔      |   ↔      |   ↔      |    ↔      |   –     |   –      |   –      |   –      |   –      |   –     |
| CRM            |   ↔      |   –      |   –      |    –      |   –     |   –      |   –      |   –      |   –      |   –     |
+----------------+----------+----------+----------+-----------+----------+----------+----------+----------+----------+----------+
```
**Legend:**
- `↔` – two‑way interaction (events + occasional sync calls). 
- `–` – no direct dependency.

### Key Interaction Paths
- **Sales ↔ CRM** – Leads become opportunities, orders update customer activity.
- **Sales → Accounting** – Invoice generation triggers GL posting.
- **Purchase → Inventory** – Goods receipt updates stock levels.
- **Inventory ↔ Manufacturing** – Stock reservation & consumption; production output updates inventory.
- **Manufacturing → Quality** – Completion triggers quality inspection.
- **Quality → Maintenance** – Failure detection may schedule equipment repair.
- **HR → Payroll** – Employee master & attendance feed payroll calculations.
- **Accounting ↔ All** – Provides financial view for each transaction (AP/AR, cost of goods, asset depreciation).

---

## Flow Example (Order‑to‑Cash)
1. **CRM** captures a lead → converts to **Sales** opportunity. 
2. **Sales** creates an Order → publishes `OrderCreated`. 
3. **Inventory** reserves items → publishes `StockReserved`. 
4. **Manufacturing** plans production → publishes `ProductionPlanned`. 
5. **Quality** inspects finished goods → publishes `QualityPassed`. 
6. **Inventory** receives finished goods → updates stock. 
7. **Accounting** creates invoice → publishes `InvoiceGenerated`. 
8. **Payroll/HR** not directly involved here, but **HR** can trigger commission payouts via a custom workflow.

---

## Governance & Observability
- All events are persisted in an **event store** for audit & replay.
- **Correlation IDs** travel across sync and async calls for traceability.
- **Monitoring** dashboards show latency per module and event lag.

---

*Prepared by the Senior ERP Product Owner – June 2026*
