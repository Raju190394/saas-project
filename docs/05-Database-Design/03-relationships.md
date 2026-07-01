# 03 – Entity Relationships

This document outlines the detailed logical relationships between the entities of the multi-tenant SaaS ERP. It details parent-child dynamics, cardinality, cascading rules from a business integrity standpoint, context ownership, and lifecycle dependencies.

---

## 1. Core Platform (Tenancy & Security)

| Parent Entity | Child Entity | Relationship Type | Cascade Behavior (Business Perspective) | Ownership (Owning Aggregate) | Lifecycle Dependency |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Tenant** | UserAccount | One-to-Many | **Cascade Archive**: Deactivating a tenant workspace disables and archives all linked user accounts. | Tenant | **Strong**: A user account cannot exist without a parent tenant. |
| **Tenant** | SubscriptionPlan | One-to-Many | **Cascade Archive**: Archiving a tenant workspace archives all historical subscription records. | Tenant | **Strong**: Subscription records exist only to define a tenant's license state. |
| **UserAccount** | UserRole (Junction) | One-to-Many | **Cascade Delete**: Removing a user account automatically deletes its role assignments. | UserAccount | **Strong**: The assignment has no meaning without the user. |
| **Role** | UserRole (Junction) | One-to-Many | **Cascade Delete**: Removing a security role automatically deletes its assignments to users. | Role | **Strong**: The assignment has no meaning without the role. |
| **Role** | RolePermission (Junction) | One-to-Many | **Cascade Delete**: Removing a role deletes its mapped permission rules. | Role | **Strong**: The mapping has no meaning without the parent role. |
| **Permission** | RolePermission (Junction) | One-to-Many | **Restrict**: System permissions cannot be deleted if they are assigned to any active roles. | Role | **Strong**: Mapping relies on the permission code. |

---

## 2. CRM (Customer Relationship Management)

| Parent Entity | Child Entity | Relationship Type | Cascade Behavior (Business Perspective) | Ownership (Owning Aggregate) | Lifecycle Dependency |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Account (Customer)**| Contact | One-to-Many | **Cascade Delete/Archive**: Deleting a customer account archives all contact records associated with it. | Account | **Strong**: Contact profiles belong exclusively to their customer organization. |
| **Account (Customer)**| Opportunity | One-to-Many | **Cascade Archive**: Deactivating an account flags all pending sales opportunities as Lost. | Account | **Strong**: Opportunities cannot proceed without an associated customer account. |
| **Segment** | Account (Customer)| Many-to-One | **Restrict**: A customer segment cannot be deleted if any customer accounts are classified under it. | Segment | **Weak**: Customers can be reassigned to a different segment before deletion. |

---

## 3. Sales

| Parent Entity | Child Entity | Relationship Type | Cascade Behavior (Business Perspective) | Ownership (Owning Aggregate) | Lifecycle Dependency |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Account (Customer)**| SalesOrder | Many-to-One | **Restrict**: A customer account cannot be deleted if there are existing sales orders (auditing requirement). | SalesOrder | **Weak**: Sales orders must persist for historical financial audit even if the customer is disabled. |
| **SalesOrder** | SalesOrderLine | One-to-Many | **Cascade Delete**: Deleting a draft sales order deletes all of its item lines. | SalesOrder | **Strong**: Item lines cannot exist outside the sales order envelope. |
| **SalesOrder** | SalesReturn | One-to-Many | **Restrict**: A sales order cannot be deleted or reversed if sales returns are registered against it. | SalesReturn | **Strong**: A return record must refer back to a valid, shipped sales order. |
| **SalesOrder** | Invoice (Sales) | One-to-One | **Restrict**: An order cannot be deleted or modified if a tax invoice has been generated. | Invoice | **Weak**: The invoice has its own lifecycle in the General Ledger. |
| **Product** | SalesOrderLine | Many-to-One | **Restrict**: A product cannot be deleted from the system if it appears in any sales order lines. | SalesOrderLine | **Weak**: The order line retains the historical product reference. |

---

## 4. Purchase

| Parent Entity | Child Entity | Relationship Type | Cascade Behavior (Business Perspective) | Ownership (Owning Aggregate) | Lifecycle Dependency |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Supplier** | PurchaseOrder | Many-to-One | **Restrict**: A supplier profile cannot be deleted if any historical purchase orders exist. | PurchaseOrder | **Weak**: POs must persist for corporate tax audit purposes. |
| **PurchaseOrder** | PurchaseOrderLine | One-to-Many | **Cascade Delete**: Deleting a draft purchase order deletes all its lines. | PurchaseOrder | **Strong**: PO lines cannot exist outside the parent PO contract. |
| **PurchaseOrder** | GoodsReceipt | One-to-Many | **Restrict**: A PO cannot be deleted if goods receipts (GRNs) have been posted against it. | GoodsReceipt | **Strong**: A GRN must refer back to the authorizing purchase order. |
| **PurchaseOrder** | PurchaseReturn | One-to-Many | **Restrict**: A PO cannot be deleted if purchase returns exist. | PurchaseReturn | **Strong**: Returns require a source PO mapping. |
| **Product** | PurchaseOrderLine | Many-to-One | **Restrict**: A product cannot be deleted if it exists on any active or historical PO lines. | PurchaseOrderLine | **Weak**: The purchase line retains the product reference. |

---

## 5. Inventory & Warehouse

| Parent Entity | Child Entity | Relationship Type | Cascade Behavior (Business Perspective) | Ownership (Owning Aggregate) | Lifecycle Dependency |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Warehouse** | Location | One-to-Many | **Cascade Delete**: Deleting a warehouse deletes all sub-locations (racks/bins) within it. | Warehouse | **Strong**: Bins and racks cannot exist without the parent building structure. |
| **Product** | StockItem | One-to-Many | **Restrict**: A product cannot be deleted if there is stock recorded on-hand. | StockItem | **Strong**: Stock inventory must match a valid product definition. |
| **Location** | StockItem | One-to-Many | **Restrict**: A warehouse bin location cannot be deleted if it currently holds any inventory. | StockItem | **Strong**: Inventory must reside in a valid location. |
| **Batch** | StockItem | One-to-Many | **Restrict**: A batch lot record cannot be deleted if stock items are linked to it. | StockItem | **Weak**: Stock can exist without batch tracking (for non-batch products). |
| **StockItem** | StockReservation| One-to-Many | **Cascade Delete**: Reducing or removing stock items cancels and releases associated reservations. | StockReservation| **Strong**: A reservation cannot exist without a target stock item. |
| **Warehouse** | TransferOrder | Many-to-One | **Restrict**: A warehouse cannot be deleted if it is the source or destination of transfer orders. | TransferOrder | **Weak**: Transfer histories must remain intact for audit trails. |

---

## 6. Manufacturing & Production

| Parent Entity | Child Entity | Relationship Type | Cascade Behavior (Business Perspective) | Ownership (Owning Aggregate) | Lifecycle Dependency |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Product** | BOM | One-to-Many | **Restrict**: A product cannot be deleted if it has an active Bill of Materials recipe. | BOM | **Strong**: A BOM exists only to produce a specific target product. |
| **BOM** | BOMComponent | One-to-Many | **Cascade Delete**: Deleting a BOM recipe deletes all component ingredient lines. | BOM | **Strong**: Ingredient mappings cannot exist without the master recipe context. |
| **Product** | BOMComponent | Many-to-One | **Restrict**: A product cannot be deleted if it is used as an ingredient in any BOM. | BOMComponent | **Weak**: BOMs must be updated to remove/replace the component first. |
| **ProductionOrder**| ProductionOrderLine| One-to-Many | **Cascade Delete**: Deleting a draft production job removes its planned lines. | ProductionOrder| **Strong**: Production lines are dependent on the main job schedule. |
| **ProductionOrder**| WorkOrder | One-to-Many | **Cascade Delete**: Deleting a production order removes all child operational work orders. | WorkOrder | **Strong**: Work orders represent routing steps of the parent production order. |
| **Equipment** | WorkOrder | Many-to-One | **Restrict**: Equipment cannot be deleted if it has active or scheduled work orders. | WorkOrder | **Weak**: Work orders can be rescheduled to alternate machinery. |
| **ProductionOrder**| ProductionRun | One-to-Many | **Restrict**: Production orders cannot be deleted if shift execution logs have been posted. | ProductionRun | **Strong**: Production runs document physical execution of a production job. |

---

## 7. Quality Management

| Parent Entity | Child Entity | Relationship Type | Cascade Behavior (Business Perspective) | Ownership (Owning Aggregate) | Lifecycle Dependency |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Product** | QualityInspection| Many-to-One | **Restrict**: Products cannot be deleted if they have quality inspection records. | QualityInspection| **Weak**: Historical quality logs must be retained for compliance audits. |
| **QualityInspection**| InspectionResult | One-to-Many | **Cascade Delete**: Deleting an inspection record deletes all associated testing checkpoint logs. | QualityInspection| **Strong**: Checkpoint measurements cannot exist without the parent test run. |
| **QualityInspection**| NonConformance(NCR)| One-to-One | **Restrict**: An inspection cannot be deleted if an NCR is actively linked to it. | NonConformance | **Strong**: An NCR is initiated by an inspection failure event. |
| **NonConformance** | CorrectiveAction | One-to-Many | **Cascade Delete**: Deleting an NCR deletes all preventive action workflows mapped to it. | NonConformance | **Strong**: Action workflows are dependent on the parent problem description. |

---

## 8. HRMS (Human Resources)

| Parent Entity | Child Entity | Relationship Type | Cascade Behavior (Business Perspective) | Ownership (Owning Aggregate) | Lifecycle Dependency |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Department** | Employee | Many-to-One | **Restrict**: A department cannot be deleted if active employees are assigned to it. | Employee | **Weak**: Employees must be reassigned to a different cost center before deletion. |
| **Designation** | Employee | Many-to-One | **Restrict**: A designation title cannot be deleted if active employees hold it. | Employee | **Weak**: Employees must be promoted or reassigned to a different title. |
| **Employee** | EmployeeBankAccount| One-to-Many | **Cascade Delete**: Deleting an employee profile deletes their registered banking information. | Employee | **Strong**: Bank details exist exclusively for pay routing to the employee. |
| **Employee** | EmploymentContract| One-to-Many | **Cascade Delete**: Deleting an employee profile deletes their employment contracts. | Employee | **Strong**: Contracts represent the legal agreement with the employee. |

---

## 9. Attendance & Leave

| Parent Entity | Child Entity | Relationship Type | Cascade Behavior (Business Perspective) | Ownership (Owning Aggregate) | Lifecycle Dependency |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Employee** | AttendanceRecord | One-to-Many | **Restrict**: Employee profiles cannot be deleted if attendance logs exist (requires archival). | AttendanceRecord | **Strong**: Attendance records map physical presence of a specific employee. |
| **Shift** | AttendanceRecord | Many-to-One | **Restrict**: A shift schedule cannot be deleted if attendance records are mapped to it. | AttendanceRecord | **Weak**: Attendance registers hold a snapshot reference to the shift. |
| **LeavePolicy** | LeaveType | One-to-Many | **Cascade Delete**: Deleting a leave policy deletes its associated types. | LeavePolicy | **Strong**: Types are defined within a policy context. |
| **Employee** | LeaveRequest | One-to-Many | **Restrict**: Employee profiles cannot be deleted if leave requests exist. | LeaveRequest | **Strong**: Requests are submitted by and for a specific employee. |
| **LeaveType** | LeaveRequest | Many-to-One | **Restrict**: Leave categories cannot be deleted if request transactions exist. | LeaveRequest | **Strong**: Request must refer to a valid category. |

---

## 10. Payroll

| Parent Entity | Child Entity | Relationship Type | Cascade Behavior (Business Perspective) | Ownership (Owning Aggregate) | Lifecycle Dependency |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **PayrollRun** | PayrollEntry | One-to-Many | **Cascade Delete**: Deleting a draft payroll processing run removes all payroll slips. | PayrollRun | **Strong**: Pay slips cannot exist outside the run batch envelope. |
| **Employee** | PayrollEntry | Many-to-One | **Restrict**: Employee profiles cannot be deleted if payroll histories exist. | PayrollEntry | **Strong**: A pay slip must map to a valid employee. |
| **SalaryComponent**| PayrollEntry | Many-to-One | **Restrict**: Earnings/deductions types cannot be deleted if they exist in pay slips. | PayrollEntry | **Weak**: Components must remain intact for tax audit validation. |

---

## 11. Accounting & Finance

| Parent Entity | Child Entity | Relationship Type | Cascade Behavior (Business Perspective) | Ownership (Owning Aggregate) | Lifecycle Dependency |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Account (GL)** | GeneralLedgerEntry| One-to-Many | **Restrict**: A GL account cannot be deleted if transactions have been posted to it. | GeneralLedgerEntry| **Strong**: Ledger entries must balance against a valid Chart of Accounts node. |
| **FiscalPeriod** | GeneralLedgerEntry| One-to-Many | **Restrict**: An accounting period cannot be deleted if it has ledger posts. | GeneralLedgerEntry| **Strong**: Entries must align with a valid fiscal period. |
| **Invoice** | GeneralLedgerEntry| Many-to-One | **Restrict**: Invoices cannot be deleted if journal entries are posted in the GL. | GeneralLedgerEntry| **Weak**: General Ledger entries maintain referencing details. |

---

## 12. Assets & Maintenance

| Parent Entity | Child Entity | Relationship Type | Cascade Behavior (Business Perspective) | Ownership (Owning Aggregate) | Lifecycle Dependency |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **AssetCategory** | Asset | Many-to-One | **Restrict**: Asset categories cannot be deleted if active assets are mapped. | Asset | **Weak**: Assets can be re-categorized prior to category deletion. |
| **Asset** | DepreciationSchedule| One-to-Many | **Cascade Delete**: Deleting a fixed asset removes its depreciation plan. | Asset | **Strong**: Depreciation plans exist only to value a specific physical asset. |
| **Asset** | MaintenanceTicket | One-to-Many | **Restrict**: Assets cannot be deleted if maintenance logs exist. | MaintenanceTicket | **Strong**: Maintenance is performed on a specific physical asset. |
| **MaintenanceTicket**| MaintenanceActivity| One-to-Many | **Cascade Delete**: Deleting a ticket removes its associated resolution logs. | MaintenanceTicket | **Strong**: Activities describe work done on a specific ticket. |
| **Employee (Tech)**| MaintenanceTicket | Many-to-One | **Restrict**: Employee profiles cannot be deleted if tickets are assigned to them. | MaintenanceTicket | **Weak**: Tickets can be reassigned to alternate active technicians. |

---

## 13. Notifications

| Parent Entity | Child Entity | Relationship Type | Cascade Behavior (Business Perspective) | Ownership (Owning Aggregate) | Lifecycle Dependency |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **UserAccount** | Notification | One-to-Many | **Cascade Delete**: Deleting a user account deletes their notifications. | Notification | **Strong**: Notifications are addressed to a specific user. |

---

## 14. Summary of Cascade & Integrity Principles
* **Restrict Rules** are applied to all transaction and audit records. Once a business action has crossed draft phase (e.g., posted invoice, clock-in, payroll run, goods receipt), the system prevents deletion of all master data references (Customers, Suppliers, Products, Employees) to guarantee financial and regulatory compliance.
* **Cascade Delete** is restricted to local children within an aggregate boundary during draft status (e.g., SalesOrder to SalesOrderLine, BOM to BOMComponent).
* **Cascade Archive** is utilized at the root tenant level, ensuring deactivation cleanly isolates all data associated with the tenant.

---
*Document produced by the ERP Architecture team – June 2026.*
