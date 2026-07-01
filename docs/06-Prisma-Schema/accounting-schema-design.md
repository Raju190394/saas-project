# Accounting Database Schema Design

This document details the logical database design for the **Accounting** module of the multi-tenant SaaS ERP. It covers double-entry bookkeeping, general ledger management, GST compliance for Indian MSME companies, accounts payable, accounts receivable, direct expenses, and statutory tax reporting.

---

## 1. Accounting Bounded Context Schema Mappings

---

### 1.1 Fiscal Year

* **Purpose**: Defines the accounting period boundaries for financial reporting and closing cycles.
* **Responsibilities**: Controls the active accounting period, restricts backdated voucher entry, and enables period-wise financial reporting.
* **Relationships**:
  * One-to-Many with `AccountingPeriod` (monthly sub-periods within the year).
  * One-to-Many with `Voucher` (all vouchers belong to a fiscal year).
* **Ownership**: Master Data (tenant-level).
* **Business Rules**:
  * Only one Fiscal Year can be `OPEN` at a time per tenant.
  * Vouchers cannot be posted to a `CLOSED` fiscal year.
  * The `year_start_date` and `year_end_date` cannot overlap with any other fiscal year for the same tenant.
  * Closing a fiscal year requires generating the Trial Balance, Profit & Loss, and Balance Sheet reports and archiving them.
  * Indian Financial Year: April 1st to March 31st (standard default for new tenants).
* **Attributes**:
  * *Mandatory*: `fiscal_year_id` (PK), `tenant_id` (FK), `year_label` (e.g., "FY 2025-26"), `year_start_date`, `year_end_date`, `status` (Open, Closed).
  * *Optional*: `closed_at`, `closed_by`.
* **Audit Fields**: `created_at`, `updated_at`, `created_by`.
* **Multi-Tenant Strategy**: Isolated by `tenant_id`.
* **Index Recommendations**: Unique composite index on `(tenant_id, year_label)`. Index on `(tenant_id, status)`.

---

### 1.2 Accounting Period

* **Purpose**: Monthly sub-divisions of a Fiscal Year enabling month-wise trial balance and closing.
* **Responsibilities**: Controls which months are open for voucher posting within the active fiscal year.
* **Relationships**:
  * Many-to-One with `FiscalYear`.
  * One-to-Many with `Voucher` (vouchers posted in this period).
* **Ownership**: Part of `FiscalYear` aggregate.
* **Business Rules**:
  * Each month within a fiscal year has exactly one accounting period record.
  * A period cannot be re-opened once closed (requires senior authority override).
  * Vouchers can only be posted to `OPEN` periods.
* **Attributes**:
  * *Mandatory*: `period_id` (PK), `fiscal_year_id` (FK), `tenant_id` (FK), `period_name` (e.g., "April 2025"), `period_month`, `period_year`, `period_start`, `period_end`, `status` (Open, Closed).
  * *Optional*: `closed_at`, `closed_by`.
* **Audit Fields**: `created_at`, `updated_at`.
* **Multi-Tenant Strategy**: Isolated by `tenant_id`.
* **Index Recommendations**: Unique composite index on `(tenant_id, fiscal_year_id, period_month, period_year)`.

---

### 1.3 Ledger (Chart of Accounts)

* **Purpose**: Defines the Chart of Accounts — the complete hierarchical list of GL accounts used in double-entry bookkeeping.
* **Responsibilities**: Classifies every financial transaction into a structured account hierarchy (Assets, Liabilities, Equity, Revenue, Expenses).
* **Relationships**:
  * Many-to-One with `Ledger` (self-referencing `parent_ledger_id` for account group hierarchy).
  * One-to-Many with `VoucherLine` (debit/credit entries posted to this ledger).
* **Ownership**: Bounded Context Root (Ledger Aggregate / Chart of Accounts).
* **Business Rules**:
  * Ledger codes must be unique within the tenant.
  * Only **leaf-level** ledgers (those with no children) can receive direct voucher postings.
  * **Group ledgers** are used purely for hierarchical reporting aggregation.
  * System-reserved ledgers (e.g., `ACCOUNTS_RECEIVABLE`, `ACCOUNTS_PAYABLE`, `CASH`, `BANK`, `GST_INPUT`, `GST_OUTPUT`, `TDS_PAYABLE`) cannot be deleted.
  * Deleting a ledger is blocked if it has any posted voucher lines.
  * A ledger cannot change its `account_type` once voucher lines have been posted against it.
* **Attributes**:
  * *Mandatory*: `ledger_id` (PK), `tenant_id` (FK), `ledger_code`, `ledger_name`, `account_type` (Asset, Liability, Equity, Revenue, Expense), `account_subtype` (CurrentAsset, FixedAsset, CurrentLiability, LongTermLiability, OwnerEquity, DirectIncome, IndirectIncome, DirectExpense, IndirectExpense), `is_group`, `is_active`, `is_system_reserved`.
  * *Optional*: `parent_ledger_id` (FK — self), `tax_applicable`, `description`.
* **Audit Fields**: `created_at`, `updated_at`, `created_by`, `updated_by`.
* **Multi-Tenant Strategy**: Isolated by `tenant_id`.
* **Index Recommendations**: Unique composite index on `(tenant_id, ledger_code)`. Index on `(tenant_id, account_type, is_group)`.

---

### 1.4 Journal (Journal Entry)

* **Purpose**: Groups logically related double-entry debit and credit lines into one atomic accounting transaction.
* **Responsibilities**: Ensures every financial event is recorded with balanced debit and credit totals.
* **Relationships**:
  * Many-to-One with `FiscalYear`.
  * Many-to-One with `AccountingPeriod`.
  * One-to-Many with `VoucherLine` (debit/credit posting lines).
  * Many-to-One with `Voucher` (source document triggering this journal).
* **Ownership**: Bounded Context Root (Journal Aggregate).
* **Business Rules**:
  * **Double-Entry Constraint**: Total debits must always equal total credits for every posted journal. (`SUM(debit_amount) = SUM(credit_amount)`).
  * A journal cannot be posted to a closed accounting period.
  * Posted journals are immutable. Corrections require a reversal journal followed by a corrected entry.
  * Auto-journals are system-generated from Sales Invoice posting, GRN posting, Payroll disbursement, etc.
* **Attributes**:
  * *Mandatory*: `journal_id` (PK), `tenant_id` (FK), `fiscal_year_id` (FK), `period_id` (FK), `journal_number`, `journal_date`, `journal_type` (Manual, AutoSalesInvoice, AutoPurchaseInvoice, AutoPayroll, AutoPayment, AutoReceipt, AutoGRN, Depreciation, Adjustment), `total_debit`, `total_credit`, `status` (Draft, Posted, Reversed).
  * *Optional*: `narration`, `source_voucher_id`, `reversed_by_journal_id`.
* **Audit Fields**: `created_at`, `updated_at`, `created_by`, `posted_by`, `posted_at`.
* **Multi-Tenant Strategy**: Isolated by `tenant_id`.
* **Index Recommendations**: Unique composite index on `(tenant_id, journal_number)`. Index on `(tenant_id, period_id, status)` and `(tenant_id, journal_date DESC)`.

---

### 1.5 Voucher

* **Purpose**: Source business document that triggers an accounting journal entry (e.g., Sales Invoice, Purchase Invoice, Payment, Receipt, Credit Note, Debit Note, Expense Voucher).
* **Responsibilities**: Acts as the bridge between operational modules (Sales, Purchase, Payroll) and the accounting ledger.
* **Relationships**:
  * Many-to-One with `FiscalYear`.
  * Many-to-One with `AccountingPeriod`.
  * One-to-Many with `VoucherLine` (line-level debit/credit breakdown).
  * One-to-Many with `TaxEntry` (GST detail lines).
  * One-to-One with `Journal` (generated accounting journal).
* **Ownership**: Bounded Context Root (Voucher Aggregate).
* **Business Rules**:
  * Voucher numbers are auto-generated using tenant-specific `SequenceTracker` series (e.g., `SI/2025-26/00001`).
  * Vouchers cannot be modified after posting; corrections require reversal and re-entry.
  * Every voucher posting must result in a balanced journal entry.
  * Vouchers reference source document IDs (e.g., `sales_invoice_id`) for cross-module reconciliation.
* **Attributes**:
  * *Mandatory*: `voucher_id` (PK), `tenant_id` (FK), `fiscal_year_id` (FK), `period_id` (FK), `voucher_number`, `voucher_date`, `voucher_type` (SalesInvoice, PurchaseInvoice, Payment, Receipt, CreditNote, DebitNote, JournalEntry, Expense, PayrollDisbursement, Depreciation), `total_amount`, `status` (Draft, Posted, Cancelled, Reversed).
  * *Optional*: `narration`, `source_doc_type`, `source_doc_id`, `party_ledger_id` (FK — Customer/Supplier GL ledger).
* **Audit Fields**: `created_at`, `updated_at`, `created_by`, `posted_by`, `posted_at`.
* **Multi-Tenant Strategy**: Isolated by `tenant_id`.
* **Index Recommendations**: Unique composite index on `(tenant_id, voucher_number)`. Index on `(tenant_id, voucher_type, period_id)` and `(tenant_id, source_doc_type, source_doc_id)`.

---

### 1.6 Voucher Line

* **Purpose**: Individual debit or credit posting row within a Voucher or Journal.
* **Responsibilities**: Records the ledger account, debit/credit classification, and amount for each accounting line.
* **Relationships**:
  * Many-to-One with `Voucher`.
  * Many-to-One with `Ledger` (GL account being posted to).
* **Ownership**: Part of `Voucher` aggregate.
* **Business Rules**:
  * Each line must be either a debit or a credit — never both.
  * Amounts must be strictly positive.
  * Voucher lines are immutable after the parent voucher is posted.
* **Attributes**:
  * *Mandatory*: `line_id` (PK), `voucher_id` (FK), `ledger_id` (FK), `tenant_id` (FK), `entry_type` (Debit, Credit), `amount`.
  * *Optional*: `cost_center_code`, `narration`, `reference_no`.
* **Audit Fields**: `created_at`.
* **Multi-Tenant Strategy**: Isolated by `tenant_id`.
* **Index Recommendations**: Composite index on `(tenant_id, voucher_id)`. Index on `(tenant_id, ledger_id)`.

---

### 1.7 Tax Entry (GST Entry)

* **Purpose**: Records GST tax component details for every taxable voucher — CGST, SGST, IGST, and CESS breakdowns.
* **Responsibilities**: Enables GSTR-1, GSTR-2A, and GSTR-3B GST return data extraction.
* **Relationships**:
  * Many-to-One with `Voucher`.
* **Ownership**: Part of `Voucher` aggregate.
* **Business Rules**:
  * Intra-state transactions apply `CGST + SGST`; inter-state apply `IGST` only.
  * Zero-rated, exempt, and nil-rated supplies must be correctly classified for GSTR-1 reporting.
  * A valid GSTIN must be captured for B2B transactions to qualify for ITC (Input Tax Credit).
* **Attributes**:
  * *Mandatory*: `tax_entry_id` (PK), `voucher_id` (FK), `tenant_id` (FK), `tax_type` (CGST, SGST, IGST, CESS), `hsn_sac_code`, `taxable_amount`, `tax_rate_pct`, `tax_amount`, `supply_type` (B2B, B2C, Export, ZeroRated, Exempt).
  * *Optional*: `party_gstin`, `place_of_supply_state`, `cess_rate_pct`, `cess_amount`.
* **Audit Fields**: `created_at`.
* **Multi-Tenant Strategy**: Isolated by `tenant_id`.
* **Index Recommendations**: Composite index on `(tenant_id, voucher_id)`. Index on `(tenant_id, tax_type)`.

---

### 1.8 Payment (Vendor / Outgoing Payment)

* **Purpose**: Records money going out of the company bank accounts to settle supplier invoices or other liabilities.
* **Responsibilities**: Links disbursements to vouchers, tracks clearing status, and enables bank reconciliation.
* **Relationships**:
  * Many-to-One with `Voucher` (accounting entry).
  * Many-to-One with `Ledger` (bank or cash ledger used).
* **Ownership**: Bounded Context Root (Payment Aggregate).
* **Business Rules**:
  * Payment amount cannot exceed the outstanding payable balance of the linked party.
  * A payment voucher generates a debit to the `ACCOUNTS_PAYABLE` ledger and a credit to the `BANK` or `CASH` ledger.
  * Bank payments require a `bank_reference_number` upon clearing.
* **Attributes**:
  * *Mandatory*: `payment_id` (PK), `tenant_id` (FK), `voucher_id` (FK), `payment_date`, `payment_mode` (NEFT, RTGS, UPI, Cash, Cheque), `payment_amount`, `bank_ledger_id` (FK), `party_type` (Supplier, Employee, Other), `status` (Draft, Posted, Cleared, Cancelled).
  * *Optional*: `bank_reference_number`, `cheque_number`, `cheque_date`, `clearing_date`, `party_id`, `remarks`.
* **Audit Fields**: `created_at`, `updated_at`, `created_by`.
* **Multi-Tenant Strategy**: Isolated by `tenant_id`.
* **Index Recommendations**: Composite index on `(tenant_id, payment_date DESC)`. Index on `(tenant_id, party_type, status)`.

---

### 1.9 Receipt (Customer / Incoming Payment)

* **Purpose**: Records money received into the company bank or cash account from customers or other income sources.
* **Responsibilities**: Links inbound receipts to outstanding sales invoices for AR reconciliation.
* **Relationships**:
  * Many-to-One with `Voucher` (accounting entry).
  * Many-to-One with `Ledger` (bank or cash ledger receiving the money).
* **Ownership**: Bounded Context Root (Receipt Aggregate).
* **Business Rules**:
  * A receipt generates a debit to the `BANK` or `CASH` ledger and a credit to `ACCOUNTS_RECEIVABLE`.
  * Receipts in excess of outstanding invoices are posted to an `ADVANCE_FROM_CUSTOMER` ledger.
  * TDS deducted by customers must be recorded as a separate TDS receivable entry.
* **Attributes**:
  * *Mandatory*: `receipt_id` (PK), `tenant_id` (FK), `voucher_id` (FK), `receipt_date`, `receipt_mode` (NEFT, RTGS, UPI, Cash, Cheque), `receipt_amount`, `bank_ledger_id` (FK), `party_type` (Customer, Other), `status` (Draft, Posted, Deposited, Reconciled, Cancelled).
  * *Optional*: `bank_reference_number`, `cheque_number`, `cheque_date`, `clearing_date`, `party_id`, `tds_deducted_amount`, `remarks`.
* **Audit Fields**: `created_at`, `updated_at`, `created_by`.
* **Multi-Tenant Strategy**: Isolated by `tenant_id`.
* **Index Recommendations**: Composite index on `(tenant_id, receipt_date DESC)`. Index on `(tenant_id, party_type, status)`.

---

### 1.10 Expense

* **Purpose**: Records direct business operational expenditures not captured through the Purchase module (e.g., electricity bills, professional fees, office supplies, repairs).
* **Responsibilities**: Posts expenses to the correct GL ledger, captures GST input credit eligibility, and links to the accounts payable ledger.
* **Relationships**:
  * Many-to-One with `Voucher` (accounting posting).
  * Many-to-One with `Ledger` (expense GL head).
* **Ownership**: Bounded Context Root (Expense Aggregate).
* **Business Rules**:
  * Expenses require manager approval above a configurable threshold (tenant-defined).
  * Recurring expenses (rent, AMC, subscription) must be set up with a schedule and auto-generated monthly.
  * GST-eligible expenses must capture vendor GSTIN for ITC claim.
  * Expenses posted to a period generate a debit to the respective `EXPENSE` ledger and a credit to `ACCOUNTS_PAYABLE` or `CASH`/`BANK`.
* **Attributes**:
  * *Mandatory*: `expense_id` (PK), `tenant_id` (FK), `voucher_id` (FK), `expense_ledger_id` (FK), `expense_date`, `expense_category` (Rent, Utilities, ProfessionalFees, TravelAndConveyance, RepairsAndMaintenance, OfficeSupplies, AMC, Subscription, Other), `expense_amount`, `is_gst_applicable`, `status` (Draft, Approved, Posted, Rejected).
  * *Optional*: `vendor_name`, `vendor_gstin`, `gst_amount`, `is_recurring`, `recurring_frequency` (Monthly, Quarterly, Annually), `approved_by`, `remarks`, `payment_voucher_id`.
* **Audit Fields**: `created_at`, `updated_at`, `created_by`.
* **Multi-Tenant Strategy**: Isolated by `tenant_id`.
* **Index Recommendations**: Composite index on `(tenant_id, expense_date DESC)`. Index on `(tenant_id, expense_category, status)`.

---

## 2. Accounting Module Relationship Summary

```
FiscalYear ──► AccountingPeriod
      │               │
      └───────────────┴──► Voucher ──► VoucherLine ──► Ledger (Chart of Accounts)
                                │            (self-referencing hierarchy)
                                ├──► TaxEntry (CGST / SGST / IGST)
                                ├──► Journal ──► VoucherLine (mirrored)
                                │
                    ┌───────────┤
                    │           │
                 Payment     Receipt
                    │           │
                 Bank/Cash   Bank/Cash
                 Ledger      Ledger

Expense ──► Voucher ──► Expense Ledger + AP/Cash Ledger

Auto-Journal Triggers:
  ├── Sales Invoice Posted   → DR: Accounts Receivable | CR: Sales Revenue + GST Output
  ├── Purchase Invoice Posted → DR: Purchase + GST Input | CR: Accounts Payable
  ├── GRN Posted             → DR: Inventory / Raw Material | CR: Goods Received Not Invoiced
  ├── Customer Receipt       → DR: Bank / Cash | CR: Accounts Receivable
  ├── Vendor Payment         → DR: Accounts Payable | CR: Bank / Cash
  └── Payroll Disbursement   → DR: Salary Expense | CR: Bank / Salary Payable
```

---

## 3. GST Return Extraction Map

| GSTR Report | Source Entities | Key Fields |
|---|---|---|
| **GSTR-1** (Sales) | `Voucher` (SalesInvoice) + `TaxEntry` | party_gstin, hsn_sac_code, igst/cgst/sgst_amount, supply_type |
| **GSTR-2A** (Purchase) | `Voucher` (PurchaseInvoice) + `TaxEntry` | party_gstin, hsn_sac_code, tax_amount |
| **GSTR-3B** (Summary) | Aggregated `TaxEntry` by tax_type and period | taxable_amount, total_tax by type |

---

## 4. Chart of Accounts — Account Type Hierarchy

| Account Type | Account Sub-Type | Examples |
|---|---|---|
| Asset | CurrentAsset | Cash, Bank, Accounts Receivable, Inventory, Advance |
| Asset | FixedAsset | Machinery, Vehicles, Buildings |
| Liability | CurrentLiability | Accounts Payable, GST Payable, TDS Payable, Salary Payable |
| Liability | LongTermLiability | Bank Loans, Term Loans |
| Equity | OwnerEquity | Share Capital, Retained Earnings |
| Revenue | DirectIncome | Sales Revenue, Export Sales |
| Revenue | IndirectIncome | Interest Received, Misc Income |
| Expense | DirectExpense | Raw Material, Direct Labour, Manufacturing Overhead |
| Expense | IndirectExpense | Rent, Salaries (Admin), Depreciation, Professional Fees |

---

## 5. Key Business Rules Summary

| Entity | Critical Rule |
|---|---|
| `FiscalYear` | One OPEN year per tenant. No overlapping date ranges. |
| `AccountingPeriod` | One per month per fiscal year. Closed periods cannot receive new vouchers. |
| `Ledger` | Only leaf ledgers receive postings. System-reserved ledgers cannot be deleted. |
| `Journal` | Total debits must equal total credits. Posted journals are immutable. |
| `Voucher` | Auto-numbered per series. Immutable after posting. Triggers balanced journal. |
| `VoucherLine` | Each line is debit or credit only. Positive amounts only. |
| `TaxEntry` | Intra-state = CGST+SGST. Inter-state = IGST. GSTIN required for B2B ITC. |
| `Payment` | Cannot exceed outstanding payable. Generates AP debit + Bank credit. |
| `Receipt` | Excess posted as advance. TDS deducted by customer recorded separately. |
| `Expense` | Approval required above threshold. Recurring expenses auto-generated. |

---

*Prepared by the Accounting ERP Solution Architecture team – June 2026.*
