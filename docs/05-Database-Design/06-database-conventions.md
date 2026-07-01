# 06 – Database Naming Conventions

This document establishes the database naming conventions for the multi-tenant SaaS ERP. Adhering to these standards ensures structural consistency across PostgreSQL, MySQL, and Prisma ORM schemas.

---

## 1. Table Naming Conventions

* **Format**: Pluralized, lower case, snake_case.
* **Guideline**: Table names must represent the plural form of the domain entity they map to.
* **Examples**:
  * `tenants`
  * `user_accounts`
  * `sales_orders`
  * `sales_order_lines`
  * `inventory_items`
* **Junction Tables**: For many-to-many relationship tables, name the table by combining the singular names of both tables in alphabetical order, separated by an underscore (e.g., `role_permissions` instead of `permission_roles`).

---

## 2. Column Naming Conventions

* **Format**: Singular, lower case, snake_case.
* **Guideline**: Column names must describe their business or system purpose without repeating the table name.
* **Examples**:
  * `first_name` (not `user_first_name`)
  * `order_date` (not `so_date`)
  * `gross_total_amount` (not `gross_total`)

---

## 3. Key Naming Conventions

### Primary Keys (PK)
* **Format**: Singular name of the entity followed by `_id`.
* **Guideline**: Avoid using generic `id` as the physical column name. Explicit naming prevents ambiguity during SQL join queries.
* **Examples**:
  * `tenant_id` in the `tenants` table.
  * `user_account_id` in the `user_accounts` table.
  * `sales_order_id` in the `sales_orders` table.

### Foreign Keys (FK)
* **Format**: `[singular_parent_table_name]_id`.
* **Guideline**: The foreign key column name must match the primary key column name of the referenced parent table exactly.
* **Examples**:
  * `tenant_id` referencing `tenants(tenant_id)`.
  * `sales_order_id` referencing `sales_orders(sales_order_id)`.
* **Role/Self-Referential Aliasing**: If a table has multiple foreign keys referencing the same parent table, prefix the foreign key with a role description.
  * Example: `created_by_user_id` and `approved_by_user_id` both referencing `user_accounts(user_account_id)`.

---

## 4. Multi-Tenant Conventions

* **Column Name**: `tenant_id` (representing the owning tenant).
* **Placement**: The `tenant_id` column must be placed immediately after the primary key column in the physical column order.
* **Constraint**: Must be defined as a required/mandatory field on all tenant-scoped tables.
* **Shared/Global Tables**: Global master reference tables (e.g., system permissions, tax codes) do not include the `tenant_id` column.

---

## 5. Soft Delete Conventions

To preserve historical audit logs and comply with Indian accounting/corporate audit rules, records are marked as deleted rather than physically removed from the database.

* **Flags**:
  * `is_deleted`: A boolean column defaults to `false`. Set to `true` when a record is soft-deleted.
  * `deleted_at`: A nullable timestamp column that stores the date and time when the soft delete was executed.
* **Query Filter**: The application layer must automatically append `is_deleted = false` to all select queries.

---

## 6. Audit & Timestamp Conventions

Standardized columns track record changes and maintain system audit trails.

* **Timestamps**:
  * `created_at`: Required timestamp indicating record creation. Defaults to the current UTC timestamp (`CURRENT_TIMESTAMP`).
  * `updated_at`: Required timestamp indicating the last update. Refreshed automatically by database triggers or the ORM on update.
  * *Standard*: All dates and times must be stored in UTC format. Timezone conversions must be handled in the Presentation (UI) layer.
* **User Identifiers**:
  * `created_by`: Stores the `user_account_id` of the user who created the record.
  * `updated_by`: Stores the `user_account_id` of the user who last modified the record.

---

## 7. Enum Strategy

Enums are used to enforce state structures (e.g., Order Status, Leave Approval State).

* **Strategy**: **Varchar/String Column with Application Validation** (instead of database-native ENUM types).
* **Rationale**:
  * *Portability*: Avoids database-specific type syntax, making it easier to transition between PostgreSQL, MySQL, or SQL Server.
  * *Upgradability*: Standard string columns allow adding new state values during application upgrades without running complex `ALTER TYPE` database migrations.
* **Format**: All Enum values stored in the database must be in UPPERCASE_SNAKE_CASE.
* **Examples**:
  * `PENDING_APPROVAL`
  * `APPROVED`
  * `UNDER_INSPECTION`

---

## 8. Summary Checklist for Schema Design
1. Is the table name lowercase snake_case and plural? (`sales_orders`)
2. Is the primary key named `[table_singular]_id`? (`sales_order_id`)
3. Does the first column after the primary key represent the tenant? (`tenant_id`)
4. Are foreign keys explicitly typed as `[parent_table_singular]_id`? (`customer_account_id`)
5. Are `created_at` and `updated_at` present and set to UTC?
6. Are soft-delete columns (`is_deleted`, `deleted_at`) defined?
7. Are status enums stored as varchar strings in UPPERCASE?

---
*Document produced by the ERP Architecture team – June 2026.*
