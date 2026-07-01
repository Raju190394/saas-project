# Sales Database Schema Design

This document details the logical database design for the **Sales** module (Order-to-Cash process) of the multi-tenant SaaS ERP. It outlines the schema architecture, entities, attributes, relationships, indexing, and business rules before code is generated.

---

## 1. Sales Bounded Context Schema Mappings

### 1.1 Quotation (Sales Proposal)
* **Purpose**: Preliminary commercial proposal offered to a customer, outlining items, pricing, discounts, and tax rates.
* **Responsibilities**: Details price calculations, GST tax structures, and quote validity dates.
* **Relationships**:
  * Many-to-One with `CustomerAccount` (CRM module).
  * One-to-Many with `QuotationLine` (item details).
* **Ownership**: Bounded Context Root (Quotation Aggregate).
* **Business Rules**:
  * Quote expiry dates are validated; expired quotes cannot be accepted or converted to sales orders.
  * Line-level tax rates are computed based on the destination state's place of supply (IGST vs. CGST/SGST splitting).
* **Attributes**:
  * *Mandatory*: `quote_id` (PK), `tenant_id` (FK), `customer_account_id` (FK), `quote_number`, `expiry_date`, `total_net_amount`, `total_tax_amount`, `total_gross_amount`, `status` (Draft, Sent, Accepted, Rejected, Expired).
  * *Optional*: `terms_conditions_notes`, `currency_code` (default is tenant base currency).
* **Audit Fields**: `created_at`, `updated_at`, `created_by`, `updated_by`.
* **Multi-Tenant Strategy**: Isolated by `tenant_id`.
* **Index Recommendations**: Unique composite index on `(tenant_id, quote_number)`.

### 1.2 Sales Order
* **Purpose**: Confirms the commercial sale and authorizes warehouse dispatch or manufacturing.
* **Responsibilities**: Houses the delivery commitments, billing metadata, and total commercial costs.
* **Relationships**:
  * Many-to-One with `CustomerAccount` (buyer details).
  * Many-to-One with `Quotation` (optional source proposal).
  * One-to-Many with `SalesOrderLine` (Sales Order Items).
  * One-to-Many with `Dispatch` (Delivery Challans).
  * One-to-Many with `SalesInvoice` (billing logs).
  * One-to-Many with `SalesReturn` (returns tracker).
* **Ownership**: Bounded Context Root (SalesOrder Aggregate).
* **Business Rules**:
  * A Sales Order cannot transition to `CONFIRMED` status if the buyer exceeds credit limit boundaries (unless overridden by credit manager approval).
  * Confirmation locks line quantities and prices; modifications require cancellation and amendment vouchers.
* **Attributes**:
  * *Mandatory*: `sales_order_id` (PK), `tenant_id` (FK), `customer_account_id` (FK), `order_number`, `order_date`, `status` (Draft, Confirmed, Shipped, Cancelled, Completed), `total_net_amount`, `total_tax_amount`, `total_gross_amount`, `expected_delivery_date`.
  * *Optional*: `source_quote_id` (FK), `customer_po_number`, `customer_po_date`.
* **Audit Fields**: `created_at`, `updated_at`, `created_by`, `updated_by`, `confirmed_by`, `confirmed_at`.
* **Multi-Tenant Strategy**: Isolated by `tenant_id`.
* **Index Recommendations**: Unique composite index on `(tenant_id, order_number)` and index on `(tenant_id, status)`.

### 1.3 Sales Order Item (Sales Order Line)
* **Purpose**: Specific items, prices, and taxes associated with a Sales Order.
* **Responsibilities**: Logs SKU-level ordering details, dispatch progress, and billing balances.
* **Relationships**:
  * Many-to-One with parent `SalesOrder`.
  * Many-to-One with `Product` (Inventory module).
* **Ownership**: Owned by `SalesOrder` aggregate.
* **Business Rules**:
  * Ordering quantities and unit prices must be strictly positive values.
  * GST taxes (CGST/SGST or IGST) must be calculated based on the item HSN classification.
* **Attributes**:
  * *Mandatory*: `sales_order_line_id` (PK), `sales_order_id` (FK), `tenant_id` (FK), `product_id` (FK), `order_qty`, `dispatched_qty` (default 0), `invoiced_qty` (default 0), `unit_price`, `hsn_code`, `gst_rate_pct`, `line_net_amount`, `line_tax_amount`, `line_gross_amount`.
  * *Optional*: `discount_pct`, `discount_amount`.
* **Audit Fields**: `created_at`, `updated_at`.
* **Multi-Tenant Strategy**: Isolated by `tenant_id`.
* **Index Recommendations**: Composite index on `(tenant_id, sales_order_id, product_id)`.

### 1.4 Dispatch (Delivery Challan)
* **Purpose**: Documents the physical dispatch of items from warehouse stock.
* **Responsibilities**: Governs shipping routes, vehicle details, and legal delivery challans.
* **Relationships**:
  * Many-to-One with `SalesOrder`.
  * One-to-Many with `DispatchLine` (shipped items detail).
* **Ownership**: Bounded Context Root (Dispatch Aggregate).
* **Business Rules**:
  * Dispatched item quantities cannot exceed the remaining pending order quantities (`order_qty` - `dispatched_qty`) on the parent Sales Order Line.
  * Dispatch confirmation triggers real-time stock deduction in the inventory module.
* **Attributes**:
  * *Mandatory*: `dispatch_id` (PK), `tenant_id` (FK), `sales_order_id` (FK), `challan_number`, `dispatch_date`, `shipping_address`, `transport_mode` (Road, Rail, Air), `status` (Draft, Dispatched, Delivered).
  * *Optional*: `vehicle_number`, `transporter_name`, `eway_bill_number`, `delivered_at`.
* **Audit Fields**: `created_at`, `updated_at`, `created_by`.
* **Multi-Tenant Strategy**: Isolated by `tenant_id`.
* **Index Recommendations**: Unique composite index on `(tenant_id, challan_number)`.

### 1.5 Invoice (Sales Invoice)
* **Purpose**: Legal tax invoice representing revenue recognition and billing.
* **Responsibilities**: Tracks payments, tax details, e-invoicing IRNs, and GST statutory data.
* **Relationships**:
  * Many-to-One with `SalesOrder`.
  * One-to-Many with `SalesInvoiceLine` (item details).
  * One-to-Many with `PaymentAllocation` (payment history matching).
  * One-to-Many with `CreditNote` (returns adjustment records).
* **Ownership**: Bounded Context Root (Invoice Aggregate).
* **Business Rules**:
  * Invoice generation writes real-time double-entry logs to the General Ledger (Accounting module).
  * B2B e-invoicing requires obtaining an official `IRN` (Invoice Reference Number) and `QR Code` from the Government portal prior to PDF printing.
* **Attributes**:
  * *Mandatory*: `invoice_id` (PK), `tenant_id` (FK), `sales_order_id` (FK), `invoice_number`, `invoice_date`, `place_of_supply_state`, `total_net_amount`, `total_tax_amount`, `total_gross_amount`, `status` (Unpaid, PartiallyPaid, Paid, Cancelled).
  * *Optional*: `irn_code`, `signed_qr_code`, `eway_bill_number`, `due_date`.
* **Audit Fields**: `created_at`, `updated_at`, `created_by`.
* **Multi-Tenant Strategy**: Isolated by `tenant_id`.
* **Index Recommendations**: Unique composite index on `(tenant_id, invoice_number)`.

### 1.6 Sales Return
* **Purpose**: Processes customer returns for defective or excess shipped items.
* **Responsibilities**: Inspects returned goods and determines replacement or refund routes.
* **Relationships**:
  * Many-to-One with `SalesOrder`.
  * One-to-Many with `SalesReturnLine` (returned items detail).
  * One-to-One with `CreditNote` (refund creation).
* **Ownership**: Bounded Context Root (SalesReturn Aggregate).
* **Business Rules**:
  * Returned quantities cannot exceed the original total `DispatchedQty` minus any previously processed returns.
  * Goods returned are initially placed in a warehouse quarantine location for quality check processing.
* **Attributes**:
  * *Mandatory*: `sales_return_id` (PK), `tenant_id` (FK), `sales_order_id` (FK), `return_number`, `return_date`, `status` (PendingInspection, Inspected, CreditNoteIssued, Rejected).
  * *Optional*: `return_reason_notes`.
* **Audit Fields**: `created_at`, `updated_at`, `created_by`, `reviewed_by`.
* **Multi-Tenant Strategy**: Isolated by `tenant_id`.
* **Index Recommendations**: Unique composite index on `(tenant_id, return_number)`.

### 1.7 Credit Note
* **Purpose**: Adjusts financial values, reducing the customer's balance for returned or over-billed goods.
* **Responsibilities**: Links invoice adjustments directly to tax deductions.
* **Relationships**:
  * Many-to-One with `CustomerAccount`.
  * Many-to-One with `SalesInvoice` (adjusting invoice).
  * Many-to-One with `SalesReturn` (optional source return record).
* **Ownership**: Bounded Context Root (CreditNote Aggregate).
* **Business Rules**:
  * A Credit Note cannot exceed the outstanding value of the targeted Sales Invoice.
  * Requires generating double-entry GL ledger logs to balance accounts.
* **Attributes**:
  * *Mandatory*: `credit_note_id` (PK), `tenant_id` (FK), `customer_account_id` (FK), `sales_invoice_id` (FK), `credit_note_number`, `issue_date`, `base_credit_amount`, `tax_credit_amount`, `total_credit_amount`, `status` (Draft, Approved, Cancelled).
  * *Optional*: `sales_return_id` (FK), `approval_notes`.
* **Audit Fields**: `created_at`, `updated_at`, `created_by`, `approved_by`.
* **Multi-Tenant Strategy**: Isolated by `tenant_id`.
* **Index Recommendations**: Unique composite index on `(tenant_id, credit_note_number)`.

### 1.8 Payment (Customer Receipt)
* **Purpose**: Records incoming customer payments.
* **Responsibilities**: Manages payment modes, clearing banks, and settlement matching.
* **Relationships**:
  * Many-to-One with `CustomerAccount`.
  * One-to-Many with `PaymentAllocation` (reconciling receipt to invoices).
* **Ownership**: Bounded Context Root (Payment Aggregate).
* **Business Rules**:
  * Payments are allocated against unpaid Invoices. Any excess payment is held as an advance balance.
* **Attributes**:
  * *Mandatory*: `payment_id` (PK), `tenant_id` (FK), `customer_account_id` (FK), `payment_number`, `payment_date`, `payment_mode` (NEFT, RTGS, UPI, Cash, Cheque), `receipt_amount`, `status` (Received, Deposited, Reconciled).
  * *Optional*: `bank_reference_number`, `clearing_date`, `deposit_bank_account_id`.
* **Audit Fields**: `created_at`, `updated_at`, `created_by`.
* **Multi-Tenant Strategy**: Isolated by `tenant_id`.
* **Index Recommendations**: Unique composite index on `(tenant_id, payment_number)`.

---
*Prepared by the Sales ERP Solution Architecture team – June 2026.*
