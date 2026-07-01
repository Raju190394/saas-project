# Maintenance Management Prisma Schema Models

This document presents the production-ready Prisma schema models for the **Maintenance Management** module, configured for a PostgreSQL database.

---

## 1. Maintenance Management Prisma Schema Definition

```prisma
// ==========================================
// MAINTENANCE ENUMS
// ==========================================

enum EquipmentStatus {
  ACTIVE
  BREAKDOWN
  UNDER_MAINTENANCE
  IDLE
  RETIRED
}

enum EquipmentCriticality {
  LOW
  MEDIUM
  HIGH
}

enum MaintRequestPriority {
  LOW
  MEDIUM
  HIGH
  CRITICAL
}

enum MaintRequestStatus {
  OPEN
  ASSIGNED
  IN_PROGRESS
  RESOLVED
  CANCELLED
}

enum ContractStatus {
  DRAFT
  ACTIVE
  EXPIRED
  TERMINATED
}

enum FrequencyType {
  DAYS
  OPERATING_HOURS
}

enum PreventiveStatus {
  ACTIVE
  SUSPENDED
}

enum BreakdownStatus {
  REPORTED
  IN_REPAIR
  RESOLVED
}

enum MaintServiceType {
  PREVENTIVE
  BREAKDOWN_REPAIR
  CALIBRATION
  REGULAR_SERVICE
}

enum ServiceLogStatus {
  DRAFT
  FINALIZED
}

// ==========================================
// EQUIPMENT MASTER
// ==========================================

model Equipment {
  id                  String               @id @default(cuid()) @map("equipment_id")
  tenantId            String               @map("tenant_id")
  equipmentCode       String               @map("equipment_code")
  equipmentName       String               @map("equipment_name")
  status              EquipmentStatus      @default(ACTIVE) @map("status")
  criticality         EquipmentCriticality @default(MEDIUM) @map("criticality")

  // Linkages to other modules
  workCenterId        String?              @map("work_center_id")        // Links to WorkCenter (Manufacturing module)
  assetId             String?              @map("asset_id")              // Links to Asset (Fixed Assets module)

  // Hardware Details
  serialNumber        String?              @map("serial_number")
  manufacturer        String?              @map("manufacturer")
  modelNo             String?              @map("model_no")
  installationDate    DateTime?            @map("installation_date")
  warrantyExpiry      DateTime?            @map("warranty_expiry")

  // Relations
  requests            MaintenanceRequest[]
  preventivePlans     PreventiveMaintenance[]
  breakdowns          Breakdown[]
  serviceLogs         ServiceLog[]

  // Audits and Soft Delete
  isDeleted           Boolean              @default(false) @map("is_deleted")
  deletedAt           DateTime?            @map("deleted_at")
  createdAt           DateTime             @default(now()) @map("created_at")
  updatedAt           DateTime             @updatedAt @map("updated_at")
  createdBy           String?              @map("created_by")
  updatedBy           String?              @map("updated_by")

  @@unique([tenantId, equipmentCode])
  @@index([tenantId, status])
  @@map("equipment")
}

// ==========================================
// MAINTENANCE REQUESTS
// ==========================================

model MaintenanceRequest {
  id                      String               @id @default(cuid()) @map("request_id")
  tenantId                String               @map("tenant_id")
  equipmentId             String               @map("equipment_id")
  equipment               Equipment            @relation(fields: [equipmentId], references: [id])
  requestNumber           String               @map("request_number")
  requestDate             DateTime             @map("request_date")
  description             String               @map("description")
  priority                MaintRequestPriority @map("priority")
  status                  MaintRequestStatus   @default(OPEN) @map("status")

  // HRMS references
  reportedByEmployeeId    String?              @map("reported_by_employee_id")   // Links to Employee (HRMS)
  assignedTechnicianId    String?              @map("assigned_technician_id")   // Links to Employee (HRMS)
  targetResolutionDate    DateTime?            @map("target_resolution_date")

  // Relations
  breakdowns              Breakdown[]
  serviceLogs             ServiceLog[]

  // Audits and Soft Delete
  isDeleted               Boolean              @default(false) @map("is_deleted")
  deletedAt               DateTime?            @map("deleted_at")
  createdAt               DateTime             @default(now()) @map("created_at")
  updatedAt               DateTime             @updatedAt @map("updated_at")

  @@unique([tenantId, requestNumber])
  @@index([tenantId, equipmentId, status])
  @@map("maintenance_requests")
}

// ==========================================
// ANNUAL MAINTENANCE CONTRACTS (AMC)
// ==========================================

model MaintenanceContract {
  id            String         @id @default(cuid()) @map("contract_id")
  tenantId      String         @map("tenant_id")
  supplierId    String         @map("supplier_id")            // Links to Supplier (Purchase module)
  contractNumber String         @map("contract_number")
  contractName  String         @map("contract_name")
  startDate     DateTime       @map("start_date")
  endDate       DateTime       @map("end_date")
  contractValue Decimal        @map("contract_value") @db.Decimal(12, 2)
  status        ContractStatus @default(DRAFT) @map("status")
  slaTerms      String?        @map("sla_terms")
  renewalTerms  String?        @map("renewal_terms")
  remarks       String?        @map("remarks")

  // Audits and Soft Delete
  isDeleted     Boolean        @default(false) @map("is_deleted")
  deletedAt     DateTime?      @map("deleted_at")
  createdAt     DateTime       @default(now()) @map("created_at")
  updatedAt     DateTime       @updatedAt @map("updated_at")
  createdBy     String?        @map("created_by")
  updatedBy     String?        @map("updated_by")

  @@unique([tenantId, contractNumber])
  @@index([tenantId, supplierId, status])
  @@map("maintenance_contracts")
}

// ==========================================
// PREVENTIVE MAINTENANCE SCHEDULER
// ==========================================

model PreventiveMaintenance {
  id                 String           @id @default(cuid()) @map("preventive_id")
  tenantId           String           @map("tenant_id")
  equipmentId        String           @map("equipment_id")
  equipment          Equipment        @relation(fields: [equipmentId], references: [id])
  taskName           String           @map("task_name")
  frequencyType      FrequencyType    @map("frequency_type")
  frequencyValue     Int              @map("frequency_value")
  status             PreventiveStatus @default(ACTIVE) @map("status")
  lastServiceDate    DateTime?        @map("last_service_date")
  nextDueDate        DateTime?        @map("next_due_date")
  checklistJson      Json?            @map("checklist_json")        // Structured validation lists

  // HRMS technician link
  assignedEmployeeId String?          @map("assigned_employee_id")  // Links to Employee (HRMS)

  // Relations
  serviceLogs        ServiceLog[]

  // Audits and Soft Delete
  isDeleted          Boolean          @default(false) @map("is_deleted")
  deletedAt          DateTime?        @map("deleted_at")
  createdAt          DateTime         @default(now()) @map("created_at")
  updatedAt          DateTime         @updatedAt @map("updated_at")
  createdBy          String?          @map("created_by")

  @@index([tenantId, equipmentId, nextDueDate])
  @@map("preventive_maintenances")
}

// ==========================================
// UNPLANNED FAILURE RECORDING (BREAKDOWN)
// ==========================================

model Breakdown {
  id                    String          @id @default(cuid()) @map("breakdown_id")
  tenantId              String          @map("tenant_id")
  equipmentId           String          @map("equipment_id")
  equipment             Equipment       @relation(fields: [equipmentId], references: [id])
  breakdownNumber       String          @map("breakdown_number")
  downtimeStart         DateTime        @map("downtime_start")
  downtimeEnd           DateTime?       @map("downtime_end")
  failureReason         String          @map("failure_reason")
  status                BreakdownStatus @default(REPORTED) @map("status")

  // Linkages
  requestId             String?         @map("request_id")
  request               MaintenanceRequest? @relation(fields: [requestId], references: [id])
  totalDowntimeMinutes  Int?            @map("total_downtime_minutes")
  rootCauseAnalysis     String?         @map("root_cause_analysis")
  productionLossCost    Decimal?        @map("production_loss_cost") @db.Decimal(12, 2)

  // HRMS reporter
  reportedByEmployeeId  String?         @map("reported_by_employee_id") // Links to Employee (HRMS)

  // Relations
  serviceLogs           ServiceLog[]

  // Audits (Downtime/Compliance is immutable once resolved)
  createdAt             DateTime        @default(now()) @map("created_at")
  updatedAt             DateTime        @updatedAt @map("updated_at")

  @@unique([tenantId, breakdownNumber])
  @@index([tenantId, equipmentId, status])
  @@map("breakdowns")
}

// ==========================================
// WORK EXECUTION LOGS (IMMUTABLE ON FINAL)
// ==========================================

model ServiceLog {
  id                   String                    @id @default(cuid()) @map("service_log_id")
  tenantId             String                    @map("tenant_id")
  equipmentId          String                    @map("equipment_id")
  equipment            Equipment                 @relation(fields: [equipmentId], references: [id])
  serviceDate          DateTime                  @map("service_date")
  serviceType          MaintServiceType          @map("service_type")
  technicianEmployeeId String                    @map("technician_employee_id") // Links to Employee (HRMS)
  workHoursSpent       Decimal                   @map("work_hours_spent") @db.Decimal(5, 2)
  status               ServiceLogStatus          @default(DRAFT) @map("status")

  // Source links (reconciliation)
  requestId            String?                   @map("request_id")
  request              MaintenanceRequest?       @relation(fields: [requestId], references: [id])
  preventiveId         String?                   @map("preventive_id")
  preventivePlan       PreventiveMaintenance?    @relation(fields: [preventiveId], references: [id])
  breakdownId          String?                   @map("breakdown_id")
  breakdown            Breakdown?                @relation(fields: [breakdownId], references: [id])

  // Spares & Calibration
  sparesConsumedJson   Json?                     @map("spares_consumed_json")   // Spares batching/IDs metadata
  serviceCost          Decimal?                  @map("service_cost") @db.Decimal(12, 2)
  calibrationPassed    Boolean?                  @map("calibration_passed")
  remarks              String?                   @map("remarks")

  // Immutable financial/operating audit trails (No soft delete)
  createdAt            DateTime                  @default(now()) @map("created_at")
  finalizedAt          DateTime?                 @map("finalized_at")
  finalizedBy          String?                   @map("finalized_by")

  @@index([tenantId, equipmentId, serviceDate(sort: Desc)])
  @@index([tenantId, technicianEmployeeId])
  @@map("service_logs")
}
```

---

## 2. Model Summary Table

| Model | Type | Soft Delete | Immutable | Key Unique Constraint |
|---|---|---|---|---|
| `Equipment` | Master | ✅ | ❌ | `(tenantId, equipmentCode)` |
| `MaintenanceRequest` | Transaction | ✅ | ❌ | `(tenantId, requestNumber)` |
| `MaintenanceContract` | Master / Contract | ✅ | ❌ | `(tenantId, contractNumber)` |
| `PreventiveMaintenance` | Master / Template | ✅ | ❌ | — |
| `Breakdown` | Transaction | ❌ | ✅ on Resolve | `(tenantId, breakdownNumber)` |
| `ServiceLog` | Ledger | ❌ | ✅ on Final | — |

> [!NOTE]
> `ServiceLog` is designed without soft-delete fields. Once its status reaches `FINALIZED`, it is treated as an immutable ledger record recording technician hours, calibration test passes, and spare parts depletion.

> [!IMPORTANT]
> `Breakdown` records are locked post-resolution to preserve downtime logs. These logs directly calculate key machinery metrics (MTTR/MTBF) to support live Overall Equipment Effectiveness (OEE) computations.

---
*Prepared by the Maintenance Schema Engineering team – June 2026.*
