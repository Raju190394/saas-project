# Manufacturing Prisma Schema Models

This document presents the production-ready Prisma schema models for the **Manufacturing** module, configured for a PostgreSQL database.

---

## 1. Manufacturing Prisma Schema Definition

```prisma
// ==========================================
// MANUFACTURING ENUMS
// ==========================================

enum BOMStatus {
  DRAFT
  ACTIVE
  OBSOLETE
}

enum BOMVersionStatus {
  DRAFT
  UNDER_REVIEW
  APPROVED
  SUPERSEDED
}

enum RoutingStatus {
  DRAFT
  ACTIVE
  OBSOLETE
}

enum WorkCenterStatus {
  ACTIVE
  INACTIVE
}

enum MachineStatus {
  ACTIVE
  UNDER_MAINTENANCE
  IDLE
  DECOMMISSIONED
}

enum ProductionPlanStatus {
  DRAFT
  RELEASED
  COMPLETED
  CANCELLED
}

enum ProductionOrderStatus {
  DRAFT
  RELEASED
  IN_PROGRESS
  COMPLETED
  CANCELLED
}

enum WorkOrderStatus {
  QUEUED
  IN_PROGRESS
  COMPLETED
  ON_HOLD
  CANCELLED
}

enum MaterialIssueStatus {
  DRAFT
  POSTED
  REVERSED
}

enum ProductionEntryStatus {
  DRAFT
  POSTED
  REVERSED
}

enum ReworkStatus {
  PENDING
  IN_PROGRESS
  COMPLETED
  SCRAPPED
}

enum FinishedGoodsReceiptStatus {
  DRAFT
  POSTED
  REVERSED
}

// ==========================================
// BOM MODELS
// ==========================================

model BOM {
  id            String      @id @default(cuid()) @map("bom_id")
  tenantId      String      @map("tenant_id")
  productId     String      @map("product_id")           // Links to Product Master
  bomCode       String      @map("bom_code")
  bomName       String      @map("bom_name")
  uomCode       String      @map("uom_code")
  isDefault     Boolean     @default(false) @map("is_default")
  status        BOMStatus   @default(DRAFT) @map("status")
  description   String?     @map("description")
  remarks       String?     @map("remarks")

  // Relations
  versions      BOMVersion[]

  // Audits and Soft Delete
  isDeleted     Boolean     @default(false) @map("is_deleted")
  deletedAt     DateTime?   @map("deleted_at")
  createdAt     DateTime    @default(now()) @map("created_at")
  updatedAt     DateTime    @updatedAt @map("updated_at")
  createdBy     String?     @map("created_by")
  updatedBy     String?     @map("updated_by")

  @@unique([tenantId, bomCode])
  @@index([tenantId, productId, isDefault])
  @@index([tenantId, status])
  @@map("boms")
}

model BOMVersion {
  id                String           @id @default(cuid()) @map("bom_version_id")
  tenantId          String           @map("tenant_id")
  bomId             String           @map("bom_id")
  bom               BOM              @relation(fields: [bomId], references: [id])
  versionNumber     Int              @map("version_number")
  effectiveFromDate DateTime         @map("effective_from_date")
  effectiveToDate   DateTime?        @map("effective_to_date")
  status            BOMVersionStatus @default(DRAFT) @map("status")
  changeReason      String?          @map("change_reason")
  approvedBy        String?          @map("approved_by")

  // Relations
  bomLines          BOMLine[]
  productionOrders  ProductionOrder[]

  // Audits and Soft Delete
  isDeleted         Boolean          @default(false) @map("is_deleted")
  deletedAt         DateTime?        @map("deleted_at")
  createdAt         DateTime         @default(now()) @map("created_at")
  updatedAt         DateTime         @updatedAt @map("updated_at")
  createdBy         String?          @map("created_by")

  @@unique([tenantId, bomId, versionNumber])
  @@index([tenantId, bomId, status])
  @@map("bom_versions")
}

model BOMLine {
  id                  String      @id @default(cuid()) @map("bom_line_id")
  tenantId            String      @map("tenant_id")
  bomVersionId        String      @map("bom_version_id")
  bomVersion          BOMVersion  @relation(fields: [bomVersionId], references: [id])
  componentProductId  String      @map("component_product_id") // Links to Product Master
  qtyRequired         Decimal     @map("qty_required") @db.Decimal(14, 6)
  uomCode             String      @map("uom_code")
  scrapPct            Decimal     @default(0.00) @map("scrap_pct") @db.Decimal(5, 2)
  isSubstitute        Boolean     @default(false) @map("is_substitute")
  substituteForLineId String?     @map("substitute_for_line_id") // Self-reference to parent component
  remarks             String?     @map("remarks")

  // Audits and Soft Delete
  isDeleted           Boolean     @default(false) @map("is_deleted")
  deletedAt           DateTime?   @map("deleted_at")
  createdAt           DateTime    @default(now()) @map("created_at")
  updatedAt           DateTime    @updatedAt @map("updated_at")

  @@index([tenantId, bomVersionId, componentProductId])
  @@map("bom_lines")
}

// ==========================================
// ROUTING MODELS
// ==========================================

model Routing {
  id              String         @id @default(cuid()) @map("routing_id")
  tenantId        String         @map("tenant_id")
  productId       String         @map("product_id")       // Links to Product Master
  routingCode     String         @map("routing_code")
  routingName     String         @map("routing_name")
  isDefault       Boolean        @default(false) @map("is_default")
  status          RoutingStatus  @default(DRAFT) @map("status")
  description     String?        @map("description")

  // Relations
  routingOps      RoutingOperation[]
  productionOrders ProductionOrder[]

  // Audits and Soft Delete
  isDeleted       Boolean        @default(false) @map("is_deleted")
  deletedAt       DateTime?      @map("deleted_at")
  createdAt       DateTime       @default(now()) @map("created_at")
  updatedAt       DateTime       @updatedAt @map("updated_at")
  createdBy       String?        @map("created_by")
  updatedBy       String?        @map("updated_by")

  @@unique([tenantId, routingCode])
  @@index([tenantId, productId, isDefault])
  @@index([tenantId, status])
  @@map("routings")
}

model Operation {
  id                  String             @id @default(cuid()) @map("operation_id")
  tenantId            String             @map("tenant_id")
  operationCode       String             @map("operation_code")
  operationName       String             @map("operation_name")
  defaultWorkCenterId String             @map("default_work_center_id")
  defaultWorkCenter   WorkCenter         @relation(fields: [defaultWorkCenterId], references: [id])
  stdMachineTimeMin   Decimal            @map("std_machine_time_min") @db.Decimal(10, 2)
  stdLaborTimeMin     Decimal            @map("std_labor_time_min") @db.Decimal(10, 2)
  setupTimeMin        Decimal            @default(0.00) @map("setup_time_min") @db.Decimal(10, 2)
  costRatePerHour     Decimal?           @map("cost_rate_per_hour") @db.Decimal(12, 2)
  description         String?            @map("description")

  // Relations
  routingOps          RoutingOperation[]

  // Audits and Soft Delete
  isDeleted           Boolean            @default(false) @map("is_deleted")
  deletedAt           DateTime?          @map("deleted_at")
  createdAt           DateTime           @default(now()) @map("created_at")
  updatedAt           DateTime           @updatedAt @map("updated_at")
  createdBy           String?            @map("created_by")
  updatedBy           String?            @map("updated_by")

  @@unique([tenantId, operationCode])
  @@map("operations")
}

model RoutingOperation {
  id                    String      @id @default(cuid()) @map("routing_op_id")
  tenantId              String      @map("tenant_id")
  routingId             String      @map("routing_id")
  routing               Routing     @relation(fields: [routingId], references: [id])
  operationId           String      @map("operation_id")
  operation             Operation   @relation(fields: [operationId], references: [id])
  workCenterId          String      @map("work_center_id")
  workCenter            WorkCenter  @relation(fields: [workCenterId], references: [id])
  sequenceNo            Int         @map("sequence_no")
  plannedMachineTimeMin Decimal     @map("planned_machine_time_min") @db.Decimal(10, 2)
  plannedLaborTimeMin   Decimal     @map("planned_labor_time_min") @db.Decimal(10, 2)
  setupTimeMin          Decimal     @default(0.00) @map("setup_time_min") @db.Decimal(10, 2)
  overlapPct            Decimal     @default(0.00) @map("overlap_pct") @db.Decimal(5, 2)

  // Relations
  workOrders            WorkOrder[]

  // Audits and Soft Delete
  isDeleted             Boolean     @default(false) @map("is_deleted")
  deletedAt             DateTime?   @map("deleted_at")
  createdAt             DateTime    @default(now()) @map("created_at")
  updatedAt             DateTime    @updatedAt @map("updated_at")

  @@unique([tenantId, routingId, sequenceNo])
  @@map("routing_operations")
}

// ==========================================
// WORK CENTER & MACHINE MODELS
// ==========================================

model WorkCenter {
  id                  String           @id @default(cuid()) @map("work_center_id")
  tenantId            String           @map("tenant_id")
  plantId             String           @map("plant_id")         // Links to Core Plant
  workCenterCode      String           @map("work_center_code")
  workCenterName      String           @map("work_center_name")
  capacityHoursPerDay Decimal          @map("capacity_hours_per_day") @db.Decimal(5, 2)
  efficiencyPct       Decimal          @default(100.00) @map("efficiency_pct") @db.Decimal(5, 2)
  costRatePerHour     Decimal?         @map("cost_rate_per_hour") @db.Decimal(12, 2)
  isActive            Boolean          @default(true) @map("is_active")
  description         String?          @map("description")

  // Relations
  machines            Machine[]
  operations          Operation[]
  routingOps          RoutingOperation[]
  workOrders          WorkOrder[]
  reworks             Rework[]

  // Audits and Soft Delete
  isDeleted           Boolean          @default(false) @map("is_deleted")
  deletedAt           DateTime?        @map("deleted_at")
  createdAt           DateTime         @default(now()) @map("created_at")
  updatedAt           DateTime         @updatedAt @map("updated_at")
  createdBy           String?          @map("created_by")
  updatedBy           String?          @map("updated_by")

  @@unique([tenantId, workCenterCode])
  @@index([tenantId, plantId, isActive])
  @@map("work_centers")
}

model Machine {
  id                  String        @id @default(cuid()) @map("machine_id")
  tenantId            String        @map("tenant_id")
  workCenterId        String        @map("work_center_id")
  workCenter          WorkCenter    @relation(fields: [workCenterId], references: [id])
  machineCode         String        @map("machine_code")
  machineName         String        @map("machine_name")
  status              MachineStatus @default(ACTIVE) @map("status")
  manufacturer        String?       @map("manufacturer")
  modelNumber         String?       @map("model_number")
  purchaseDate        DateTime?     @map("purchase_date")
  capacityUnitsPerHr  Decimal?      @map("capacity_units_per_hour") @db.Decimal(10, 4)

  // Relations
  workOrders          WorkOrder[]

  // Audits and Soft Delete
  isDeleted           Boolean       @default(false) @map("is_deleted")
  deletedAt           DateTime?     @map("deleted_at")
  createdAt           DateTime      @default(now()) @map("created_at")
  updatedAt           DateTime      @updatedAt @map("updated_at")
  createdBy           String?       @map("created_by")

  @@unique([tenantId, machineCode])
  @@index([tenantId, workCenterId, status])
  @@map("machines")
}

// ==========================================
// PRODUCTION PLAN
// ==========================================

model ProductionPlan {
  id                String               @id @default(cuid()) @map("plan_id")
  tenantId          String               @map("tenant_id")
  planNumber        String               @map("plan_number")
  planPeriodStart   DateTime             @map("plan_period_start")
  planPeriodEnd     DateTime             @map("plan_period_end")
  status            ProductionPlanStatus @default(DRAFT) @map("status")
  remarks           String?              @map("remarks")

  // Relations
  planLines         ProductionPlanLine[]
  productionOrders  ProductionOrder[]

  // Audits and Soft Delete
  isDeleted         Boolean              @default(false) @map("is_deleted")
  deletedAt         DateTime?            @map("deleted_at")
  createdAt         DateTime             @default(now()) @map("created_at")
  updatedAt         DateTime             @updatedAt @map("updated_at")
  createdBy         String?              @map("created_by")
  approvedBy        String?              @map("approved_by")

  @@unique([tenantId, planNumber])
  @@index([tenantId, status])
  @@index([tenantId, planPeriodStart, planPeriodEnd])
  @@map("production_plans")
}

model ProductionPlanLine {
  id              String         @id @default(cuid()) @map("plan_line_id")
  tenantId        String         @map("tenant_id")
  planId          String         @map("plan_id")
  plan            ProductionPlan @relation(fields: [planId], references: [id])
  productId       String         @map("product_id")   // Links to Product Master
  plannedQty      Decimal        @map("planned_qty") @db.Decimal(14, 4)
  uomCode         String         @map("uom_code")
  targetDate      DateTime       @map("target_date")

  // Audits and Soft Delete
  isDeleted       Boolean        @default(false) @map("is_deleted")
  deletedAt       DateTime?      @map("deleted_at")
  createdAt       DateTime       @default(now()) @map("created_at")

  @@index([tenantId, planId])
  @@map("production_plan_lines")
}

// ==========================================
// PRODUCTION ORDER
// ==========================================

model ProductionOrder {
  id                  String                @id @default(cuid()) @map("production_order_id")
  tenantId            String                @map("tenant_id")
  productId           String                @map("product_id")       // Links to Product Master
  bomVersionId        String                @map("bom_version_id")
  bomVersion          BOMVersion            @relation(fields: [bomVersionId], references: [id])
  routingId           String                @map("routing_id")
  routing             Routing               @relation(fields: [routingId], references: [id])
  orderNumber         String                @map("order_number")
  orderDate           DateTime              @map("order_date")
  plannedQty          Decimal               @map("planned_qty") @db.Decimal(14, 4)
  actualProducedQty   Decimal               @default(0.0000) @map("actual_produced_qty") @db.Decimal(14, 4)
  uomCode             String                @map("uom_code")
  plannedStartDate    DateTime              @map("planned_start_date")
  plannedEndDate      DateTime              @map("planned_end_date")
  actualStartDate     DateTime?             @map("actual_start_date")
  actualEndDate       DateTime?             @map("actual_end_date")
  status              ProductionOrderStatus @default(DRAFT) @map("status")
  salesOrderId        String?               @map("sales_order_id")   // Optional link to Sales Order

  // Relations
  planId              String?               @map("plan_id")
  plan                ProductionPlan?       @relation(fields: [planId], references: [id])
  workOrders          WorkOrder[]
  materialIssues      MaterialIssue[]
  productionEntries   ProductionEntry[]
  fgReceipts          FinishedGoodsReceipt[]
  scraps              Scrap[]
  reworks             Rework[]

  // Audits and Soft Delete
  isDeleted           Boolean               @default(false) @map("is_deleted")
  deletedAt           DateTime?             @map("deleted_at")
  createdAt           DateTime              @default(now()) @map("created_at")
  updatedAt           DateTime              @updatedAt @map("updated_at")
  createdBy           String?               @map("created_by")
  approvedBy          String?               @map("approved_by")

  @@unique([tenantId, orderNumber])
  @@index([tenantId, status])
  @@index([tenantId, productId])
  @@index([tenantId, plannedStartDate, plannedEndDate])
  @@map("production_orders")
}

// ==========================================
// WORK ORDER
// ==========================================

model WorkOrder {
  id                    String            @id @default(cuid()) @map("work_order_id")
  tenantId              String            @map("tenant_id")
  productionOrderId     String            @map("production_order_id")
  productionOrder       ProductionOrder   @relation(fields: [productionOrderId], references: [id])
  routingOpId           String            @map("routing_op_id")
  routingOperation      RoutingOperation  @relation(fields: [routingOpId], references: [id])
  workCenterId          String            @map("work_center_id")
  workCenter            WorkCenter        @relation(fields: [workCenterId], references: [id])
  sequenceNo            Int               @map("sequence_no")
  plannedQty            Decimal           @map("planned_qty") @db.Decimal(14, 4)
  plannedStartDatetime  DateTime          @map("planned_start_datetime")
  plannedEndDatetime    DateTime          @map("planned_end_datetime")
  status                WorkOrderStatus   @default(QUEUED) @map("status")

  // Optional Machine and Operator
  machineId             String?           @map("machine_id")
  machine               Machine?          @relation(fields: [machineId], references: [id])
  operatorEmployeeId    String?           @map("operator_employee_id") // Links to HRMS Employee

  // Actuals
  actualStartDatetime   DateTime?         @map("actual_start_datetime")
  actualEndDatetime     DateTime?         @map("actual_end_datetime")
  actualMachineTimeMin  Decimal?          @map("actual_machine_time_min") @db.Decimal(10, 2)
  actualLaborTimeMin    Decimal?          @map("actual_labor_time_min") @db.Decimal(10, 2)

  // Audits and Soft Delete
  isDeleted             Boolean           @default(false) @map("is_deleted")
  deletedAt             DateTime?         @map("deleted_at")
  createdAt             DateTime          @default(now()) @map("created_at")
  updatedAt             DateTime          @updatedAt @map("updated_at")
  createdBy             String?           @map("created_by")

  @@index([tenantId, productionOrderId, sequenceNo])
  @@index([tenantId, workCenterId, status])
  @@index([tenantId, plannedStartDatetime])
  @@map("work_orders")
}

// ==========================================
// MATERIAL ISSUE
// ==========================================

model MaterialIssue {
  id                  String              @id @default(cuid()) @map("material_issue_id")
  tenantId            String              @map("tenant_id")
  productionOrderId   String              @map("production_order_id")
  productionOrder     ProductionOrder     @relation(fields: [productionOrderId], references: [id])
  issueNumber         String              @map("issue_number")
  issueDate           DateTime            @map("issue_date")
  status              MaterialIssueStatus @default(DRAFT) @map("status")
  remarks             String?             @map("remarks")

  // Relations
  issueLines          MaterialIssueLine[]

  // Audits and Soft Delete
  isDeleted           Boolean             @default(false) @map("is_deleted")
  deletedAt           DateTime?           @map("deleted_at")
  createdAt           DateTime            @default(now()) @map("created_at")
  updatedAt           DateTime            @updatedAt @map("updated_at")
  createdBy           String?             @map("created_by")

  @@unique([tenantId, issueNumber])
  @@index([tenantId, productionOrderId])
  @@map("material_issues")
}

model MaterialIssueLine {
  id              String        @id @default(cuid()) @map("issue_line_id")
  tenantId        String        @map("tenant_id")
  materialIssueId String        @map("material_issue_id")
  materialIssue   MaterialIssue @relation(fields: [materialIssueId], references: [id])
  bomLineId       String        @map("bom_line_id")       // Links to BOMLine
  productId       String        @map("product_id")         // Component product
  locationId      String        @map("location_id")        // Source warehouse location
  batchId         String?       @map("batch_id")           // Links to Batch
  issuedQty       Decimal       @map("issued_qty") @db.Decimal(14, 4)
  uomCode         String        @map("uom_code")

  // Audits and Soft Delete
  isDeleted       Boolean       @default(false) @map("is_deleted")
  deletedAt       DateTime?     @map("deleted_at")
  createdAt       DateTime      @default(now()) @map("created_at")

  @@index([tenantId, materialIssueId])
  @@map("material_issue_lines")
}

// ==========================================
// PRODUCTION ENTRY
// ==========================================

model ProductionEntry {
  id                  String                @id @default(cuid()) @map("production_entry_id")
  tenantId            String                @map("tenant_id")
  productionOrderId   String                @map("production_order_id")
  productionOrder     ProductionOrder       @relation(fields: [productionOrderId], references: [id])
  workOrderId         String?               @map("work_order_id") // Optional shift-level link
  entryNumber         String                @map("entry_number")
  entryDate           DateTime              @map("entry_date")
  shift               String?               @map("shift")          // Morning, Evening, Night
  reportedQty         Decimal               @map("reported_qty") @db.Decimal(14, 4)
  goodQty             Decimal               @map("good_qty") @db.Decimal(14, 4)
  scrapQty            Decimal               @default(0.0000) @map("scrap_qty") @db.Decimal(14, 4)
  reworkQty           Decimal               @default(0.0000) @map("rework_qty") @db.Decimal(14, 4)
  status              ProductionEntryStatus @default(DRAFT) @map("status")
  operatorEmployeeId  String?               @map("operator_employee_id")
  remarks             String?               @map("remarks")

  // Relations
  scraps              Scrap[]
  reworks             Rework[]
  fgReceipts          FinishedGoodsReceipt[]

  // Audits and Soft Delete
  isDeleted           Boolean               @default(false) @map("is_deleted")
  deletedAt           DateTime?             @map("deleted_at")
  createdAt           DateTime              @default(now()) @map("created_at")
  updatedAt           DateTime              @updatedAt @map("updated_at")
  createdBy           String?               @map("created_by")

  @@unique([tenantId, entryNumber])
  @@index([tenantId, productionOrderId])
  @@index([tenantId, entryDate])
  @@map("production_entries")
}

// ==========================================
// SCRAP
// ==========================================

model Scrap {
  id                  String          @id @default(cuid()) @map("scrap_id")
  tenantId            String          @map("tenant_id")
  productionEntryId   String          @map("production_entry_id")
  productionEntry     ProductionEntry @relation(fields: [productionEntryId], references: [id])
  productionOrderId   String          @map("production_order_id")
  productionOrder     ProductionOrder @relation(fields: [productionOrderId], references: [id])
  scrapProductId      String          @map("scrap_product_id")  // Product being scrapped
  scrapQty            Decimal         @map("scrap_qty") @db.Decimal(14, 4)
  scrapUom            String          @map("scrap_uom")
  scrapReasonCode     String          @map("scrap_reason_code")
  scrapValue          Decimal?        @map("scrap_value") @db.Decimal(12, 2)
  batchId             String?         @map("batch_id")          // Links to Batch

  // Audits (Immutable — no updatedAt or soft delete)
  createdAt           DateTime        @default(now()) @map("created_at")
  createdBy           String?         @map("created_by")

  @@index([tenantId, productionEntryId])
  @@index([tenantId, productionOrderId])
  @@map("scraps")
}

// ==========================================
// REWORK
// ==========================================

model Rework {
  id                    String          @id @default(cuid()) @map("rework_id")
  tenantId              String          @map("tenant_id")
  productionEntryId     String          @map("production_entry_id")
  productionEntry       ProductionEntry @relation(fields: [productionEntryId], references: [id])
  productionOrderId     String          @map("production_order_id")
  productionOrder       ProductionOrder @relation(fields: [productionOrderId], references: [id])
  reworkWorkCenterId    String          @map("rework_work_center_id")
  reworkWorkCenter      WorkCenter      @relation(fields: [reworkWorkCenterId], references: [id])
  reworkQty             Decimal         @map("rework_qty") @db.Decimal(14, 4)
  reworkReason          String          @map("rework_reason")
  status                ReworkStatus    @default(PENDING) @map("status")
  convertedGoodQty      Decimal         @default(0.0000) @map("converted_good_qty") @db.Decimal(14, 4)
  convertedScrapQty     Decimal         @default(0.0000) @map("converted_scrap_qty") @db.Decimal(14, 4)
  completedAt           DateTime?       @map("completed_at")

  // Audits and Soft Delete
  isDeleted             Boolean         @default(false) @map("is_deleted")
  deletedAt             DateTime?       @map("deleted_at")
  createdAt             DateTime        @default(now()) @map("created_at")
  updatedAt             DateTime        @updatedAt @map("updated_at")
  createdBy             String?         @map("created_by")

  @@index([tenantId, productionOrderId, status])
  @@map("reworks")
}

// ==========================================
// FINISHED GOODS RECEIPT
// ==========================================

model FinishedGoodsReceipt {
  id                  String                     @id @default(cuid()) @map("fg_receipt_id")
  tenantId            String                     @map("tenant_id")
  productionOrderId   String                     @map("production_order_id")
  productionOrder     ProductionOrder            @relation(fields: [productionOrderId], references: [id])
  productionEntryId   String?                    @map("production_entry_id")
  productionEntry     ProductionEntry?           @relation(fields: [productionEntryId], references: [id])
  receiptNumber       String                     @map("receipt_number")
  receiptDate         DateTime                   @map("receipt_date")
  productId           String                     @map("product_id")         // Finished product
  receivedQty         Decimal                    @map("received_qty") @db.Decimal(14, 4)
  uomCode             String                     @map("uom_code")
  destLocationId      String                     @map("dest_location_id")   // Links to Inventory Location
  batchId             String?                    @map("batch_id")           // Assigned lot on receipt
  unitCostAtReceipt   Decimal?                   @map("unit_cost_at_receipt") @db.Decimal(12, 4)
  status              FinishedGoodsReceiptStatus @default(DRAFT) @map("status")

  // Audits and Soft Delete
  isDeleted           Boolean                    @default(false) @map("is_deleted")
  deletedAt           DateTime?                  @map("deleted_at")
  createdAt           DateTime                   @default(now()) @map("created_at")
  updatedAt           DateTime                   @updatedAt @map("updated_at")
  createdBy           String?                    @map("created_by")

  @@unique([tenantId, receiptNumber])
  @@index([tenantId, productionOrderId])
  @@index([tenantId, productId, receiptDate])
  @@map("finished_goods_receipts")
}
```

---

## 2. Model Summary Table

| Model | Rows | Soft Delete | Immutable | Key Unique Constraint |
|---|---|---|---|---|
| `BOM` | Master | ✅ | ❌ | `(tenantId, bomCode)` |
| `BOMVersion` | Engineering | ✅ | ✅ on Approve | `(tenantId, bomId, versionNumber)` |
| `BOMLine` | Detail | ❌ | ✅ on Approve | `(tenantId, bomVersionId, componentProductId)` |
| `Routing` | Master | ✅ | ❌ | `(tenantId, routingCode)` |
| `Operation` | Master | ✅ | ❌ | `(tenantId, operationCode)` |
| `RoutingOperation` | Detail | ❌ | ❌ | `(tenantId, routingId, sequenceNo)` |
| `WorkCenter` | Master | ✅ | ❌ | `(tenantId, workCenterCode)` |
| `Machine` | Master | ✅ | ❌ | `(tenantId, machineCode)` |
| `ProductionPlan` | Transaction | ✅ | ❌ | `(tenantId, planNumber)` |
| `ProductionPlanLine` | Detail | ❌ | ❌ | — |
| `ProductionOrder` | Transaction | ✅ | ❌ | `(tenantId, orderNumber)` |
| `WorkOrder` | Transaction | ✅ | ❌ | — |
| `MaterialIssue` | Transaction | ✅ | ❌ | `(tenantId, issueNumber)` |
| `MaterialIssueLine` | Detail | ❌ | ❌ | — |
| `ProductionEntry` | Transaction | ✅ | ❌ | `(tenantId, entryNumber)` |
| `Scrap` | Ledger | ❌ | ✅ | — |
| `Rework` | Transaction | ✅ | ❌ | — |
| `FinishedGoodsReceipt` | Transaction | ✅ | ❌ | `(tenantId, receiptNumber)` |

> [!NOTE]
> `Scrap` is treated as an immutable transaction log (no `updatedAt` or soft delete), consistent with the Stock Movement ledger pattern. Corrections are made by posting reversal entries through Production Entry.

---
*Prepared by the Manufacturing Schema Engineering team – June 2026.*
