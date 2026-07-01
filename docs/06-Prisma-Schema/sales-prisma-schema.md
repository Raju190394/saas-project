# Sales Prisma Schema Models

This document presents the production-ready Prisma schema models for the **Sales** module, configured for a PostgreSQL database.

---

## 1. Sales Prisma Schema Definition

```prisma
// ==========================================
// SALES ENUMS
// ==========================================

enum OrderStatus {
  DRAFT
  CONFIRMED
  SHIPPED
  CANCELLED
  COMPLETED
}

enum DispatchStatus {
  DRAFT
  DISPATCHED
  DELIVERED
}

enum InvoiceStatus {
  UNPAID
  PARTIALLY_PAID
  PAID
  CANCELLED
}

enum ReturnStatus {
  PENDING_INSPECTION
  INSPECTED
  CREDIT_NOTE_ISSUED
  REJECTED
}

enum CreditNoteStatus {
  DRAFT
  APPROVED
  CANCELLED
}

enum SalesPaymentMode {
  NEFT
  RTGS
  UPI
  CASH
  CHEQUE
}

enum SalesPaymentStatus {
  RECEIVED
  DEPOSITED
  RECONCILED
}

// ==========================================
// SALES MODELS
// ==========================================

model SalesOrder {
  id                    String             @id @default(cuid()) @map("sales_order_id")
  tenantId              String             @map("tenant_id")
  customerAccountId     String             @map("customer_account_id") // Links to CRM CustomerAccount
  orderNumber           String             @map("order_number")
  orderDate             DateTime           @map("order_date")
  status                OrderStatus        @default(DRAFT) @map("status")
  totalNetAmount        Decimal            @map("total_net_amount") @db.Decimal(12, 2)
  totalTaxAmount        Decimal            @map("total_tax_amount") @db.Decimal(12, 2)
  totalGrossAmount      Decimal            @map("total_gross_amount") @db.Decimal(12, 2)
  expectedDeliveryDate  DateTime           @map("expected_delivery_date")
  customerPoNumber      String?            @map("customer_po_number")
  customerPoDate        DateTime?          @map("customer_po_date")
  
  // Relations
  sourceQuoteId         String?            @map("source_quote_id") // Optional link to Quote
  orderLines            SalesOrderLine[]
  dispatches            Dispatch[]
  invoices              SalesInvoice[]
  returns               SalesReturn[]

  // Audits and Soft Delete
  isDeleted             Boolean            @default(false) @map("is_deleted")
  deletedAt             DateTime?          @map("deleted_at")
  createdAt             DateTime           @default(now()) @map("created_at")
  updatedAt             DateTime           @updatedAt @map("updated_at")
  createdBy             String?            @map("created_by")
  updatedBy             String?            @map("updated_by")
  confirmedBy           String?            @map("confirmed_by")
  confirmedAt           DateTime?          @map("confirmed_at")

  @@unique([tenantId, orderNumber])
  @@index([tenantId, status])
  @@index([tenantId, orderDate])
  @@map("sales_orders")
}

model SalesOrderLine {
  id                    String             @id @default(cuid()) @map("sales_order_line_id")
  tenantId              String             @map("tenant_id")
  salesOrderId          String             @map("sales_order_id")
  salesOrder            SalesOrder         @relation(fields: [salesOrderId], references: [id])
  productId             String             @map("product_id") // Links to Product Master
  orderQty              Decimal            @map("order_qty") @db.Decimal(12, 4)
  dispatchedQty         Decimal            @default(0.0000) @map("dispatched_qty") @db.Decimal(12, 4)
  invoicedQty           Decimal            @default(0.0000) @map("invoiced_qty") @db.Decimal(12, 4)
  unitPrice             Decimal            @map("unit_price") @db.Decimal(12, 2)
  discountPct           Decimal            @default(0.00) @map("discount_pct") @db.Decimal(5, 2)
  discountAmount        Decimal            @default(0.00) @map("discount_amount") @db.Decimal(12, 2)
  hsnCode               String             @map("hsn_code")
  gstRatePct            Decimal            @map("gst_rate_pct") @db.Decimal(5, 2)
  lineNetAmount         Decimal            @map("line_net_amount") @db.Decimal(12, 2)
  lineTaxAmount         Decimal            @map("line_tax_amount") @db.Decimal(12, 2)
  lineGrossAmount       Decimal            @map("line_gross_amount") @db.Decimal(12, 2)

  // Relations
  dispatchLines         DispatchLine[]
  invoiceLines          SalesInvoiceLine[]
  returnLines           SalesReturnLine[]

  // Audits and Soft Delete
  isDeleted             Boolean            @default(false) @map("is_deleted")
  deletedAt             DateTime?          @map("deleted_at")
  createdAt             DateTime           @default(now()) @map("created_at")
  updatedAt             DateTime           @updatedAt @map("updated_at")

  @@index([tenantId, salesOrderId, productId])
  @@map("sales_order_lines")
}

model Dispatch {
  id                    String             @id @default(cuid()) @map("dispatch_id")
  tenantId              String             @map("tenant_id")
  salesOrderId          String             @map("sales_order_id")
  salesOrder            SalesOrder         @relation(fields: [salesOrderId], references: [id])
  challanNumber         String             @map("challan_number")
  dispatchDate          DateTime           @map("dispatch_date")
  shippingAddress       String             @map("shipping_address")
  transportMode         String             @map("transport_mode") // ROAD, RAIL, AIR
  vehicleNumber         String?            @map("vehicle_number")
  transporterName       String?            @map("transporter_name")
  ewayBillNumber        String?            @map("eway_bill_number")
  status                DispatchStatus     @default(DRAFT) @map("status")
  deliveredAt           DateTime?          @map("delivered_at")

  // Relations
  dispatchLines         DispatchLine[]

  // Audits and Soft Delete
  isDeleted             Boolean            @default(false) @map("is_deleted")
  deletedAt             DateTime?          @map("deleted_at")
  createdAt             DateTime           @default(now()) @map("created_at")
  updatedAt             DateTime           @updatedAt @map("updated_at")
  createdBy             String?            @map("created_by")

  @@unique([tenantId, challanNumber])
  @@index([tenantId, dispatchDate])
  @@map("dispatches")
}

model DispatchLine {
  id                    String             @id @default(cuid()) @map("dispatch_line_id")
  tenantId              String             @map("tenant_id")
  dispatchId            String             @map("dispatch_id")
  dispatch              Dispatch           @relation(fields: [dispatchId], references: [id])
  salesOrderLineId      String             @map("sales_order_line_id")
  salesOrderLine        SalesOrderLine     @relation(fields: [salesOrderLineId], references: [id])
  shippedQty            Decimal            @map("shipped_qty") @db.Decimal(12, 4)
  quarantineQty         Decimal            @default(0.0000) @map("quarantine_qty") @db.Decimal(12, 4)
  batchId               String?            @map("batch_id") // Links to StockBatch

  // Audits and Soft Delete
  isDeleted             Boolean            @default(false) @map("is_deleted")
  deletedAt             DateTime?          @map("deleted_at")
  createdAt             DateTime           @default(now()) @map("created_at")

  @@index([tenantId, dispatchId])
  @@map("dispatch_lines")
}

model SalesInvoice {
  id                    String             @id @default(cuid()) @map("invoice_id")
  tenantId              String             @map("tenant_id")
  salesOrderId          String             @map("sales_order_id")
  salesOrder            SalesOrder         @relation(fields: [salesOrderId], references: [id])
  invoiceNumber         String             @map("invoice_number")
  invoiceDate           DateTime           @map("invoice_date")
  dueDate               DateTime?          @map("due_date")
  placeOfSupplyState    String             @map("place_of_supply_state") // For GST determination
  totalNetAmount        Decimal            @map("total_net_amount") @db.Decimal(12, 2)
  totalTaxAmount        Decimal            @map("total_tax_amount") @db.Decimal(12, 2)
  totalGrossAmount      Decimal            @map("total_gross_amount") @db.Decimal(12, 2)
  status                InvoiceStatus      @default(UNPAID) @map("status")
  
  // Indian E-Invoicing integrations
  irnCode               String?            @map("irn_code")
  signedQrCode          String?            @map("signed_qr_code")
  ewayBillNumber        String?            @map("eway_bill_number")

  // Relations
  invoiceLines          SalesInvoiceLine[]
  paymentAllocations    PaymentAllocation[]
  creditNotes           CreditNote[]

  // Audits and Soft Delete
  isDeleted             Boolean            @default(false) @map("is_deleted")
  deletedAt             DateTime?          @map("deleted_at")
  createdAt             DateTime           @default(now()) @map("created_at")
  updatedAt             DateTime           @updatedAt @map("updated_at")
  createdBy             String?            @map("created_by")

  @@unique([tenantId, invoiceNumber])
  @@index([tenantId, status])
  @@index([tenantId, invoiceDate])
  @@map("sales_invoices")
}

model SalesInvoiceLine {
  id                    String             @id @default(cuid()) @map("invoice_line_id")
  tenantId              String             @map("tenant_id")
  invoiceId             String             @map("invoice_id")
  invoice               SalesInvoice       @relation(fields: [invoiceId], references: [id])
  salesOrderLineId      String             @map("sales_order_line_id")
  salesOrderLine        SalesOrderLine     @relation(fields: [salesOrderLineId], references: [id])
  invoicedQty           Decimal            @map("invoiced_qty") @db.Decimal(12, 4)
  unitPrice             Decimal            @map("unit_price") @db.Decimal(12, 2)
  discountAmount        Decimal            @default(0.00) @map("discount_amount") @db.Decimal(12, 2)
  hsnCode               String             @map("hsn_code")
  gstRatePct            Decimal            @map("gst_rate_pct") @db.Decimal(5, 2)
  cgstAmount            Decimal            @default(0.00) @map("cgst_amount") @db.Decimal(12, 2)
  sgstAmount            Decimal            @default(0.00) @map("sgst_amount") @db.Decimal(12, 2)
  igstAmount            Decimal            @default(0.00) @map("igst_amount") @db.Decimal(12, 2)
  lineTotal             Decimal            @map("line_total") @db.Decimal(12, 2)

  // Audits and Soft Delete
  isDeleted             Boolean            @default(false) @map("is_deleted")
  deletedAt             DateTime?          @map("deleted_at")
  createdAt             DateTime           @default(now()) @map("created_at")

  @@index([tenantId, invoiceId])
  @@map("sales_invoice_lines")
}

model SalesReturn {
  id                    String             @id @default(cuid()) @map("sales_return_id")
  tenantId              String             @map("tenant_id")
  salesOrderId          String             @map("sales_order_id")
  salesOrder            SalesOrder         @relation(fields: [salesOrderId], references: [id])
  returnNumber          String             @map("return_number")
  returnDate            DateTime           @map("return_date")
  status                ReturnStatus       @default(PENDING_INSPECTION) @map("status")
  returnReasonNotes     String?            @map("return_reason_notes")

  // Relations
  returnLines           SalesReturnLine[]
  creditNotes           CreditNote[]

  // Audits and Soft Delete
  isDeleted             Boolean            @default(false) @map("is_deleted")
  deletedAt             DateTime?          @map("deleted_at")
  createdAt             DateTime           @default(now()) @map("created_at")
  updatedAt             DateTime           @updatedAt @map("updated_at")
  createdBy             String?            @map("created_by")
  reviewedBy            String?            @map("reviewed_by")

  @@unique([tenantId, returnNumber])
  @@index([tenantId, status])
  @@map("sales_returns")
}

model SalesReturnLine {
  id                    String             @id @default(cuid()) @map("return_line_id")
  tenantId              String             @map("tenant_id")
  salesReturnId         String             @map("sales_return_id")
  salesReturn           SalesReturn        @relation(fields: [salesReturnId], references: [id])
  salesOrderLineId      String             @map("sales_order_line_id")
  salesOrderLine        SalesOrderLine     @relation(fields: [salesOrderLineId], references: [id])
  returnedQty           Decimal            @map("returned_qty") @db.Decimal(12, 4)
  inspectedQty          Decimal            @default(0.0000) @map("inspected_qty") @db.Decimal(12, 4)
  acceptedQty           Decimal            @default(0.0000) @map("accepted_qty") @db.Decimal(12, 4)
  rejectedQty           Decimal            @default(0.0000) @map("rejected_qty") @db.Decimal(12, 4)

  // Audits and Soft Delete
  isDeleted             Boolean            @default(false) @map("is_deleted")
  deletedAt             DateTime?          @map("deleted_at")
  createdAt             DateTime           @default(now()) @map("created_at")

  @@index([tenantId, salesReturnId])
  @@map("sales_return_lines")
}

model CreditNote {
  id                    String             @id @default(cuid()) @map("credit_note_id")
  tenantId              String             @map("tenant_id")
  customerAccountId     String             @map("customer_account_id") // Links to CRM Customer
  salesInvoiceId        String             @map("sales_invoice_id")
  salesInvoice          SalesInvoice       @relation(fields: [salesInvoiceId], references: [id])
  salesReturnId         String?            @map("sales_return_id")
  salesReturn           SalesReturn?       @relation(fields: [salesReturnId], references: [id])
  creditNoteNumber      String             @map("credit_note_number")
  issueDate             DateTime           @map("issue_date")
  baseCreditAmount      Decimal            @map("base_credit_amount") @db.Decimal(12, 2)
  taxCreditAmount       Decimal            @map("tax_credit_amount") @db.Decimal(12, 2)
  totalCreditAmount     Decimal            @map("total_credit_amount") @db.Decimal(12, 2)
  status                CreditNoteStatus   @default(DRAFT) @map("status")
  approvalNotes         String?            @map("approval_notes")

  // Audits and Soft Delete
  isDeleted             Boolean            @default(false) @map("is_deleted")
  deletedAt             DateTime?          @map("deleted_at")
  createdAt             DateTime           @default(now()) @map("created_at")
  updatedAt             DateTime           @updatedAt @map("updated_at")
  createdBy             String?            @map("created_by")
  approvedBy            String?            @map("approved_by")

  @@unique([tenantId, creditNoteNumber])
  @@index([tenantId, status])
  @@map("credit_notes")
}

model CustomerPayment {
  id                    String             @id @default(cuid()) @map("payment_id")
  tenantId              String             @map("tenant_id")
  customerAccountId     String             @map("customer_account_id") // Links to CRM Customer
  paymentNumber         String             @map("payment_number")
  paymentDate           DateTime           @map("payment_date")
  paymentMode           SalesPaymentMode   @map("payment_mode")
  receiptAmount         Decimal            @map("receipt_amount") @db.Decimal(12, 2)
  status                SalesPaymentStatus @default(RECEIVED) @map("status")
  bankReferenceNumber   String?            @map("bank_reference_number")
  clearingDate          DateTime?          @map("clearing_date")
  depositBankAccount    String?            @map("deposit_bank_account")

  // Relations
  allocations           PaymentAllocation[]

  // Audits and Soft Delete
  isDeleted             Boolean            @default(false) @map("is_deleted")
  deletedAt             DateTime?          @map("deleted_at")
  createdAt             DateTime           @default(now()) @map("created_at")
  updatedAt             DateTime           @updatedAt @map("updated_at")
  createdBy             String?            @map("created_by")

  @@unique([tenantId, paymentNumber])
  @@index([tenantId, paymentDate])
  @@map("customer_payments")
}

model PaymentAllocation {
  id                    String             @id @default(cuid()) @map("allocation_id")
  tenantId              String             @map("tenant_id")
  paymentId             String             @map("payment_id")
  payment               CustomerPayment    @relation(fields: [paymentId], references: [id])
  invoiceId             String             @map("invoice_id")
  invoice               SalesInvoice       @relation(fields: [invoiceId], references: [id])
  allocatedAmount       Decimal            @map("allocated_amount") @db.Decimal(12, 2)
  allocatedAt           DateTime           @default(now()) @map("allocated_at")

  // Audits and Soft Delete
  isDeleted             Boolean            @default(false) @map("is_deleted")
  deletedAt             DateTime?          @map("deleted_at")
  createdAt             DateTime           @default(now()) @map("created_at")

  @@unique([tenantId, paymentId, invoiceId])
  @@map("payment_allocations")
}
```

---

## 2. Model Integrity Summary
* **Process Lineage**: Tracks orders downstream to dispatches, invoices, returns, credit notes, and payments.
* **Statutory Compliance**: Custom columns capture Indian GST allocations (`cgstAmount`, `sgstAmount`, `igstAmount`) and support IRN and e-way bill records.
* **Audit & Traceability**: Models include `createdAt`, `updatedAt`, and user audit properties. Access and lifecycle states are managed via `isDeleted` soft-delete overrides.

---
*Prepared by the Sales Schema Engineering team – June 2026.*
