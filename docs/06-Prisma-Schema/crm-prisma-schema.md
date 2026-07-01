# CRM Prisma Schema Models

This document presents the production-ready Prisma schema models for the **CRM** module, configured for a PostgreSQL database.

---

## 1. CRM Prisma Schema Definition

```prisma
// ==========================================
// CRM ENUMS
// ==========================================

enum LeadStatus {
  NEW
  CONTACTED
  QUALIFIED
  DISQUALIFIED
}

enum OpportunityStage {
  QUALIFICATION
  PROPOSAL
  NEGOTIATION
  CLOSED_WON
  CLOSED_LOST
}

enum CustomerStatus {
  ACTIVE
  SUSPENDED
  BLOCKED
}

enum ActivityType {
  CALL
  EMAIL
  MEETING
  DEMO
}

enum FollowUpStatus {
  PENDING
  COMPLETED
}

enum QuotationStatus {
  DRAFT
  SENT
  ACCEPTED
  REJECTED
  EXPIRED
}

// ==========================================
// CRM MODELS
// ==========================================

model Lead {
  id                  String             @id @default(cuid()) @map("lead_id")
  tenantId            String             @map("tenant_id")
  companyName         String             @map("company_name")
  contactName         String             @map("contact_name")
  email               String             @map("email")
  phone               String             @map("phone")
  budgetEst           Decimal?           @map("budget_est") @db.Decimal(12, 2)
  requirementsNotes   String?            @map("requirements_notes")
  status              LeadStatus         @default(NEW) @map("status")
  
  // Relations
  sourceId            String?            @map("source_id")
  source              LeadSource?        @relation(fields: [sourceId], references: [id])
  campaignId          String?            @map("campaign_id")
  campaign            Campaign?          @relation(fields: [campaignId], references: [id])
  assignedRepId       String?            @map("assigned_rep_id")
  assignedRep         SalesPerson?       @relation(fields: [assignedRepId], references: [id])
  activities          SalesActivity[]
  followUps           FollowUp[]

  // Audits and Soft Delete
  isDeleted           Boolean            @default(false) @map("is_deleted")
  deletedAt           DateTime?          @map("deleted_at")
  createdAt           DateTime           @default(now()) @map("created_at")
  updatedAt           DateTime           @updatedAt @map("updated_at")
  createdBy           String?            @map("created_by")
  updatedBy           String?            @map("updated_by")

  @@index([tenantId, status])
  @@index([tenantId, email])
  @@map("leads")
}

model CustomerAccount {
  id                String             @id @default(cuid()) @map("customer_account_id")
  tenantId          String             @map("tenant_id")
  accountCode       String             @map("account_code")
  organizationName  String             @map("organization_name")
  tradeName         String?            @map("trade_name")
  status            CustomerStatus     @default(ACTIVE) @map("status")
  creditLimit       Decimal            @default(0.00) @map("credit_limit") @db.Decimal(12, 2)
  creditPeriodDays  Int                @default(30) @map("credit_period_days")
  gstin             String?            @map("gstin")
  billingAddress    String             @map("billing_address")
  shippingAddress   String?            @map("shipping_address")
  segmentId         String?            @map("segment_id")
  segment           CustomerSegment?   @relation(fields: [segmentId], references: [id])
  
  // Relations
  contacts          Contact[]
  opportunities     Opportunity[]
  activities        SalesActivity[]
  followUps         FollowUp[]
  quotations        Quotation[]

  // Audits and Soft Delete
  isDeleted         Boolean            @default(false) @map("is_deleted")
  deletedAt         DateTime?          @map("deleted_at")
  createdAt         DateTime           @default(now()) @map("created_at")
  updatedAt         DateTime           @updatedAt @map("updated_at")
  createdBy         String?            @map("created_by")
  updatedBy         String?            @map("updated_by")

  @@unique([tenantId, accountCode])
  @@index([tenantId, status])
  @@map("customer_accounts")
}

model Contact {
  id                String             @id @default(cuid()) @map("contact_id")
  customerAccountId String             @map("customer_account_id")
  customerAccount   CustomerAccount    @relation(fields: [customerAccountId], references: [id])
  tenantId          String             @map("tenant_id")
  fullName          String             @map("full_name")
  primaryEmail      String             @map("primary_email")
  altEmail          String?            @map("alt_email")
  directPhone       String             @map("direct_phone")
  jobTitle          String?            @map("job_title")
  isPrimaryContact  Boolean            @default(false) @map("is_primary_contact")

  // Audits and Soft Delete
  isDeleted         Boolean            @default(false) @map("is_deleted")
  deletedAt         DateTime?          @map("deleted_at")
  createdAt         DateTime           @default(now()) @map("created_at")
  updatedAt         DateTime           @updatedAt @map("updated_at")

  @@index([tenantId, customerAccountId, isPrimaryContact])
  @@map("contacts")
}

model Opportunity {
  id                String             @id @default(cuid()) @map("opportunity_id")
  customerAccountId String             @map("customer_account_id")
  customerAccount   CustomerAccount    @relation(fields: [customerAccountId], references: [id])
  tenantId          String             @map("tenant_id")
  dealTitle         String             @map("deal_title")
  dealSize          Decimal            @map("deal_size") @db.Decimal(12, 2)
  stage             OpportunityStage   @default(QUALIFICATION) @map("stage")
  winProbabilityPct Int                @default(10) @map("win_probability_pct")
  expectedCloseDate DateTime           @map("expected_close_date")
  lossReasonNotes   String?            @map("loss_reason_notes")
  
  // Relations
  campaignId        String?            @map("campaign_id")
  campaign          Campaign?          @relation(fields: [campaignId], references: [id])
  assignedRepId     String?            @map("assigned_rep_id")
  assignedRep       SalesPerson?       @relation(fields: [assignedRepId], references: [id])
  activities        SalesActivity[]
  followUps         FollowUp[]
  quotations        Quotation[]

  // Audits and Soft Delete
  isDeleted         Boolean            @default(false) @map("is_deleted")
  deletedAt         DateTime?          @map("deleted_at")
  createdAt         DateTime           @default(now()) @map("created_at")
  updatedAt         DateTime           @updatedAt @map("updated_at")
  createdBy         String?            @map("created_by")
  updatedBy         String?            @map("updated_by")

  @@index([tenantId, customerAccountId, stage])
  @@map("opportunities")
}

model SalesActivity {
  id                String             @id @default(cuid()) @map("activity_id")
  tenantId          String             @map("tenant_id")
  activityType      ActivityType       @map("activity_type")
  salesPersonId     String             @map("sales_person_id")
  salesPerson       SalesPerson        @relation(fields: [salesPersonId], references: [id])
  completedAt       DateTime           @map("completed_at")
  notesSummary      String             @map("notes_summary")
  
  // Optional associations
  leadId            String?            @map("lead_id")
  lead              Lead?              @relation(fields: [leadId], references: [id])
  opportunityId     String?            @map("opportunity_id")
  opportunity       Opportunity?       @relation(fields: [opportunityId], references: [id])
  customerAccountId String?            @map("customer_account_id")
  customerAccount   CustomerAccount?   @relation(fields: [customerAccountId], references: [id])

  // Audits and Soft Delete
  isDeleted         Boolean            @default(false) @map("is_deleted")
  deletedAt         DateTime?          @map("deleted_at")
  createdAt         DateTime           @default(now()) @map("created_at")
  createdBy         String?            @map("created_by")

  @@index([tenantId, leadId])
  @@index([tenantId, opportunityId])
  @@index([tenantId, customerAccountId])
  @@map("sales_activities")
}

model FollowUp {
  id                String             @id @default(cuid()) @map("follow_up_id")
  tenantId          String             @map("tenant_id")
  taskDescription   String             @map("task_description")
  dueDate           DateTime           @map("due_date")
  status            FollowUpStatus     @default(PENDING) @map("status")
  assignedUserId    String             @map("assigned_user_id") // Links to Core User
  completedAt       DateTime?          @map("completed_at")
  
  // Optional associations
  leadId            String?            @map("lead_id")
  lead              Lead?              @relation(fields: [leadId], references: [id])
  opportunityId     String?            @map("opportunity_id")
  opportunity       Opportunity?       @relation(fields: [opportunityId], references: [id])
  customerAccountId String?            @map("customer_account_id")
  customerAccount   CustomerAccount?   @relation(fields: [customerAccountId], references: [id])

  // Audits and Soft Delete
  isDeleted         Boolean            @default(false) @map("is_deleted")
  deletedAt         DateTime?          @map("deleted_at")
  createdAt         DateTime           @default(now()) @map("created_at")
  updatedAt         DateTime           @updatedAt @map("updated_at")

  @@index([tenantId, status, dueDate])
  @@map("follow_ups")
}

model Quotation {
  id                String             @id @default(cuid()) @map("quote_id")
  tenantId          String             @map("tenant_id")
  customerAccountId String             @map("customer_account_id")
  customerAccount   CustomerAccount    @relation(fields: [customerAccountId], references: [id])
  opportunityId     String?            @map("opportunity_id")
  opportunity       Opportunity?       @relation(fields: [opportunityId], references: [id])
  quoteNumber       String             @map("quote_number")
  expiryDate        DateTime           @map("expiry_date")
  totalAmount       Decimal            @map("total_amount") @db.Decimal(12, 2)
  status            QuotationStatus    @default(DRAFT) @map("status")
  termsConditions   String?            @map("terms_conditions_notes")
  
  // Relations
  quoteLines        QuotationLine[]

  // Audits and Soft Delete
  isDeleted         Boolean            @default(false) @map("is_deleted")
  deletedAt         DateTime?          @map("deleted_at")
  createdAt         DateTime           @default(now()) @map("created_at")
  updatedAt         DateTime           @updatedAt @map("updated_at")
  createdBy         String?            @map("created_by")
  updatedBy         String?            @map("updated_by")

  @@unique([tenantId, quoteNumber])
  @@index([tenantId, expiryDate])
  @@map("quotations")
}

model QuotationLine {
  id                String             @id @default(cuid()) @map("quote_line_id")
  tenantId          String             @map("tenant_id")
  quoteId           String             @map("quote_id")
  quotation         Quotation          @relation(fields: [quoteId], references: [id])
  productId         String             @map("product_id") // Links to Inventory Product
  orderQty          Decimal            @map("order_qty") @db.Decimal(12, 4)
  unitUnitPrice     Decimal            @map("unit_unit_price") @db.Decimal(12, 2)
  discountPct       Decimal            @default(0.00) @map("discount_pct") @db.Decimal(5, 2)
  taxRatePct        Decimal            @default(0.00) @map("tax_rate_pct") @db.Decimal(5, 2)
  lineTotal         Decimal            @map("line_total") @db.Decimal(12, 2)

  // Audits and Soft Delete
  isDeleted         Boolean            @default(false) @map("is_deleted")
  deletedAt         DateTime?          @map("deleted_at")
  createdAt         DateTime           @default(now()) @map("created_at")

  @@index([tenantId, quoteId])
  @@map("quotation_lines")
}

model LeadSource {
  id              String             @id @default(cuid()) @map("source_id")
  tenantId        String?            @map("tenant_id") // Nullable for global templates
  sourceCode      String             @map("source_code")
  sourceName      String             @map("source_name")
  isSystemDefined Boolean            @default(false) @map("is_system_defined")
  
  // Relations
  leads           Lead[]

  // Audits and Soft Delete
  isDeleted       Boolean            @default(false) @map("is_deleted")
  deletedAt       DateTime?          @map("deleted_at")
  createdAt       DateTime           @default(now()) @map("created_at")
  updatedAt       DateTime           @updatedAt @map("updated_at")

  @@unique([tenantId, sourceCode])
  @@map("lead_sources")
}

model Campaign {
  id                  String             @id @default(cuid()) @map("campaign_id")
  tenantId            String             @map("tenant_id")
  campaignName        String             @map("campaign_name")
  campaignDescription String?            @map("campaign_description")
  startDate           DateTime           @map("start_date")
  endDate             DateTime           @map("end_date")
  budgetCost          Decimal            @map("budget_cost") @db.Decimal(12, 2)
  actualCost          Decimal            @default(0.00) @map("actual_cost") @db.Decimal(12, 2)
  status              String             @map("status") // PLANNED, ACTIVE, COMPLETED, CANCELLED
  
  // Relations
  leads               Lead[]
  opportunities       Opportunity[]

  // Audits and Soft Delete
  isDeleted           Boolean            @default(false) @map("is_deleted")
  deletedAt           DateTime?          @map("deleted_at")
  createdAt           DateTime           @default(now()) @map("created_at")
  updatedAt           DateTime           @updatedAt @map("updated_at")
  createdBy           String?            @map("created_by")
  updatedBy           String?            @map("updated_by")

  @@index([tenantId, status])
  @@map("campaigns")
}

model CustomerSegment {
  id                String             @id @default(cuid()) @map("segment_id")
  tenantId          String             @map("tenant_id")
  segmentCode       String             @map("segment_code")
  segmentName       String             @map("segment_name")
  discountFactorPct Decimal            @default(0.00) @map("discount_factor_pct") @db.Decimal(5, 2)
  
  // Relations
  customers         CustomerAccount[]

  // Audits and Soft Delete
  isDeleted         Boolean            @default(false) @map("is_deleted")
  deletedAt         DateTime?          @map("deleted_at")
  createdAt         DateTime           @default(now()) @map("created_at")
  updatedAt         DateTime           @updatedAt @map("updated_at")

  @@unique([tenantId, segmentCode])
  @@map("customer_segments")
}

model SalesPerson {
  id                String             @id @default(cuid()) @map("sales_person_id")
  tenantId          String             @map("tenant_id")
  userAccountId     String             @map("user_account_id") // Links to Core User
  isActive          Boolean            @default(true) @map("is_active")
  commissionRatePct Decimal            @default(0.00) @map("commission_rate_pct") @db.Decimal(5, 2)
  quotaTargetAmount Decimal?           @map("quota_target_amount") @db.Decimal(12, 2)
  
  // Relations
  leads             Lead[]
  opportunities     Opportunity[]
  activities        SalesActivity[]

  // Audits and Soft Delete
  isDeleted         Boolean            @default(false) @map("is_deleted")
  deletedAt         DateTime?          @map("deleted_at")
  createdAt         DateTime           @default(now()) @map("created_at")
  updatedAt         DateTime           @updatedAt @map("updated_at")

  @@unique([tenantId, userAccountId])
  @@map("sales_persons")
}
```

---

## 2. Model Integrity Summary
* **Referential Setup**: Relational links connect `CustomerAccount` to `Contact`, `Opportunity`, and `Quotation` aggregates.
* **Audit & Traceability**: Each record maintains `createdAt` and `updatedAt` timestamps. Lead and Customer tables utilize `createdBy`/`updatedBy` properties to document operational source audits.
* **Soft Delete Strategy**: Employs boolean checks (`isDeleted`) and nullable timestamps (`deletedAt`) to control data lifecycles.

---
*Prepared by the CRM Schema Engineering team – June 2026.*
