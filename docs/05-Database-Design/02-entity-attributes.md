# 02 – Entity Attributes

This document defines the attribute specifications for every entity in the logical Entity Relationship Model (ERD) of the multi-tenant SaaS ERP. Attributes are categorized by their nature (Business, System, and Audit) and logical constraints (Mandatory/Optional) without assigning physical database types or schemas.

---

## 1. Core Platform (Tenant & Security)

### Tenant
* **Tenant Ownership**: Self-referential Root (determines workspace boundary for all other entities).
* **Business Purpose**: Stores the legal, billing, and system configuration data for an individual corporate tenant.

| Attribute Category | Attribute Name | Business Purpose | Logical Constraint |
| :--- | :--- | :--- | :--- |
| **System** | TenantId | Unique identifier of the tenant workspace. | Mandatory |
| **System** | Status | Operational status of tenant (Active, Trial, Suspended, Archived). | Mandatory |
| **Business** | CorporateName | Registered name of the company/corporation. | Mandatory |
| **Business** | LegalName | Legal name used for tax invoices and filings. | Mandatory |
| **Business** | Subdomain | Unique URL prefix allocated to the tenant. | Mandatory |
| **Business** | TaxIdentifier | Indian PAN / GSTIN of corporate head office. | Optional |
| **Business** | FiscalYearStartMonth| Month index (e.g., 4 for April) indicating fiscal year start. | Mandatory |
| **Business** | BaseCurrency | Primary reporting currency of the organization. | Mandatory |
| **Business** | RegAddressLine1 | Registered office address line 1. | Mandatory |
| **Business** | RegAddressLine2 | Registered office address line 2. | Optional |
| **Business** | City | Registered office city. | Mandatory |
| **Business** | State | Registered office Indian state (e.g., Maharashtra). | Mandatory |
| **Business** | PostalCode | PIN Code. | Mandatory |
| **Business** | ContactEmail | Primary corporate email address for billing/system notices. | Mandatory |
| **Business** | ContactPhone | Primary corporate contact number. | Mandatory |
| **Audit** | CreatedAt | Timestamp of tenant workspace instantiation. | Mandatory |
| **Audit** | UpdatedAt | Timestamp of last corporate profile modification. | Mandatory |

### UserAccount
* **Tenant Ownership**: Owned by Tenant (`TenantId`).
* **Business Purpose**: Identity representation of employees, administrators, or service accounts accessing the ERP.

| Attribute Category | Attribute Name | Business Purpose | Logical Constraint |
| :--- | :--- | :--- | :--- |
| **System** | UserAccountId | Unique identifier of the user account. | Mandatory |
| **System** | TenantId | Link to owning tenant. | Mandatory |
| **System** | PassphraseHash | Hashed representation of authentication credentials. | Mandatory |
| **System** | PassphraseSalt | Cryptographic salt associated with passphrase. | Mandatory |
| **System** | AccessStatus | Account status (Active, Locked, Disabled, PendingMFA). | Mandatory |
| **Business** | PrimaryEmail | Professional email address (used as login username). | Mandatory |
| **Business** | FirstName | User's first name. | Mandatory |
| **Business** | LastName | User's last name or surname. | Mandatory |
| **Business** | ContactNo | Mobile number for notifications and MFA OTPs. | Optional |
| **Business** | ForceResetOnLogin | Flag indicating if user must reset password next login. | Mandatory |
| **Business** | LastAuthenticatedAt | Timestamp of the last successful authentication. | Optional |
| **Audit** | CreatedAt | Timestamp of user profile creation. | Mandatory |
| **Audit** | UpdatedAt | Timestamp of last profile update. | Mandatory |

### Role
* **Tenant Ownership**: Tenant-scoped (`TenantId`) or System-wide Global (null `TenantId` representing templates).
* **Business Purpose**: Aggregates permissions into logical job profiles (e.g., "Purchase Executive").

| Attribute Category | Attribute Name | Business Purpose | Logical Constraint |
| :--- | :--- | :--- | :--- |
| **System** | RoleId | Unique identifier of the role. | Mandatory |
| **System** | TenantId | Link to tenant workspace (null for global roles). | Optional |
| **Business** | RoleCode | Unified code for roles (e.g., `PURCHASE_MGR`). | Mandatory |
| **Business** | RoleName | Display name of the role. | Mandatory |
| **Business** | RoleDescription | Explanatory note of role duties. | Optional |
| **Business** | IsSystemRole | Flag preventing deletion of pre-seeded standard roles. | Mandatory |
| **Audit** | CreatedAt | Timestamp of role registration. | Mandatory |
| **Audit** | UpdatedAt | Timestamp of role permission mapping modification. | Mandatory |

### Permission
* **Tenant Ownership**: System Global Reference (Shared read-only across all tenants).
* **Business Purpose**: Fine-grained authorization checkpoints corresponding to system functions.

| Attribute Category | Attribute Name | Business Purpose | Logical Constraint |
| :--- | :--- | :--- | :--- |
| **System** | PermissionId | Unique identifier of the authorization checkpoint. | Mandatory |
| **Business** | ResourceCode | Bounded context target (e.g., `Inventory.Item`). | Mandatory |
| **Business** | ActionCode | Action allowed on target (e.g., `Read`, `Write`, `Approve`).| Mandatory |
| **Business** | LabelName | Human-readable name. | Mandatory |
| **Business** | ModuleGroup | ERP module mapping grouping permissions. | Mandatory |

### SubscriptionPlan
* **Tenant Ownership**: Owned by Tenant (`TenantId`).
* **Business Purpose**: Gating of active modules and usage limits based on license entitlements.

| Attribute Category | Attribute Name | Business Purpose | Logical Constraint |
| :--- | :--- | :--- | :--- |
| **System** | SubscriptionId | Unique identifier of the tenant subscription schedule. | Mandatory |
| **System** | TenantId | Target tenant details. | Mandatory |
| **Business** | TierCode | License tier code (e.g., `MSME_BASIC`, `ENTERPRISE`). | Mandatory |
| **Business** | ActiveFrom | Start date of current licensing period. | Mandatory |
| **Business** | ActiveTo | End date of current licensing period. | Mandatory |
| **Business** | UserLicenseCount | Max active UserAccounts permitted. | Mandatory |
| **Business** | EntitledModules | List of allowed module codes (JSON or delimited string).| Mandatory |
| **System** | BillingCycle | Recurrence frequency (Monthly, Annually). | Mandatory |

---

## 2. CRM (Customer Relationship Management)

### Account (Customer)
* **Tenant Ownership**: Owned by Tenant (`TenantId`).
* **Business Purpose**: Stores information about prospects, qualified leads, active customers, or partners.

| Attribute Category | Attribute Name | Business Purpose | Logical Constraint |
| :--- | :--- | :--- | :--- |
| **System** | CustomerAccountId | Unique identifier of the customer account. | Mandatory |
| **System** | TenantId | Link to tenant workspace. | Mandatory |
| **Business** | AccountCode | Auto-generated customer ID code (e.g., `CUST-2026-001`). | Mandatory |
| **Business** | OrganizationName | Corporate customer entity name. | Mandatory |
| **Business** | TradeName | Display name of shop/unit. | Optional |
| **Business** | AccountStatus | Current lifecycle phase (Prospect, Active, Blocked). | Mandatory |
| **Business** | CreditLimit | Maximum authorized credit limit in base currency. | Mandatory |
| **Business** | CreditPeriodDays | Default allowed payment term in days. | Mandatory |
| **Business** | GSTIN | Tax registration number for B2B tax invoice credit. | Optional |
| **Business** | BillingAddress | Detailed billing address. | Mandatory |
| **Business** | ShippingAddress | Default shipping address. | Optional |
| **Business** | SegmentId | Pointer to associated customer segment. | Optional |
| **Audit** | CreatedAt | Timestamp of customer creation. | Mandatory |
| **Audit** | UpdatedAt | Timestamp of last account details update. | Mandatory |
| **Audit** | CreatedBy | User account responsible for lead onboarding. | Mandatory |

### Contact
* **Tenant Ownership**: Owned by Tenant (`TenantId`). Parent aggregate is Account.
* **Business Purpose**: Detailed contact card of individuals representing the Customer Account.

| Attribute Category | Attribute Name | Business Purpose | Logical Constraint |
| :--- | :--- | :--- | :--- |
| **System** | ContactId | Unique contact identifier. | Mandatory |
| **System** | CustomerAccountId | Link to parent customer organization. | Mandatory |
| **System** | TenantId | Link to tenant workspace. | Mandatory |
| **Business** | FullName | Contact person's full name. | Mandatory |
| **Business** | Designation | Job title of contact inside customer organization. | Optional |
| **Business** | PrimaryEmail | Official contact email. | Mandatory |
| **Business** | AltEmail | Secondary contact email. | Optional |
| **Business** | DirectPhone | Primary phone/mobile number. | Mandatory |
| **Business** | IsPrimaryContact | Flag denoting main point of contact for sales orders. | Mandatory |
| **Audit** | CreatedAt | Record timestamp. | Mandatory |

### Opportunity
* **Tenant Ownership**: Owned by Tenant (`TenantId`).
* **Business Purpose**: Tracks the pipeline, deal size, stages, and estimated win rates of prospective deals.

| Attribute Category | Attribute Name | Business Purpose | Logical Constraint |
| :--- | :--- | :--- | :--- |
| **System** | OpportunityId | Unique pipeline identifier. | Mandatory |
| **System** | CustomerAccountId | Target customer pointer. | Mandatory |
| **System** | TenantId | Link to tenant workspace. | Mandatory |
| **Business** | DealTitle | Descriptive title of the opportunity. | Mandatory |
| **Business** | ExpectedValue | Estimate size of the order. | Mandatory |
| **Business** | SalesStage | Stage of sales funnel (Lead, Negotiation, Closed Won). | Mandatory |
| **Business** | ProbabilityPct | Estimated probability of winning the account. | Mandatory |
| **Business** | TargetClosureDate | Anticipated date for closing the deal. | Optional |
| **Business** | AssignedRepId | UserAccount assigned to close the opportunity. | Optional |
| **Audit** | CreatedAt | Creation timestamp. | Mandatory |
| **Audit** | UpdatedAt | Status update log. | Mandatory |

### Segment
* **Tenant Ownership**: Owned by Tenant (`TenantId`).
* **Business Purpose**: Classification model for customers (e.g., OEM, Retail, Export) to automate pricing schemes.

| Attribute Category | Attribute Name | Business Purpose | Logical Constraint |
| :--- | :--- | :--- | :--- |
| **System** | SegmentId | Unique segment identifier. | Mandatory |
| **System** | TenantId | Link to tenant. | Mandatory |
| **Business** | SegmentCode | Code identifying classification (e.g., `OEM_DOM`). | Mandatory |
| **Business** | SegmentName | Visual display name. | Mandatory |
| **Business** | DiscountFactorPct | Standard percentage discount applied on base price lists. | Mandatory |

---

## 3. Sales

### SalesOrder
* **Tenant Ownership**: Owned by Tenant (`TenantId`).
* **Business Purpose**: Confirmed sales orders representing a legally binding commitment to supply goods.

| Attribute Category | Attribute Name | Business Purpose | Logical Constraint |
| :--- | :--- | :--- | :--- |
| **System** | SalesOrderId | Unique sales order identifier. | Mandatory |
| **System** | CustomerAccountId | Target customer placing the order. | Mandatory |
| **System** | TenantId | Link to tenant workspace. | Mandatory |
| **Business** | OrderNumber | Auto-generated serial order number. | Mandatory |
| **Business** | OrderDate | Date of order registration. | Mandatory |
| **Business** | OrderStatus | Order status (Draft, Confirmed, Shipped, Cancelled). | Mandatory |
| **Business** | NetTotalAmount | Line amount sum before tax. | Mandatory |
| **Business** | TaxAmount | Indian GST (CGST/SGST/IGST) total amount. | Mandatory |
| **Business** | GrossTotalAmount | Overall billing sum after taxes. | Mandatory |
| **Business** | CustPONumber | Purchase order number provided by customer. | Optional |
| **Business** | CustPODate | Date of customer purchase order. | Optional |
| **Business** | FinalDeliveryDate | Promised date of shipment arrival. | Mandatory |
| **Audit** | CreatedAt | System timestamp of order creation. | Mandatory |
| **Audit** | CreatedBy | User who logged the transaction. | Mandatory |
| **Audit** | ApprovedBy | Manager who authorized order execution. | Optional |
| **Audit** | ApprovedAt | Authorization timestamp. | Optional |

### SalesOrderLine
* **Tenant Ownership**: Owned by Tenant (`TenantId`). Parent aggregate is SalesOrder.
* **Business Purpose**: Specific product configuration, quantities, prices, and tax rules on an order.

| Attribute Category | Attribute Name | Business Purpose | Logical Constraint |
| :--- | :--- | :--- | :--- |
| **System** | SalesOrderLineId | Line identifier. | Mandatory |
| **System** | SalesOrderId | Reference to main order envelope. | Mandatory |
| **System** | ProductId | Product referenced from master catalog. | Mandatory |
| **System** | TenantId | Link to tenant workspace. | Mandatory |
| **Business** | OrderQty | Quantity demanded. | Mandatory |
| **Business** | DispatchedQty | Quantity completed and sent out. | Mandatory |
| **Business** | UnitUnitPrice | Base price per unit before discounts. | Mandatory |
| **Business** | DiscountPct | Line-level discount percentage. | Optional |
| **Business** | HSNCode | GST classification code for India. | Mandatory |
| **Business** | GSTRatePct | Indian GST tax percentage (0, 5, 12, 18, 28). | Mandatory |
| **Business** | IGSTAmount | Central interstate tax amount. | Mandatory |
| **Business** | CGSTAmount | State transaction central tax amount. | Mandatory |
| **Business** | SGSTAmount | State transaction local tax amount. | Mandatory |

### SalesReturn
* **Tenant Ownership**: Owned by Tenant (`TenantId`).
* **Business Purpose**: Process documentation of returned inventory from customers for refund credit.

| Attribute Category | Attribute Name | Business Purpose | Logical Constraint |
| :--- | :--- | :--- | :--- |
| **System** | SalesReturnId | Unique return envelope identifier. | Mandatory |
| **System** | SalesOrderId | Original sales transaction being returned. | Mandatory |
| **System** | TenantId | Tenant identifier. | Mandatory |
| **Business** | ReturnNumber | Auto-generated return identifier. | Mandatory |
| **Business** | ReturnReasonCode | Business reason for return (Defective, Wrong Item, Excess).| Mandatory |
| **Business** | ReturnStatus | Return state (Received, UnderInspection, CreditIssued).| Mandatory |
| **Business** | ReceivedDate | Date returned goods entered plant. | Mandatory |
| **Audit** | CreatedAt | Return entry creation timestamp. | Mandatory |
| **Audit** | ReviewedBy | QA engineer responsible for evaluating items. | Optional |

### Quote
* **Tenant Ownership**: Owned by Tenant (`TenantId`).
* **Business Purpose**: Preliminary price offer presented to prospects prior to sales orders.

| Attribute Category | Attribute Name | Business Purpose | Logical Constraint |
| :--- | :--- | :--- | :--- |
| **System** | QuoteId | Unique quote identifier. | Mandatory |
| **System** | CustomerAccountId | Customer target. | Mandatory |
| **System** | TenantId | Tenant identifier. | Mandatory |
| **Business** | QuoteNumber | Quotation running identifier. | Mandatory |
| **Business** | ExpiryDate | Validity window of proposed pricing. | Mandatory |
| **Business** | TotalQuoteAmount | Calculated gross offer value. | Mandatory |
| **Business** | Status | Quote state (Draft, Sent, Accepted, Expired). | Mandatory |

---

## 4. Purchase

### PurchaseOrder
* **Tenant Ownership**: Owned by Tenant (`TenantId`).
* **Business Purpose**: Legal execution voucher sent to suppliers to procure raw materials or components.

| Attribute Category | Attribute Name | Business Purpose | Logical Constraint |
| :--- | :--- | :--- | :--- |
| **System** | PurchaseOrderId | Unique purchase order identifier. | Mandatory |
| **System** | SupplierId | Destination vendor pointer. | Mandatory |
| **System** | TenantId | Tenant workspace. | Mandatory |
| **Business** | PONumber | Running serial ID of purchase orders. | Mandatory |
| **Business** | PODate | Registration date. | Mandatory |
| **Business** | ExpectedArrivalDate| Expected date of delivery by vendor. | Mandatory |
| **Business** | POStatus | Status (Draft, Submitted, Approved, Completed, Cancelled).| Mandatory |
| **Business** | NetTotalCost | Amount before tax. | Mandatory |
| **Business** | TotalTaxAmount | Total input GST calculation. | Mandatory |
| **Business** | GrossTotalCost | Total PO financial cost. | Mandatory |
| **Audit** | CreatedAt | Transaction creation timestamp. | Mandatory |
| **Audit** | CreatedBy | Buying agent user. | Mandatory |
| **Audit** | ApprovedBy | Financial approver. | Optional |

### PurchaseOrderLine
* **Tenant Ownership**: Owned by Tenant (`TenantId`). Parent aggregate is PurchaseOrder.
* **Business Purpose**: Items and volumes associated with a specific PO.

| Attribute Category | Attribute Name | Business Purpose | Logical Constraint |
| :--- | :--- | :--- | :--- |
| **System** | PurchaseOrderLineId| Line ID. | Mandatory |
| **System** | PurchaseOrderId | Parent purchase envelope pointer. | Mandatory |
| **System** | ProductId | Inventory product reference. | Mandatory |
| **System** | TenantId | Tenant reference. | Mandatory |
| **Business** | OrderQty | Quantity ordered. | Mandatory |
| **Business** | ReceivedQty | Cumulative quantity already received. | Mandatory |
| **Business** | UnitCostRate | Negotiated unit rate. | Mandatory |
| **Business** | GSTTaxPct | Assumed GST bracket. | Mandatory |

### Supplier
* **Tenant Ownership**: Owned by Tenant (`TenantId`).
* **Business Purpose**: Primary supplier master profile, holding critical contact, banking, and tax data.

| Attribute Category | Attribute Name | Business Purpose | Logical Constraint |
| :--- | :--- | :--- | :--- |
| **System** | SupplierId | Unique supplier master identifier. | Mandatory |
| **System** | TenantId | Tenant workspace pointer. | Mandatory |
| **Business** | SupplierCode | Unique short code (e.g., `SUPP-IND-99`). | Mandatory |
| **Business** | SupplierName | Vendor registered legal name. | Mandatory |
| **Business** | PAN | Income tax identifier. | Mandatory |
| **Business** | GSTIN | Tax profile for claiming Indian Input Tax Credit (ITC). | Optional |
| **Business** | MSMERegNumber | MSME Registration ID (critical for MSME Payment Rules). | Optional |
| **Business** | ContactPerson | Vendor's representative name. | Mandatory |
| **Business** | PaymentTermsDays | Default settlement window. | Mandatory |
| **Business** | VendorStatus | Account status (Active, Suspended, Blocked). | Mandatory |
| **Audit** | CreatedAt | Onboarding timestamp. | Mandatory |

### GoodsReceipt
* **Tenant Ownership**: Owned by Tenant (`TenantId`).
* **Business Purpose**: Registers inward stock delivery against a PO at a designated gate or warehouse.

| Attribute Category | Attribute Name | Business Purpose | Logical Constraint |
| :--- | :--- | :--- | :--- |
| **System** | GoodsReceiptId | Unique receipt identifier. | Mandatory |
| **System** | PurchaseOrderId | Source purchase order reference. | Mandatory |
| **System** | TenantId | Tenant reference. | Mandatory |
| **Business** | ReceiptNumber | GRN running identifier (e.g., `GRN-2026-009`). | Mandatory |
| **Business** | DeliveryNoteNo | Supplier delivery note/challan number. | Mandatory |
| **Business** | ChallanDate | Date of delivery challan. | Optional |
| **Business** | GateEntryTime | Timestamp vehicle entered the premises. | Mandatory |
| **Business** | GrossReceiptWeight| Total shipment weight (gross). | Optional |

### PurchaseReturn
* **Tenant Ownership**: Owned by Tenant (`TenantId`).
* **Business Purpose**: Reversal processing of defective inventory returned to suppliers.

| Attribute Category | Attribute Name | Business Purpose | Logical Constraint |
| :--- | :--- | :--- | :--- |
| **System** | PurchaseReturnId | Unique return envelope ID. | Mandatory |
| **System** | PurchaseOrderId | Target transaction reference. | Mandatory |
| **System** | TenantId | Tenant reference. | Mandatory |
| **Business** | ReturnDebitNoteNo | Debit note number generated for account settlement. | Mandatory |
| **Business** | ReturnReason | Explanation for return. | Mandatory |
| **Business** | ShippingAgent | Courier / logistics service provider info. | Optional |

---

## 5. Inventory & Warehouse

### Product
* **Tenant Ownership**: Owned by Tenant (`TenantId`).
* **Business Purpose**: Master registry of all parts, raw materials, assemblies, and finished products.

| Attribute Category | Attribute Name | Business Purpose | Logical Constraint |
| :--- | :--- | :--- | :--- |
| **System** | ProductId | Unique product identifier. | Mandatory |
| **System** | TenantId | Tenant reference. | Mandatory |
| **Business** | SKUCode | Stock Keeping Unit identifier (e.g., `RM-ST-009`). | Mandatory |
| **Business** | Description | Detailed specifications. | Mandatory |
| **Business** | ProductType | Category classification (RawMaterial, SubAssembly, FinishedGoods).| Mandatory |
| **Business** | BaseUOM | Base unit of measurement (Kg, Litres, Pieces). | Mandatory |
| **Business** | ReorderLevel | Stock safety threshold triggering purchasing alerts. | Optional |
| **Business** | DefaultSellingPrice| Standard retail price list default value. | Optional |
| **Business** | HSNCode | GST identification code. | Mandatory |
| **Audit** | CreatedAt | Initial product configuration timestamp. | Mandatory |

### Warehouse
* **Tenant Ownership**: Owned by Tenant (`TenantId`).
* **Business Purpose**: Identifies a physical building, plant, or subcontractor site housing inventory.

| Attribute Category | Attribute Name | Business Purpose | Logical Constraint |
| :--- | :--- | :--- | :--- |
| **System** | WarehouseId | Unique warehouse identifier. | Mandatory |
| **System** | TenantId | Tenant workspace. | Mandatory |
| **Business** | WarehouseCode | Short identification code (e.g., `WH-MUM-01`). | Mandatory |
| **Business** | WarehouseName | Display name. | Mandatory |
| **Business** | WarehouseAddress | Location coordinates/postal address. | Mandatory |
| **Business** | ContactNo | Warehouse manager's phone. | Optional |

### Location
* **Tenant Ownership**: Owned by Tenant (`TenantId`). Parent aggregate is Warehouse.
* **Business Purpose**: Bin, rack, or shelf partitioning inside a specific Warehouse.

| Attribute Category | Attribute Name | Business Purpose | Logical Constraint |
| :--- | :--- | :--- | :--- |
| **System** | LocationId | Unique storage location identifier. | Mandatory |
| **System** | WarehouseId | Parent warehouse link. | Mandatory |
| **System** | TenantId | Tenant workspace. | Mandatory |
| **Business** | LocationCode | Unified coordinates address (e.g., `BIN-RACK2-SHELF4`). | Mandatory |
| **Business** | CapacityVolume | Maximum physical capacity. | Optional |

### StockItem
* **Tenant Ownership**: Owned by Tenant (`TenantId`).
* **Business Purpose**: Tracks the real-time physical inventory levels of a product in a specific warehouse bin.

| Attribute Category | Attribute Name | Business Purpose | Logical Constraint |
| :--- | :--- | :--- | :--- |
| **System** | StockItemId | Unique stock inventory entry point. | Mandatory |
| **System** | ProductId | Target product reference. | Mandatory |
| **System** | LocationId | Location housing the item. | Mandatory |
| **System** | TenantId | Tenant workspace. | Mandatory |
| **Business** | QtyOnHand | Current physical stock count. | Mandatory |
| **Business** | QtyReserved | Volume locked for production/sales. | Mandatory |
| **Business** | QtyAvailable | Net volume eligible for fresh allocation (OnHand - Reserved).| Mandatory |
| **System** | BatchId | Link to manufacturing/receipt batch. | Optional |

### Batch
* **Tenant Ownership**: Owned by Tenant (`TenantId`).
* **Business Purpose**: Quality traceability tracker grouping inventory by production run or shipment delivery.

| Attribute Category | Attribute Name | Business Purpose | Logical Constraint |
| :--- | :--- | :--- | :--- |
| **System** | BatchId | Unique batch identifier. | Mandatory |
| **System** | ProductId | Product grouping. | Mandatory |
| **System** | TenantId | Tenant reference. | Mandatory |
| **Business** | BatchNumber | Lot/Batch label (e.g., `LOT-20260401-01`). | Mandatory |
| **Business** | MfgDate | Production timestamp. | Mandatory |
| **Business** | ExpiryDate | Shelf-life validity date. | Optional |

### StockReservation
* **Tenant Ownership**: Owned by Tenant (`TenantId`).
* **Business Purpose**: Temporary transaction locks on inventory items to prevent duplicate assignments.

| Attribute Category | Attribute Name | Business Purpose | Logical Constraint |
| :--- | :--- | :--- | :--- |
| **System** | ReservationId | Unique transaction lock identifier. | Mandatory |
| **System** | StockItemId | Target stock item. | Mandatory |
| **System** | TenantId | Tenant reference. | Mandatory |
| **Business** | ReservedQty | Quantity allocated to transaction. | Mandatory |
| **Business** | TargetEntityCode | Context classification (SalesOrder, ProductionOrder). | Mandatory |
| **Business** | TargetEntityId | Associated entity key. | Mandatory |
| **Business** | ValidUntil | Timestamp when reservation auto-expires. | Mandatory |

### TransferOrder
* **Tenant Ownership**: Owned by Tenant (`TenantId`).
* **Business Purpose**: Internal shipping authorization for moving materials between company plants or bins.

| Attribute Category | Attribute Name | Business Purpose | Logical Constraint |
| :--- | :--- | :--- | :--- |
| **System** | TransferOrderId | Unique transfer order identifier. | Mandatory |
| **System** | TenantId | Tenant reference. | Mandatory |
| **Business** | TransferNumber | Transfer tracking identifier. | Mandatory |
| **Business** | SrcWarehouseId | Origin warehouse location. | Mandatory |
| **Business** | DestWarehouseId | Target warehouse location. | Mandatory |
| **Business** | ShippingStatus | Progress state (Requested, Picked, Dispatched, Received). | Mandatory |

---

## 6. Manufacturing & Production

### BOM (Bill of Materials)
* **Tenant Ownership**: Owned by Tenant (`TenantId`).
* **Business Purpose**: Engineering recipe defining ingredients or components required to manufacture a finished product.

| Attribute Category | Attribute Name | Business Purpose | Logical Constraint |
| :--- | :--- | :--- | :--- |
| **System** | BOMId | Unique Bill of Materials recipe identifier. | Mandatory |
| **System** | ProductId | Destination product to build. | Mandatory |
| **System** | TenantId | Tenant reference. | Mandatory |
| **Business** | BOMName | Friendly identification name. | Mandatory |
| **Business** | VersionCode | Revision string (e.g., `V1.2`). | Mandatory |
| **Business** | IsActiveRecipe | Flag denoting if this is the default recipe. | Mandatory |
| **Business** | StandardYieldQty | Output batch size produced by standard measurements. | Mandatory |

### BOMComponent
* **Tenant Ownership**: Owned by Tenant (`TenantId`). Parent aggregate is BOM.
* **Business Purpose**: Child component mapping stating raw material demand per yield unit.

| Attribute Category | Attribute Name | Business Purpose | Logical Constraint |
| :--- | :--- | :--- | :--- |
| **System** | BOMComponentId | Ingredient mapper ID. | Mandatory |
| **System** | BOMId | Recipe reference. | Mandatory |
| **System** | ProductId | Component SKU ID. | Mandatory |
| **System** | TenantId | Tenant reference. | Mandatory |
| **Business** | RequiredQty | Component unit quantity. | Mandatory |
| **Business** | ScrapFactorPct | Expected production waste multiplier. | Optional |

### ProductionOrder
* **Tenant Ownership**: Owned by Tenant (`TenantId`).
* **Business Purpose**: Formally initiates manufacturing work for a product batch.

| Attribute Category | Attribute Name | Business Purpose | Logical Constraint |
| :--- | :--- | :--- | :--- |
| **System** | ProductionOrderId| Unique manufacturing job identifier. | Mandatory |
| **System** | ProductId | Target output item. | Mandatory |
| **System** | TenantId | Tenant reference. | Mandatory |
| **Business** | OrderNo | Work tracking identifier (e.g., `PROD-2026-001`). | Mandatory |
| **Business** | ScheduledQty | Targeted production quantity. | Mandatory |
| **Business** | ActualProducedQty | Yield completed. | Mandatory |
| **Business** | PlannedStartDate | Planned start of work. | Mandatory |
| **Business** | PlannedEndDate | Planned end of work. | Mandatory |
| **Business** | RunStatus | Status (Draft, Scheduled, InProgress, Completed, Cancelled).| Mandatory |

### WorkOrder
* **Tenant Ownership**: Owned by Tenant (`TenantId`).
* **Business Purpose**: Detailed execution instructions assigned to a specific crew or machine routing step.

| Attribute Category | Attribute Name | Business Purpose | Logical Constraint |
| :--- | :--- | :--- | :--- |
| **System** | WorkOrderId | Unique execution work order identifier. | Mandatory |
| **System** | ProductionOrderId| Link to parent job envelope. | Mandatory |
| **System** | TenantId | Tenant reference. | Mandatory |
| **Business** | WorkOrderCode | Operation task code (e.g., `WO-ASSEMBLY-01`). | Mandatory |
| **Business** | ResourceId | Allocated equipment or worker ID. | Mandatory |
| **Business** | TargetCompletion | Planned completion date. | Mandatory |

### Equipment
* **Tenant Ownership**: Owned by Tenant (`TenantId`).
* **Business Purpose**: Machine or tools tracking asset capacities, maintenance states, and operational hours.

| Attribute Category | Attribute Name | Business Purpose | Logical Constraint |
| :--- | :--- | :--- | :--- |
| **System** | EquipmentId | Unique machine identifier. | Mandatory |
| **System** | TenantId | Tenant workspace. | Mandatory |
| **Business** | AssetTagNo | Link to fixed asset register ID. | Optional |
| **Business** | MachineModelName | Equipment specification name. | Mandatory |
| **Business** | RunCapacityMetrics | Operating limits. | Optional |
| **Business** | ServiceStatus | Machine condition (Idle, Operating, Offline, UnderMaintenance).| Mandatory |

### ProductionRun
* **Tenant Ownership**: Owned by Tenant (`TenantId`).
* **Business Purpose**: Records logs from shifts detailing output yields, scraps, and operator notes.

| Attribute Category | Attribute Name | Business Purpose | Logical Constraint |
| :--- | :--- | :--- | :--- |
| **System** | ProductionRunId | Unique execution log identifier. | Mandatory |
| **System** | ProductionOrderId| Target manufacturing job. | Mandatory |
| **System** | TenantId | Tenant reference. | Mandatory |
| **Business** | ShiftCode | Manufacturing shift identifier. | Mandatory |
| **Business** | QtyGoodProduced | Defect-free units completed. | Mandatory |
| **Business** | QtyScrapped | Defective units. | Mandatory |

---

## 7. Quality Management

### QualityInspection
* **Tenant Ownership**: Owned by Tenant (`TenantId`).
* **Business Purpose**: Inspection protocol logged to check materials before warehouse storage.

| Attribute Category | Attribute Name | Business Purpose | Logical Constraint |
| :--- | :--- | :--- | :--- |
| **System** | InspectionId | Unique inspection identifier. | Mandatory |
| **System** | ProductId | Product targeted for testing. | Mandatory |
| **System** | TenantId | Tenant reference. | Mandatory |
| **Business** | InspectionNo | Audit-trail running identifier. | Mandatory |
| **Business** | SourceType | Triggers (PurchaseReceipt, InProcessMfg, SalesReturn). | Mandatory |
| **Business** | ReferenceDocId | Link to originating transaction doc (GRN, WorkOrder). | Mandatory |
| **Business** | TestedQty | Sample size checked. | Mandatory |
| **Business** | InspectionOutcome| Test status (Pass, Fail, ConditionalRelease). | Mandatory |

### InspectionResult
* **Tenant Ownership**: Owned by Tenant (`TenantId`). Parent aggregate is QualityInspection.
* **Business Purpose**: Quantitative measurements for specific quality checkpoints.

| Attribute Category | Attribute Name | Business Purpose | Logical Constraint |
| :--- | :--- | :--- | :--- |
| **System** | ResultId | Unique line test identifier. | Mandatory |
| **System** | InspectionId | Reference to main inspection. | Mandatory |
| **System** | TenantId | Tenant reference. | Mandatory |
| **Business** | CheckpointName | Parameter checked (e.g., thickness, hardness). | Mandatory |
| **Business** | TargetValue | Specification standard. | Mandatory |
| **Business** | ActualValue | Observed measurement. | Mandatory |
| **Business** | ResultStatus | Pass / Fail classification. | Mandatory |

### NonConformance (NCR)
* **Tenant Ownership**: Owned by Tenant (`TenantId`).
* **Business Purpose**: Formally registers discrepancies or component defects for quarantine control.

| Attribute Category | Attribute Name | Business Purpose | Logical Constraint |
| :--- | :--- | :--- | :--- |
| **System** | NCRId | Unique non-conformance identifier. | Mandatory |
| **System** | InspectionId | Originating inspection link. | Optional |
| **System** | TenantId | Tenant reference. | Mandatory |
| **Business** | NCRNumber | NCR tracking number. | Mandatory |
| **Business** | DiscrepancyNotes | Description of defects. | Mandatory |
| **Business** | DisposalPlan | Business decision (Scrap, Rework, Accept As Is). | Mandatory |
| **Business** | Status | NCR status (Open, Remediated, Closed). | Mandatory |

### CorrectiveAction
* **Tenant Ownership**: Owned by Tenant (`TenantId`). Parent aggregate is NonConformance.
* **Business Purpose**: Corrective Action Preventive Action (CAPA) steps to prevent defect recurrence.

| Attribute Category | Attribute Name | Business Purpose | Logical Constraint |
| :--- | :--- | :--- | :--- |
| **System** | ActionId | Unique CAPA action identifier. | Mandatory |
| **System** | NCRId | Source problem pointer. | Mandatory |
| **System** | TenantId | Tenant reference. | Mandatory |
| **Business** | ActionPlan | Remediation details. | Mandatory |
| **Business** | TargetCompletion | Deadline date. | Mandatory |
| **Business** | Status | Action progress state. | Mandatory |

---

## 8. HRMS (Human Resources)

### Employee
* **Tenant Ownership**: Owned by Tenant (`TenantId`).
* **Business Purpose**: HR record managing worker profiles, personal details, designations, and contact info.

| Attribute Category | Attribute Name | Business Purpose | Logical Constraint |
| :--- | :--- | :--- | :--- |
| **System** | EmployeeId | Unique employee identifier. | Mandatory |
| **System** | TenantId | Tenant reference. | Mandatory |
| **Business** | EmployeeCode | Unique workforce ID (e.g., `EMP-1002`). | Mandatory |
| **Business** | FirstName | Employee's first name. | Mandatory |
| **Business** | LastName | Employee's last name or surname. | Mandatory |
| **Business** | DateOfBirth | DOB for retirement and statutory verification. | Mandatory |
| **Business** | PersonalEmail | Private email address. | Optional |
| **Business** | OfficialEmail | Corporate email address. | Optional |
| **Business** | PermanentMobile | Personal mobile number. | Mandatory |
| **Business** | CurrentAddress | Physical residential address. | Mandatory |
| **Business** | DesignationId | Designation master key. | Mandatory |
| **Business** | DepartmentId | Department master key. | Mandatory |
| **Business** | EmploymentStatus | Lifecycle status (Probation, Active, Resigned, Suspended). | Mandatory |
| **Audit** | JoiningDate | Date of joining the company. | Mandatory |
| **Audit** | TerminationDate | Last working day. | Optional |

### Department
* **Tenant Ownership**: Owned by Tenant (`TenantId`).
* **Business Purpose**: Organizational structure defining corporate cost centers.

| Attribute Category | Attribute Name | Business Purpose | Logical Constraint |
| :--- | :--- | :--- | :--- |
| **System** | DepartmentId | Unique department identifier. | Mandatory |
| **System** | TenantId | Tenant reference. | Mandatory |
| **Business** | DepartmentCode | Identification code (e.g., `DEPT-PROD`). | Mandatory |
| **Business** | DepartmentName | Display name (e.g., "Production Unit 1"). | Mandatory |
| **Business** | ManagerRepId | Pointer to user account acting as department head. | Optional |

### Designation
* **Tenant Ownership**: Owned by Tenant (`TenantId`).
* **Business Purpose**: Ranks and roles structure for compensation mapping.

| Attribute Category | Attribute Name | Business Purpose | Logical Constraint |
| :--- | :--- | :--- | :--- |
| **System** | DesignationId | Unique designation identifier. | Mandatory |
| **System** | TenantId | Tenant reference. | Mandatory |
| **Business** | DesignationCode | Code (e.g., `DSG-QA-ENG`). | Mandatory |
| **Business** | DesignationName | Title string. | Mandatory |

### EmployeeBankAccount
* **Tenant Ownership**: Owned by Tenant (`TenantId`). Parent aggregate is Employee.
* **Business Purpose**: Financial routing data for salary bank transfers.

| Attribute Category | Attribute Name | Business Purpose | Logical Constraint |
| :--- | :--- | :--- | :--- |
| **System** | BankAccountId | Unique bank account record ID. | Mandatory |
| **System** | EmployeeId | Associated worker. | Mandatory |
| **System** | TenantId | Tenant reference. | Mandatory |
| **Business** | BankName | Commercial bank name. | Mandatory |
| **Business** | AccountNumber | Routing target account. | Mandatory |
| **Business** | IFSC | Indian Financial System Code for NEFT/RTGS. | Mandatory |
| **Business** | BranchName | Bank branch address. | Optional |

### EmploymentContract
* **Tenant Ownership**: Owned by Tenant (`TenantId`). Parent aggregate is Employee.
* **Business Purpose**: Legal document detailing terms, salary components, and policy rules.

| Attribute Category | Attribute Name | Business Purpose | Logical Constraint |
| :--- | :--- | :--- | :--- |
| **System** | ContractId | Unique contract identifier. | Mandatory |
| **System** | EmployeeId | Associated worker. | Mandatory |
| **System** | TenantId | Tenant reference. | Mandatory |
| **Business** | SalaryPackageCTC | Cost to Company annual sum in base currency. | Mandatory |
| **Business** | NoticePeriodDays | Days notice required for termination. | Mandatory |
| **Business** | IsActiveContract | Flag indicating the active contract. | Mandatory |

---

## 9. Attendance

### AttendanceRecord
* **Tenant Ownership**: Owned by Tenant (`TenantId`).
* **Business Purpose**: Tracks daily work logs, check-ins, and shift durations.

| Attribute Category | Attribute Name | Business Purpose | Logical Constraint |
| :--- | :--- | :--- | :--- |
| **System** | AttendanceId | Unique attendance identifier. | Mandatory |
| **System** | EmployeeId | Work identification link. | Mandatory |
| **System** | TenantId | Tenant reference. | Mandatory |
| **Business** | CalendarDate | Shift date. | Mandatory |
| **Business** | PunchInTime | Real-time check-in punch. | Mandatory |
| **Business** | PunchOutTime | Real-time check-out punch. | Optional |
| **Business** | HoursWorked | Total shift hours worked (calculated). | Optional |
| **Business** | AttendanceStatus | Status (Present, Late, HalfDay, Absent). | Mandatory |

### Shift
* **Tenant Ownership**: Owned by Tenant (`TenantId`).
* **Business Purpose**: Shift schedule configuration and grace-period policies.

| Attribute Category | Attribute Name | Business Purpose | Logical Constraint |
| :--- | :--- | :--- | :--- |
| **System** | ShiftId | Unique shift identifier. | Mandatory |
| **System** | TenantId | Tenant reference. | Mandatory |
| **Business** | ShiftCode | Shift code (e.g., `SHIFT-NIGHT`). | Mandatory |
| **Business** | ScheduledStart | Target check-in time. | Mandatory |
| **Business** | ScheduledEnd | Target check-out time. | Mandatory |
| **Business** | GracePeriodMinutes| Allowed late check-in buffer minutes. | Mandatory |

---

## 10. Leave Management

### LeavePolicy
* **Tenant Ownership**: Owned by Tenant (`TenantId`).
* **Business Purpose**: HR policy configuration outlining leave rules, entitlements, and carry-forward limits.

| Attribute Category | Attribute Name | Business Purpose | Logical Constraint |
| :--- | :--- | :--- | :--- |
| **System** | LeavePolicyId | Unique policy identifier. | Mandatory |
| **System** | TenantId | Tenant reference. | Mandatory |
| **Business** | PolicyName | Friendly identification name. | Mandatory |
| **Business** | EffectiveYear | Calendar year the policy applies to. | Mandatory |

### LeaveType
* **Tenant Ownership**: Owned by Tenant (`TenantId`). Parent aggregate is LeavePolicy.
* **Business Purpose**: Categories of leave (e.g., Casual Leave, Earned Leave).

| Attribute Category | Attribute Name | Business Purpose | Logical Constraint |
| :--- | :--- | :--- | :--- |
| **System** | LeaveTypeId | Unique leave type identifier. | Mandatory |
| **System** | LeavePolicyId | Associated leave policy. | Mandatory |
| **System** | TenantId | Tenant reference. | Mandatory |
| **Business** | TypeCode | Code identifier (e.g., `CL`, `EL`, `SL`). | Mandatory |
| **Business** | AnnualEntitlement | Base days allocated per year. | Mandatory |
| **Business** | MaxAccumulation | Max carry-forward days allowed. | Mandatory |

### LeaveRequest
* **Tenant Ownership**: Owned by Tenant (`TenantId`).
* **Business Purpose**: Workflow records managing leave applications and manager approvals.

| Attribute Category | Attribute Name | Business Purpose | Logical Constraint |
| :--- | :--- | :--- | :--- |
| **System** | LeaveRequestId | Unique leave request identifier. | Mandatory |
| **System** | EmployeeId | Requesting worker. | Mandatory |
| **System** | TenantId | Tenant reference. | Mandatory |
| **Business** | LeaveTypeId | Leave type code. | Mandatory |
| **Business** | StartDate | Start of leave. | Mandatory |
| **Business** | EndDate | End of leave. | Mandatory |
| **Business** | TotalDays | Total working days requested off. | Mandatory |
| **Business** | ApprovalState | Status (Pending, Approved, Rejected). | Mandatory |
| **Audit** | ApproverRepId | User Account responsible for final decision. | Optional |
| **Audit** | ActionDate | Timestamp of decision. | Optional |

---

## 11. Payroll

### PayrollRun
* **Tenant Ownership**: Owned by Tenant (`TenantId`).
* **Business Purpose**: Registers a run of payroll processing for a target period.

| Attribute Category | Attribute Name | Business Purpose | Logical Constraint |
| :--- | :--- | :--- | :--- |
| **System** | PayrollRunId | Unique run identifier. | Mandatory |
| **System** | TenantId | Tenant reference. | Mandatory |
| **Business** | PayPeriodCode | Reference month/period. | Mandatory |
| **Business** | DateExecuted | Execution date. | Mandatory |
| **Business** | RunState | State (Draft, Finalized, Disbursed). | Mandatory |
| **Business** | TotalDisbursementAmount| Cumulative gross payments. | Mandatory |

### PayrollEntry
* **Tenant Ownership**: Owned by Tenant (`TenantId`). Parent aggregate is PayrollRun.
* **Business Purpose**: Compensation breakdown and deductions for a single employee in a payroll run.

| Attribute Category | Attribute Name | Business Purpose | Logical Constraint |
| :--- | :--- | :--- | :--- |
| **System** | PayrollEntryId | Unique payroll slip identifier. | Mandatory |
| **System** | PayrollRunId | Parent run envelope pointer. | Mandatory |
| **System** | EmployeeId | Destination worker. | Mandatory |
| **System** | TenantId | Tenant reference. | Mandatory |
| **Business** | DaysPaid | Days eligible for payment after unpaid leave deductions. | Mandatory |
| **Business** | GrossEarnings | Basic + Allowances. | Mandatory |
| **Business** | TotalDeductions | PF + Professional Tax + TDS. | Mandatory |
| **Business** | NetPay | Net payout. | Mandatory |

### SalaryComponent
* **Tenant Ownership**: Owned by Tenant (`TenantId`).
* **Business Purpose**: Earning and deduction components (e.g., Basic, HRA, PF) and their tax settings.

| Attribute Category | Attribute Name | Business Purpose | Logical Constraint |
| :--- | :--- | :--- | :--- |
| **System** | ComponentId | Unique component identifier. | Mandatory |
| **System** | TenantId | Tenant reference. | Mandatory |
| **Business** | ComponentCode | Short code (e.g., `BASIC`, `HRA`, `PF_EE`). | Mandatory |
| **Business** | ComponentType | Category (Earning, StatutoryDeduction, VoluntaryDeduction).| Mandatory |
| **Business** | TaxEligibility | Flag indicating if component is taxable under TDS rules. | Mandatory |

---

## 12. Accounting & Finance

### GeneralLedgerEntry
* **Tenant Ownership**: Owned by Tenant (`TenantId`).
* **Business Purpose**: Core double-entry ledger bookkeeping record.

| Attribute Category | Attribute Name | Business Purpose | Logical Constraint |
| :--- | :--- | :--- | :--- |
| **System** | GLEntryId | Unique ledger entry identifier. | Mandatory |
| **System** | TenantId | Tenant reference. | Mandatory |
| **Business** | VoucherNumber | Auto-generated tracking number. | Mandatory |
| **Business** | PostingDate | Financial period ledger entry date. | Mandatory |
| **Business** | AccountCode | Target chart of account (GL Code). | Mandatory |
| **Business** | DebitAmount | Value recorded as debit (zero if credit). | Mandatory |
| **Business** | CreditAmount | Value recorded as credit (zero if debit). | Mandatory |
| **Business** | CurrencyRateId | Foreign transaction conversion pointer. | Optional |

### Account (Chart of Accounts)
* **Tenant Ownership**: Owned by Tenant (`TenantId`).
* **Business Purpose**: Accounts hierarchy structure for financial balance sheet reporting.

| Attribute Category | Attribute Name | Business Purpose | Logical Constraint |
| :--- | :--- | :--- | :--- |
| **System** | AccountId | Unique GL Account identifier. | Mandatory |
| **System** | TenantId | Tenant reference. | Mandatory |
| **Business** | GLCode | Account code (e.g., `1001-CASH`). | Mandatory |
| **Business** | AccountName | Display name. | Mandatory |
| **Business** | AccountType | Type (Asset, Liability, Equity, Income, Expense). | Mandatory |

---

## 13. Assets & Fixed-Asset Management

### Asset
* **Tenant Ownership**: Owned by Tenant (`TenantId`).
* **Business Purpose**: Fixed assets tracker (e.g., machinery) detailing depreciation and acquisition values.

| Attribute Category | Attribute Name | Business Purpose | Logical Constraint |
| :--- | :--- | :--- | :--- |
| **System** | AssetId | Unique asset identifier. | Mandatory |
| **System** | TenantId | Tenant workspace. | Mandatory |
| **Business** | SerialNo | Manufacturer serial ID. | Mandatory |
| **Business** | AssetCategory | Category (Machinery, Vehicles, Office). | Mandatory |
| **Business** | PurchaseDate | Acquisition date. | Mandatory |
| **Business** | PurchaseValue | Historical cost in base currency. | Mandatory |
| **Business** | CurrentBookValue | Asset value after accumulated depreciation (calculated).| Mandatory |

---

## 14. Maintenance Management

### MaintenanceTicket
* **Tenant Ownership**: Owned by Tenant (`TenantId`).
* **Business Purpose**: Service requests logged to repair equipment and track technician assignments.

| Attribute Category | Attribute Name | Business Purpose | Logical Constraint |
| :--- | :--- | :--- | :--- |
| **System** | TicketId | Unique ticket identifier. | Mandatory |
| **System** | AssetId | Target asset. | Mandatory |
| **System** | TenantId | Tenant reference. | Mandatory |
| **Business** | TicketNumber | Maintenance work order running identifier. | Mandatory |
| **Business** | DateOpened | Request timestamp. | Mandatory |
| **Business** | PriorityCode | Urgency level (Low, Medium, High, Emergency). | Mandatory |
| **Business** | AssignedWorkerId | Assigned technician. | Optional |
| **Business** | ProgressStatus | Status (New, Assigned, InProgress, OnHold, Resolved).| Mandatory |

### MaintenanceActivity
* **Tenant Ownership**: Owned by Tenant (`TenantId`). Parent aggregate is MaintenanceTicket.
* **Business Purpose**: Actions taken, labor hours, and spare parts consumed during a repair.

| Attribute Category | Attribute Name | Business Purpose | Logical Constraint |
| :--- | :--- | :--- | :--- |
| **System** | ActivityId | Unique service activity record. | Mandatory |
| **System** | TicketId | Parent ticket. | Mandatory |
| **System** | TenantId | Tenant reference. | Mandatory |
| **Business** | ResolutionNotes | Work notes log. | Mandatory |
| **Business** | SparePartProductId| Inventory product ID consumed as spare parts. | Optional |
| **Business** | QuantityConsumed | Amount of spare parts consumed. | Optional |

---

## 15. Notifications

### Notification
* **Tenant Ownership**: Owned by Tenant (`TenantId`).
* **Business Purpose**: Real-time alerts, emails, or SMS logs dispatched to users.

| Attribute Category | Attribute Name | Business Purpose | Logical Constraint |
| :--- | :--- | :--- | :--- |
| **System** | NotificationId | Unique notification identifier. | Mandatory |
| **System** | RecipientUserId | Destination user account. | Mandatory |
| **System** | TenantId | Tenant reference. | Mandatory |
| **Business** | MessageTitle | Alert summary header. | Mandatory |
| **Business** | MessageBody | Message content. | Mandatory |
| **Business** | DeliveryChannel | Channel (InApp, Email, SMS). | Mandatory |
| **Business** | IsRead | Read status for UI dashboard. | Mandatory |

---

## 16. Summary

This attribute catalog establishes clear separation between:
1. **Business Attributes**: Operational values defining transactions or masters.
2. **System Attributes**: System-managed keys and state indicators.
3. **Audit Attributes**: Security logs tracking user actions and timestamps.
4. **Tenant Ownership**: Every entity (except system-wide reference schemas) has a mandatory `TenantId` attribute, ensuring data isolation at the logical data layer.

---
*Document produced by the ERP Architecture team – June 2026.*
