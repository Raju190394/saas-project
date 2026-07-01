# Inventory Database Schema Design

This document details the logical database design for the **Inventory & Warehouse** module of the multi-tenant SaaS ERP. It outlines the schema architecture, entities, attributes, relationships, indexing, and business rules before code is generated.

---

## 1. Inventory Bounded Context Schema Mappings

### 1.1 Warehouse
* **Purpose**: Represents physical buildings, plants, or contractor storage locations.
* **Responsibilities**: Identifies warehousing zones and governs warehouse-level deactivation rules.
* **Relationships**:
  * One-to-Many with `Location` (bins, racks, shelves).
  * One-to-Many with `StockItem` (inventories housed).
  * One-to-Many with `StockMovement` (ledger transactions).
* **Ownership**: Bounded Context Root (Warehouse Aggregate).
* **Business Rules**:
  * Warehouse codes must be unique within the tenant.
  * Setting a warehouse to inactive blocks new stock movement bookings.
* **Attributes**:
  * *Mandatory*: `warehouse_id` (PK), `tenant_id` (FK), `warehouse_code`, `warehouse_name`, `warehouse_type` (RawMaterial, FinishedGoods, Quarantine, Subcontractor), `is_active`.
  * *Optional*: `address`, `city`, `postal_code`, `contact_no`.
* **Audit Fields**: `created_at`, `updated_at`, `created_by`, `updated_by`.
* **Multi-Tenant Strategy**: Isolated by `tenant_id`.
* **Index Recommendations**: Unique composite index on `(tenant_id, warehouse_code)`.

### 1.2 Stock (StockItem)
* **Purpose**: Tracks the physical quantity of products inside specific warehouse locations.
* **Responsibilities**: Logs current on-hand levels, reserved allocations, and calculates net available quantities.
* **Relationships**:
  * Many-to-One with `Product` (Master Data).
  * Many-to-One with `Location` (specific storage bin).
  * Many-to-One with `Batch` (optional lot context).
  * One-to-Many with `StockReservation` (held stock locks).
* **Ownership**: Bounded Context Root (StockItem Aggregate).
* **Business Rules**:
  * On-hand inventory quantities cannot go below zero.
  * `QtyAvailable` is a calculated value: `QtyOnHand` - `QtyReserved`.
* **Attributes**:
  * *Mandatory*: `stock_item_id` (PK), `tenant_id` (FK), `product_id` (FK), `location_id` (FK), `qty_on_hand`, `qty_reserved` (default 0), `qty_available`.
  * *Optional*: `batch_id` (FK).
* **Audit Fields**: `created_at`, `updated_at`.
* **Multi-Tenant Strategy**: Isolated by `tenant_id`.
* **Index Recommendations**: Unique composite index on `(tenant_id, location_id, product_id, batch_id)` (prevents duplicate stock rows for the same product, batch, and bin).

### 1.3 Batch
* **Purpose**: Groups inventory items by manufacturing date or purchase shipment for traceability.
* **Responsibilities**: Monitors expiration dates and isolation tags (e.g., quarantining failed lots).
* **Relationships**:
  * Many-to-One with `Product`.
  * One-to-Many with `StockItem` (inventories referencing the batch).
  * One-to-Many with `StockMovement` (ledger transactions).
* **Ownership**: Bounded Context Root (Batch Aggregate).
* **Business Rules**:
  * Expired or quarantined batches cannot be selected for sales dispatch or production.
* **Attributes**:
  * *Mandatory*: `batch_id` (PK), `tenant_id` (FK), `product_id` (FK), `batch_number`, `mfg_date`, `status` (Active, Quarantined, Expired).
  * *Optional*: `expiry_date`.
* **Audit Fields**: `created_at`, `updated_at`, `created_by`.
* **Multi-Tenant Strategy**: Isolated by `tenant_id`.
* **Index Recommendations**: Unique composite index on `(tenant_id, product_id, batch_number)`.

### 1.4 Serial
* **Purpose**: Tracks individual, single-unit instances of products (e.g., electric motors or machinery).
* **Responsibilities**: Monitors individual serial status changes from receipt to dispatch or scrap.
* **Relationships**:
  * Many-to-One with `Product`.
  * Many-to-One with `StockItem` (current inventory home).
* **Ownership**: Part of `StockItem` or `Product` aggregate.
* **Business Rules**:
  * Serial numbers must be unique for a given product within the tenant.
* **Attributes**:
  * *Mandatory*: `serial_id` (PK), `tenant_id` (FK), `product_id` (FK), `serial_number`, `status` (InStock, Dispatched, Scrapped).
  * *Optional*: `stock_item_id` (FK).
* **Audit Fields**: `created_at`, `updated_at`.
* **Multi-Tenant Strategy**: Isolated by `tenant_id`.
* **Index Recommendations**: Unique composite index on `(tenant_id, product_id, serial_number)`.

### 1.5 Stock Movement (Stock Ledger)
* **Purpose**: Append-only audit ledger documenting every physical stock transaction.
* **Responsibilities**: Records inventory logs to ensure historical balances can be audited.
* **Relationships**:
  * Many-to-One with `Product`.
  * Many-to-One with `Location` (both source and destination).
  * Many-to-One with `Batch` (optional).
* **Ownership**: Append-only log scoped to `Tenant`.
* **Business Rules**:
  * Stock Ledger entries are strictly immutable. Correction requires posting a new adjustment transaction.
* **Attributes**:
  * *Mandatory*: `movement_id` (PK), `tenant_id` (FK), `product_id` (FK), `movement_type` (PurchaseReceipt, SalesDispatch, ProductionIssue, ProductionReceipt, Transfer, Adjustment), `quantity`, `transaction_time`.
  * *Optional*: `src_location_id` (FK), `dest_location_id` (FK), `batch_id` (FK), `reference_doc_type` (e.g., `GRN`), `reference_doc_id`.
* **Audit Fields**: `transaction_time`, `created_by`.
* **Multi-Tenant Strategy**: Isolated by `tenant_id`.
* **Index Recommendations**: Composite index on `(tenant_id, product_id, transaction_time DESC)`.

### 1.6 Adjustment (Stock Adjustment Voucher)
* **Purpose**: Records inventory modifications correcting stock counts.
* **Responsibilities**: Logs reason codes and value adjustments for inventory write-offs or audits.
* **Relationships**:
  * Many-to-One with `Product`.
  * Many-to-One with `Location`.
  * Many-to-One with `Batch` (optional).
* **Ownership**: Bounded Context Root (Adjustment Aggregate).
* **Business Rules**:
  * Negative adjustments cannot exceed the current available quantity on hand.
  * Adjustments exceeding X value (tenant-defined) require manager approval.
* **Attributes**:
  * *Mandatory*: `adjustment_id` (PK), `tenant_id` (FK), `product_id` (FK), `location_id` (FK), `adjusted_qty`, `reason_code` (e.g., Shrinkage, Damage, Audit), `status` (Draft, Approved, Rejected).
  * *Optional*: `batch_id` (FK), `value_adjustment_amount`.
* **Audit Fields**: `created_at`, `updated_at`, `created_by`, `approved_by`.
* **Multi-Tenant Strategy**: Isolated by `tenant_id`.
* **Index Recommendations**: Composite index on `(tenant_id, product_id, status)`.

### 1.7 Reservation (Stock Reservation)
* **Purpose**: Holds stock quantities for sales orders or production.
* **Responsibilities**: Prevents double-allocation of stock.
* **Relationships**:
  * Many-to-One with `StockItem`.
* **Ownership**: Part of `StockItem` lifecycle.
* **Business Rules**:
  * Reservation volume cannot exceed the target StockItem's available quantity.
  * Reservations auto-expire based on the `ValidUntil` timestamp.
* **Attributes**:
  * *Mandatory*: `reservation_id` (PK), `tenant_id` (FK), `stock_item_id` (FK), `reserved_qty`, `target_entity_type` (SalesOrderLine, WorkOrder), `target_entity_id`, `valid_until`.
  * *Optional*: None.
* **Audit Fields**: `created_at`.
* **Multi-Tenant Strategy**: Isolated by `tenant_id`.
* **Index Recommendations**: Composite index on `(tenant_id, stock_item_id)`.

### 1.8 Cycle Count (Stock Take)
* **Purpose**: Manages physical inventory checks.
* **Responsibilities**: Freezes inventory adjustments for target zones and documents counts.
* **Relationships**:
  * Many-to-One with `Warehouse`.
  * One-to-Many with `CycleCountLine` (counted items detail).
* **Ownership**: Bounded Context Root (CycleCount Aggregate).
* **Business Rules**:
  * When a Cycle Count is set to `IN_PROGRESS`, warehouse locations mapped to the count are locked from transfers or dispatches.
  * Discrepancies generate automatic `StockAdjustment` vouchers upon count closure.
* **Attributes**:
  * *Mandatory*: `cycle_count_id` (PK), `tenant_id` (FK), `warehouse_id` (FK), `schedule_date`, `status` (Scheduled, InProgress, Completed, Cancelled).
  * *Optional*: `completed_at`, `notes`.
* **Audit Fields**: `created_at`, `updated_at`, `created_by`.
* **Multi-Tenant Strategy**: Isolated by `tenant_id`.
* **Index Recommendations**: Composite index on `(tenant_id, warehouse_id, status)`.

---
*Prepared by the Inventory ERP Solution Architecture team – June 2026.*
