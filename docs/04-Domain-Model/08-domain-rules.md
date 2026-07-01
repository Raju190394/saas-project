# 08 – Domain Rules

---

## 1. What is a Domain Rule?
A **Domain Rule** is an invariant or constraint that lives **inside the domain model** and expresses a *business truth* that must always hold true for the model to be in a valid state.  It is enforced by **aggregates, domain services or domain events** and is independent of UI or technical validation mechanisms.

---

## 2. Difference between Domain Rule, Validation Rule, Business Rule
| Concept | Where it lives | Typical purpose | Enforcement point |
|---|---|---|---|
| **Domain Rule** | Inside the **domain layer** (aggregate root, domain service, domain event handler). | Guarantees core business invariants (e.g., *"A sales order must have at least one line item"*). | Executed **before state is persisted**; throws domain exceptions when violated. |
| **Validation Rule** | Presentation or application layer (DTO validators, UI form constraints). | Checks *syntactic* correctness (required fields, format, range). | Runs **early** (before the command reaches the domain). |
| **Business Rule** | A broader, often *documentation* concept that may be expressed as a combination of domain rules, validation rules, and process policies. | Describes *how* the business works (e.g., *"Only users with the Finance role can approve a purchase order"*). | May be enforced in several places – domain, application, or infrastructure. |

---

## 3. Where Domain Rules Should Live in a DDD Architecture
* **Aggregate Roots** – protect invariants that involve the aggregate’s own state and its child entities.
* **Domain Services** – host rules that span multiple aggregates or are stateless (e.g., pricing policy, credit‑limit evaluation).
* **Domain Event Handlers** – react to events to enforce cross‑aggregate consistency (e.g., *"When a production order completes, update the finished‑goods inventory"*).
* **Specification Objects** – reusable predicates that can be composed in aggregates or services.

---

## 4. How Domain Rules Protect Business Integrity
* **Consistency** – guarantee that no illegal state can be persisted, even when many concurrent users act on the same data.
* **Encapsulation** – keep the rule close to the data it protects, preventing drift between documentation and implementation.
* **Testability** – rules can be unit‑tested in isolation, providing a safety net for refactoring.
* **Compliance** – enforce statutory or industry‑specific constraints directly in the model (e.g., GST tax rules, ISO‑9001 quality gates).

---

# 5. Domain Rules per Module
Below each module lists **mandatory** (always enforced), **configurable** (tenant‑customisable), **industry‑specific**, and **tenant‑specific** rules.  The format follows the template you requested.

---

## 5.1 Authentication
| Rule Name | Purpose | Business Reason | Trigger | Preconditions | Postconditions | Related Entities | Exceptions | Impact |
|---|---|---|---|---|---|---|---|---|
| **Auth‑PasswordComplexity** (Mandatory) | Password must meet minimum complexity (min 8 chars, upper, lower, digit, special). | Reduce credential‑theft risk. | User registration / password change. | None | Password accepted and stored as a salted hash. | `UserAccount` | None (reject if not met). | Login failures prevented; compliance with security policy. |
| **Auth‑MFA‑Enabled** (Configurable) | MFA required for privileged roles. | Add extra protection for high‑risk actions. | Login attempt for privileged role. | Role has `MFARequired = true`. | MFA challenge issued; session not created until verified. | `UserAccount`, `Role` | If tenant disables MFA, rule bypassed. | Reduces chance of account takeover. |
| **Auth‑TenantIsolation** (Tenant‑Specific) | Users can only authenticate within their tenant’s domain. | Enforce multi‑tenant data isolation. | Authentication request. | `tenantId` supplied. | Auth token contains tenant identifier. | `UserAccount`, `Tenant` | None. | Guarantees no cross‑tenant access. |

---

## 5.2 User Management
| Rule Name | Purpose | Business Reason | Trigger | Preconditions | Postconditions | Related Entities | Exceptions | Impact |
|---|---|---|---|---|---|---|---|---|
| **User‑UniqueEmail** (Mandatory) | Email must be unique within a tenant. | Prevent duplicate accounts, simplify communication. | Create / update user. | None | Email stored; duplicate rejected. | `UserAccount` | None. | Guarantees one‑to‑one mapping of email to user. |
| **User‑RoleAssignmentMustMatchTenant** (Mandatory) | Assigned roles must belong to the same tenant. | Preserve tenant‑level isolation of permissions. | Role assignment. | User and role belong to same tenant. | Role linked to user. | `UserAccount`, `Role`, `Tenant` | None. | Prevents cross‑tenant privilege escalation. |
| **User‑InactiveCannotLogin** (Mandatory) | Inactive users cannot obtain auth tokens. | Avoid usage of former employees/partners. | Login attempt. | `User.Status = Inactive`. | Login rejected with appropriate message. | `UserAccount` | None. | Ensures security and compliance. |
| **User‑PasswordExpiry** (Configurable) | Password expires after N days (set per tenant). | Enforce periodic credential rotation. | Successful login. | PasswordAge > N days. | Password reset flow initiated. | `UserAccount` | None. | Reduces risk of stale credentials. |

---

## 5.3 CRM (Customer Relationship Management)
| Rule Name | Purpose | Business Reason | Trigger | Preconditions | Postconditions | Related Entities | Exceptions | Impact |
|---|---|---|---|---|---|---|---|---|
| **CRM‑Account‑UniqueTaxId** (Mandatory) | Tax identification number must be unique per tenant. | Legal compliance, avoid duplicate customers. | Create / update account. | None | Tax ID stored; duplicate throws error. | `Account` | None. | Guarantees accurate tax reporting. |
| **CRM‑Lead‑Conversion‑RequiresContact** (Mandatory) | A lead can be converted to an account only if a primary contact exists. | Ensure sales have a point of contact. | Lead conversion. | Lead has at least one `Contact`. | New `Account` created, lead status set to Converted. | `Lead`, `Contact`, `Account` | None. | Prevents orphaned accounts. |
| **CRM‑Account‑Segment‑Change‑Recalculation** (Configurable) | Changing a customer segment triggers recalculation of credit limits and pricing tiers. | Align pricing & credit with segment policy. | Segment field update. | None | CreditLimitRecalculated event emitted. | `Account` | None. | Keeps pricing consistent with segment. |
| **CRM‑Contact‑Phone‑Format‑India** (Industry‑Specific) | Phone numbers must follow Indian format (+91‑XXXXXXXXXX). | Regulatory & communication reliability. | Contact creation / update. | None | Phone stored in canonical format. | `Contact` | None. | Improves contactability. |

---

## 5.4 Sales
| Rule Name | Purpose | Business Reason | Trigger | Preconditions | Postconditions | Related Entities | Exceptions | Impact |
|---|---|---|---|---|---|---|---|---|
| **Sales‑Order‑AtLeastOneLine** (Mandatory) | Sales order cannot be approved without at least one line item. | Prevent empty orders that would generate meaningless invoices. | Order approval. | `Order.Lines.Count >= 1`. | Order status = Approved. | `SalesOrder`, `SalesOrderLine` | None. | Guarantees revenue records are meaningful. |
| **Sales‑Order‑CreditLimitCheck** (Configurable) | Total order amount must not exceed customer's credit limit (tenant‑configurable). | Manage cash‑flow risk. | Order creation / update. | Customer.creditLimit - Customer.outstandingBalance >= Order.totalAmount. | Order accepted; credit exposure updated. | `SalesOrder`, `Account` | If tenant disables credit checks, rule bypassed. | Reduces bad‑debt risk. |
| **Sales‑Order‑Tax‑GST‑Applicable** (Industry‑Specific) | GST must be calculated for all taxable items based on HSN code. | Legal tax compliance in India. | Order finalisation. | Item has GST‑applicable HSN. | Tax amount persisted on line. | `SalesOrderLine`, `TaxRule` | Exempt items flagged. | Ensures correct GST filing. |
| **Sales‑Return‑LinkedToOriginalOrder** (Mandatory) | A sales return must reference an existing, shipped sales order. | Maintain audit trail of returns. | Return creation. | Original order exists and status = Shipped. | Return linked; inventory adjusted. | `SalesReturn`, `SalesOrder` | None. | Guarantees traceability of returns. |
| **Sales‑Discount‑Authorization** (Configurable) | Discounts above X% require manager approval (tenant‑configurable). | Control margin erosion. | Discount applied on line. | Discount% > Tenant.MaxAutoDiscount. | Discount flagged as pending approval. | `SalesOrderLine`, `UserAccount` | Manager approves via workflow. | Protects profitability. |

---

## 5.5 Purchase
| Rule Name | Purpose | Business Reason | Trigger | Preconditions | Postconditions | Related Entities | Exceptions | Impact |
|---|---|---|---|---|---|---|---|---|
| **Purchase‑PO‑AtLeastOneLine** (Mandatory) | PO must contain at least one line item. | Prevent meaningless procurement requests. | PO approval. | `PO.Lines.Count >= 1`. | PO status = Approved. | `PurchaseOrder`, `PurchaseOrderLine` | None. | Guarantees procurement spend is valid. |
| **Purchase‑PO‑Supplier‑Active** (Mandatory) | Supplier must be active before a PO can be issued. | Avoid procurement from blocked or de‑registered vendors. | PO creation. | Supplier.status = Active. | PO saved. | `PurchaseOrder`, `Supplier` | None. | Prevents accidental ordering from invalid suppliers. |
| **Purchase‑Receipt‑MustMatchPO** (Mandatory) | Goods receipt quantity must not exceed PO ordered quantity. | Maintain inventory accuracy and supplier accountability. | Goods receipt posting. | ReceivedQty <= POLine.OrderedQty. | Inventory updated; PO line marked partially / fully received. | `GoodsReceipt`, `PurchaseOrderLine` | None. | Avoids over‑receipt and potential fraud. |
| **Purchase‑Return‑LinkedToReceipt** (Mandatory) | Purchase return must reference a goods receipt that has been posted. | Ensure returns are grounded in actual receipt events. | Return creation. | Receipt exists and status = Received. | Return linked; inventory decremented. | `PurchaseReturn`, `GoodsReceipt` | None. | Guarantees traceability of returns. |
| **Purchase‑Tax‑InputCredit‑Eligibility** (Industry‑Specific) | Input tax credit can be claimed only for GST‑registered suppliers. | Legal tax compliance. | Invoice posting. | Supplier.isGSTRegistered = true. | Input tax credit recorded. | `Invoice`, `Supplier` | None. | Enables correct GST filing. |

---

## 5.6 Inventory
| Rule Name | Purpose | Business Reason | Trigger | Preconditions | Postconditions | Related Entities | Exceptions | Impact |
|---|---|---|---|---|---|---|---|---|
| **Inv‑NegativeStock‑Prohibited** (Mandatory) | Stock level cannot go below zero. | Preserve physical inventory accuracy. | Any stock decrement (sale, issue, transfer). | CurrentQty - DecrementQty >= 0. | Stock qty reduced; if result < 0, operation aborted. | `InventoryItem`, `WarehouseLocation` | None. | Prevents impossible inventory states. |
| **Inv‑Batch‑Expiry‑Check** (Industry‑Specific) | Items with expiry dates cannot be allocated to orders after expiry. | Food & pharma safety compliance. | Order line allocation. | Batch.ExpiryDate >= Today. | Allocation succeeds; otherwise error. | `Batch`, `StockAllocation` | None. | Avoids selling expired goods. |
| **Inv‑Location‑Capacity‑Limit** (Configurable) | A warehouse location cannot exceed its defined capacity. | Physical space constraints. | Stock receipt / transfer into location. | Location.CurrentQty + IncomingQty <= Location.Capacity. | Stock placed; else error. | `WarehouseLocation`, `InventoryItem` | None. | Prevents over‑stocking and operational issues. |
| **Inv‑Serial‑Uniqueness** (Mandatory) | Serial numbers must be unique across the tenant. | Traceability for high‑value assets. | Serial number assignment. | No existing item with same serial. | Serial stored; duplicate rejected. | `InventoryItem` | None. | Enables accurate warranty & recall handling. |
| **Inv‑CycleCount‑Adjustment‑RequiresApproval** (Configurable) | Adjustments from cycle‑count must be approved by inventory manager. | Control accidental data changes. | Cycle‑count entry. | User has `InventoryManager` role. | Adjustment applied after approval. | `CycleCountEntry`, `InventoryItem` | None. | Improves data integrity. |

---

## 5.7 Manufacturing
| Rule Name | Purpose | Business Reason | Trigger | Preconditions | Postconditions | Related Entities | Exceptions | Impact |
|---|---|---|---|---|---|---|---|---|
| **Mfg‑ProdOrder‑MaterialAvailability** (Mandatory) | Production order cannot start without all required material being reserved. | Ensure production does not stall. | Production start command. | All BOM components reserved in inventory. | Production status = In‑Progress. | `ProductionOrder`, `InventoryReservation` | None. | Guarantees material readiness. |
| **Mfg‑WorkOrder‑Equipment‑MaintenanceDue** (Configurable) | Work order cannot be scheduled on equipment due for preventive maintenance. | Reduce unexpected breakdowns. | Work order scheduling. | Equipment.MaintenanceDueDate > Today. | Work order assigned. | `WorkOrder`, `Equipment` | If urgent, override with manager approval. | Improves equipment uptime. |
| **Mfg‑BOM‑Version‑Lock** (Tenant‑Specific) | Once a BOM version is approved, it cannot be modified without creating a new version. | Preserve historical production consistency. | Attempt to edit approved BOM. | BOM.Version.Status = Approved. | Edit rejected; new version must be created. | `BOMVersion` | None. | Guarantees reproducible builds. |
| **Mfg‑Production‑Scrap‑MustBeDocumented** (Mandatory) | Any quantity scrapped must be recorded with a reason code. | Trace loss, meet regulatory reporting. | Scrap command. | Quantity > 0. | Scrap record created; inventory reduced. | `ScrapRecord`, `ProductionOrder` | None. | Enables loss analysis. |
| **Mfg‑Quality‑Inspection‑Pass‑Required** (Mandatory) | Finished goods cannot be received into inventory unless the associated quality inspection passes. | Ensure product quality before stock entry. | Goods receipt for finished goods. | Inspection.Status = Passed. | Inventory updated; else error. | `QualityInspection`, `FinishedGoodsReceipt` | None. | Prevents defective inventory. |

---

## 5.8 Quality
| Rule Name | Purpose | Business Reason | Trigger | Preconditions | Postconditions | Related Entities | Exceptions | Impact |
|---|---|---|---|---|---|---|---|---|
| **Qual‑Inspection‑MustBeCompleted‑BeforeReceipt** (Mandatory) | An inspection must be completed (Pass/Fail) before the related receipt is marked as received. | Guarantees that only inspected goods enter stock. | Receipt finalisation. | Inspection exists. | Receipt status = Received; Inspection result stored. | `Inspection`, `GoodsReceipt` | None. | Enforces quality gate. |
| **Qual‑NCR‑RootCause‑Mandatory** (Mandatory) | Non‑conformance record must contain a root‑cause analysis before it can be closed. | Drive continuous improvement. | NCR closure attempt. | RootCause != null. | NCR status = Closed. | `NonConformance`, `CorrectiveAction` | None. | Improves defect reduction. |
| **Qual‑Sampling‑Plan‑Configurable** (Configurable) | Sampling plan (size, acceptance criteria) can be defined per product category per tenant. | Flexibility for different quality strategies. | Inspection creation. | SamplingPlan defined for product. | Sample size calculated. | `SamplingPlan`, `ProductCategory` | None. | Enables tailored quality control. |
| **Qual‑Document‑Retention‑Period** (Industry‑Specific) | Inspection certificates must be retained for minimum 5 years (as per ISO‑9001). | Regulatory compliance. | Document archiving. | Document age < 5 years. | Document kept; after period, flagged for archival. | `InspectionCertificate` | None. | Ensures audit readiness. |

---

## 5.9 HRMS (Human Resources)
| Rule Name | Purpose | Business Reason | Trigger | Preconditions | Postconditions | Related Entities | Exceptions | Impact |
|---|---|---|---|---|---|---|---|---|
| **HR‑Employee‑Active‑Employment** (Mandatory) | Only active employees can be assigned to tasks, work orders, or payroll runs. | Prevent processing for terminated staff. | Task assignment / payroll run. | Employee.Status = Active. | Assignment succeeds. | `Employee`, `Task`, `PayrollRun` | None. | Avoids illegal labor usage. |
| **HR‑BankAccount‑MustBeVerified** (Configurable) | Bank account details must be verified before payroll disbursement. | Reduce payment failures. | Payroll processing. | Employee.BankAccount.Verified = true. | Payroll proceeds; else held for verification. | `EmployeeBankAccount` | None. | Improves payment success rate. |
| **HR‑Compensation‑EffectiveDate‑Future** (Mandatory) | Compensation changes cannot have an effective date earlier than today. | Prevent retroactive salary adjustments without approval. | Compensation update. | EffectiveDate >= Today. | Compensation record saved. | `Compensation` | None. | Maintains legal compliance. |
| **HR‑Leave‑Balance‑CannotBeNegative** (Mandatory) | Leave request cannot be approved if it exceeds remaining balance. | Protect employee entitlements and legal leave policies. | Leave approval. | RequestedDays <= Employee.LeaveBalance. | Leave status = Approved; balance reduced. | `LeaveRequest`, `EmployeeLeaveBalance` | None. | Prevents over‑allocation of leave. |
| **HR‑Attendance‑Duplicate‑Punch‑Rejected** (Mandatory) | Duplicate punch‑in/out timestamps for the same employee on the same day are rejected. | Ensure accurate attendance calculation. | Punch submission. | No existing punch with same timestamp. | Punch stored. | `AttendanceRecord` | None. | Improves payroll accuracy. |

---

## 5.10 Attendance
| Rule Name | Purpose | Business Reason | Trigger | Preconditions | Postconditions | Related Entities | Exceptions | Impact |
|---|---|---|---|---|---|---|---|---|
| **Att‑Shift‑Policy‑Enforced** (Configurable) | Attendance must follow the shift schedule defined for the employee. | Align payroll and compliance with working hour regulations. | Punch validation. | Employee has assigned `Shift` with start/end times. | Punch accepted only if within allowed window (+/- 15 min). | `AttendanceRecord`, `Shift` | Overtime override allowed with manager approval. | Guarantees correct shift adherence. |
| **Att‑Late‑Threshold‑Flag** (Mandatory) | Mark attendance as *Late* if punch‑in is after shift start + grace period. | Track punctuality, support HR policies. | Punch‑in. | PunchTime > Shift.StartTime + GracePeriod. | Attendance marked Late. | `AttendanceRecord`, `Shift` | None. | Enables lateness reporting. |
| **Att‑Overtime‑Auto‑Calculate** (Configurable) | Overtime hours calculated automatically when punch‑out exceeds shift end. | Accurate overtime pay calculation. | Punch‑out. | PunchTime > Shift.EndTime. | OvertimeHours stored. | `AttendanceRecord`, `Shift` | None. | Supports payroll calculations. |

---

## 5.11 Leave
| Rule Name | Purpose | Business Reason | Trigger | Preconditions | Postconditions | Related Entities | Exceptions | Impact |
|---|---|---|---|---|---|---|---|---|
| **Leave‑Balance‑Check‑BeforeApproval** (Mandatory) | Leave cannot be approved if employee does not have sufficient balance for the requested type. | Enforce statutory and policy‑driven entitlement limits. | Leave approval request. | Employee.LeaveBalance[Type] >= RequestedDays. | Leave status = Approved; balance reduced. | `LeaveRequest`, `EmployeeLeaveBalance` | None. | Prevents negative leave balances. |
| **Leave‑CarryForward‑Policy‑Enforced** (Configurable) | Unused leave may be carried forward up to a tenant‑defined limit. | Align with Indian labour law and tenant policy. | Year‑end processing. | CarryForwardLimit set. | Remaining balance capped; excess forfeited. | `LeaveBalance`, `TenantConfig` | None. | Ensures compliance with carry‑forward rules. |
| **Leave‑Approval‑Hierarchy‑Mandatory** (Mandatory) | Leave request must be approved by the employee’s reporting manager before HR can finalize. | Enforce organizational hierarchy for time‑off decisions. | Leave submission. | Manager assigned to employee. | Approval workflow initiated. | `LeaveRequest`, `UserAccount` | None. | Provides visibility and control. |

---

## 5.12 Payroll
| Rule Name | Purpose | Business Reason | Trigger | Preconditions | Postconditions | Related Entities | Exceptions | Impact |
|---|---|---|---|---|---|---|---|---|
| **Payroll‑InactiveEmployee‑Block** (Mandatory) | Payroll cannot be processed for employees marked *Inactive*. | Avoid illegal payments. | Payroll run generation. | Employee.Status = Active. | Payroll entry created. | `PayrollRun`, `Employee` | None. | Legal compliance and cost control. |
| **Payroll‑Statutory‑Deduction‑Mandatory** (Industry‑Specific) | PF, ESIC, Professional Tax deductions must be calculated for all eligible employees. | Indian statutory compliance. | Payroll calculation. | Employee qualifies for deduction. | Deduction amounts added to payroll slip. | `PayrollComponent`, `StatutoryRule` | None. | Ensures correct statutory filings. |
| **Payroll‑BankTransfer‑Prerequisite‑BankVerified** (Configurable) | Bank transfer can be executed only if the employee’s bank account is verified. | Reduce failed payments. | Payment instruction generation. | Employee.BankAccount.Verified = true. | Transfer scheduled. | `PayrollRun`, `EmployeeBankAccount` | None. | Improves payment success rate. |
| **Payroll‑Tax‑TDS‑Threshold‑Applied** (Industry‑Specific) | Tax Deducted at Source (TDS) applies only if annual salary exceeds the statutory threshold. | Comply with Indian Income Tax Act. | Payroll run finalisation. | AnnualSalary >= TDSThreshold. | TDS amount deducted and recorded. | `PayrollRun`, `TaxRule` | None. | Avoids over‑deduction. |
| **Payroll‑Round‑Off‑Rule** (Configurable) | Net pay is rounded to the nearest integer based on tenant preference (up/down). | Simplify cash handling. | Payroll calculation. | None. | NetPay rounded; rounding adjustment recorded. | `PayrollRun` | None. | Standardises payouts. |

---

## 5.13 Accounting
| Rule Name | Purpose | Business Reason | Trigger | Preconditions | Postconditions | Related Entities | Exceptions | Impact |
|---|---|---|---|---|---|---|---|---|
| **Acct‑Period‑Closed‑NoPosting** (Mandatory) | No journal entry can be posted to a closed fiscal period. | Preserve financial statement integrity. | Journal entry creation. | FiscalPeriod.Status = Open. | Entry persisted. | `JournalEntry`, `FiscalPeriod` | None. | Prevents retroactive changes. |
| **Acct‑Currency‑Conversion‑Rate‑EffectiveDate** (Mandatory) | Currency conversion must use the exchange rate valid on the transaction date. | Accurate financial reporting. | Posting a multi‑currency journal. | ExchangeRate.EffectiveDate <= TransactionDate. | Amount converted using selected rate. | `JournalEntry`, `ExchangeRate` | None. | Ensures correct valuation. |
| **Acct‑Tax‑Liability‑Reconciliation‑MustBalance** (Mandatory) | Tax liability accounts must balance with recorded tax invoices. | Compliance with GST filing. | Periodic tax reconciliation. | Sum(TaxInvoices) = TaxLiabilityBalance. | Reconciliation record created. | `TaxInvoice`, `TaxLiabilityAccount` | Manual adjustment allowed with auditor sign‑off. | Guarantees tax accuracy. |
| **Acct‑Depreciation‑Run‑Scheduled** (Configurable) | Depreciation is posted automatically on the tenant‑defined schedule (monthly/quarterly). | Consistent asset valuation. | Scheduler trigger. | Asset.DepreciationMethod defined. | Depreciation journal entry posted. | `Asset`, `DepreciationSchedule` | None. | Automates asset accounting. |
| **Acct‑Audit‑Trail‑Immutable** (Mandatory) | All financial transactions must be logged immutably for audit purposes. | Regulatory audit requirements. | Any journal entry commit. | None. | AuditLog entry created (append‑only). | `AuditLog`, `JournalEntry` | None. | Supports compliance and forensics. |

---

## 5.14 Assets
| Rule Name | Purpose | Business Reason | Trigger | Preconditions | Postconditions | Related Entities | Exceptions | Impact |
|---|---|---|---|---|---|---|---|---|
| **Asset‑UniqueSerial‑PerTenant** (Mandatory) | Asset serial numbers must be unique within a tenant. | Traceability for warranty, service, and audit. | Asset creation. | No existing asset with same serial in tenant. | Asset saved; duplicate rejected. | `Asset` | None. | Enables precise asset tracking. |
| **Asset‑Acquisition‑RequiresApproval** (Configurable) | New asset acquisition above a monetary threshold requires manager approval. | Control capital expenditure. | Asset creation request. | Asset.Cost > Tenant.ApprovalThreshold. | Asset status = PendingApproval. | `Asset`, `ApprovalWorkflow` | Manager can override. | Prevents overspending. |
| **Asset‑Disposal‑MustRecordGainLoss** (Mandatory) | When an asset is disposed, the gain or loss must be calculated and posted. | Accurate financial reporting. | Disposal execution. | Asset.CurrentBookValue known. | Disposal record created; GL entry posted. | `AssetDisposal`, `Asset` | None. | Reflects true financial impact. |
| **Asset‑Maintenance‑Schedule‑Enforced** (Configurable) | Assets must receive preventive maintenance as per the defined schedule. | Reduce downtime, comply with safety standards. | Maintenance scheduler run. | NextDueDate <= Today. | Maintenance work order generated. | `Asset`, `MaintenanceContract` | None. | Improves asset reliability. |

---

## 5.15 Maintenance
| Rule Name | Purpose | Business Reason | Trigger | Preconditions | Postconditions | Related Entities | Exceptions | Impact |
|---|---|---|---|---|---|---|---|---|
| **Maint‑WorkOrder‑OnlyOnAvailableTech** (Mandatory) | A maintenance work order can be assigned only to a technician who is currently available and certified for the asset type. | Ensure proper skill match and avoid scheduling conflicts. | Work order creation. | Technician.Availability = Free && Technician.Certifications includes Asset.Type. | Work order assigned. | `MaintenanceTicket`, `Technician`, `Asset` | None. | Increases maintenance effectiveness. |
| **Maint‑Contract‑Expiry‑Alert** (Configurable) | Ten days before a maintenance contract expires, an alert is generated. | Prevent lapse of service agreements. | Scheduler daily run. | Contract.ExpiryDate - Today <= 10 days. | Notification created. | `MaintenanceContract` | None. | Supports proactive renewal. |
| **Maint‑Emergency‑Override‑RequiresManager** (Configurable) | Emergency maintenance can bypass normal scheduling only with manager approval. | Balance rapid response with control. | Emergency work order request. | ManagerApproval = true. | Work order created immediately. | `MaintenanceTicket` | None. | Enables swift action while preserving audit trail. |

---

## 5.16 Notifications
| Rule Name | Purpose | Business Reason | Trigger | Preconditions | Postconditions | Related Entities | Exceptions | Impact |
|---|---|---|---|---|---|---|---|---|
| **Notif‑InApp‑Rate‑Limit‑PerUser** (Configurable) | Limit the number of in‑app notifications a user can receive per hour. | Avoid notification fatigue. | Notification creation. | Count(User.NotificationsLastHour) < Tenant.MaxInAppPerHour. | Notification delivered. | `Notification`, `UserAccount` | None. | Improves user experience. |
| **Notif‑Email‑Template‑Mandatory** (Mandatory) | Every email notification must use a pre‑approved template stored in the system. | Ensure brand consistency and legal disclaimer inclusion. | Email send request. | TemplateId exists and is active. | Email queued with template. | `EmailTemplate`, `Notification` | None. | Guarantees compliance and branding. |
| **Notif‑SMS‑Compliance‑OptOut** (Industry‑Specific) | SMS notifications must respect user opt‑out preferences as per TRAI regulations. | Legal compliance for electronic communications. | SMS send attempt. | User.OptOutSMS = false. | SMS dispatched; else skipped and logged. | `SMSPreference`, `UserAccount` | None. | Prevents regulatory penalties. |
| **Notif‑Critical‑Escalation‑Multi‑Channel** (Configurable) | Critical alerts (e.g., production line down) are sent via in‑app, email, and SMS simultaneously. | Ensure rapid awareness across stakeholders. | Critical event detected. | Event.Severity = Critical. | Notification sent on all channels. | `CriticalEvent`, `Notification` | None. | Increases response speed. |

---

## 6. Classification Summary
| Classification | Description |
|---|---|
| **Mandatory Rules** | Core invariants that must never be disabled (e.g., *Sales Order must have at least one line*). |
| **Configurable Rules** | Rules whose thresholds or activation can be tuned per tenant (e.g., discount approval limit, overtime grace period). |
| **Industry‑Specific Rules** | Rules required to satisfy Indian statutory or sector‑specific regulations (GST, PF, ISO‑9001, TRAI). |
| **Tenant‑Specific Rules** | Rules added by a tenant to match their internal policies (custom approval workflows, custom segment logic). |

---

## 7. Governance Recommendations
1. **Document all Domain Rules** in a central *Domain Rule Registry* – a markdown catalog like this document – and version‑control it alongside the domain model.
2. **Expose rule metadata** (name, type, severity) through a read‑only API for auditors and UI configuration screens.
3. **Implement rule enforcement** inside aggregates or domain services using **exception‑based** patterns; map exceptions to user‑friendly messages in the Application layer.
4. **Provide tenant UI** to toggle *configurable* rules, with audit logging of any changes.
5. **Run nightly validation jobs** that scan persisted data for any rule violations that might have slipped through (e.g., due to data migration).

---

*Document generated by the ERP Architecture team – June 2026.*
