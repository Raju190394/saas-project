# Purchase Prisma Schema Models

This document presents the production-ready Prisma schema models for the **Purchase** module, configured for a PostgreSQL database.

---

## 1. Purchase Prisma Schema Definition

```prisma
// ==========================================
// PURCHASE ENUMS
// ==========================================

enum SupplierStatus {
  ACTIVE
  SUSPENDED
  BLOCKED
}

enum MSMECategory {
  MICRO
  SMALL
  MEDIUM
  NONE
}

enum RequestStatus {
  DRAFT
  SUBMITTED
  APPROVED
  RFQ_CREATED
  PO_CREATED
  REJECTED
}

enum RFQStatus {
  DRAFT
  ACTIVE
  CLOSED
  EVALUATED
  CANCELLED
}

enum POStatus {
  DRAFT
  SUBMITTED
  APPROVED
  COMPLETED
  CANCELLED
}

enum GRNStatus {
  DRAFT
  UNDER_INSPECTION
  ACCEPTED
  REJECTED
}

enum PurchaseReturnStatus {
  DRAFT
  APPROVED
  CANCELLED
}

enum DisbursementStatus {
  DRAFT
  AUTHORIZED
  RELEASED
  CLEARED
}

// ==========================================
// PURCHASE MODELS
// ==========================================

model Supplier {
  id                    String             @id @default(cuid()) @map("supplier_id")
  tenantId              String             @map("tenant_id")
  supplierCode          String             @map("supplier_code")
  supplierName          String             @map("supplier_name")
  pan                   String             @map("pan")
  gstin                 String?            @map("gstin")
  msmeCategory          MSMECategory       @default(NONE) @map("msme_category")
  msmeRegistrationNo    String?            @map("msme_registration_no")
  paymentTermsDays      Int                @default(30) @map("payment_terms_days")
  billingAddress        String             @map("billing_address")
  shippingAddress       String?            @map("shipping_address")
  status                SupplierStatus     @default(ACTIVE) @map("status")
  
  // Relations
  contacts              SupplierContact[]
  purchaseOrders        PurchaseOrder[]
  goodsReceipts         GoodsReceipt[]
  returns               PurchaseReturn[]
  payments              VendorPayment[]
  rfqSuppliers          RFQSupplier[]

  // Audits and Soft Delete
  isDeleted             Boolean            @default(false) @map("is_deleted")
  deletedAt             DateTime?          @map("deleted_at")
  createdAt             DateTime           @default(now()) @map("created_at")
  updatedAt             DateTime           @updatedAt @map("updated_at")
  createdBy             String?            @map("created_by")
  updatedBy             String?            @map("updated_by")

  @@unique([tenantId, supplierCode])
  @@index([tenantId, status])
  @@index([tenantId, pan])
  @@map("suppliers")
}

model SupplierContact {
  id                String             @id @default(cuid()) @map("contact_id")
  supplierId        String             @map("supplier_id")
  supplier          Supplier           @relation(fields: [supplierId], references: [id])
  tenantId          String             @map("tenant_id")
  fullName          String             @map("full_name")
  email             String             @map("email")
  phone             String             @map("phone")
  designation       String?            @map("designation")
  isPrimary         Boolean            @default(false) @map("is_primary")

  // Audits and Soft Delete
  isDeleted         Boolean            @default(false) @map("is_deleted")
  deletedAt         DateTime?          @map("deleted_at")
  createdAt         DateTime           @default(now()) @map("created_at")
  updatedAt         DateTime           @updatedAt @map("updated_at")

  @@index([tenantId, supplierId, isPrimary])
  @@map("supplier_contacts")
}

model PurchaseRequest {
  id                  String             @id @default(cuid()) @map("purchase_request_id")
  tenantId            String             @map("tenant_id")
  requestNumber       String             @map("request_number")
  requestDate         DateTime           @map("request_date")
  requesterEmployeeId String             @map("requester_employee_id") // Links to HRMS Employee
  departmentId        String             @map("department_id") // Links to HRMS Department
  targetDeliveryDate  DateTime           @map("target_delivery_date")
  status              RequestStatus      @default(DRAFT) @map("status")
  justificationNotes  String?            @map("justification_notes")

  // Relations
  requestLines        PurchaseRequestLine[]
  rfqs                RFQ[]

  // Audits and Soft Delete
  isDeleted           Boolean            @default(false) @map("is_deleted")
  deletedAt           DateTime?          @map("deleted_at")
  createdAt           DateTime           @default(now()) @map("created_at")
  updatedAt           DateTime           @updatedAt @map("updated_at")
  createdBy           String?            @map("created_by")
  approvedBy          String?            @map("approved_by")

  @@unique([tenantId, requestNumber])
  @@index([tenantId, status])
  @@map("purchase_requests")
}

model PurchaseRequestLine {
  id                String             @id @default(cuid()) @map("request_line_id")
  tenantId          String             @map("tenant_id")
  purchaseRequestId String             @map("purchase_request_id")
  purchaseRequest   PurchaseRequest    @relation(fields: [purchaseRequestId], references: [id])
  productId         String             @map("product_id") // Links to Product Master
  requiredQty       Decimal            @map("required_qty") @db.Decimal(12, 4)
  estimatedUnitCost Decimal?           @map("estimated_unit_cost") @db.Decimal(12, 2)
  notes             String?            @map("notes")

  // Audits and Soft Delete
  isDeleted         Boolean            @default(false) @map("is_deleted")
  deletedAt         DateTime?          @map("deleted_at")
  createdAt         DateTime           @default(now()) @map("created_at")

  @@index([tenantId, purchaseRequestId])
  @@map("purchase_request_lines")
}

model RFQ {
  id                  String             @id @default(cuid()) @map("rfq_id")
  tenantId            String             @map("tenant_id")
  rfqNumber           String             @map("rfq_number")
  issueDate           DateTime           @map("issue_date")
  closingDate         DateTime           @map("closing_date")
  status              RFQStatus          @default(DRAFT) @map("status")
  specialInstructions String?            @map("special_instructions")
  
  // Relations
  purchaseRequestId   String?            @map("purchase_request_id")
  purchaseRequest     PurchaseRequest?   @relation(fields: [purchaseRequestId], references: [id])
  rfqLines            RFQLine[]
  rfqSuppliers        RFQSupplier[]
  purchaseOrders      PurchaseOrder[]

  // Audits and Soft Delete
  isDeleted           Boolean            @default(false) @map("is_deleted")
  deletedAt           DateTime?          @map("deleted_at")
  createdAt           DateTime           @default(now()) @map("created_at")
  updatedAt           DateTime           @updatedAt @map("updated_at")
  createdBy           String?            @map("created_by")

  @@unique([tenantId, rfqNumber])
  @@index([tenantId, status])
  @@map("rfqs")
}

model RFQLine {
  id                String             @id @default(cuid()) @map("rfq_line_id")
  tenantId          String             @map("tenant_id")
  rfqId             String             @map("rfq_id")
  rfq               RFQ                @relation(fields: [rfqId], references: [id])
  productId         String             @map("product_id") // Links to Product
  requiredQty       Decimal            @map("required_qty") @db.Decimal(12, 4)

  // Audits and Soft Delete
  isDeleted         Boolean            @default(false) @map("is_deleted")
  deletedAt         DateTime?          @map("deleted_at")
  createdAt         DateTime           @default(now()) @map("created_at")

  @@index([tenantId, rfqId])
  @@map("rfq_lines")
}

model RFQSupplier {
  id             String             @id @default(cuid()) @map("rfq_supplier_id")
  tenantId       String             @map("tenant_id")
  rfqId          String             @map("rfq_id")
  rfq            RFQ                @relation(fields: [rfqId], references: [id])
  supplierId     String             @map("supplier_id")
  supplier       Supplier           @relation(fields: [supplierId], references: [id])
  isQuoted       Boolean            @default(false) @map("is_quoted")
  quoteReference String?            @map("quote_reference")
  totalBidAmount Decimal?           @map("total_bid_amount") @db.Decimal(12, 2)

  // Audits and Soft Delete
  isDeleted      Boolean            @default(false) @map("is_deleted")
  deletedAt      DateTime?          @map("deleted_at")
  createdAt      DateTime           @default(now()) @map("created_at")
  updatedAt      DateTime           @updatedAt @map("updated_at")

  @@unique([tenantId, rfqId, supplierId])
  @@map("rfq_suppliers")
}

model PurchaseOrder {
  id                  String             @id @default(cuid()) @map("purchase_order_id")
  tenantId            String             @map("tenant_id")
  supplierId          String             @map("supplier_id")
  supplier            Supplier           @relation(fields: [supplierId], references: [id])
  poNumber            String             @map("po_number")
  poDate              DateTime           @map("po_date")
  expectedArrivalDate DateTime           @map("expected_arrival_date")
  netTotalCost        Decimal            @map("net_total_cost") @db.Decimal(12, 2)
  taxTotalCost        Decimal            @map("tax_total_cost") @db.Decimal(12, 2)
  grossTotalCost      Decimal            @map("gross_total_cost") @db.Decimal(12, 2)
  status              POStatus           @default(DRAFT) @map("status")
  paymentTermsDays    Int                @default(30) @map("payment_terms_days")
  
  // Relations
  rfqId               String?            @map("rfq_id")
  rfq                 RFQ?               @relation(fields: [rfqId], references: [id])
  revisedFromPoId     String?            @map("revised_from_po_id")
  poLines             PurchaseOrderLine[]
  goodsReceipts       GoodsReceipt[]
  returns             PurchaseReturn[]

  // Audits and Soft Delete
  isDeleted           Boolean            @default(false) @map("is_deleted")
  deletedAt           DateTime?          @map("deleted_at")
  createdAt           DateTime           @default(now()) @map("created_at")
  updatedAt           DateTime           @updatedAt @map("updated_at")
  createdBy           String?            @map("created_by")
  approvedBy          String?            @map("approved_by")

  @@unique([tenantId, poNumber])
  @@index([tenantId, status])
  @@map("purchase_orders")
}

model PurchaseOrderLine {
  id                String             @id @default(cuid()) @map("po_line_id")
  tenantId          String             @map("tenant_id")
  purchaseOrderId   String             @map("purchase_order_id")
  purchaseOrder     PurchaseOrder      @relation(fields: [purchaseOrderId], references: [id])
  productId         String             @map("product_id") // Links to Product
  orderQty          Decimal            @map("order_qty") @db.Decimal(12, 4)
  receivedQty       Decimal            @default(0.0000) @map("received_qty") @db.Decimal(12, 4)
  unitCostRate      Decimal            @map("unit_cost_rate") @db.Decimal(12, 4)
  hsnCode           String             @map("hsn_code")
  gstTaxPct         Decimal            @map("gst_tax_pct") @db.Decimal(5, 2)
  lineNetAmount     Decimal            @map("line_net_amount") @db.Decimal(12, 2)
  lineTaxAmount     Decimal            @map("line_tax_amount") @db.Decimal(12, 2)
  lineGrossAmount   Decimal            @map("line_gross_amount") @db.Decimal(12, 2)

  // Relations
  grnLines          GoodsReceiptLine[]
  returnLines       PurchaseReturnLine[]

  // Audits and Soft Delete
  isDeleted         Boolean            @default(false) @map("is_deleted")
  deletedAt         DateTime?          @map("deleted_at")
  createdAt         DateTime           @default(now()) @map("created_at")
  updatedAt         DateTime           @updatedAt @map("updated_at")

  @@index([tenantId, purchaseOrderId])
  @@map("purchase_order_lines")
}

model GoodsReceipt {
  id                  String             @id @default(cuid()) @map("grn_id")
  tenantId            String             @map("tenant_id")
  supplierId          String             @map("supplier_id")
  supplier            Supplier           @relation(fields: [supplierId], references: [id])
  purchaseOrderId     String             @map("purchase_order_id")
  purchaseOrder       PurchaseOrder      @relation(fields: [purchaseOrderId], references: [id])
  grnNumber           String             @map("grn_number")
  gateEntryTime       DateTime           @map("gate_entry_time")
  deliveryNoteNo      String             @map("delivery_note_no")
  challanDate         DateTime?          @map("challan_date")
  grossReceiptWeight  Decimal?           @map("gross_receipt_weight") @db.Decimal(10, 4)
  carrierName         String?            @map("carrier_name")
  status              GRNStatus          @default(DRAFT) @map("status")

  // Relations
  grnLines            GoodsReceiptLine[]
  returns             PurchaseReturn[]

  // Audits and Soft Delete
  isDeleted           Boolean            @default(false) @map("is_deleted")
  deletedAt           DateTime?          @map("deleted_at")
  createdAt           DateTime           @default(now()) @map("created_at")
  updatedAt           DateTime           @updatedAt @map("updated_at")
  createdBy           String?            @map("created_by")

  @@unique([tenantId, grnNumber])
  @@index([tenantId, gateEntryTime])
  @@map("goods_receipts")
}

model GoodsReceiptLine {
  id                String             @id @default(cuid()) @map("grn_line_id")
  tenantId          String             @map("tenant_id")
  grnId             String             @map("grn_id")
  goodsReceipt      GoodsReceipt       @relation(fields: [grnId], references: [id])
  poLineId          String             @map("po_line_id")
  purchaseOrderLine PurchaseOrderLine  @relation(fields: [poLineId], references: [id])
  receivedQty       Decimal            @map("received_qty") @db.Decimal(12, 4)
  acceptedQty       Decimal            @default(0.0000) @map("accepted_qty") @db.Decimal(12, 4)
  rejectedQty       Decimal            @default(0.0000) @map("rejected_qty") @db.Decimal(12, 4)
  batchNumber       String?            @map("batch_number") // Assigned lot code

  // Audits and Soft Delete
  isDeleted         Boolean            @default(false) @map("is_deleted")
  deletedAt         DateTime?          @map("deleted_at")
  createdAt         DateTime           @default(now()) @map("created_at")

  @@index([tenantId, grnId])
  @@map("goods_receipt_lines")
}

model PurchaseReturn {
  id                  String               @id @default(cuid()) @map("purchase_return_id")
  tenantId            String               @map("tenant_id")
  supplierId          String               @map("supplier_id")
  supplier            Supplier             @relation(fields: [supplierId], references: [id])
  purchaseOrderId     String               @map("purchase_order_id")
  purchaseOrder       PurchaseOrder        @relation(fields: [purchaseOrderId], references: [id])
  grnId               String               @map("grn_id")
  goodsReceipt        GoodsReceipt         @relation(fields: [grnId], references: [id])
  debitNoteNumber     String               @map("debit_note_number")
  returnDate          DateTime             @map("return_date")
  returnReasonCode    String               @map("return_reason_code")
  totalDebitAmount    Decimal              @map("total_debit_amount") @db.Decimal(12, 2)
  status              PurchaseReturnStatus @default(DRAFT) @map("status")
  shippingCarrier     String?              @map("shipping_carrier")
  trackingRef         String?              @map("tracking_ref")

  // Relations
  returnLines         PurchaseReturnLine[]

  // Audits and Soft Delete
  isDeleted           Boolean              @default(false) @map("is_deleted")
  deletedAt           DateTime?            @map("deleted_at")
  createdAt           DateTime             @default(now()) @map("created_at")
  updatedAt           DateTime             @updatedAt @map("updated_at")
  createdBy           String?              @map("created_by")
  approvedBy          String?              @map("approved_by")

  @@unique([tenantId, debitNoteNumber])
  @@index([tenantId, status])
  @@map("purchase_returns")
}

model PurchaseReturnLine {
  id                String             @id @default(cuid()) @map("return_line_id")
  tenantId          String             @map("tenant_id")
  purchaseReturnId  String             @map("purchase_return_id")
  purchaseReturn    PurchaseReturn     @relation(fields: [purchaseReturnId], references: [id])
  poLineId          String             @map("po_line_id")
  purchaseOrderLine PurchaseOrderLine  @relation(fields: [poLineId], references: [id])
  returnedQty       Decimal            @map("returned_qty") @db.Decimal(12, 4)
  debitUnitPrice    Decimal            @map("debit_unit_price") @db.Decimal(12, 4)
  debitTaxAmount    Decimal            @map("debit_tax_amount") @db.Decimal(12, 2)
  debitLineTotal    Decimal            @map("debit_line_total") @db.Decimal(12, 2)

  // Audits and Soft Delete
  isDeleted         Boolean            @default(false) @map("is_deleted")
  deletedAt         DateTime?          @map("deleted_at")
  createdAt         DateTime           @default(now()) @map("created_at")

  @@index([tenantId, purchaseReturnId])
  @@map("purchase_return_lines")
}

model VendorPayment {
  id                    String             @id @default(cuid()) @map("payment_id")
  tenantId              String             @map("tenant_id")
  supplierId            String             @map("supplier_id")
  supplier            Supplier           @relation(fields: [supplierId], references: [id])
  paymentVoucherNumber  String             @map("payment_voucher_number")
  disbursementDate      DateTime           @map("disbursement_date")
  paidAmount            Decimal            @map("paid_amount") @db.Decimal(12, 2)
  paymentMode           String             @map("payment_mode") // NEFT, RTGS, UPI, CASH, CHEQUE
  status                DisbursementStatus @default(DRAFT) @map("status")
  bankReferenceNumber   String?            @map("bank_reference_number")
  clearingDate          DateTime?          @map("clearing_date")
  payingBankAccountNo   String?            @map("paying_bank_account_no")
  interestPaidForDelay  Decimal            @default(0.00) @map("interest_paid_for_delay") @db.Decimal(12, 2)

  // Audits and Soft Delete
  isDeleted             Boolean            @default(false) @map("is_deleted")
  deletedAt             DateTime?          @map("deleted_at")
  createdAt             DateTime           @default(now()) @map("created_at")
  updatedAt             DateTime           @updatedAt @map("updated_at")
  createdBy             String?            @map("created_by")
  authorizedBy          String?            @map("authorized_by")

  @@unique([tenantId, paymentVoucherNumber])
  @@index([tenantId, disbursementDate])
  @@map("vendor_payments")
}
```

---

## 2. Model Integrity Summary
* **Vendor Operations Lineage**: Maps requests to RFQs, POs, receipt records (GRN), returns (Debit Notes), and final payments.
* **MSME Regulatory Integration**: Custom properties support tracing supplier scales and auditing interest settlements under delay rules.
* **Audit & Compliance Governance**: Comprehensive tracking utilizing `createdAt`/`updatedAt` and custom `createdBy`/`authorizedBy` user stamps.

---
*Prepared by the Purchase Schema Engineering team – June 2026.*
