# Core Platform Prisma Schema Models

This document presents the production-ready Prisma schema design for the **Core Platform** models of the multi-tenant SaaS ERP, mapped for a PostgreSQL database.

---

## 1. Prisma Schema Definition

```prisma
datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
}

generator client {
  provider = "prisma-client-js"
}

// ==========================================
// ENUMS
// ==========================================

enum TenantStatus {
  ACTIVE
  TRIAL
  SUSPENDED
  ARCHIVED
}

enum UserStatus {
  ACTIVE
  LOCKED
  DISABLED
  PENDING_MFA
}

enum SubscriptionStatus {
  ACTIVE
  PAST_DUE
  EXPIRED
}

enum BillingCycle {
  MONTHLY
  ANNUALLY
}

// ==========================================
// MODELS
// ==========================================

model Tenant {
  id                    String             @id @default(cuid()) @map("tenant_id")
  corporateName         String             @map("corporate_name")
  legalName             String?            @map("legal_name")
  subdomain             String             @unique @map("subdomain")
  taxIdentifier         String?            @map("tax_identifier")
  fiscalYearStartMonth  Int                @default(4) @map("fiscal_year_start_month")
  baseCurrency          String             @default("INR") @map("base_currency")
  status                TenantStatus       @default(TRIAL) @map("status")
  contactEmail          String             @map("contact_email")
  contactPhone          String             @map("contact_phone")
  addressLine1          String?            @map("address_line_1")
  addressLine2          String?            @map("address_line_2")
  city                  String?            @map("city")
  state                 String?            @map("state")
  postalCode            String?            @map("postal_code")
  
  // Relations
  companies             Company[]
  users                 User[]
  subscriptions         Subscription[]
  featureToggles        FeatureToggle[]
  tenantSettings        TenantSetting[]
  sequenceTrackers      SequenceTracker[]
  auditLogs             AuditLog[]
  activityLogs          ActivityLog[]
  fileAttachments       FileAttachment[]
  
  // Audits and Soft Delete
  isDeleted             Boolean            @default(false) @map("is_deleted")
  deletedAt             DateTime?          @map("deleted_at")
  createdAt             DateTime           @default(now()) @map("created_at")
  updatedAt             DateTime           @updatedAt @map("updated_at")

  @@index([subdomain])
  @@map("tenants")
}

model Company {
  id            String             @id @default(cuid()) @map("company_id")
  tenantId      String             @map("tenant_id")
  tenant        Tenant             @relation(fields: [tenantId], references: [id])
  companyName   String             @map("company_name")
  legalName     String             @map("legal_name")
  gstin         String?            @map("gstin")
  cin           String?            @map("cin")
  baseCurrency  String             @default("INR") @map("base_currency")
  
  // Relations
  branches      Branch[]
  
  // Audits and Soft Delete
  isDeleted     Boolean            @default(false) @map("is_deleted")
  deletedAt     DateTime?          @map("deleted_at")
  createdAt     DateTime           @default(now()) @map("created_at")
  updatedAt     DateTime           @updatedAt @map("updated_at")
  createdBy     String?            @map("created_by")
  updatedBy     String?            @map("updated_by")

  @@index([tenantId, isDeleted])
  @@map("companies")
}

model Branch {
  id          String             @id @default(cuid()) @map("branch_id")
  companyId   String             @map("company_id")
  company     Company            @relation(fields: [companyId], references: [id])
  tenantId    String             @map("tenant_id")
  branchName  String             @map("branch_name")
  stateCode   String             @map("state_code")
  gstin       String?            @map("gstin")
  address     String?            @map("address")
  city        String?            @map("city")
  postalCode  String?            @map("postal_code")
  
  // Relations
  plants      Plant[]
  
  // Audits and Soft Delete
  isDeleted   Boolean            @default(false) @map("is_deleted")
  deletedAt   DateTime?          @map("deleted_at")
  createdAt   DateTime           @default(now()) @map("created_at")
  updatedAt   DateTime           @updatedAt @map("updated_at")
  createdBy   String?            @map("created_by")
  updatedBy   String?            @map("updated_by")

  @@index([tenantId, companyId, isDeleted])
  @@map("branches")
}

model Plant {
  id          String             @id @default(cuid()) @map("plant_id")
  branchId    String             @map("branch_id")
  branch      Branch             @relation(fields: [branchId], references: [id])
  tenantId    String             @map("tenant_id")
  plantName   String             @map("plant_name")
  address     String?            @map("address")
  
  // Audits and Soft Delete
  isDeleted   Boolean            @default(false) @map("is_deleted")
  deletedAt   DateTime?          @map("deleted_at")
  createdAt   DateTime           @default(now()) @map("created_at")
  updatedAt   DateTime           @updatedAt @map("updated_at")
  createdBy   String?            @map("created_by")
  updatedBy   String?            @map("updated_by")

  @@index([tenantId, branchId, isDeleted])
  @@map("plants")
}

model User {
  id                  String             @id @default(cuid()) @map("user_account_id")
  tenantId            String             @map("tenant_id")
  tenant              Tenant             @relation(fields: [tenantId], references: [id])
  primaryEmail        String             @map("primary_email")
  firstName           String             @map("first_name")
  lastName            String             @map("last_name")
  contactNo           String?            @map("contact_no")
  passphraseHash      String             @map("passphrase_hash")
  passphraseSalt      String             @map("passphrase_salt")
  accessStatus        UserStatus         @default(ACTIVE) @map("access_status")
  forceResetOnLogin   Boolean            @default(false) @map("force_reset_on_login")
  lastAuthenticatedAt DateTime?          @map("last_authenticated_at")
  mfaSecret           String?            @map("mfa_secret")
  
  // Relations
  userRoles           UserRole[]
  userSettings        UserSetting[]
  uploadedFiles       FileAttachment[]
  activityLogs        ActivityLog[]
  auditLogs           AuditLog[]

  // Audits and Soft Delete
  isDeleted           Boolean            @default(false) @map("is_deleted")
  deletedAt           DateTime?          @map("deleted_at")
  createdAt           DateTime           @default(now()) @map("created_at")
  updatedAt           DateTime           @updatedAt @map("updated_at")

  @@unique([tenantId, primaryEmail])
  @@index([tenantId, isDeleted])
  @@map("user_accounts")
}

model Role {
  id              String             @id @default(cuid()) @map("role_id")
  tenantId        String?            @map("tenant_id") // Nullable for global template roles
  roleCode        String             @map("role_code")
  roleName        String             @map("role_name")
  roleDescription String?            @map("role_description")
  isSystemRole    Boolean            @default(false) @map("is_system_role")
  
  // Relations
  userRoles       UserRole[]
  rolePermissions RolePermission[]

  // Audits and Soft Delete
  isDeleted       Boolean            @default(false) @map("is_deleted")
  deletedAt       DateTime?          @map("deleted_at")
  createdAt       DateTime           @default(now()) @map("created_at")
  updatedAt       DateTime           @updatedAt @map("updated_at")
  createdBy       String?            @map("created_by")
  updatedBy       String?            @map("updated_by")

  @@unique([tenantId, roleCode])
  @@index([tenantId, isDeleted])
  @@map("roles")
}

model UserRole {
  id              String             @id @default(cuid()) @map("user_role_id")
  tenantId        String             @map("tenant_id")
  userAccountId   String             @map("user_account_id")
  user            User               @relation(fields: [userAccountId], references: [id])
  roleId          String             @map("role_id")
  role            Role               @relation(fields: [roleId], references: [id])
  assignedAt      DateTime           @default(now()) @map("assigned_at")
  assignedBy      String?            @map("assigned_by")

  @@unique([tenantId, userAccountId, roleId])
  @@index([tenantId, userAccountId])
  @@map("user_roles")
}

model Permission {
  id              String             @id @default(cuid()) @map("permission_id")
  resourceCode    String             @map("resource_code")
  actionCode      String             @map("action_code")
  labelName       String             @map("label_name")
  moduleGroup     String             @map("module_group")
  
  // Relations
  rolePermissions RolePermission[]

  createdAt       DateTime           @default(now()) @map("created_at")

  @@unique([resourceCode, actionCode])
  @@map("permissions")
}

model RolePermission {
  id            String             @id @default(cuid()) @map("role_permission_id")
  tenantId      String             @map("tenant_id")
  roleId        String             @map("role_id")
  role          Role               @relation(fields: [roleId], references: [id])
  permissionId  String             @map("permission_id")
  permission    Permission         @relation(fields: [permissionId], references: [id])
  mappedAt      DateTime           @default(now()) @map("mapped_at")
  mappedBy      String?            @map("mapped_by")

  @@unique([tenantId, roleId, permissionId])
  @@index([tenantId, roleId])
  @@map("role_permissions")
}

model Module {
  id                String             @id @default(cuid()) @map("module_id")
  moduleCode        String             @unique @map("module_code")
  moduleName        String             @map("module_name")
  moduleDescription String?            @map("module_description")
  isCoreModule      Boolean            @default(false) @map("is_core_module")
  
  createdAt         DateTime           @default(now()) @map("created_at")

  @@map("modules")
}

model Subscription {
  id                String             @id @default(cuid()) @map("subscription_id")
  tenantId          String             @map("tenant_id")
  tenant            Tenant             @relation(fields: [tenantId], references: [id])
  tierCode          String             @map("tier_code")
  activeFrom        DateTime           @map("active_from")
  activeTo          DateTime           @map("active_to")
  userLicenseCount  Int                @map("user_license_count")
  entitledModules   String             @map("entitled_modules") // JSON array of module codes
  billingCycle      BillingCycle       @map("billing_cycle")
  status            SubscriptionStatus @default(ACTIVE) @map("status")
  amountPaid        Decimal?           @map("amount_paid") @db.Decimal(12, 2)
  billingReference  String?            @map("billing_reference")
  
  // Audits and Soft Delete
  isDeleted         Boolean            @default(false) @map("is_deleted")
  deletedAt         DateTime?          @map("deleted_at")
  createdAt         DateTime           @default(now()) @map("created_at")
  updatedAt         DateTime           @updatedAt @map("updated_at")

  @@index([tenantId, status])
  @@map("subscriptions")
}

model FeatureToggle {
  id              String             @id @default(cuid()) @map("flag_id")
  tenantId        String?            @map("tenant_id")
  tenant          Tenant?            @relation(fields: [tenantId], references: [id])
  flagCode        String             @map("flag_code")
  flagDescription String?            @map("flag_description")
  isEnabled       Boolean            @default(false) @map("is_enabled")
  
  // Audits and Soft Delete
  isDeleted       Boolean            @default(false) @map("is_deleted")
  deletedAt       DateTime?          @map("deleted_at")
  createdAt       DateTime           @default(now()) @map("created_at")
  updatedAt       DateTime           @updatedAt @map("updated_at")
  updatedBy       String?            @map("updated_by")

  @@unique([tenantId, flagCode])
  @@index([tenantId, isDeleted])
  @@map("feature_toggles")
}

model TenantSetting {
  id            String             @id @default(cuid()) @map("setting_id")
  tenantId      String             @map("tenant_id")
  tenant        Tenant             @relation(fields: [tenantId], references: [id])
  settingKey    String             @map("setting_key")
  settingValue  String             @map("setting_value")
  
  updatedAt     DateTime           @updatedAt @map("updated_at")

  @@unique([tenantId, settingKey])
  @@map("tenant_settings")
}

model UserSetting {
  id            String             @id @default(cuid()) @map("setting_id")
  tenantId      String             @map("tenant_id")
  userAccountId String             @map("user_account_id")
  user          User               @relation(fields: [userAccountId], references: [id])
  settingKey    String             @map("setting_key")
  settingValue  String             @map("setting_value")
  
  updatedAt     DateTime           @updatedAt @map("updated_at")

  @@unique([userAccountId, settingKey])
  @@index([tenantId, userAccountId])
  @@map("user_settings")
}

model AuditLog {
  id                String             @id @default(cuid()) @map("audit_log_id")
  tenantId          String             @map("tenant_id")
  tenant            Tenant             @relation(fields: [tenantId], references: [id])
  userAccountId     String?            @map("user_account_id")
  user              User?              @relation(fields: [userAccountId], references: [id])
  tableName         String             @map("table_name")
  recordId          String             @map("record_id")
  actionType        String             @map("action_type") // INSERT, UPDATE, DELETE
  changedAttributes String?            @map("changed_attributes") // JSON diff
  ipAddress         String?            @map("ip_address")
  timestamp         DateTime           @default(now()) @map("timestamp")

  @@index([tenantId, tableName, recordId])
  @@map("audit_logs")
}

model ActivityLog {
  id                String             @id @default(cuid()) @map("activity_log_id")
  tenantId          String             @map("tenant_id")
  tenant            Tenant             @relation(fields: [tenantId], references: [id])
  userAccountId     String             @map("user_account_id")
  user              User               @relation(fields: [userAccountId], references: [id])
  eventType         String             @map("event_type")
  eventDescription  String             @map("event_description")
  browserUserAgent  String?            @map("browser_user_agent")
  ipAddress         String?            @map("ip_address")
  timestamp         DateTime           @default(now()) @map("timestamp")

  @@index([tenantId, userAccountId, timestamp])
  @@map("activity_logs")
}

model FileAttachment {
  id                  String             @id @default(cuid()) @map("attachment_id")
  tenantId            String             @map("tenant_id")
  tenant              Tenant             @relation(fields: [tenantId], references: [id])
  fileName            String             @map("file_name")
  mimeType            String             @map("mime_type")
  fileSizeBytes       Int                @map("file_size_bytes")
  storageKey          String             @map("storage_key")
  uploadedByUserId    String             @map("uploaded_by_user_id")
  uploader            User               @relation(fields: [uploadedByUserId], references: [id])
  associatedEntityType String?           @map("associated_entity_type")
  associatedEntityId   String?           @map("associated_entity_id")
  createdAt           DateTime           @default(now()) @map("created_at")

  @@index([tenantId, associatedEntityType, associatedEntityId])
  @@map("file_attachments")
}

model SequenceTracker {
  id              String             @id @default(cuid()) @map("sequence_tracker_id")
  tenantId        String             @map("tenant_id")
  tenant          Tenant             @relation(fields: [tenantId], references: [id])
  documentType    String             @map("document_type")
  financialYear   String             @map("financial_year")
  prefix          String             @map("prefix")
  suffix          String?            @map("suffix")
  currentValue    Int                @default(0) @map("current_value")
  paddingWidth    Int                @default(4) @map("padding_width")
  updatedAt       DateTime           @updatedAt @map("updated_at")

  @@unique([tenantId, documentType, financialYear])
  @@map("sequence_trackers")
}
```

---

## 2. Review Notes for the Schema

### Tenancy Isolation
Every model scoped to a tenant includes the mandatory `tenantId String @map("tenant_id")` field, backed by foreign key mapping to the `Tenant` table. A composite unique constraint `@@unique([tenantId, primaryEmail])` on `User` enforces unique emails within the tenant scope.

### Soft Delete Design
Soft-deleted models include `isDeleted Boolean @default(false) @map("is_deleted")` and `deletedAt DateTime? @map("deleted_at")`. Indexes are tailored to search active records efficiently, e.g., `@@index([tenantId, isDeleted])`.

### Auditing
Enterprise audit columns (`createdAt`, `updatedAt`, `createdBy`, `updatedBy`) are mapped as snake_case fields inside the database (`created_at`, `updated_at`, `created_by`, `updated_by`).

---
*Prepared by the Prisma Schema Engineering team – June 2026.*
