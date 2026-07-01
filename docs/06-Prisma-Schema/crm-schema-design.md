# CRM Database Schema Design

This document details the logical database design for the **Customer Relationship Management (CRM)** module of the multi-tenant SaaS ERP. It outlines the schema architecture, entities, attributes, relationships, indexing, and business rules before code is generated.

---

## 1. CRM Bounded Context Schema Mappings

### 1.1 Lead
* **Purpose**: Captures raw prospect information before qualification.
* **Responsibilities**: Stores initial interest profiles, contact details, lead source, and conversion progress.
* **Relationships**:
  * Many-to-One with `Source` (acquisition channel).
  * Many-to-One with `Campaign` (marketing campaign association).
  * Many-to-One with `SalesPerson` (assigned representative).
  * One-to-Many with `Activity` (touchpoints logged).
  * One-to-Many with `FollowUp` (pending tasks).
* **Ownership**: Bounded Context Root (Lead Aggregate).
* **Business Rules**:
  * A lead must begin in `NEW` status.
  * Conversion to a qualified state requires a designated primary email and phone.
  * Qualification triggers the atomic creation of a `CustomerAccount`, `Contact`, and optionally a sales `Opportunity`.
* **Attributes**:
  * *Mandatory*: `lead_id` (PK), `tenant_id` (FK), `company_name`, `contact_name`, `email`, `phone`, `status` (New, Contacted, Qualified, Disqualified), `is_deleted`.
  * *Optional*: `budget_est`, `requirements_notes`, `source_id` (FK), `campaign_id` (FK), `assigned_rep_id` (FK).
* **Audit Fields**: `created_at`, `updated_at`, `created_by`, `updated_by`.
* **Multi-Tenant Strategy**: Isolated by `tenant_id`.
* **Index Recommendations**: Composite index on `(tenant_id, status)` and `(tenant_id, email)`.

### 1.2 Opportunity
* **Purpose**: Tracks qualified deals through the sales pipeline.
* **Responsibilities**: Monitors deal size, win probability, closure targets, and sales stages.
* **Relationships**:
  * Many-to-One with `CustomerAccount` (parent buyer organization).
  * Many-to-One with `SalesPerson` (owner).
  * Many-to-One with `Campaign` (marketing touchpoint).
  * One-to-Many with `Quotation` (proposals generated).
* **Ownership**: Owned by `CustomerAccount` aggregate root.
* **Business Rules**:
  * Expected closure date must be greater than or equal to the opportunity creation date.
  * Win probability is bounded by the current sales pipeline stage.
  * Once set to `CLOSED_WON`, deal parameters (size, close date) are locked.
* **Attributes**:
  * *Mandatory*: `opportunity_id` (PK), `customer_account_id` (FK), `tenant_id` (FK), `deal_title`, `deal_size`, `stage` (Qualification, Proposal, Negotiation, ClosedWon, ClosedLost), `win_probability_pct`, `expected_close_date`.
  * *Optional*: `campaign_id` (FK), `assigned_rep_id` (FK), `loss_reason_notes`.
* **Audit Fields**: `created_at`, `updated_at`, `created_by`, `updated_by`.
* **Multi-Tenant Strategy**: Isolated by `tenant_id`.
* **Index Recommendations**: Composite index on `(tenant_id, customer_account_id, stage)`.

### 1.3 Customer (B2B Customer Account)
* **Purpose**: The master database of qualified business buyers.
* **Responsibilities**: Houses billing settings, Indian GST registers, and corporate credit limits.
* **Relationships**:
  * One-to-Many with `Contact` (customer representatives).
  * One-to-Many with `Opportunity` (linked sales pipeline).
  * One-to-Many with `SalesOrder` (cross-module fulfillment).
* **Ownership**: Root Aggregate (`CustomerAccount`).
* **Business Rules**:
  * GSTIN format validation (matching Indian GSTIN rules) must succeed before B2B flag is active.
  * If status is `BLOCKED`, the application blocks the creation of new sales orders.
* **Attributes**:
  * *Mandatory*: `customer_account_id` (PK), `tenant_id` (FK), `account_code`, `organization_name`, `status` (Active, Suspended, Blocked), `credit_limit`, `credit_period_days`, `billing_address`.
  * *Optional*: `trade_name`, `gstin`, `shipping_address`, `segment_id` (FK).
* **Audit Fields**: `created_at`, `updated_at`, `created_by`, `updated_by`.
* **Multi-Tenant Strategy**: Isolated by `tenant_id`.
* **Index Recommendations**: Unique composite index on `(tenant_id, account_code)` and status index on `(tenant_id, status)`.

### 1.4 Contact
* **Purpose**: Directory of individuals representing Customer Accounts.
* **Responsibilities**: Contains name, email, phone, and role designations within the buyer firm.
* **Relationships**:
  * Many-to-One with parent `CustomerAccount`.
* **Ownership**: Part of `CustomerAccount` aggregate.
* **Business Rules**:
  * An account must have at least one contact.
  * Only one contact per account can be flagged as `IsPrimaryContact = true`.
* **Attributes**:
  * *Mandatory*: `contact_id` (PK), `customer_account_id` (FK), `tenant_id` (FK), `full_name`, `primary_email`, `direct_phone`, `is_primary_contact`.
  * *Optional*: `job_title`, `alt_email`.
* **Audit Fields**: `created_at`, `updated_at`.
* **Multi-Tenant Strategy**: Isolated by `tenant_id`.
* **Index Recommendations**: Composite index on `(tenant_id, customer_account_id)`.

### 1.5 Activity (Sales Activity Log)
* **Purpose**: Chronological log of communication (calls, emails, meetings, demos) with prospects.
* **Responsibilities**: Documents meeting minutes, follow-up actions, and contact interactions.
* **Relationships**:
  * Many-to-One with `Lead` (optional).
  * Many-to-One with `Opportunity` (optional).
  * Many-to-One with `CustomerAccount` (optional).
  * Many-to-One with `SalesPerson` (author).
* **Ownership**: Append-only log scoped to `Tenant`.
* **Business Rules**:
  * Logs are immutable. Once written and saved, they cannot be updated or deleted.
* **Attributes**:
  * *Mandatory*: `activity_id` (PK), `tenant_id` (FK), `activity_type` (CALL, EMAIL, MEETING, DEMO), `sales_person_id` (FK), `completed_at`, `notes_summary`.
  * *Optional*: `lead_id` (FK), `opportunity_id` (FK), `customer_account_id` (FK).
* **Audit Fields**: `created_at`, `created_by`.
* **Multi-Tenant Strategy**: Isolated by `tenant_id`.
* **Index Recommendations**: Composite index on `(tenant_id, lead_id)` and `(tenant_id, opportunity_id)`.

### 1.6 Follow Up (Task / Reminder)
* **Purpose**: Task reminders for sales representatives.
* **Responsibilities**: Generates alert notifications for overdue follow-ups.
* **Relationships**:
  * Many-to-One with `Lead` (optional), `Opportunity` (optional), or `CustomerAccount` (optional).
  * Many-to-One with `UserAccount` (assigned salesperson).
* **Ownership**: Owned by `Tenant` workspace.
* **Business Rules**:
  * Completed follow-ups require a completion timestamp.
  * Overdue tasks float to the top of notification queues.
* **Attributes**:
  * *Mandatory*: `follow_up_id` (PK), `tenant_id` (FK), `task_description`, `due_date`, `status` (PENDING, COMPLETED), `assigned_user_id` (FK).
  * *Optional*: `lead_id` (FK), `opportunity_id` (FK), `customer_account_id` (FK), `completed_at`.
* **Audit Fields**: `created_at`, `updated_at`.
* **Multi-Tenant Strategy**: Scoped by `tenant_id`.
* **Index Recommendations**: Composite index on `(tenant_id, status, due_date)`.

### 1.7 Quotation (Sales Proposal)
* **Purpose**: Commercial quote document mapping pricing, quantities, and valid dates.
* **Responsibilities**: Prints customer offers and links to sales order generation.
* **Relationships**:
  * Many-to-One with `CustomerAccount`.
  * Many-to-One with `Opportunity` (optional).
  * One-to-Many with `QuotationLine` (item detail configuration).
* **Ownership**: Root aggregate (`Quotation`).
* **Business Rules**:
  * Quotation status transitions from `DRAFT` to `SENT`, then `ACCEPTED` or `REJECTED`.
  * Expired quotes (`ExpiryDate < CurrentDate`) cannot be accepted or converted to a SalesOrder.
* **Attributes**:
  * *Mandatory*: `quote_id` (PK), `tenant_id` (FK), `customer_account_id` (FK), `quote_number`, `expiry_date`, `total_amount`, `status` (Draft, Sent, Accepted, Rejected, Expired).
  * *Optional*: `opportunity_id` (FK), `terms_conditions_notes`.
* **Audit Fields**: `created_at`, `updated_at`, `created_by`, `updated_by`.
* **Multi-Tenant Strategy**: Isolated by `tenant_id`.
* **Index Recommendations**: Unique composite index on `(tenant_id, quote_number)`.

### 1.8 Source
* **Purpose**: Directory of lead acquisition channels (e.g., website, cold call, trade show).
* **Responsibilities**: Analyzes pipeline conversion rates by channel.
* **Relationships**:
  * One-to-Many with `Lead`.
* **Ownership**: Scoped to `Tenant` (supports system templates when `tenant_id` is null).
* **Business Rules**:
  * Pre-seeded system codes (e.g., `WEBSITE`) are read-only and cannot be deleted.
* **Attributes**:
  * *Mandatory*: `source_id` (PK), `source_code`, `source_name`, `is_system_defined`.
  * *Optional*: `tenant_id` (FK).
* **Audit Fields**: `created_at`.
* **Multi-Tenant Strategy**: Scoped by `tenant_id` (null references are shared).
* **Index Recommendations**: Composite index on `(tenant_id, source_code)`.

### 1.9 Campaign
* **Purpose**: Marketing campaign tracking.
* **Responsibilities**: Tracks campaign status and actual marketing costs to evaluate ROI.
* **Relationships**:
  * One-to-Many with `Lead`.
  * One-to-Many with `Opportunity`.
* **Ownership**: Owned by `Tenant` workspace.
* **Business Rules**:
  * Campaign `ActualCost` cannot be logged as a negative value.
  * Start date must precede the campaign end date.
* **Attributes**:
  * *Mandatory*: `campaign_id` (PK), `tenant_id` (FK), `campaign_name`, `start_date`, `end_date`, `budget_cost`, `actual_cost`, `status` (Planned, Active, Completed, Cancelled).
  * *Optional*: `campaign_description`.
* **Audit Fields**: `created_at`, `updated_at`, `created_by`, `updated_by`.
* **Multi-Tenant Strategy**: Isolated by `tenant_id`.
* **Index Recommendations**: Composite index on `(tenant_id, status)`.

### 1.10 Sales Person
* **Purpose**: Profile directory matching user accounts to sales roles.
* **Responsibilities**: Logs quotas and commissions to calculate pipeline incentives.
* **Relationships**:
  * Many-to-One with `UserAccount` (links to security identity).
  * One-to-Many with `Opportunity` and `Lead` (ownership assignments).
* **Ownership**: Owned by `Tenant` workspace.
* **Business Rules**:
  * Quota targets must be defined in the tenant's base currency.
  * Salesperson status is automatically disabled if the linked `UserAccount` is suspended.
* **Attributes**:
  * *Mandatory*: `sales_person_id` (PK), `tenant_id` (FK), `user_account_id` (FK), `is_active`, `commission_rate_pct`.
  * *Optional*: `quota_target_amount`.
* **Audit Fields**: `created_at`, `updated_at`.
* **Multi-Tenant Strategy**: Isolated by `tenant_id`.
* **Index Recommendations**: Unique composite index on `(tenant_id, user_account_id)`.

---
*Prepared by the CRM Solution Architecture team – June 2026.*
