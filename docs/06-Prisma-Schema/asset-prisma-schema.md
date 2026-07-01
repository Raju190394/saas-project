# Fixed Assets Prisma Schema Models

This document presents the production-ready Prisma schema models for the **Fixed Assets** module, configured for a PostgreSQL database.

---

## 1. Fixed Assets Prisma Schema Definition

```prisma
// ==========================================
// FIXED ASSETS ENUMS
// ==========================================

enum DeprMethodCo {
  SLM
  WDV
}

enum AssetStatus {
  DRAFT
  COMMISSIONED
  ACTIVE
  UNDER_MAINTENANCE
  DEPRECIATED
  DISPOSED
  WRITTEN_OFF
}

enum DeprStatus {
  SCHEDULED
  POSTED
  REVERSED
}

enum ServiceType {
  PREVENTIVE
  CALIBRATION
  BREAKDOWN
  INSPECTION
}

enum MaintenanceScheduleStatus {
  ACTIVE
  INACTIVE
  SUSPENDED
}

enum DisposalType {
  SALE
  SCRAP
  THEFT
  WRITE_OFF
}

enum DisposalStatus {
  DRAFT
  POSTED
  CANCELLED
}

enum InsuranceStatus {
  ACTIVE
  EXPIRED
  CANCELLED
}

// ==========================================
// ASSET CATEGORY MASTER
// ==========================================

model AssetCategory {
  id                    String        @id @default(cuid()) @map("category_id")
  tenantId              String        @map("tenant_id")
  categoryCode          String        @map("category_code")
  categoryName          String        @map("category_name")
  depreciationMethodCo  DeprMethodCo  @default(SLM) @map("depreciation_method_co") // Companies Act method
  usefulLifeMonthsCo    Int           @map("useful_life_months_co")                 // Companies Act useful life
  depreciationRateItPct Decimal       @map("depreciation_rate_it_pct") @db.Decimal(5, 2) // Income Tax Act Block rate (WDV)
  residualValuePctCo    Decimal       @default(5.00) @map("residual_value_pct_co") @db.Decimal(5, 2)  // Companies Act residual limit (usually 5%)
  isActive              Boolean       @default(true) @map("is_active")
  description           String?       @map("description")

  // Relations
  assets                Asset[]

  // Audits and Soft Delete
  isDeleted             Boolean       @default(false) @map("is_deleted")
  deletedAt             DateTime?     @map("deleted_at")
  createdAt             DateTime      @default(now()) @map("created_at")
  updatedAt             DateTime      @updatedAt @map("updated_at")
  createdBy             String?       @map("created_by")
  updatedBy             String?       @map("updated_by")

  @@unique([tenantId, categoryCode])
  @@index([tenantId, isActive])
  @@map("asset_categories")
}

// ==========================================
// ASSET MASTER
// ==========================================

model Asset {
  id                    String        @id @default(cuid()) @map("asset_id")
  tenantId              String        @map("tenant_id")
  categoryId            String        @map("category_id")
  category              AssetCategory @relation(fields: [categoryId], references: [id])
  branchId              String        @map("branch_id")             // Links to company Branch (Core module)
  departmentId          String?       @map("department_id")         // Links to Department (HRMS module)
  custodianEmployeeId   String?       @map("custodian_employee_id") // Links to Employee (HRMS module)
  assetCode             String        @map("asset_code")
  assetName             String        @map("asset_name")
  purchaseDate          DateTime      @map("purchase_date")
  commissioningDate     DateTime      @map("commissioning_date")

  // Financial / Cost tracking
  purchaseCost          Decimal       @map("purchase_cost") @db.Decimal(14, 2)
  installationCost      Decimal       @default(0.00) @map("installation_cost") @db.Decimal(14, 2)
  totalAcquisitionCost  Decimal       @map("total_acquisition_cost") @db.Decimal(14, 2)
  residualValue         Decimal       @map("residual_value") @db.Decimal(14, 2)
  currentBookValueCo    Decimal       @map("current_book_value_co") @db.Decimal(14, 2) // Current value (Companies Act)
  currentBookValueIt    Decimal       @map("current_book_value_it") @db.Decimal(14, 2) // Current value (Income Tax Act)
  status                AssetStatus   @default(DRAFT) @map("status")

  // Hardware/Registry Specifications
  serialNumber          String?       @map("serial_number")
  modelNo               String?       @map("model_no")
  manufacturer          String?       @map("manufacturer")
  warrantyExpiryDate    DateTime?     @map("warranty_expiry_date")

  // Relations
  depreciations         Depreciation[]
  maintenanceSchedules  MaintenanceSchedule[]
  insurances            Insurance[]
  disposal              Disposal?

  // Audits and Soft Delete
  isDeleted             Boolean       @default(false) @map("is_deleted")
  deletedAt             DateTime?     @map("deleted_at")
  createdAt             DateTime      @default(now()) @map("created_at")
  updatedAt             DateTime      @updatedAt @map("updated_at")
  createdBy             String?       @map("created_by")
  updatedBy             String?       @map("updated_by")

  @@unique([tenantId, assetCode])
  @@index([tenantId, categoryId, status])
  @@index([tenantId, branchId])
  @@map("assets")
}

// ==========================================
// DEPRECIATION LEDGER (IMMUTABLE)
// ==========================================

model Depreciation {
  id                  String     @id @default(cuid()) @map("depreciation_id")
  tenantId            String     @map("tenant_id")
  assetId             String     @map("asset_id")
  asset               Asset      @relation(fields: [assetId], references: [id])
  periodStartDate     DateTime   @map("period_start_date")
  periodEndDate       DateTime   @map("period_end_date")
  depreciationAmountCo Decimal    @map("depreciation_amount_co") @db.Decimal(14, 2) // Companies Act depreciation
  depreciationAmountIt Decimal    @map("depreciation_amount_it") @db.Decimal(14, 2) // Income Tax Act depreciation (block)
  bookValueBeforeCo   Decimal    @map("book_value_before_co") @db.Decimal(14, 2)
  bookValueAfterCo    Decimal    @map("book_value_after_co") @db.Decimal(14, 2)
  status              DeprStatus @default(SCHEDULED) @map("status")
  voucherId           String?    @map("voucher_id")          // Links to Accounting Voucher (optional)

  // Immutable records — no soft delete, corrections via reversal
  createdAt           DateTime   @default(now()) @map("created_at")
  createdBy           String?    @map("created_by")
  postedAt            DateTime?  @map("posted_at")
  postedBy            String?    @map("posted_by")

  @@index([tenantId, assetId, periodEndDate(sort: Desc)])
  @@index([tenantId, status])
  @@map("depreciations")
}

// ==========================================
// ASSET MAINTENANCE SCHEDULES
// ==========================================

model MaintenanceSchedule {
  id                  String                    @id @default(cuid()) @map("schedule_id")
  tenantId            String                    @map("tenant_id")
  assetId             String                    @map("asset_id")
  asset               Asset                     @relation(fields: [assetId], references: [id])
  scheduleName        String                    @map("schedule_name")
  frequencyDays       Int                       @map("frequency_days")
  serviceType         ServiceType               @map("service_type")
  status              MaintenanceScheduleStatus @default(ACTIVE) @map("status")
  lastServiceDate     DateTime?                 @map("last_service_date")
  nextServiceDate     DateTime?                 @map("next_service_date")

  // Custodian/Contractor references
  assignedVendorId    String?                   @map("assigned_vendor_id")   // Links to Supplier (Purchase module)
  assignedEmployeeId  String?                   @map("assigned_employee_id") // Links to Employee (HRMS module)
  checklistDetails    String?                   @map("checklist_details")    // JSON or Text instructions
  remarks             String?                   @map("remarks")

  // Audits and Soft Delete
  isDeleted           Boolean                   @default(false) @map("is_deleted")
  deletedAt           DateTime?                 @map("deleted_at")
  createdAt           DateTime                  @default(now()) @map("created_at")
  updatedAt           DateTime                  @updatedAt @map("updated_at")
  createdBy           String?                   @map("created_by")

  @@index([tenantId, assetId, nextServiceDate])
  @@map("maintenance_schedules")
}

// ==========================================
// ASSET DISPOSAL REGISTRY
// ==========================================

model Disposal {
  id                        String         @id @default(cuid()) @map("disposal_id")
  tenantId                  String         @map("tenant_id")
  assetId                   String         @unique @map("asset_id") // 1:1 relation
  asset                     Asset          @relation(fields: [assetId], references: [id])
  disposalDate              DateTime       @map("disposal_date")
  disposalType              DisposalType   @map("disposal_type")
  disposalValue             Decimal        @map("disposal_value") @db.Decimal(14, 2)         // Selling/Scrap Price
  transactionCost           Decimal        @default(0.00) @map("transaction_cost") @db.Decimal(14, 2) // Freight/Expenses incurred
  accumulatedDepreciationCo Decimal        @map("accumulated_depreciation_co") @db.Decimal(14, 2)
  gainOrLossCo              Decimal        @map("gain_or_loss_co") @db.Decimal(14, 2)        // Balancing write-off profit/loss
  status                    DisposalStatus @default(DRAFT) @map("status")

  // Purchaser Details
  buyerName                 String?        @map("buyer_name")
  buyerGstin                String?        @map("buyer_gstin")

  // Voucher mappings
  voucherId                 String?        @map("voucher_id")             // Links to Accounting Voucher (optional)
  remarks                   String?        @map("remarks")

  // Immutable financial retirement audit trail
  createdAt                 DateTime       @default(now()) @map("created_at")
  updatedAt                 DateTime       @updatedAt @map("updated_at")
  createdBy                 String?        @map("created_by")
  postedAt                  DateTime?      @map("posted_at")
  postedBy                  String?        @map("posted_by")

  @@unique([tenantId, assetId])
  @@map("disposals")
}

// ==========================================
// ASSET INSURANCE POLICIES
// ==========================================

model Insurance {
  id                String          @id @default(cuid()) @map("insurance_id")
  tenantId          String          @map("tenant_id")
  assetId           String          @map("asset_id")
  asset             Asset           @relation(fields: [assetId], references: [id])
  policyNumber      String          @map("policy_number")
  insurerName       String          @map("insurer_name")
  policyStartDate   DateTime        @map("policy_start_date")
  policyEndDate     DateTime        @map("policy_end_date")
  insuredValue      Decimal         @map("insured_value") @db.Decimal(14, 2)
  premiumAmount     Decimal         @map("premium_amount") @db.Decimal(14, 2)
  status            InsuranceStatus @default(ACTIVE) @map("status")

  // Broker and Amortization linkages
  brokerName        String?         @map("broker_name")
  coverageDetails   String?         @map("coverage_details")
  claimsMadeCount   Int             @default(0) @map("claims_made_count")
  prepaidLedgerId   String?         @map("prepaid_ledger_id")      // Links to GL Account (Accounting module)
  remarks           String?         @map("remarks")

  // Audits and Soft Delete
  isDeleted         Boolean         @default(false) @map("is_deleted")
  deletedAt         DateTime?       @map("deleted_at")
  createdAt         DateTime        @default(now()) @map("created_at")
  updatedAt         DateTime        @updatedAt @map("updated_at")
  createdBy         String?         @map("created_by")

  @@unique([tenantId, policyNumber])
  @@index([tenantId, assetId, policyEndDate])
  @@map("insurances")
}
```

---

## 2. Model Summary Table

| Model | Type | Soft Delete | Immutable | Key Unique Constraint |
|---|---|---|---|---|
| `AssetCategory` | Master | ✅ | ❌ | `(tenantId, categoryCode)` |
| `Asset` | Master | ✅ | ❌ | `(tenantId, assetCode)` |
| `Depreciation` | Ledger | ❌ | ✅ | — |
| `MaintenanceSchedule` | Schedule | ✅ | ❌ | — |
| `Disposal` | Ledger | ❌ | ✅ | `(tenantId, assetId)` (1:1) |
| `Insurance` | Contract | ✅ | ❌ | `(tenantId, policyNumber)` |

> [!IMPORTANT]
> `Depreciation` and `Disposal` are strictly **immutable ledgers** (no `isDeleted` or soft-delete fields). Any adjustments are done by reversal or write-offs. This aligns with financial auditing rules and the architectural precedent set by `StockMovement` and `Scrap`.

> [!NOTE]
> `Asset` maintains dual book value columns (`currentBookValueCo` and `currentBookValueIt`) to keep track of financial reports under the Companies Act and tax reporting blocks separately.

---
*Prepared by the Fixed Assets Schema Engineering team – June 2026.*
