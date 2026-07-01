# Inventory Prisma Schema Models

This document presents the production-ready Prisma schema models for the **Inventory & Warehouse** module, configured for a PostgreSQL database.

---

## 1. Inventory Prisma Schema Definition

```prisma
// ==========================================
// INVENTORY ENUMS
// ==========================================

enum WarehouseType {
  RAW_MATERIAL
  FINISHED_GOODS
  QUARANTINE
  SUBCONTRACTOR
  WIP
}

enum BatchStatus {
  ACTIVE
  QUARANTINED
  EXPIRED
}

enum SerialStatus {
  IN_STOCK
  DISPATCHED
  SCRAPPED
}

enum MovementType {
  PURCHASE_RECEIPT
  SALES_DISPATCH
  PRODUCTION_ISSUE
  PRODUCTION_RECEIPT
  TRANSFER_IN
  TRANSFER_OUT
  ADJUSTMENT
  RETURN_INWARD
  RETURN_OUTWARD
  OPENING_STOCK
}

enum AdjustmentReasonCode {
  SHRINKAGE
  DAMAGE
  AUDIT_CORRECTION
  EXPIRY_WRITE_OFF
  CUSTOMER_RETURN
  SUPPLIER_RETURN
  SYSTEM_ERROR
}

enum AdjustmentStatus {
  DRAFT
  APPROVED
  REJECTED
}

enum ReservationTargetType {
  SALES_ORDER_LINE
  WORK_ORDER
  TRANSFER_ORDER
}

enum CycleCountStatus {
  SCHEDULED
  IN_PROGRESS
  COMPLETED
  CANCELLED
}

// ==========================================
// WAREHOUSE & LOCATION MODELS
// ==========================================

model Warehouse {
  id              String          @id @default(cuid()) @map("warehouse_id")
  tenantId        String          @map("tenant_id")
  warehouseCode   String          @map("warehouse_code")
  warehouseName   String          @map("warehouse_name")
  warehouseType   WarehouseType   @map("warehouse_type")
  address         String?         @map("address")
  city            String?         @map("city")
  postalCode      String?         @map("postal_code")
  contactNo       String?         @map("contact_no")
  isActive        Boolean         @default(true) @map("is_active")

  // Relations
  locations       Location[]
  cycleCounts     CycleCount[]

  // Audits and Soft Delete
  isDeleted       Boolean         @default(false) @map("is_deleted")
  deletedAt       DateTime?       @map("deleted_at")
  createdAt       DateTime        @default(now()) @map("created_at")
  updatedAt       DateTime        @updatedAt @map("updated_at")
  createdBy       String?         @map("created_by")
  updatedBy       String?         @map("updated_by")

  @@unique([tenantId, warehouseCode])
  @@index([tenantId, isActive])
  @@map("warehouses")
}

model Location {
  id              String          @id @default(cuid()) @map("location_id")
  tenantId        String          @map("tenant_id")
  warehouseId     String          @map("warehouse_id")
  warehouse       Warehouse       @relation(fields: [warehouseId], references: [id])
  locationCode    String          @map("location_code")
  locationName    String          @map("location_name")
  zone            String?         @map("zone")   // e.g., Rack-A, Shelf-B
  aisle           String?         @map("aisle")
  bin             String?         @map("bin")
  isActive        Boolean         @default(true) @map("is_active")
  isLocked        Boolean         @default(false) @map("is_locked") // Locked during Cycle Count

  // Relations
  stockItems      StockItem[]
  srcMovements    StockMovement[] @relation("SourceLocation")
  destMovements   StockMovement[] @relation("DestinationLocation")
  adjustments     StockAdjustment[]
  cycleCountLines CycleCountLine[]

  // Audits and Soft Delete
  isDeleted       Boolean         @default(false) @map("is_deleted")
  deletedAt       DateTime?       @map("deleted_at")
  createdAt       DateTime        @default(now()) @map("created_at")
  updatedAt       DateTime        @updatedAt @map("updated_at")

  @@unique([tenantId, locationCode])
  @@index([tenantId, warehouseId, isActive])
  @@map("locations")
}

// ==========================================
// BATCH & SERIAL MODELS
// ==========================================

model Batch {
  id              String          @id @default(cuid()) @map("batch_id")
  tenantId        String          @map("tenant_id")
  productId       String          @map("product_id") // Links to Product Master
  batchNumber     String          @map("batch_number")
  mfgDate         DateTime        @map("mfg_date")
  expiryDate      DateTime?       @map("expiry_date")
  status          BatchStatus     @default(ACTIVE) @map("status")

  // Relations
  stockItems      StockItem[]
  movements       StockMovement[]
  adjustments     StockAdjustment[]
  cycleCountLines CycleCountLine[]

  // Audits and Soft Delete
  isDeleted       Boolean         @default(false) @map("is_deleted")
  deletedAt       DateTime?       @map("deleted_at")
  createdAt       DateTime        @default(now()) @map("created_at")
  updatedAt       DateTime        @updatedAt @map("updated_at")
  createdBy       String?         @map("created_by")

  @@unique([tenantId, productId, batchNumber])
  @@index([tenantId, status])
  @@index([tenantId, expiryDate])
  @@map("batches")
}

model SerialNumber {
  id              String          @id @default(cuid()) @map("serial_id")
  tenantId        String          @map("tenant_id")
  productId       String          @map("product_id") // Links to Product Master
  serialNumber    String          @map("serial_number")
  status          SerialStatus    @default(IN_STOCK) @map("status")

  // Relations
  stockItemId     String?         @map("stock_item_id")
  stockItem       StockItem?      @relation(fields: [stockItemId], references: [id])

  // Audits and Soft Delete
  isDeleted       Boolean         @default(false) @map("is_deleted")
  deletedAt       DateTime?       @map("deleted_at")
  createdAt       DateTime        @default(now()) @map("created_at")
  updatedAt       DateTime        @updatedAt @map("updated_at")

  @@unique([tenantId, productId, serialNumber])
  @@index([tenantId, status])
  @@map("serial_numbers")
}

// ==========================================
// STOCK BALANCE MODEL
// ==========================================

model StockItem {
  id              String          @id @default(cuid()) @map("stock_item_id")
  tenantId        String          @map("tenant_id")
  productId       String          @map("product_id") // Links to Product Master
  locationId      String          @map("location_id")
  location        Location        @relation(fields: [locationId], references: [id])
  batchId         String?         @map("batch_id")
  batch           Batch?          @relation(fields: [batchId], references: [id])
  qtyOnHand       Decimal         @default(0.0000) @map("qty_on_hand") @db.Decimal(14, 4)
  qtyReserved     Decimal         @default(0.0000) @map("qty_reserved") @db.Decimal(14, 4)
  qtyAvailable    Decimal         @default(0.0000) @map("qty_available") @db.Decimal(14, 4) // Computed: OnHand - Reserved

  // Relations
  reservations    StockReservation[]
  serialNumbers   SerialNumber[]

  // Audits
  createdAt       DateTime        @default(now()) @map("created_at")
  updatedAt       DateTime        @updatedAt @map("updated_at")

  @@unique([tenantId, locationId, productId, batchId])
  @@index([tenantId, productId])
  @@index([tenantId, locationId])
  @@map("stock_items")
}

// ==========================================
// STOCK MOVEMENT LEDGER (IMMUTABLE)
// ==========================================

model StockMovement {
  id                String          @id @default(cuid()) @map("movement_id")
  tenantId          String          @map("tenant_id")
  productId         String          @map("product_id") // Links to Product Master
  movementType      MovementType    @map("movement_type")
  quantity          Decimal         @map("quantity") @db.Decimal(14, 4)
  unitCostRate      Decimal?        @map("unit_cost_rate") @db.Decimal(12, 4)
  transactionTime   DateTime        @default(now()) @map("transaction_time")

  // Source and Destination Locations
  srcLocationId     String?         @map("src_location_id")
  srcLocation       Location?       @relation("SourceLocation", fields: [srcLocationId], references: [id])
  destLocationId    String?         @map("dest_location_id")
  destLocation      Location?       @relation("DestinationLocation", fields: [destLocationId], references: [id])

  // Batch Link
  batchId           String?         @map("batch_id")
  batch             Batch?          @relation(fields: [batchId], references: [id])

  // Source Document Reference
  referenceDocType  String?         @map("reference_doc_type") // e.g. GRN, SalesOrder, WorkOrder
  referenceDocId    String?         @map("reference_doc_id")

  // Created By (Immutable - no updatedAt)
  createdBy         String?         @map("created_by")
  createdAt         DateTime        @default(now()) @map("created_at")

  @@index([tenantId, productId, transactionTime(sort: Desc)])
  @@index([tenantId, movementType, transactionTime(sort: Desc)])
  @@index([tenantId, referenceDocType, referenceDocId])
  @@map("stock_movements")
}

// ==========================================
// STOCK ADJUSTMENT
// ==========================================

model StockAdjustment {
  id              String               @id @default(cuid()) @map("adjustment_id")
  tenantId        String               @map("tenant_id")
  productId       String               @map("product_id") // Links to Product Master
  locationId      String               @map("location_id")
  location        Location             @relation(fields: [locationId], references: [id])
  batchId         String?              @map("batch_id")
  batch           Batch?               @relation(fields: [batchId], references: [id])
  adjustedQty     Decimal              @map("adjusted_qty") @db.Decimal(14, 4) // Positive = add, Negative = deduct
  valueAdjustment Decimal?             @map("value_adjustment_amount") @db.Decimal(12, 2)
  reasonCode      AdjustmentReasonCode @map("reason_code")
  status          AdjustmentStatus     @default(DRAFT) @map("status")
  remarks         String?              @map("remarks")

  // Audits and Soft Delete
  isDeleted       Boolean              @default(false) @map("is_deleted")
  deletedAt       DateTime?            @map("deleted_at")
  createdAt       DateTime             @default(now()) @map("created_at")
  updatedAt       DateTime             @updatedAt @map("updated_at")
  createdBy       String?              @map("created_by")
  approvedBy      String?              @map("approved_by")

  @@index([tenantId, productId, status])
  @@index([tenantId, createdAt(sort: Desc)])
  @@map("stock_adjustments")
}

// ==========================================
// STOCK RESERVATION
// ==========================================

model StockReservation {
  id                String                @id @default(cuid()) @map("reservation_id")
  tenantId          String                @map("tenant_id")
  stockItemId       String                @map("stock_item_id")
  stockItem         StockItem             @relation(fields: [stockItemId], references: [id])
  reservedQty       Decimal               @map("reserved_qty") @db.Decimal(14, 4)
  targetEntityType  ReservationTargetType @map("target_entity_type")
  targetEntityId    String                @map("target_entity_id") // SalesOrderLine or WorkOrder ID
  validUntil        DateTime              @map("valid_until")
  isReleased        Boolean               @default(false) @map("is_released")
  releasedAt        DateTime?             @map("released_at")

  // Audits
  createdAt         DateTime              @default(now()) @map("created_at")
  createdBy         String?               @map("created_by")

  @@index([tenantId, stockItemId, isReleased])
  @@index([tenantId, validUntil])
  @@map("stock_reservations")
}

// ==========================================
// CYCLE COUNT (STOCK TAKE)
// ==========================================

model CycleCount {
  id              String           @id @default(cuid()) @map("cycle_count_id")
  tenantId        String           @map("tenant_id")
  warehouseId     String           @map("warehouse_id")
  warehouse       Warehouse        @relation(fields: [warehouseId], references: [id])
  scheduleDate    DateTime         @map("schedule_date")
  status          CycleCountStatus @default(SCHEDULED) @map("status")
  completedAt     DateTime?        @map("completed_at")
  notes           String?          @map("notes")

  // Relations
  countLines      CycleCountLine[]

  // Audits and Soft Delete
  isDeleted       Boolean          @default(false) @map("is_deleted")
  deletedAt       DateTime?        @map("deleted_at")
  createdAt       DateTime         @default(now()) @map("created_at")
  updatedAt       DateTime         @updatedAt @map("updated_at")
  createdBy       String?          @map("created_by")

  @@index([tenantId, warehouseId, status])
  @@index([tenantId, scheduleDate])
  @@map("cycle_counts")
}

model CycleCountLine {
  id              String      @id @default(cuid()) @map("count_line_id")
  tenantId        String      @map("tenant_id")
  cycleCountId    String      @map("cycle_count_id")
  cycleCount      CycleCount  @relation(fields: [cycleCountId], references: [id])
  locationId      String      @map("location_id")
  location        Location    @relation(fields: [locationId], references: [id])
  productId       String      @map("product_id") // Links to Product Master
  batchId         String?     @map("batch_id")
  batch           Batch?      @relation(fields: [batchId], references: [id])
  systemQty       Decimal     @map("system_qty") @db.Decimal(14, 4) // Snapshot at count start
  countedQty      Decimal?    @map("counted_qty") @db.Decimal(14, 4) // Physical count result
  varianceQty     Decimal?    @map("variance_qty") @db.Decimal(14, 4) // countedQty - systemQty
  isRecounted     Boolean     @default(false) @map("is_recounted")
  countedBy       String?     @map("counted_by")
  countedAt       DateTime?   @map("counted_at")

  // Audits and Soft Delete
  isDeleted       Boolean     @default(false) @map("is_deleted")
  deletedAt       DateTime?   @map("deleted_at")
  createdAt       DateTime    @default(now()) @map("created_at")

  @@index([tenantId, cycleCountId])
  @@index([tenantId, locationId, productId])
  @@map("cycle_count_lines")
}
```

---

## 2. Model Integrity Summary

| Model | Purpose | Unique Constraints | Key Indexes |
|---|---|---|---|
| `Warehouse` | Physical storage facility | `(tenantId, warehouseCode)` | `(tenantId, isActive)` |
| `Location` | Bin / Rack / Shelf | `(tenantId, locationCode)` | `(tenantId, warehouseId)` |
| `Batch` | Lot traceability | `(tenantId, productId, batchNumber)` | `(tenantId, expiryDate)` |
| `SerialNumber` | Unit-level traceability | `(tenantId, productId, serialNumber)` | `(tenantId, status)` |
| `StockItem` | Real-time balance | `(tenantId, locationId, productId, batchId)` | `(tenantId, productId)` |
| `StockMovement` | Immutable audit ledger | None | `(tenantId, productId, transactionTime DESC)` |
| `StockAdjustment` | Correction voucher | None | `(tenantId, productId, status)` |
| `StockReservation` | Allocation hold | None | `(tenantId, stockItemId, isReleased)` |
| `CycleCount` | Stock take header | None | `(tenantId, warehouseId, status)` |
| `CycleCountLine` | Individual item count | None | `(tenantId, locationId, productId)` |

> [!NOTE]
> `StockMovement` is strictly append-only. No `updatedAt` or soft delete fields are intentional — corrections are made by posting new adjustment entries to maintain a clean audit trail.

---
*Prepared by the Inventory Schema Engineering team – June 2026.*
