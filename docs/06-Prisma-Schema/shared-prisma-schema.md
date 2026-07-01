# Shared Platform Services Prisma Schema Models

This document presents the production-ready Prisma schema models for the **Shared Platform Services** module, configured for a PostgreSQL database.

---

## 1. Shared Platform Services Prisma Schema Definition

```prisma
// ==========================================
// SHARED SERVICES ENUMS
// ==========================================

enum NotificationChannel {
  IN_APP
  EMAIL
  SMS
  WHATSAPP
  PUSH
}

enum NotificationStatus {
  QUEUED
  SENT
  DELIVERED
  FAILED
  READ
}

enum TemplateType {
  INVOICE_PRINT
  EMAIL_BODY
  SMS_ALERT
  WHATSAPP_MESSAGE
  EXPORT_FORMAT
}

enum ApprovalStatus {
  PENDING
  APPROVED
  REJECTED
  ESCALATED
}

enum DocumentClass {
  LEASE_AGREEMENT
  TAX_CERTIFICATE
  CUSTOM_DECLARATION
  CALIBRATION_CERTIFICATE
  BOARD_RESOLUTION
}

enum DocumentStatus {
  DRAFT
  APPROVED
  ACTIVE
  EXPIRED
  SUPERSEDED
}

enum AuditEventType {
  CREATED
  EDITED
  STATUS_CHANGED
  APPROVED
  REJECTED
  FILE_UPLOADED
}

// ==========================================
// NOTIFICATIONS
// ==========================================

model Notification {
  id                String              @id @default(cuid()) @map("notification_id")
  tenantId          String              @map("tenant_id")
  recipientUserId   String              @map("recipient_user_id")   // Links to User / Employee
  channel           NotificationChannel @map("channel")
  subject           String              @map("subject")
  bodyContent       String              @map("body_content")
  isRead            Boolean             @default(false) @map("is_read")
  status            NotificationStatus  @default(QUEUED) @map("status")
  readAt            DateTime?           @map("read_at")
  errorMessage      String?             @map("error_message")

  // Optional source linkage
  sourceEntityType  String?             @map("source_entity_type")
  sourceEntityId    String?             @map("source_entity_id")

  // Audits and Soft Delete (In-App notifications support soft delete)
  isDeleted         Boolean             @default(false) @map("is_deleted")
  deletedAt         DateTime?           @map("deleted_at")
  createdAt         DateTime            @default(now()) @map("created_at")
  sentAt            DateTime?           @map("sent_at")

  @@index([tenantId, recipientUserId, isRead, createdAt(sort: Desc)])
  @@index([tenantId, status])
  @@map("notifications")
}

// ==========================================
// TEMPLATE ENGINE
// ==========================================

model Template {
  id              String       @id @default(cuid()) @map("template_id")
  tenantId        String       @map("tenant_id")
  templateCode    String       @map("template_code")
  templateName    String       @map("template_name")
  templateType    TemplateType @map("template_type")
  contentMarkup   String       @map("content_markup")
  isActive        Boolean      @default(true) @map("is_active")
  isSystemDefault Boolean      @default(false) @map("is_system_default")
  subjectTemplate String?      @map("subject_template")
  description     String?      @map("description")

  // Relations
  documents       Document[]

  // Audits and Soft Delete
  isDeleted       Boolean      @default(false) @map("is_deleted")
  deletedAt       DateTime?    @map("deleted_at")
  createdAt       DateTime     @default(now()) @map("created_at")
  updatedAt       DateTime     @updatedAt @map("updated_at")
  createdBy       String?      @map("created_by")
  updatedBy       String?      @map("updated_by")

  @@unique([tenantId, templateCode])
  @@index([tenantId, templateType, isActive])
  @@map("templates")
}

// ==========================================
// WORKFLOW STATE MACHINES
// ==========================================

model Workflow {
  id                 String     @id @default(cuid()) @map("workflow_id")
  tenantId           String     @map("tenant_id")
  workflowName       String     @map("workflow_name")
  targetEntityType   String     @map("target_entity_type")   // e.g. "SalesOrder", "PurchaseOrder"
  workflowStatesJson Json       @map("workflow_states_json") // Schema transition rules
  isActive           Boolean    @default(true) @map("is_active")
  description        String?    @map("description")

  // Relations
  approvals          Approval[]

  // Audits and Soft Delete
  isDeleted          Boolean    @default(false) @map("is_deleted")
  deletedAt          DateTime?  @map("deleted_at")
  createdAt          DateTime   @default(now()) @map("created_at")
  updatedAt          DateTime   @updatedAt @map("updated_at")
  createdBy          String?    @map("created_by")

  @@unique([tenantId, targetEntityType, isActive])
  @@map("workflows")
}

// ==========================================
// WORKFLOW APPROVAL ENTRIES
// ==========================================

model Approval {
  id                 String         @id @default(cuid()) @map("approval_id")
  tenantId           String         @map("tenant_id")
  workflowId         String         @map("workflow_id")
  workflow           Workflow       @relation(fields: [workflowId], references: [id])
  
  // Polymorphic connection to target documents
  entityType         String         @map("entity_type")          // e.g. "SalesOrder"
  entityId           String         @map("entity_id")
  approvalLevel      Int            @default(1) @map("approval_level")
  assignedEmployeeId String         @map("assigned_employee_id") // Links to Employee (HRMS)
  status             ApprovalStatus @default(PENDING) @map("status")
  actionTakenAt      DateTime?      @map("action_taken_at")
  remarks            String?        @map("remarks")
  slaDueDate         DateTime?      @map("sla_due_date")

  // Audits and Soft Delete
  isDeleted          Boolean        @default(false) @map("is_deleted")
  deletedAt          DateTime?      @map("deleted_at")
  createdAt          DateTime       @default(now()) @map("created_at")
  updatedAt          DateTime       @updatedAt @map("updated_at")

  @@index([tenantId, entityType, entityId])
  @@index([tenantId, assignedEmployeeId, status])
  @@map("approvals")
}

// ==========================================
// POLYMORPHIC COMMENTS
// ==========================================

model Comment {
  id               String    @id @default(cuid()) @map("comment_id")
  tenantId         String    @map("tenant_id")
  
  // Polymorphic connection
  entityType       String    @map("entity_type")
  entityId         String    @map("entity_id")
  commentText      String    @map("comment_text")
  authorEmployeeId String    @map("author_employee_id") // Links to Employee (HRMS)

  // Threaded self-referencing hierarchy
  parentCommentId  String?   @map("parent_comment_id")
  parentComment    Comment?  @relation("CommentThreads", fields: [parentCommentId], references: [id])
  childComments    Comment[] @relation("CommentThreads")

  // Audits and Soft Delete
  isDeleted        Boolean   @default(false) @map("is_deleted")
  deletedAt        DateTime? @map("deleted_at")
  createdAt        DateTime  @default(now()) @map("created_at")
  updatedAt        DateTime  @updatedAt @map("updated_at")

  @@index([tenantId, entityType, entityId, createdAt(sort: Desc)])
  @@map("comments")
}

// ==========================================
// POLYMORPHIC ATTACHMENTS
// ==========================================

model Attachment {
  id                    String    @id @default(cuid()) @map("attachment_id")
  tenantId              String    @map("tenant_id")
  
  // Polymorphic connection
  entityType            String    @map("entity_type")
  entityId              String    @map("entity_id")
  fileName              String    @map("file_name")
  filePath              String    @map("file_path")          // Storage URL/Key
  fileSizeBytes         Int       @map("file_size_bytes")
  mimeType              String    @map("mime_type")
  description           String?   @map("description")

  // Upload employee
  uploadedByEmployeeId  String    @map("uploaded_by_employee_id") // Links to Employee (HRMS)

  // Audits and Soft Delete
  isDeleted             Boolean   @default(false) @map("is_deleted")
  deletedAt             DateTime? @map("deleted_at")
  createdAt             DateTime  @default(now()) @map("created_at")

  @@index([tenantId, entityType, entityId])
  @@index([tenantId, isDeleted])
  @@map("attachments")
}

// ==========================================
// POLYMORPHIC TAGS
// ==========================================

model Tag {
  id          String         @id @default(cuid()) @map("tag_id")
  tenantId    String         @map("tenant_id")
  tagName     String         @map("tag_name")
  colorCode   String         @map("color_code")             // HEX color representation
  tagCategory String         @default("GENERAL") @map("tag_category")
  isActive    Boolean        @default(true) @map("is_active")

  // Relations
  entityMaps  EntityTagMap[]

  // Audits and Soft Delete
  isDeleted   Boolean        @default(false) @map("is_deleted")
  deletedAt   DateTime?      @map("deleted_at")
  createdAt   DateTime       @default(now()) @map("created_at")
  updatedAt   DateTime       @updatedAt @map("updated_at")
  createdBy   String?        @map("created_by")

  @@unique([tenantId, tagCategory, tagName])
  @@map("tags")
}

model EntityTagMap {
  id         String   @id @default(cuid()) @map("map_id")
  tenantId   String   @map("tenant_id")
  tagId      String   @map("tag_id")
  tag        Tag      @relation(fields: [tagId], references: [id])
  
  // Polymorphic connection
  entityType String   @map("entity_type")
  entityId   String   @map("entity_id")
  createdAt  DateTime @default(now()) @map("created_at")

  @@unique([tenantId, tagId, entityType, entityId])
  @@index([tenantId, entityType, entityId])
  @@map("entity_tag_maps")
}

// ==========================================
// STATIC MANAGED DOCUMENTS
// ==========================================

model Document {
  id             String        @id @default(cuid()) @map("document_id")
  tenantId       String        @map("tenant_id")
  documentType   DocumentClass @map("document_type")
  documentNumber String        @map("document_number")
  title          String        @map("title")
  issueDate      DateTime      @map("issue_date")
  expiryDate     DateTime?     @map("expiry_date")
  status         DocumentStatus @default(DRAFT) @map("status")
  versionNo      String?       @map("version_no")
  remarks        String?       @map("remarks")

  // Template link
  templateId     String?       @map("template_id")
  template       Template?     @relation(fields: [templateId], references: [id])

  // Audits and Soft Delete
  isDeleted      Boolean       @default(false) @map("is_deleted")
  deletedAt      DateTime?     @map("deleted_at")
  createdAt      DateTime      @default(now()) @map("created_at")
  updatedAt      DateTime      @updatedAt @map("updated_at")
  createdBy      String?       @map("created_by")

  @@unique([tenantId, documentType, documentNumber])
  @@index([tenantId, expiryDate])
  @@map("documents")
}

// ==========================================
// SYSTEM ACTIVITY TIMELINE (IMMUTABLE AUDIT)
// ==========================================

model Timeline {
  id                 String         @id @default(cuid()) @map("timeline_id")
  tenantId           String         @map("tenant_id")
  
  // Polymorphic link to modified document
  entityType         String         @map("entity_type")
  entityId           String         @map("entity_id")
  eventType          AuditEventType @map("event_type")
  eventDescription   String         @map("event_description")
  performedByUserId  String         @map("performed_by_user_id")

  // Changes details
  oldValuesJson      Json?          @map("old_values_json")
  newValuesJson      Json?          @map("new_values_json")
  eventTime          DateTime       @default(now()) @map("event_time")

  // Completely immutable audit trail — no soft delete, no updates
  @@index([tenantId, entityType, entityId, eventTime(sort: Desc)])
  @@map("timelines")
}
```

---

## 2. Model Summary Table

| Model | Type | Soft Delete | Immutable | Key Unique Constraint |
|---|---|---|---|---|
| `Notification` | Transaction | ✅ | ❌ | — |
| `Template` | Master | ✅ | ❌ | `(tenantId, templateCode)` |
| `Workflow` | Rule | ✅ | ❌ | `(tenantId, targetEntityType, isActive)` |
| `Approval` | Transaction | ❌ | ❌ | — |
| `Comment` | Polymorphic | ✅ | ❌ | — |
| `Attachment` | Polymorphic | ✅ | ❌ | — |
| `Tag` | Master | ❌ | ❌ | `(tenantId, tagCategory, tagName)` |
| `EntityTagMap` | Join | ❌ | ❌ | `(tenantId, tagId, entityType, entityId)` |
| `Document` | Transaction | ✅ | ❌ | `(tenantId, documentType, documentNumber)` |
| `Timeline` | Audit Log | ❌ | ✅ | — |

> [!NOTE]
> `Timeline` is designed without `updatedAt` or soft delete fields. It is strictly append-only.

> [!IMPORTANT]
> The polymorphic tables (`Comment`, `Attachment`, `EntityTagMap`, and `Timeline`) link to target tables using `entityType` and `entityId` fields. Since Prisma does not natively support polymorphic relationships, these relationships are decoupled at the database level and verified at the application service tier.

---
*Prepared by the Shared Platform Services Schema Engineering team – June 2026.*
