# Application Services Layer – Multi‑Tenant SaaS ERP (Indian MSME Manufacturing)

---

## 1. Purpose of the Application Layer
The Application Layer (aka **Use‑Case / Service Layer**) sits between the **Presentation** (UI, APIs) and the **Domain**.  Its primary purpose is to orchestrate **business use‑cases** without embedding domain logic.  It translates external requests into calls to **Domain Services**, **Aggregates**, and **Repositories**, handling cross‑cutting concerns such as transaction management, security, validation and event publishing.

## 2. Core Responsibilities
| Responsibility | What it does |
|---|---|
| **Orchestrate Use‑Cases** | Coordinates multiple domain objects to fulfil a business scenario (e.g., *Create Sales Order*). |
| **Maintain Transaction Boundaries** | Starts, commits or rolls‑back a unit‑of‑work (typically a DB transaction or saga). |
| **Apply Cross‑Cutting Concerns** | Authorization, validation, logging, error translation, retry policies. |
| **Publish Domain Events** | Emits events after successful state changes (e.g., *SalesOrderCreated*). |
| **Return DTOs / View Models** | Shapes output for the caller (API response, UI view). |

## 3. Service Types – How They Differ
| Type | Scope | Typical Location | Example |
|---|---|---|---|
| **Application Service** | **Use‑case‑centric**; thin orchestration that knows *which* domain services/aggregates to invoke. | `src/Application/Services/…` | `CreateSalesOrderService` |
| **Domain Service** | **Domain‑centric**; encapsulates business rules that do not naturally belong to a single aggregate. | `src/Domain/Services/…` | `PricingPolicyService` |
| **Infrastructure Service** | Technical concerns (persistence, email, messaging, external APIs). Implements repository interfaces, event bus, file storage, etc. | `src/Infrastructure/…` | `SqlRepository`, `SmtpEmailSender` |

## 4. Coordinating Business Use Cases
An Application Service receives a **command / request DTO**, validates authorisation, runs input validation, then:
1. Begins a transaction (unit‑of‑work).
2. Retrieves needed aggregates via **Repositories**.
3. Calls **Domain Services** for complex rules.
4. Invokes **Aggregate** methods to change state.
5. Persists changes through the same Repository (or Unit‑of‑Work).
6. Commits the transaction.
7. Publishes any **Domain Events** raised by the aggregates.
8. Returns an output DTO (or void for fire‑and‑forget actions).

## 5. Interaction with Aggregates & Repositories
* **Repositories** abstract persistence. Application Services request them (`IOrderRepository.GetById`).
* **Aggregates** enforce invariants. Application Services never manipulate entity fields directly; they call aggregate root methods (`order.AddLineItem`).
* **Event sourcing / out‑box pattern** can be used – aggregates raise events, Application Services forward them to the **Event Bus**.

## 6. Transaction Boundaries
* **Single‑transaction use‑cases** – e.g., create, update, delete within one DB transaction.
* **Saga/Process Manager** for long‑running, multi‑system workflows (e.g., manufacturing order approval involving external IoT devices). The Application Service starts the saga, stores state, and reacts to events.

## 7. Error‑Handling Responsibilities
* Convert domain exceptions to **application‑level errors** (e.g., `InsufficientStockException` → `BusinessRuleViolation`).
* Log technical failures, map to HTTP status codes or UI messages.
* Ensure transaction rollback on any unhandled exception.

## 8. Authorization Responsibilities
* **Policy‑based checks** before any domain call (e.g., `CanCreateSalesOrder(user, tenant)`).
* Leverage **RBAC/ABAC** derived from the tenant’s subscription and user roles.
* Keep authorization logic in a dedicated **Authorization Service** (infrastructure layer) but invoked by Application Services.

## 9. Validation Responsibilities
* **Syntactic / structural validation** (required fields, format) – performed early using DTO validators.
* **Business validation** (e.g., credit limit) – delegated to Domain Services/Aggregates.
* Validation results are aggregated and returned as a single, user‑friendly response.

## 10. Event Publishing Responsibilities
* After a successful transaction, *publish* the **Domain Events** captured by aggregates.
* Use an **Event Bus** (Kafka, Azure Service Bus, etc.) – part of the infrastructure.
* Ensure **Eventual Consistency** for read‑model updates, notifications, integrations.

---

# 11. Application Services per ERP Module
Below each module lists its **Application Services**, their purpose, core use‑cases, input / output DTOs, domain objects involved, events emitted and external dependencies.

---

## 11.1 Authentication
| Service | Purpose | Business Use‑Cases | Input | Output | Domain Objects | Events Triggered | Dependencies |
|---|---|---|---|---|---|---|---|
| **LoginService** | Validate credentials and issue JWT / session token. | User login, MFA challenge. | `LoginRequestDto` (username, password, tenantId) | `LoginResponseDto` (token, expiry, userInfo) | `UserAccount` (aggregate) | `UserLoggedIn` | `IUserRepository`, `PasswordHasher`, `TokenProvider` |
| **LogoutService** | Invalidate token / clear session. | User logout. | `LogoutRequestDto` (token) | `void` | — | `UserLoggedOut` | `TokenRevocationStore` |
| **RefreshTokenService** | Rotate refresh tokens. | Token renewal. | `RefreshRequestDto` (refreshToken) | `RefreshResponseDto` (newToken) | — | `RefreshTokenRotated` | `TokenProvider` |

---

## 11.2 User Management
| Service | Purpose | Use‑Cases | Input | Output | Domain Objects | Events | Dependencies |
|---|---|---|---|---|---|---|---|
| **UserProvisioningService** | Create, update, deactivate tenant users. | Add user, change role, deactivate. | `UserDto` | `UserDto` (created/updated) | `UserAccount` aggregate | `UserCreated`, `UserUpdated`, `UserDeactivated` | `IUserRepository`, `EmailSender` |
| **RoleAssignmentService** | Assign RBAC roles to users. | Grant/Revoke role. | `RoleAssignmentDto` | `void` | `UserAccount` | `UserRoleAssigned`, `UserRoleRevoked` | — |
| **TenantOnboardingService** | Register a new tenant (company). | Create tenant, allocate default roles, seed master data. | `TenantDto` | `TenantDto` (id, config) | `Tenant` aggregate | `TenantCreated` | `ITenantRepository`, `MasterDataSeeder` |

---

## 11.3 CRM
| Service | Purpose | Use‑Cases | Input | Output | Domain Objects | Events | Dependencies |
|---|---|---|---|---|---|---|---|
| **ContactManagementService** | CRUD for contacts/leads. | Create/Update/Delete contact, convert lead to account. | `ContactDto` | `ContactDto` | `Contact` aggregate | `ContactCreated`, `ContactUpdated`, `ContactDeleted` | `IContactRepository` |
| **AccountManagementService** | Manage customer accounts & hierarchy. | Create Account, assign sales rep, merge accounts. | `AccountDto` | `AccountDto` | `Account` aggregate | `AccountCreated`, `AccountMerged` | `IAccountRepository` |
| **OpportunityService** | Track sales opportunities. | Create/Update/Close opportunity, forecast revenue. | `OpportunityDto` | `OpportunityDto` | `Opportunity` aggregate | `OpportunityCreated`, `OpportunityClosed` | `IOpportunityRepository` |

---

## 11.4 Sales
| Service | Purpose | Use‑Cases | Input | Output | Domain Objects | Events | Dependencies |
|---|---|---|---|---|---|---|---|
| **SalesOrderService** | Create and manage sales orders. | Create order, add lines, confirm, cancel, return processing. | `SalesOrderDto` | `SalesOrderDto` | `SalesOrder` aggregate | `SalesOrderCreated`, `SalesOrderConfirmed`, `SalesOrderCancelled`, `SalesReturnCreated` | `ISalesOrderRepository`, `InventoryReservationService` |
| **PricingService** (Domain Service invoked) | Compute pricing, discounts, taxes. | Calculate line price, apply contract pricing. | `PricingRequestDto` | `PricingResultDto` | — | — | `PriceListRepository`, `CurrencyConverter` |
| **InvoiceGenerationService** | Issue invoice from confirmed order. | Generate invoice, apply tax, send to accounting. | `InvoiceRequestDto` | `InvoiceDto` | `Invoice` aggregate | `InvoiceGenerated` | `IInvoiceRepository`, `TaxEngine` |

---

## 11.5 Purchase
| Service | Purpose | Use‑Cases | Input | Output | Domain Objects | Events | Dependencies |
|---|---|---|---|---|---|---|---|
| **PurchaseOrderService** | Create purchase orders to suppliers. | Create PO, edit, approve, cancel, receive goods, return. | `PurchaseOrderDto` | `PurchaseOrderDto` | `PurchaseOrder` aggregate | `PurchaseOrderCreated`, `PurchaseOrderApproved`, `PurchaseOrderCancelled`, `PurchaseReturnCreated` | `IPurchaseOrderRepository`, `SupplierRepository` |
| **GoodsReceiptService** | Record receipt of goods against PO. | Receive items, update inventory, trigger inspection. | `GoodsReceiptDto` | `GoodsReceiptDto` | `GoodsReceipt` aggregate | `GoodsReceived` | `IInventoryService` |

---

## 11.6 Inventory
| Service | Purpose | Use‑Cases | Input | Output | Domain Objects | Events | Dependencies |
|---|---|---|---|---|---|---|---|
| **InventoryReservationService** | Reserve stock for sales orders. | Reserve, release, adjust quantities. | `ReservationDto` | `ReservationResultDto` | `Inventory` aggregate | `StockReserved`, `ReservationReleased` | `IInventoryRepository` |
| **StockTransferService** | Move stock between plants/warehouses. | Transfer, adjust, track location. | `TransferDto` | `TransferResultDto` | `StockTransfer` aggregate | `StockTransferred` | `IWarehouseRepository` |
| **BatchLotManagementService** | Manage batch/lot numbers, expiry. | Create batch, allocate to order, expire. | `BatchDto` | `BatchDto` | `Batch` aggregate | `BatchCreated`, `BatchAllocated` | `IBatchRepository` |

---

## 11.7 Manufacturing
| Service | Purpose | Use‑Cases | Input | Output | Domain Objects | Events | Dependencies |
|---|---|---|---|---|---|---|---|
| **ProductionOrderService** | Plan and execute manufacturing orders. | Create order, schedule, start, complete, scrap. | `ProductionOrderDto` | `ProductionOrderDto` | `ProductionOrder` aggregate | `ProductionOrderCreated`, `ProductionStarted`, `ProductionCompleted`, `ProductionScrapped` | `IProductionOrderRepository`, `RoutingService` |
| **BOMVersionService** | Manage Bill‑of‑Materials versions. | Create/Update BOM, versioning, approve. | `BOMDto` | `BOMDto` | `BOM` aggregate | `BOMVersionCreated`, `BOMVersionApproved` | `IBOMRepository` |
| **WorkOrderService** | Generate and track work orders derived from production orders. | Issue work order, assign resources, report progress. | `WorkOrderDto` | `WorkOrderDto` | `WorkOrder` aggregate | `WorkOrderIssued`, `WorkOrderCompleted` | `IWorkOrderRepository` |
| **MaintenanceContractService** | Schedule and record equipment maintenance. | Create contract, generate service tickets, log labor. | `MaintenanceDto` | `MaintenanceDto` | `MaintenanceContract` aggregate | `MaintenanceScheduled`, `MaintenancePerformed` | `IEquipmentRepository` |

---

## 11.8 Quality
| Service | Purpose | Use‑Cases | Input | Output | Domain Objects | Events | Dependencies |
|---|---|---|---|---|---|---|---|
| **QualityInspectionService** | Record inspections for incoming goods & production. | Create inspection, approve/reject, attach certificates. | `InspectionDto` | `InspectionDto` | `Inspection` aggregate | `InspectionCompleted`, `InspectionFailed` | `IInspectionRepository`, `DocumentStore` |
| **NonConformanceService** | Track defects and corrective actions. | Log NC, assign action, close. | `NCDto` | `NCDto` | `NonConformance` aggregate | `NonConformanceLogged`, `CorrectiveActionCompleted` | `IActionRepository` |

---

## 11.9 HRMS
| Service | Purpose | Use‑Cases | Input | Output | Domain Objects | Events | Dependencies |
|---|---|---|---|---|---|---|---|
| **EmployeeManagementService** | CRUD for employee master data. | Hire, update, terminate, assign department. | `EmployeeDto` | `EmployeeDto` | `Employee` aggregate | `EmployeeHired`, `EmployeeTerminated`, `EmployeeUpdated` | `IEmployeeRepository` |
| **CompensationService** | Manage salary structures, bonuses, allowances. | Define salary grade, apply increment, calculate payroll components. | `CompensationDto` | `CompensationDto` | `Compensation` aggregate | `CompensationDefined`, `CompensationUpdated` | `ICompensationRepository` |

---

## 11.10 Attendance
| Service | Purpose | Use‑Cases | Input | Output | Domain Objects | Events | Dependencies |
|---|---|---|---|---|---|---|---|
| **AttendanceCaptureService** | Record daily clock‑in/out from devices. | Register punch, handle shift rules, detect anomalies. | `AttendanceDto` | `AttendanceDto` | `AttendanceRecord` aggregate | `AttendanceRecorded` | `AttendanceDeviceLogService`, `ITimezoneService` |
| **AttendanceDeviceLogService** (Infrastructure) | Ingest raw device logs. | Import logs, reconcile with employee roster. | `DeviceLogDto` | `void` | — | `DeviceLogImported` | `FileStorage`, `MessageQueue` |

---

## 11.11 Leave
| Service | Purpose | Use‑Cases | Input | Output | Domain Objects | Events | Dependencies |
|---|---|---|---|---|---|---|---|
| **LeaveRequestService** | Manage employee leave lifecycle. | Submit, approve, cancel, carry‑forward leaves. | `LeaveRequestDto` | `LeaveRequestDto` | `LeaveRequest` aggregate | `LeaveRequested`, `LeaveApproved`, `LeaveCancelled` | `ILeaveRepository`, `HolidayCalendarService` |

---

## 11.12 Payroll
| Service | Purpose | Use‑Cases | Input | Output | Domain Objects | Events | Dependencies |
|---|---|---|---|---|---|---|---|
| **PayrollProcessingService** | Run periodic payroll runs. | Calculate earnings/deductions, generate payslips, post to accounting. | `PayrollRunDto` | `PayrollResultDto` | `PayrollRun` aggregate | `PayrollRunCompleted` | `IPayrollRepository`, `TaxEngine`, `BankTransferGateway` |
| **StatutoryComplianceService** | Generate statutory filings (PF, ESIC, TDS). | Compute contributions, create filings, send to authorities. | `StatutoryDto` | `FilingResultDto` | — | `StatutoryFilingSubmitted` | `GovtGatewayAdapter` |

---

## 11.13 Accounting
| Service | Purpose | Use‑Cases | Input | Output | Domain Objects | Events | Dependencies |
|---|---|---|---|---|---|---|---|
| **GeneralLedgerService** | Record financial transactions. | Post journal entry, reverse entry, close period. | `JournalDto` | `JournalDto` | `JournalEntry` aggregate | `JournalPosted`, `JournalReversed` | `IGLRepository` |
| **InvoicePostingService** | Post sales/purchase invoices to GL. | map invoice to accounts, apply tax, post. | `InvoicePostingDto` | `void` | — | `InvoicePostedToGL` | `GLPostingEngine` |
| **FinancialReportingService** | Generate profit‑and‑loss, balance sheet, cash flow. | Run month‑end report, drill‑down. | `ReportRequestDto` | `ReportDto` | — | `FinancialReportGenerated` | `ReportingDataWarehouse` |

---

## 11.14 Assets
| Service | Purpose | Use‑Cases | Input | Output | Domain Objects | Events | Dependencies |
|---|---|---|---|---|---|---|---|
| **AssetAcquisitionService** | Record new fixed assets. | Add asset, assign depreciation schedule. | `AssetDto` | `AssetDto` | `Asset` aggregate | `AssetAcquired` | `IDepreciationEngine` |
| **AssetDepreciationService** | Run periodic depreciation. | Calculate depreciation, post to GL. | `DepreciationRunDto` | `DepreciationResultDto` | `DepreciationRun` aggregate | `DepreciationPosted` | `GLService` |
| **AssetDisposalService** | Dispose or retire assets. | Record disposal, calculate gain/loss, post. | `DisposalDto` | `DisposalDto` | `AssetDisposal` aggregate | `AssetDisposed` | `GLService` |

---

## 11.15 Maintenance
| Service | Purpose | Use‑Cases | Input | Output | Domain Objects | Events | Dependencies |
|---|---|---|---|---|---|---|---|
| **MaintenanceTicketService** | Track maintenance work orders. | Open ticket, assign technician, close. | `TicketDto` | `TicketDto` | `MaintenanceTicket` aggregate | `TicketOpened`, `TicketClosed` | `IEmployeeRepository` |
| **PreventiveMaintenanceScheduler** (Domain Service) | Generate recurring maintenance tasks based on contracts. | Schedule, notify, track compliance. | `SchedulerRequestDto` | `ScheduleResultDto` | — | `PreventiveMaintenanceScheduled` | `ITimeScheduler` |

---

## 11.16 Notifications
| Service | Purpose | Use‑Cases | Input | Output | Domain Objects | Events | Dependencies |
|---|---|---|---|---|---|---|---|
| **InAppNotificationService** | Deliver real‑time UI alerts. | Send notification, mark read, purge. | `NotificationDto` | `void` | `Notification` aggregate | `NotificationSent` | `WebSocketServer` |
| **EmailNotificationService** (Infrastructure) | Send transactional emails. | Template rendering, email dispatch, retry. | `EmailDto` | `void` | — | `EmailSent` | `SMTPProvider` |
| **SMSNotificationService** | Send OTP / alerts via SMS. | Dispatch OTP, delivery receipt. | `SMSDto` | `void` | — | `SMSSent` | `TwilioAdapter` |

---

## 11.17 Reporting
| Service | Purpose | Use‑Cases | Input | Output | Domain Objects | Events | Dependencies |
|---|---|---|---|---|---|---|---|
| **ReportGenerationService** | Produce operational and analytical reports. | Run ad‑hoc report, schedule recurring, export CSV/Excel/PDF. | `ReportRequestDto` | `ReportResultDto` | — | `ReportGenerated` | `DataWarehouse`, `BIEngine` |
| **DashboardService** | Assemble real‑time dashboards. | Retrieve KPI widgets, refresh cache. | `DashboardRequestDto` | `DashboardDto` | — | `DashboardRefreshed` | `CacheService` |

---

## 12. Cross‑Cutting Concerns (Shared Application Services)
* **AuditLogService** – Records audit trail for any command execution (who did what, when). Utilized via decorators on each Application Service.
* **TenantContextService** – Resolves the current tenant from the request token and supplies tenant‑scoped configuration.
* **SubscriptionFeatureToggleService** – Determines which modules / features a tenant has subscribed to; Application Services check this before proceeding.
* **LocalizationService** – Provides language/number/date formatting for multi‑lingual Indian MSME users.

---

# 13. Summary
The **Application Services layer** is the glue that turns **user intent** into **domain actions**, while enforcing **security, validation, transactionality, error handling and event publishing**.  By defining a thin, purpose‑driven service per use‑case (or per module where appropriate), the ERP remains **maintainable, testable and extensible**, supporting multi‑tenant SaaS deployment, subscription‑based feature gating, and compliance with Indian regulations.

---

*Document generated by the ERP Architecture team – June 2026.*
