# Purchase Database Schema Design

This document details the logical database design for the **Purchase** module (Procure-to-Pay process) of the multi-tenant SaaS ERP. It outlines the schema architecture, entities, attributes, relationships, indexing, and business rules before code is generated.

---

## 1. Purchase Bounded Context Schema Mappings

### 1.1 Supplier
* **Purpose**: Master database of raw material vendors and service providers.
* **Responsibilities**: Houses vendor payment terms, PAN/GSTIN tax registers, and MSME category classifications.
* **Relationships**:
  * One-to-Many with `SupplierContact` (individuals representing the vendor).
  * One-to-Many with `PurchaseOrder` (procurement logs).
  * One-to-Many with `GoodsReceipt` (inbound receipts).
  * One-to-Many with `PurchaseReturn` (debit notes).
  * One-to-Many with `VendorPayment` (bank payouts).
* **Ownership**: Bounded Context Root (Supplier Master Aggregate).
* **Business Rules**:
  * Indian PAN must be unique per tenant to prevent duplicate tax profiles.
  * **MSME Clause (Section 43B(h)) Compliance**: Every supplier must be categorized (`Micro`, `Small`, `Medium`, `None`). Micro and Small suppliers require mapping the MSME Registration ID and trigger automated alerts when payouts exceed statutory terms (45 days with written agreement, 15 days without).
* **Attributes**:
  * *Mandatory*: `supplier_id` (PK), `tenant_id` (FK), `supplier_code`, `supplier_name`, `pan`, `msme_category`, `payment_terms_days` (default 30), `billing_address`, `status` (Active, Suspended, Blocked).
  * *Optional*: `gstin`, `msme_registration_no`, `shipping_address`, `bank_details_notes`.
* **Audit Fields**: `created_at`, `updated_at`, `created_by`, `updated_by`.
* **Multi-Tenant Strategy**: Isolated by `tenant_id`.
* **Index Recommendations**: Unique composite index on `(tenant_id, supplier_code)` and `(tenant_id, pan)`.

### 1.2 Supplier Contact
* **Purpose**: Directory of contact persons representing Supplier Organizations.
* **Responsibilities**: Contains name, direct email, mobile, and department keys.
* **Relationships**:
  * Many-to-One with parent `Supplier`.
* **Ownership**: Part of `Supplier` aggregate.
* **Business Rules**:
  * A supplier must have at least one active contact card.
  * Only one contact per supplier can be designated as the primary contact (`is_primary = true`).
* **Attributes**:
  * *Mandatory*: `contact_id` (PK), `supplier_id` (FK), `tenant_id` (FK), `full_name`, `email`, `phone`, `is_primary`.
  * *Optional*: `designation`.
* **Audit Fields**: `created_at`, `updated_at`.
* **Multi-Tenant Strategy**: Isolated by `tenant_id`.
* **Index Recommendations**: Composite index on `(tenant_id, supplier_id, is_primary)`.

### 1.3 Purchase Request (Indent)
* **Purpose**: Internal department request to procure raw materials or plant components.
* **Responsibilities**: Monitors internal purchase requests, department budget allocations, and approvals.
* **Relationships**:
  * Many-to-One with `Employee` (requester, HRMS module).
  * Many-to-One with `Department` (cost-center, HRMS module).
  * One-to-Many with `PurchaseRequestLine` (requested items).
* **Ownership**: Bounded Context Root (PurchaseRequest Aggregate).
* **Business Rules**:
  * The requester must be an active employee in the HRMS directory.
  * Items requested must belong to the active tenant product catalog.
* **Attributes**:
  * *Mandatory*: `purchase_request_id` (PK), `tenant_id` (FK), `request_number`, `request_date`, `requester_employee_id` (FK), `department_id` (FK), `target_delivery_date`, `status` (Draft, Submitted, Approved, RFQ_Created, PO_Created, Rejected).
  * *Optional*: `justification_notes`.
* **Audit Fields**: `created_at`, `updated_at`, `created_by`, `approved_by`.
* **Multi-Tenant Strategy**: Isolated by `tenant_id`.
* **Index Recommendations**: Unique composite index on `(tenant_id, request_number)`.

### 1.4 RFQ (Request for Quotation)
* **Purpose**: Invites multiple suppliers to quote pricing for requested item lists.
* **Responsibilities**: Coordinates vendor bid closing dates and matches quotes to purchase requests.
* **Relationships**:
  * Many-to-One with `PurchaseRequest` (optional source indent).
  * One-to-Many with `RFQLine` (items requested).
  * Many-to-Many with `Supplier` (via `RFQSupplier` mapping).
* **Ownership**: Bounded Context Root (RFQ Aggregate).
* **Business Rules**:
  * The closing date for vendor bid submission must be set to a future date at creation.
* **Attributes**:
  * *Mandatory*: `rfq_id` (PK), `tenant_id` (FK), `rfq_number`, `issue_date`, `closing_date`, `status` (Draft, Active, Closed, Evaluated, Cancelled).
  * *Optional*: `purchase_request_id` (FK), `special_instructions`.
* **Audit Fields**: `created_at`, `updated_at`, `created_by`.
* **Multi-Tenant Strategy**: Isolated by `tenant_id`.
* **Index Recommendations**: Unique composite index on `(tenant_id, rfq_number)`.

### 1.5 Purchase Order (PO)
* **Purpose**: Confirms the commercial purchase terms and authorizes vendor supply.
* **Responsibilities**: Houses the contract terms, payment terms, and calculated tax liabilities.
* **Relationships**:
  * Many-to-One with `Supplier` (vendor details).
  * Many-to-One with `RFQ` (optional source RFQ).
  * One-to-Many with `PurchaseOrderLine` (items ordered).
  * One-to-Many with `GoodsReceipt` (inbound receipts).
  * One-to-Many with `PurchaseReturn` (rejection logs).
* **Ownership**: Bounded Context Root (PurchaseOrder Aggregate).
* **Business Rules**:
  * A Purchase Order cannot be created if the supplier account status is Blocked.
  * Approved POs are locked; adjustments require creating a new PO revision code.
* **Attributes**:
  * *Mandatory*: `purchase_order_id` (PK), `tenant_id` (FK), `supplier_id` (FK), `po_number`, `po_date`, `expected_arrival_date`, `net_total_cost`, `tax_total_cost`, `gross_total_cost`, `status` (Draft, Submitted, Approved, Completed, Cancelled).
  * *Optional*: `rfq_id` (FK), `revised_from_po_id` (FK), `payment_terms_override_days`.
* **Audit Fields**: `created_at`, `updated_at`, `created_by`, `approved_by`.
* **Multi-Tenant Strategy**: Isolated by `tenant_id`.
* **Index Recommendations**: Unique composite index on `(tenant_id, po_number)` and index on `(tenant_id, status)`.

### 1.6 GRN (Goods Receipt Note)
* **Purpose**: Logs physical deliveries of items at the receiving dock.
* **Responsibilities**: Registers carrier weights, challan metadata, and initiates quality checks.
* **Relationships**:
  * Many-to-One with `Supplier`.
  * Many-to-One with `PurchaseOrder` (references source contract).
  * One-to-Many with `GRNLine` (item configurations received).
* **Ownership**: Bounded Context Root (GoodsReceipt Aggregate).
* **Business Rules**:
  * The received item quantities cannot exceed the remaining ordered quantities on the parent PO Line plus a tenant-defined tolerance limit (e.g., 5%).
  * GRN posting automatically triggers the creation of `QualityInspection` tasks (Quality module).
* **Attributes**:
  * *Mandatory*: `grn_id` (PK), `tenant_id` (FK), `supplier_id` (FK), `purchase_order_id` (FK), `grn_number`, `gate_entry_time`, `delivery_note_no`, `status` (Draft, UnderInspection, Accepted, Rejected).
  * *Optional*: `challan_date`, `gross_receipt_weight`, `carrier_name`.
* **Audit Fields**: `created_at`, `updated_at`, `created_by`.
* **Multi-Tenant Strategy**: Isolated by `tenant_id`.
* **Index Recommendations**: Unique composite index on `(tenant_id, grn_number)`.

### 1.7 Purchase Return (Debit Note)
* **Purpose**: Processes returns of defective or unaccepted items back to the supplier.
* **Responsibilities**: Records transit carriers and calculates debit adjustment amounts.
* **Relationships**:
  * Many-to-One with `Supplier`.
  * Many-to-One with `PurchaseOrder`.
  * Many-to-One with `GoodsReceipt` (GRN being returned).
  * One-to-Many with `PurchaseReturnLine` (items returned).
* **Ownership**: Bounded Context Root (PurchaseReturn Aggregate).
* **Business Rules**:
  * Returns cannot exceed the un-invoiced quantity of the original Goods Receipt.
  * Posting a Return generates a `Debit Note` voucher in the General Ledger, reducing Accounts Payable.
* **Attributes**:
  * *Mandatory*: `purchase_return_id` (PK), `tenant_id` (FK), `supplier_id` (FK), `purchase_order_id` (FK), `grn_id` (FK), `debit_note_number`, `return_date`, `return_reason_code`, `total_debit_amount`, `status` (Draft, Approved, Cancelled).
  * *Optional*: `shipping_carrier`, `tracking_ref`.
* **Audit Fields**: `created_at`, `updated_at`, `created_by`, `approved_by`.
* **Multi-Tenant Strategy**: Isolated by `tenant_id`.
* **Index Recommendations**: Unique composite index on `(tenant_id, debit_note_number)`.

### 1.8 Payment (Vendor Disbursement)
* **Purpose**: Records cash or bank payouts settling vendor invoices.
* **Responsibilities**: Logs bank accounts utilized, clearing dates, and interest paid on delays.
* **Relationships**:
  * Many-to-One with `Supplier`.
* **Ownership**: Bounded Context Root (VendorPayment Aggregate).
* **Business Rules**:
  * Payments are matched to vendor invoices. Any payment delay to micro/small suppliers beyond MSME timelines must trigger automated tax reporting tags.
* **Attributes**:
  * *Mandatory*: `payment_id` (PK), `tenant_id` (FK), `supplier_id` (FK), `payment_voucher_number`, `disbursement_date`, `paid_amount`, `payment_mode` (NEFT, RTGS, UPI, Cash, Cheque), `status` (Draft, Authorized, Released, Cleared).
  * *Optional*: `bank_reference_number`, `clearing_date`, `paying_bank_account_no`, `interest_paid_for_delay` (calculated).
* **Audit Fields**: `created_at`, `updated_at`, `created_by`, `authorized_by`.
* **Multi-Tenant Strategy**: Isolated by `tenant_id`.
* **Index Recommendations**: Unique composite index on `(tenant_id, payment_voucher_number)`.

---
*Prepared by the Purchase ERP Solution Architecture team – June 2026.*
