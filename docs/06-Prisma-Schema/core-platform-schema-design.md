# Core Platform Database Schema Design

This document details the logical database design for the **Core Platform** of the multi-tenant SaaS ERP. It outlines the schema architecture, entities, attributes, relationships, indexing, and isolation strategies before code or Prisma syntax is generated.

---

## 1. Tenancy, Organization & Hierarchy

### 1.1 Tenant
* **Purpose**: Represents the top-level SaaS account (subscriber workspace).
* **Responsibilities**: Encapsulates all data, billing profiles, and configurations for a corporate subscriber.
* **Relationships**:
  * One-to-Many with `Company` (a tenant can own multiple legal companies/subsidiaries).
  * One-to-Many with `UserAccount` (admin and standard users).
  * One-to-Many with `Subscription` (licensing periods).
  * One-to-Many with `TenantSetting` (tenant-specific preferences).
* **Ownership**: System Root (SaaS Platform).
* **Mandatory Attributes**: `tenant_id` (PK), `corporate_name`, `subdomain`, `base_currency`, `status` (Active, Suspended, Archived), `created_at`, `updated_at`.
* **Optional Attributes**: `legal_name`, `tax_identifier` (PAN/GSTIN), `contact_email`, `contact_phone`, `address_line_1`, `address_line_2`, `city`, `state`, `postal_code`.
* **Audit Fields**: `created_at`, `updated_at`.
* **Multi-Tenant Strategy**: System Root.
* **Index Recommendations**: Unique index on `subdomain` (for fast tenant routing at login).

### 1.2 Company
* **Purpose**: Represents a distinct legal business entity (company) owned by the tenant.
* **Responsibilities**: Houses the financial general ledger, primary billing identity, and legal registrations.
* **Relationships**:
  * Many-to-One with `Tenant`.
  * One-to-Many with `Branch` (a company operates across multiple branches).
  * One-to-Many with `GLAccount` (Chart of Accounts is owned by the legal company).
* **Ownership**: Owned by `Tenant` aggregate.
* **Mandatory Attributes**: `company_id` (PK), `tenant_id` (FK), `company_name`, `legal_name`, `base_currency`, `created_at`, `updated_at`.
* **Optional Attributes**: `gstin` (Indian GST number), `cin` (Corporate Identity Number), `registered_address`, `logo_url`.
* **Audit Fields**: `created_at`, `updated_at`, `created_by`, `updated_by`.
* **Multi-Tenant Strategy**: Isolated by `tenant_id`.
* **Index Recommendations**: Composite index on `(tenant_id, company_id)`.

### 1.3 Branch
* **Purpose**: Represents a geographic office, warehouse, or commercial branch of a company.
* **Responsibilities**: Governs local inventory sales, regional billing, and tax billing locations (for CGST/SGST splitting).
* **Relationships**:
  * Many-to-One with `Company`.
  * One-to-Many with `Plant` (a branch can manage multiple manufacturing sites).
* **Ownership**: Owned by `Company` aggregate.
* **Mandatory Attributes**: `branch_id` (PK), `company_id` (FK), `tenant_id` (FK), `branch_name`, `state_code` (GST State code), `created_at`, `updated_at`.
* **Optional Attributes**: gstin (branch-specific GST registration), `address`, `city`, `postal_code`, `branch_manager_id`.
* **Audit Fields**: `created_at`, `updated_at`, `created_by`, `updated_by`.
* **Multi-Tenant Strategy**: Scoped by `tenant_id` and `company_id`.
* **Index Recommendations**: Composite index on `(tenant_id, company_id, branch_id)`.

### 1.4 Plant
* **Purpose**: Represents a physical manufacturing facility or shop floor site.
* **Responsibilities**: Manages machine routings, production orders, and direct labor attendance.
* **Relationships**:
  * Many-to-One with `Branch`.
  * One-to-Many with `Warehouse` (a plant houses stock warehouses).
  * One-to-Many with `Equipment` (machinery located in the plant).
* **Ownership**: Owned by `Branch` aggregate.
* **Mandatory Attributes**: `plant_id` (PK), `branch_id` (FK), `tenant_id` (FK), `plant_name`, `created_at`, `updated_at`.
* **Optional Attributes**: `address`, `coordinates`, `plant_status` (Active, Inactive).
* **Audit Fields**: `created_at`, `updated_at`, `created_by`, `updated_by`.
* **Multi-Tenant Strategy**: Scoped by `tenant_id`.
* **Index Recommendations**: Composite index on `(tenant_id, branch_id, plant_id)`.

---

## 2. Security, Identities & RBAC

### 2.1 User
* **Purpose**: Identity credential holder representing employees or system roles.
* **Responsibilities**: Handles user credentials, MFA status, and links to employee profiles.
* **Relationships**:
  * Many-to-One with `Tenant`.
  * One-to-Many with `UserRole` (assigns roles to users).
  * One-to-One with `Employee` (cross-module profile link).
* **Ownership**: Owned by `Tenant` aggregate.
* **Mandatory Attributes**: `user_account_id` (PK), `tenant_id` (FK), `primary_email`, `first_name`, `last_name`, `passphrase_hash`, `passphrase_salt`, `access_status` (Active, Suspended, Closed), `created_at`, `updated_at`.
* **Optional Attributes**: `contact_no`, `profile_image_url`, `last_authenticated_at`, `force_reset_on_login`, `mfa_secret`.
* **Audit Fields**: `created_at`, `updated_at`.
* **Multi-Tenant Strategy**: Isolated by `tenant_id`.
* **Index Recommendations**: Unique composite index on `(tenant_id, primary_email)`.

### 2.2 Role
* **Purpose**: Named collection of rights representing functional job roles (e.g., "Purchase Manager").
* **Responsibilities**: Groups authorization profiles. Can be system-wide templates or tenant-custom roles.
* **Relationships**:
  * Many-to-One with `Tenant` (null `tenant_id` represents global system templates).
  * One-to-Many with `UserRole` (assigns this role to users).
  * One-to-Many with `RolePermission` (permissions assigned to this role).
* **Ownership**: Scoped to `Tenant` (nullable).
* **Mandatory Attributes**: `role_id` (PK), `role_code`, `role_name`, `is_system_role` (boolean), `created_at`, `updated_at`.
* **Optional Attributes**: `role_description`, `tenant_id` (FK).
* **Audit Fields**: `created_at`, `updated_at`, `created_by`, `updated_by`.
* **Multi-Tenant Strategy**: Scoped by `tenant_id` (supports template inheritance when null).
* **Index Recommendations**: Composite index on `(tenant_id, role_code)`.

### 2.3 Permission
* **Purpose**: System-wide permission catalog mapping actions to code resources (e.g., `Sales.Order.Create`).
* **Responsibilities**: Acts as a static lookup system. Static permissions are seeded by system migrations.
* **Relationships**:
  * One-to-Many with `RolePermission` (assigns permission to roles).
* **Ownership**: System Global.
* **Mandatory Attributes**: `permission_id` (PK), `resource_code`, `action_code`, `label_name`, `module_group`.
* **Optional Attributes**: None.
* **Audit Fields**: `created_at`.
* **Multi-Tenant Strategy**: Global read-only.
* **Index Recommendations**: Unique index on `(resource_code, action_code)`.

### 2.4 Module
* **Purpose**: Catalog of functional ERP modules (e.g., Sales, HRMS, Manufacturing).
* **Responsibilities**: Controls module activation based on tenant subscription plans.
* **Relationships**:
  * One-to-Many with `SubscriptionModuleEntitlement` (maps allowed modules to tenant subscription plans).
* **Ownership**: System Global.
* **Mandatory Attributes**: `module_id` (PK), `module_code`, `module_name`, `is_core_module` (boolean).
* **Optional Attributes**: `module_description`.
* **Audit Fields**: `created_at`.
* **Multi-Tenant Strategy**: Global read-only.
* **Index Recommendations**: Unique index on `module_code`.

---

## 3. Subscription & Feature Flags

### 3.1 Subscription
* **Purpose**: Tracks active tenant licensing, tiers, and invoice records.
* **Responsibilities**: Monitors payment status, user seat allocations, and expiry triggers.
* **Relationships**:
  * Many-to-One with `Tenant`.
* **Ownership**: Owned by `Tenant` aggregate.
* **Mandatory Attributes**: `subscription_id` (PK), `tenant_id` (FK), `tier_code` (e.g., Enterprise), `active_from`, `active_to`, `user_license_count`, `billing_cycle`, `status` (Active, PastDue, Expired), `created_at`, `updated_at`.
* **Optional Attributes**: `amount_paid`, `billing_reference_no`.
* **Audit Fields**: `created_at`, `updated_at`.
* **Multi-Tenant Strategy**: Isolated by `tenant_id`.
* **Index Recommendations**: Composite index on `(tenant_id, status)`.

### 3.2 Feature Flag (FeatureToggle)
* **Purpose**: Activates or restricts system behavior (e.g., enabling e-invoicing integrations) based on tenant configuration.
* **Responsibilities**: Controls tenant feature sets dynamically without redeploying code.
* **Relationships**:
  * Many-to-One with `Tenant` (or Global configuration templates).
* **Ownership**: Owned by `Tenant` (nullable for global flags).
* **Mandatory Attributes**: `flag_id` (PK), `flag_code`, `is_enabled` (boolean), `created_at`, `updated_at`.
* **Optional Attributes**: `tenant_id` (FK), `flag_description`.
* **Audit Fields**: `created_at`, `updated_at`, `updated_by`.
* **Multi-Tenant Strategy**: Scoped by `tenant_id` (inherits global values when null).
* **Index Recommendations**: Composite index on `(tenant_id, flag_code)`.

---

## 4. Settings & Configuration

### 4.1 Settings (TenantSetting & UserSetting)
* **Purpose**: Stores configurations for workflows (TenantSetting) and user UI displays (UserSetting).
* **Responsibilities**: Manages parameters like default decimals, automatic email notifications, or theme setups.
* **Relationships**:
  * `TenantSetting` maps Many-to-One to `Tenant`.
  * `UserSetting` maps Many-to-One to `UserAccount`.
* **Ownership**: Owned by `Tenant` or `UserAccount` aggregates.
* **Mandatory Attributes**:
  * `TenantSetting`: `setting_id` (PK), `tenant_id` (FK), `setting_key`, `setting_value`.
  * `UserSetting`: `setting_id` (PK), `user_account_id` (FK), `setting_key`, `setting_value`.
* **Audit Fields**: `updated_at`.
* **Multi-Tenant Strategy**: Scoped by `tenant_id` or `user_account_id`.
* **Index Recommendations**: Unique composite index on `(tenant_id, setting_key)`.

---

## 5. System Observability & Logging

### 5.1 Audit Log (Data Change Audit)
* **Purpose**: Immutable history of database record modifications (INSERT, UPDATE, DELETE).
* **Responsibilities**: Tracks data changes (old value, new value) for audit compliance.
* **Relationships**:
  * Many-to-One with `Tenant`.
  * Many-to-One with `UserAccount` (the modifier).
* **Ownership**: Owned by `Tenant` aggregate.
* **Mandatory Attributes**: `audit_log_id` (PK), `tenant_id` (FK), `user_account_id` (FK), `table_name`, `record_id`, `action_type` (INSERT, UPDATE, DELETE), `timestamp`.
* **Optional Attributes**: `changed_attributes` (JSON representation of old/new values), `ip_address`.
* **Audit Fields**: `timestamp`.
* **Multi-Tenant Strategy**: Isolated by `tenant_id`. Writes are append-only.
* **Index Recommendations**: Composite index on `(tenant_id, table_name, record_id)` for audit trail queries.

### 5.2 Activity Log (User Event Logging)
* **Purpose**: Logs user actions (e.g., successful login, report generated, PDF downloaded).
* **Responsibilities**: Monitors user interaction events for security auditing.
* **Relationships**:
  * Many-to-One with `Tenant`.
  * Many-to-One with `UserAccount`.
* **Ownership**: Owned by `Tenant` aggregate.
* **Mandatory Attributes**: `activity_log_id` (PK), `tenant_id` (FK), `user_account_id` (FK), `event_type`, `event_description`, `timestamp`.
* **Optional Attributes**: `browser_user_agent`, `ip_address`, `request_payload_summary`.
* **Audit Fields**: `timestamp`.
* **Multi-Tenant Strategy**: Isolated by `tenant_id`. Writes are append-only.
* **Index Recommendations**: Composite index on `(tenant_id, user_account_id, timestamp DESC)`.

---

## 6. Utilities & Notifications

### 6.1 Notification
* **Purpose**: Real-time alerts (in-app, email, SMS) pushed to users.
* **Responsibilities**: Coordinates alerts for tasks like pending approvals or production delays.
* **Relationships**:
  * Many-to-One with `UserAccount` (recipient).
* **Ownership**: Owned by `UserAccount`.
* **Mandatory Attributes**: `notification_id` (PK), `recipient_user_id` (FK), `tenant_id` (FK), `title`, `body`, `delivery_channel` (IN_APP, EMAIL, SMS), `is_read` (boolean), `created_at`.
* **Optional Attributes**: `action_url` (UI redirect link), `read_at`.
* **Audit Fields**: `created_at`.
* **Multi-Tenant Strategy**: Isolated by `tenant_id`.
* **Index Recommendations**: Composite index on `(tenant_id, recipient_user_id, is_read)`.

### 6.2 File Storage (FileAttachment Metadata)
* **Purpose**: Metadata logs for files stored in external object storage (e.g., AWS S3, Azure Blob).
* **Responsibilities**: Resolves asset URLs, validates files, and links attachments to records.
* **Relationships**:
  * Many-to-One with `Tenant`.
  * Many-to-One with `UserAccount` (uploader).
* **Ownership**: Owned by `Tenant` aggregate.
* **Mandatory Attributes**: `attachment_id` (PK), `tenant_id` (FK), `file_name`, `mime_type`, `file_size_bytes`, `storage_key` (path in S3), `uploaded_by_user_id` (FK), `created_at`.
* **Optional Attributes**: `associated_entity_type` (e.g., `SalesOrder`), `associated_entity_id`.
* **Audit Fields**: `created_at`.
* **Multi-Tenant Strategy**: Isolated by `tenant_id`.
* **Index Recommendations**: Composite index on `(tenant_id, associated_entity_type, associated_entity_id)`.

### 6.3 Number Series (SequenceTracker)
* **Purpose**: Generates tenant-specific, sequential document serial numbers (e.g., `INV-2026-0001`).
* **Responsibilities**: Manages serial numbering counters for each tenant without database locks.
* **Relationships**:
  * Many-to-One with `Tenant`.
* **Ownership**: Owned by `Tenant` aggregate.
* **Mandatory Attributes**: `sequence_tracker_id` (PK), `tenant_id` (FK), `document_type` (e.g., `SALES_ORDER`), `financial_year`, `prefix`, `current_value` (integer), `padding_width`, `updated_at`.
* **Optional Attributes**: `suffix`.
* **Audit Fields**: `updated_at`.
* **Multi-Tenant Strategy**: Scoped by `tenant_id`.
* **Index Recommendations**: Unique composite index on `(tenant_id, document_type, financial_year)`.

---

## 7. Scalability & Security Reviews

### Partitioning Strategy
For tables that experience high write volume (such as `audit_logs` and `activity_logs`), the database engine should implement **declarative partitioning** by range, using the combination of `(tenant_id, timestamp)` as the partition key. This prevents massive tables from degrading search speeds over time.

### Data Isolation
To guarantee data isolation, the database routing layer must enforce the prefixing of every query with the active `tenant_id`. Database connections for tenant transactions should be scoped to this tenant context dynamically.

---
*Prepared by the Core Platform Architecture team – June 2026.*
