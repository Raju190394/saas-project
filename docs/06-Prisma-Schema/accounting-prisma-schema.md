# Accounting Prisma Schema Models

This document presents the production-ready Prisma schema models for the **Accounting** module, configured for a PostgreSQL database.

---

## 1. Accounting Prisma Schema Definition

```prisma
// ==========================================
// ACCOUNTING ENUMS
// ==========================================

enum FiscalYearStatus {
  OPEN
  CLOSED
}

enum AccountingPeriodStatus {
  OPEN
  CLOSED
}

enum AccountType {
  ASSET
  LIABILITY
  EQUITY
  REVENUE
  EXPENSE
}

enum AccountSubtype {
  CURRENT_ASSET
  FIXED_ASSET
  CURRENT_LIABILITY
  LONG_TERM_LIABILITY
  OWNER_EQUITY
  DIRECT_INCOME
  INDIRECT_INCOME
  DIRECT_EXPENSE
  INDIRECT_EXPENSE
}

enum JournalType {
  MANUAL
  AUTO_SALES_INVOICE
  AUTO_PURCHASE_INVOICE
  AUTO_PAYROLL
  AUTO_PAYMENT
  AUTO_RECEIPT
  AUTO_GRN
  DEPRECIATION
  ADJUSTMENT
}

enum JournalStatus {
  DRAFT
  POSTED
  REVERSED
}

enum VoucherType {
  SALES_INVOICE
  PURCHASE_INVOICE
  PAYMENT
  RECEIPT
  CREDIT_NOTE
  DEBIT_NOTE
  JOURNAL_ENTRY
  EXPENSE
  PAYROLL_DISBURSEMENT
  DEPRECIATION
}

enum VoucherStatus {
  DRAFT
  POSTED
  CANCELLED
  REVERSED
}

enum EntryType {
  DEBIT
  CREDIT
}

enum TaxType {
  CGST
  SGST
  IGST
  CESS
}

enum GSTSupplyType {
  B2B
  B2C
  EXPORT
  ZERO_RATED
  EXEMPT
}

enum PaymentMode {
  NEFT
  RTGS
  UPI
  CASH
  CHEQUE
}

enum PaymentStatus {
  DRAFT
  POSTED
  CLEARED
  CANCELLED
}

enum ReceiptMode {
  NEFT
  RTGS
  UPI
  CASH
  CHEQUE
}

enum ReceiptStatus {
  DRAFT
  POSTED
  DEPOSITED
  RECONCILED
  CANCELLED
}

enum ExpenseCategory {
  RENT
  UTILITIES
  PROFESSIONAL_FEES
  TRAVEL_AND_CONVEYANCE
  REPAIRS_AND_MAINTENANCE
  OFFICE_SUPPLIES
  AMC
  SUBSCRIPTION
  OTHER
}

enum ExpenseStatus {
  DRAFT
  APPROVED
  POSTED
  REJECTED
}

// ==========================================
// PERIODS & CALENDARS
// ==========================================

model FiscalYear {
  id            String             @id @default(cuid()) @map("fiscal_year_id")
  tenantId      String             @map("tenant_id")
  yearLabel     String             @map("year_label")             // e.g. "FY 2025-26"
  yearStartDate DateTime           @map("year_start_date")
  yearEndDate   DateTime           @map("year_end_date")
  status        FiscalYearStatus   @default(OPEN) @map("status")
  closedAt      DateTime?          @map("closed_at")
  closedBy      String?            @map("closed_by")

  // Relations
  periods       AccountingPeriod[]
  vouchers      Voucher[]
  journals      Journal[]

  // Audits and Soft Delete
  isDeleted     Boolean            @default(false) @map("is_deleted")
  deletedAt     DateTime?          @map("deleted_at")
  createdAt     DateTime           @default(now()) @map("created_at")
  updatedAt     DateTime           @updatedAt @map("updated_at")
  createdBy     String?            @map("created_by")

  @@unique([tenantId, yearLabel])
  @@index([tenantId, status])
  @@map("fiscal_years")
}

model AccountingPeriod {
  id           String                 @id @default(cuid()) @map("period_id")
  tenantId     String                 @map("tenant_id")
  fiscalYearId String                 @map("fiscal_year_id")
  fiscalYear   FiscalYear             @relation(fields: [fiscalYearId], references: [id])
  periodName   String                 @map("period_name")            // e.g. "April 2025"
  periodMonth  Int                    @map("period_month")           // 1-12
  periodYear   Int                    @map("period_year")
  periodStart  DateTime               @map("period_start")
  periodEnd    DateTime               @map("period_end")
  status       AccountingPeriodStatus @default(OPEN) @map("status")
  closedAt     DateTime?              @map("closed_at")
  closedBy     String?                @map("closed_by")

  // Relations
  vouchers     Voucher[]
  journals     Journal[]

  // Audits
  createdAt    DateTime               @default(now()) @map("created_at")
  updatedAt    DateTime               @updatedAt @map("updated_at")

  @@unique([tenantId, fiscalYearId, periodMonth, periodYear])
  @@map("accounting_periods")
}

// ==========================================
// CHART OF ACCOUNTS
// ==========================================

model Ledger {
  id               String         @id @default(cuid()) @map("ledger_id")
  tenantId         String         @map("tenant_id")
  ledgerCode       String         @map("ledger_code")
  ledgerName       String         @map("ledger_name")
  accountType      AccountType    @map("account_type")
  accountSubtype   AccountSubtype @map("account_subtype")
  isGroup          Boolean        @default(false) @map("is_group")
  isActive         Boolean        @default(true) @map("is_active")
  isSystemReserved Boolean        @default(false) @map("is_system_reserved")
  taxApplicable    Decimal?       @map("tax_applicable") @db.Decimal(5, 2)
  description      String?        @map("description")

  // Hierarchical relationship
  parentLedgerId   String?        @map("parent_ledger_id")
  parentLedger     Ledger?        @relation("LedgerHierarchy", fields: [parentLedgerId], references: [id])
  childLedgers     Ledger[]       @relation("LedgerHierarchy")

  // Relations
  voucherLines     VoucherLine[]
  expenses         Expense[]      @relation("ExpenseGLAccount")

  // Audits and Soft Delete
  isDeleted        Boolean        @default(false) @map("is_deleted")
  deletedAt        DateTime?      @map("deleted_at")
  createdAt        DateTime       @default(now()) @map("created_at")
  updatedAt        DateTime       @updatedAt @map("updated_at")
  createdBy        String?        @map("created_by")
  updatedBy        String?        @map("updated_by")

  @@unique([tenantId, ledgerCode])
  @@index([tenantId, accountType, isGroup])
  @@map("ledgers")
}

// ==========================================
// DOUBLE ENTRY TRANSACTION LEDGERS
// ==========================================

model Journal {
  id                 String        @id @default(cuid()) @map("journal_id")
  tenantId           String        @map("tenant_id")
  fiscalYearId       String        @map("fiscal_year_id")
  fiscalYear         FiscalYear    @relation(fields: [fiscalYearId], references: [id])
  periodId           String        @map("period_id")
  period             AccountingPeriod @relation(fields: [periodId], references: [id])
  journalNumber      String        @map("journal_number")
  journalDate        DateTime      @map("journal_date")
  journalType        JournalType   @map("journal_type")
  totalDebit         Decimal       @map("total_debit") @db.Decimal(14, 2)
  totalCredit        Decimal       @map("total_credit") @db.Decimal(14, 2)
  status             JournalStatus @default(DRAFT) @map("status")
  narration          String?       @map("narration")

  // Linkages
  sourceVoucherId    String?       @map("source_voucher_id")
  sourceVoucher      Voucher?      @relation("VoucherJournalLink", fields: [sourceVoucherId], references: [id])
  reversedByJournalId String?      @unique @map("reversed_by_journal_id")
  reversedByJournal  Journal?      @relation("JournalReversal", fields: [reversedByJournalId], references: [id])
  reversalOfJournal  Journal?      @relation("JournalReversal")

  // Relations
  voucherLines       VoucherLine[]

  // Audits (Immutable - No Soft Delete, Corrections via reversal only)
  createdAt          DateTime      @default(now()) @map("created_at")
  updatedAt          DateTime      @updatedAt @map("updated_at")
  createdBy          String?       @map("created_by")
  postedBy           String?       @map("posted_by")
  postedAt           DateTime?     @map("posted_at")

  @@unique([tenantId, journalNumber])
  @@index([tenantId, periodId, status])
  @@index([tenantId, journalDate(sort: Desc)])
  @@map("journals")
}

model Voucher {
  id             String           @id @default(cuid()) @map("voucher_id")
  tenantId       String           @map("tenant_id")
  fiscalYearId   String           @map("fiscal_year_id")
  fiscalYear     FiscalYear       @relation(fields: [fiscalYearId], references: [id])
  periodId       String           @map("period_id")
  period         AccountingPeriod @relation(fields: [periodId], references: [id])
  voucherNumber  String           @map("voucher_number")
  voucherDate    DateTime         @map("voucher_date")
  voucherType    VoucherType      @map("voucher_type")
  totalAmount    Decimal          @map("total_amount") @db.Decimal(14, 2)
  status         VoucherStatus    @default(DRAFT) @map("status")
  narration      String?          @map("narration")

  // Originating business context mapping
  sourceDocType  String?          @map("source_doc_type")        // e.g. "SALES_INVOICE", "PURCHASE_INVOICE", "PAYROLL"
  sourceDocId    String?          @map("source_doc_id")
  partyLedgerId  String?          @map("party_ledger_id")        // Links to Customer/Supplier GL ledger

  // Relations
  voucherLines   VoucherLine[]
  taxEntries     TaxEntry[]
  journals       Journal[]        @relation("VoucherJournalLink")
  payments       Payment[]
  receipts       Receipt[]
  expenses       Expense[]

  // Audits and Soft Delete (Vouchers support soft deletion/cancellation status)
  isDeleted      Boolean          @default(false) @map("is_deleted")
  deletedAt      DateTime?        @map("deleted_at")
  createdAt      DateTime         @default(now()) @map("created_at")
  updatedAt      DateTime         @updatedAt @map("updated_at")
  createdBy      String?          @map("created_by")
  postedBy       String?          @map("posted_by")
  postedAt       DateTime?        @map("posted_at")

  @@unique([tenantId, voucherNumber])
  @@index([tenantId, voucherType, periodId])
  @@index([tenantId, sourceDocType, sourceDocId])
  @@map("vouchers")
}

model VoucherLine {
  id             String     @id @default(cuid()) @map("line_id")
  tenantId       String     @map("tenant_id")
  voucherId      String?    @map("voucher_id")
  voucher        Voucher?   @relation(fields: [voucherId], references: [id])
  journalId      String?    @map("journal_id")
  journal        Journal?   @relation(fields: [journalId], references: [id])
  ledgerId       String     @map("ledger_id")
  ledger         Ledger     @relation(fields: [ledgerId], references: [id])
  entryType      EntryType  @map("entry_type")
  amount         Decimal    @map("amount") @db.Decimal(14, 2)
  costCenterCode String?    @map("cost_center_code")
  narration      String?    @map("narration")
  referenceNo    String?    @map("reference_no")

  // Immutable details
  createdAt      DateTime   @default(now()) @map("created_at")

  @@index([tenantId, voucherId])
  @@index([tenantId, journalId])
  @@index([tenantId, ledgerId])
  @@map("voucher_lines")
}

// ==========================================
// GST & TAX COMPLIANCE
// ==========================================

model TaxEntry {
  id                  String        @id @default(cuid()) @map("tax_entry_id")
  tenantId            String        @map("tenant_id")
  voucherId           String        @map("voucher_id")
  voucher             Voucher       @relation(fields: [voucherId], references: [id])
  taxType             TaxType       @map("tax_type")
  hsnSacCode          String        @map("hsn_sac_code")
  taxableAmount       Decimal       @map("taxable_amount") @db.Decimal(14, 2)
  taxRatePct          Decimal       @map("tax_rate_pct") @db.Decimal(5, 2)
  taxAmount           Decimal       @map("tax_amount") @db.Decimal(14, 2)
  supplyType          GSTSupplyType @map("supply_type")
  partyGstin          String?       @map("party_gstin")
  placeOfSupplyState  String?       @map("place_of_supply_state")
  cessRatePct         Decimal?      @map("cess_rate_pct") @db.Decimal(5, 2)
  cessAmount          Decimal?      @map("cess_amount") @db.Decimal(14, 2)

  // Immutable tax logging
  createdAt           DateTime      @default(now()) @map("created_at")

  @@index([tenantId, voucherId])
  @@index([tenantId, taxType])
  @@map("tax_entries")
}

// ==========================================
// CASH & BANK MANAGEMENT
// ==========================================

model Payment {
  id                 String        @id @default(cuid()) @map("payment_id")
  tenantId           String        @map("tenant_id")
  voucherId          String        @map("voucher_id")
  voucher            Voucher       @relation(fields: [voucherId], references: [id])
  paymentDate        DateTime      @map("payment_date")
  paymentMode        PaymentMode   @map("payment_mode")
  paymentAmount      Decimal       @map("payment_amount") @db.Decimal(14, 2)
  bankLedgerId       String        @map("bank_ledger_id")        // Refers to Cash or Bank ledger in Chart of Accounts
  partyType          String        @map("party_type")            // e.g. "SUPPLIER", "EMPLOYEE", "OTHER"
  partyId            String?       @map("party_id")
  status             PaymentStatus @default(DRAFT) @map("status")
  bankReferenceNumber String?      @map("bank_reference_number")
  chequeNumber       String?       @map("cheque_number")
  chequeDate         DateTime?     @map("cheque_date")
  clearingDate       DateTime?     @map("clearing_date")
  remarks            String?       @map("remarks")

  // Audits and Soft Delete
  isDeleted          Boolean       @default(false) @map("is_deleted")
  deletedAt          DateTime?     @map("deleted_at")
  createdAt          DateTime      @default(now()) @map("created_at")
  updatedAt          DateTime      @updatedAt @map("updated_at")
  createdBy          String?       @map("created_by")

  @@index([tenantId, paymentDate(sort: Desc)])
  @@index([tenantId, partyType, status])
  @@map("payments")
}

model Receipt {
  id                 String        @id @default(cuid()) @map("receipt_id")
  tenantId           String        @map("tenant_id")
  voucherId          String        @map("voucher_id")
  voucher            Voucher       @relation(fields: [voucherId], references: [id])
  receiptDate        DateTime      @map("receipt_date")
  receiptMode        ReceiptMode   @map("receipt_mode")
  receiptAmount      Decimal       @map("receipt_amount") @db.Decimal(14, 2)
  bankLedgerId       String        @map("bank_ledger_id")        // Refers to Cash or Bank ledger in Chart of Accounts
  partyType          String        @map("party_type")            // e.g. "CUSTOMER", "OTHER"
  partyId            String?       @map("party_id")
  status             ReceiptStatus @default(DRAFT) @map("status")
  bankReferenceNumber String?      @map("bank_reference_number")
  chequeNumber       String?       @map("cheque_number")
  chequeDate         DateTime?     @map("cheque_date")
  clearingDate       DateTime?     @map("clearing_date")
  tdsDeductedAmount  Decimal?      @map("tds_deducted_amount") @db.Decimal(12, 2)
  remarks            String?       @map("remarks")

  // Audits and Soft Delete
  isDeleted          Boolean       @default(false) @map("is_deleted")
  deletedAt          DateTime?     @map("deleted_at")
  createdAt          DateTime      @default(now()) @map("created_at")
  updatedAt          DateTime      @updatedAt @map("updated_at")
  createdBy          String?       @map("created_by")

  @@index([tenantId, receiptDate(sort: Desc)])
  @@index([tenantId, partyType, status])
  @@map("receipts")
}

// ==========================================
// DIRECT EXPENSES
// ==========================================

model Expense {
  id                 String          @id @default(cuid()) @map("expense_id")
  tenantId           String          @map("tenant_id")
  voucherId          String          @map("voucher_id")
  voucher            Voucher         @relation(fields: [voucherId], references: [id])
  expenseLedgerId    String          @map("expense_ledger_id")
  expenseLedger      Ledger          @relation("ExpenseGLAccount", fields: [expenseLedgerId], references: [id])
  expenseDate        DateTime        @map("expense_date")
  expenseCategory    ExpenseCategory @map("expense_category")
  expenseAmount      Decimal         @map("expense_amount") @db.Decimal(14, 2)
  isGstApplicable    Boolean         @default(false) @map("is_gst_applicable")
  status             ExpenseStatus   @default(DRAFT) @map("status")
  vendorName         String?         @map("vendor_name")
  vendorGstin        String?         @map("vendor_gstin")
  gstAmount          Decimal?        @map("gst_amount") @db.Decimal(14, 2)
  isRecurring        Boolean         @default(false) @map("is_recurring")
  recurringFrequency String?         @map("recurring_frequency")
  approvedBy         String?         @map("approved_by")
  remarks            String?         @map("remarks")
  paymentVoucherId   String?         @map("payment_voucher_id")

  // Audits and Soft Delete
  isDeleted          Boolean         @default(false) @map("is_deleted")
  deletedAt          DateTime?       @map("deleted_at")
  createdAt          DateTime        @default(now()) @map("created_at")
  updatedAt          DateTime        @updatedAt @map("updated_at")
  createdBy          String?         @map("created_by")

  @@index([tenantId, expenseDate(sort: Desc)])
  @@index([tenantId, expenseCategory, status])
  @@map("expenses")
}
```

---

## 2. Model Summary Table

| Model | Type | Soft Delete | Immutable | Key Unique Constraint |
|---|---|---|---|---|
| `FiscalYear` | Master | ✅ | ❌ | `(tenantId, yearLabel)` |
| `AccountingPeriod` | Master | ❌ | ❌ | `(tenantId, fiscalYearId, periodMonth, periodYear)` |
| `Ledger` | Master | ✅ | ❌ | `(tenantId, ledgerCode)` |
| `Journal` | Transaction | ❌ | ✅ | `(tenantId, journalNumber)` |
| `Voucher` | Transaction | ✅ | ❌ | `(tenantId, voucherNumber)` |
| `VoucherLine` | Detail | ❌ | ✅ | — |
| `TaxEntry` | Tax Log | ❌ | ✅ | — |
| `Payment` | Transaction | ✅ | ❌ | — |
| `Receipt` | Transaction | ✅ | ❌ | — |
| `Expense` | Transaction | ✅ | ❌ | — |

> [!IMPORTANT]
> `Journal`, `VoucherLine`, and `TaxEntry` are fully **immutable** tables representing core book entries. Soft delete or deletion of these lines is strictly prohibited. Cancellations and adjustments are handled via balanced reversing journals (`reversedByJournalId` self-reference links the original journal to the adjustment/reversing entry).

> [!NOTE]
> `Ledger` uses a self-referencing relationship `parentLedgerId` to define hierarchical ledger categories, enabling structured aggregations for dynamic Trial Balance and Balance Sheet reports. Only leaf nodes can receive direct bookings through `VoucherLine`.

---
*Prepared by the Accounting Schema Engineering team – June 2026.*
