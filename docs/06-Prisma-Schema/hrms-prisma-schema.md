# HRMS Prisma Schema Models

This document presents the production-ready Prisma schema models for the **Human Resource Management System (HRMS)** module, configured for a PostgreSQL database.

---

## 1. HRMS Prisma Schema Definition

```prisma
// ==========================================
// HRMS ENUMS
// ==========================================

enum Gender {
  MALE
  FEMALE
  OTHER
}

enum EmploymentStatus {
  ACTIVE
  PROBATION
  SUSPENDED
  RESIGNED
  TERMINATED
}

enum EmploymentCategory {
  PERMANENT
  CONTRACTUAL
  PROBATION
  APPRENTICE
}

enum MaritalStatus {
  SINGLE
  MARRIED
  DIVORCED
  WIDOWED
}

enum HrmsAccountType {
  SAVINGS
  CURRENT
}

enum HolidayType {
  NATIONAL
  REGIONAL
  OPTIONAL
  RESTRICTED
}

enum DeviceType {
  BIOMETRIC
  RFID
  MOBILE_APP
  FACE_RECOGNITION
}

enum DeviceLocationType {
  BRANCH
  PLANT
}

enum PunchType {
  IN
  OUT
}

// ==========================================
// ORGANIZATIONAL STRUCTURE
// ==========================================

model Department {
  id                  String       @id @default(cuid()) @map("department_id")
  tenantId            String       @map("tenant_id")
  branchId            String       @map("branch_id")          // Links to Core Branch
  departmentCode      String       @map("department_code")
  departmentName      String       @map("department_name")
  costCenterCode      String       @map("cost_center_code")
  isActive            Boolean      @default(true) @map("is_active")
  description         String?      @map("description")

  // Self-referencing hierarchy
  parentDepartmentId  String?      @map("parent_department_id")
  parentDepartment    Department?  @relation("DepartmentHierarchy", fields: [parentDepartmentId], references: [id])
  childDepartments    Department[] @relation("DepartmentHierarchy")

  // Department Head (optional — set after employee is created)
  headEmployeeId      String?      @map("head_employee_id")

  // Relations
  designations        Designation[]
  employees           Employee[]

  // Audits and Soft Delete
  isDeleted           Boolean      @default(false) @map("is_deleted")
  deletedAt           DateTime?    @map("deleted_at")
  createdAt           DateTime     @default(now()) @map("created_at")
  updatedAt           DateTime     @updatedAt @map("updated_at")
  createdBy           String?      @map("created_by")
  updatedBy           String?      @map("updated_by")

  @@unique([tenantId, departmentCode])
  @@index([tenantId, branchId, isActive])
  @@index([tenantId, parentDepartmentId])
  @@map("departments")
}

model Designation {
  id                  String             @id @default(cuid()) @map("designation_id")
  tenantId            String             @map("tenant_id")
  departmentId        String             @map("department_id")
  department          Department         @relation(fields: [departmentId], references: [id])
  designationCode     String             @map("designation_code")
  designationName     String             @map("designation_name")
  gradeLevel          String             @map("grade_level")
  employmentCategory  EmploymentCategory @default(PERMANENT) @map("employment_category")
  isActive            Boolean            @default(true) @map("is_active")
  description         String?            @map("description")

  // Relations
  employees           Employee[]

  // Audits and Soft Delete
  isDeleted           Boolean            @default(false) @map("is_deleted")
  deletedAt           DateTime?          @map("deleted_at")
  createdAt           DateTime           @default(now()) @map("created_at")
  updatedAt           DateTime           @updatedAt @map("updated_at")
  createdBy           String?            @map("created_by")
  updatedBy           String?            @map("updated_by")

  @@unique([tenantId, designationCode])
  @@index([tenantId, departmentId])
  @@map("designations")
}

// ==========================================
// EMPLOYEE MODELS
// ==========================================

model Employee {
  id                  String           @id @default(cuid()) @map("employee_id")
  tenantId            String           @map("tenant_id")
  departmentId        String           @map("department_id")
  department          Department       @relation(fields: [departmentId], references: [id])
  designationId       String           @map("designation_id")
  designation         Designation      @relation(fields: [designationId], references: [id])
  shiftId             String           @map("shift_id")
  shift               Shift            @relation(fields: [shiftId], references: [id])
  employeeCode        String           @map("employee_code")
  firstName           String           @map("first_name")
  lastName            String           @map("last_name")
  personalEmail       String           @map("personal_email")
  officialEmail       String           @map("official_email")
  mobile              String           @map("mobile")
  gender              Gender           @map("gender")
  dateOfBirth         DateTime         @map("date_of_birth")
  dateOfJoining       DateTime         @map("date_of_joining")
  employmentStatus    EmploymentStatus @default(PROBATION) @map("employment_status")

  // Indian statutory identifiers
  pan                 String?          @map("pan")
  aadhaarMasked       String?          @map("aadhaar_masked")      // Last 4 digits only
  uan                 String?          @map("uan")                  // PF Universal Account Number

  // Self-referencing reporting manager
  reportingManagerId  String?          @map("reporting_manager_id")
  reportingManager    Employee?        @relation("EmployeeHierarchy", fields: [reportingManagerId], references: [id])
  subordinates        Employee[]       @relation("EmployeeHierarchy")

  // Relations
  profile             EmployeeProfile?
  bankAccounts        EmployeeBank[]
  attendanceLogs      AttendanceDeviceLog[]

  // Audits and Soft Delete
  isDeleted           Boolean          @default(false) @map("is_deleted")
  deletedAt           DateTime?        @map("deleted_at")
  createdAt           DateTime         @default(now()) @map("created_at")
  updatedAt           DateTime         @updatedAt @map("updated_at")
  createdBy           String?          @map("created_by")
  updatedBy           String?          @map("updated_by")

  @@unique([tenantId, employeeCode])
  @@unique([tenantId, pan])
  @@index([tenantId, departmentId, employmentStatus])
  @@index([tenantId, officialEmail])
  @@map("employees")
}

model EmployeeProfile {
  id                    String         @id @default(cuid()) @map("profile_id")
  tenantId              String         @map("tenant_id")
  employeeId            String         @unique @map("employee_id")
  employee              Employee       @relation(fields: [employeeId], references: [id])

  // Personal Details
  permanentAddress      String         @map("permanent_address")
  currentAddress        String         @map("current_address")
  bloodGroup            String?        @map("blood_group")
  maritalStatus         MaritalStatus? @map("marital_status")
  nationality           String?        @map("nationality")

  // Emergency Contact
  emergencyContactName  String?        @map("emergency_contact_name")
  emergencyContactPhone String?        @map("emergency_contact_phone")

  // Qualification
  highestQualification  String?        @map("highest_qualification")

  // Statutory
  pfAccountNumber       String?        @map("pf_account_number")
  esiNumber             String?        @map("esi_number")
  mlwfApplicable        Boolean        @default(false) @map("mlwf_applicable")
  disabilityStatus      Boolean        @default(false) @map("disability_status")

  // Profile Photo
  profilePhotoUrl       String?        @map("profile_photo_url")

  // Audits and Soft Delete
  isDeleted             Boolean        @default(false) @map("is_deleted")
  deletedAt             DateTime?      @map("deleted_at")
  createdAt             DateTime       @default(now()) @map("created_at")
  updatedAt             DateTime       @updatedAt @map("updated_at")
  updatedBy             String?        @map("updated_by")

  @@index([tenantId])
  @@map("employee_profiles")
}

model EmployeeBank {
  id                  String      @id @default(cuid()) @map("bank_id")
  tenantId            String      @map("tenant_id")
  employeeId          String      @map("employee_id")
  employee            Employee    @relation(fields: [employeeId], references: [id])
  accountHolderName   String      @map("account_holder_name")
  accountNumber       String      @map("account_number")          // Encrypted at rest
  ifscCode            String      @map("ifsc_code")
  bankName            String      @map("bank_name")
  branchName          String      @map("branch_name")
  accountType         HrmsAccountType @default(SAVINGS) @map("account_type")
  isPrimary           Boolean     @default(false) @map("is_primary")
  isVerified          Boolean     @default(false) @map("is_verified")
  verificationDate    DateTime?   @map("verification_date")
  cancelledChequeUrl  String?     @map("cancelled_cheque_url")

  // Audits and Soft Delete
  isDeleted           Boolean     @default(false) @map("is_deleted")
  deletedAt           DateTime?   @map("deleted_at")
  createdAt           DateTime    @default(now()) @map("created_at")
  updatedAt           DateTime    @updatedAt @map("updated_at")
  createdBy           String?     @map("created_by")

  @@index([tenantId, employeeId, isPrimary])
  @@map("employee_banks")
}

// ==========================================
// SHIFT & HOLIDAY
// ==========================================

model Shift {
  id                    String     @id @default(cuid()) @map("shift_id")
  tenantId              String     @map("tenant_id")
  shiftCode             String     @map("shift_code")
  shiftName             String     @map("shift_name")
  shiftStartTime        String     @map("shift_start_time")        // HH:MM format (24hr)
  shiftEndTime          String     @map("shift_end_time")          // HH:MM format (24hr)
  workHoursPerDay       Decimal    @map("work_hours_per_day") @db.Decimal(4, 2)
  breakDurationMin      Int        @default(30) @map("break_duration_min")
  gracePeriodMin        Int        @default(10) @map("grace_period_min")
  isOvernight           Boolean    @default(false) @map("is_overnight")
  overtimeApplicable    Boolean    @default(false) @map("overtime_applicable")
  minHoursForHalfday    Decimal?   @map("minimum_hours_for_halfday") @db.Decimal(4, 2)
  isActive              Boolean    @default(true) @map("is_active")

  // Relations
  employees             Employee[]

  // Audits and Soft Delete
  isDeleted             Boolean    @default(false) @map("is_deleted")
  deletedAt             DateTime?  @map("deleted_at")
  createdAt             DateTime   @default(now()) @map("created_at")
  updatedAt             DateTime   @updatedAt @map("updated_at")
  createdBy             String?    @map("created_by")
  updatedBy             String?    @map("updated_by")

  @@unique([tenantId, shiftCode])
  @@index([tenantId, isActive])
  @@map("shifts")
}

model Holiday {
  id              String      @id @default(cuid()) @map("holiday_id")
  tenantId        String      @map("tenant_id")
  holidayName     String      @map("holiday_name")
  holidayDate     DateTime    @map("holiday_date")
  holidayType     HolidayType @map("holiday_type")
  applicableYear  Int         @map("applicable_year")
  description     String?     @map("description")

  // Optional branch-specific (null = all branches)
  branchId        String?     @map("branch_id")    // Links to Core Branch

  // Audits and Soft Delete
  isDeleted       Boolean     @default(false) @map("is_deleted")
  deletedAt       DateTime?   @map("deleted_at")
  createdAt       DateTime    @default(now()) @map("created_at")
  updatedAt       DateTime    @updatedAt @map("updated_at")
  createdBy       String?     @map("created_by")

  @@unique([tenantId, branchId, holidayDate])
  @@index([tenantId, applicableYear])
  @@index([tenantId, holidayType])
  @@map("holidays")
}

// ==========================================
// ATTENDANCE DEVICE MODELS
// ==========================================

model AttendanceDevice {
  id                  String             @id @default(cuid()) @map("device_id")
  tenantId            String             @map("tenant_id")
  deviceSerialNumber  String             @map("device_serial_number")
  deviceName          String             @map("device_name")
  deviceType          DeviceType         @map("device_type")
  locationType        DeviceLocationType @map("location_type")
  locationId          String             @map("location_id")           // Branch or Plant ID
  ipAddress           String?            @map("ip_address")
  firmwareVersion     String?            @map("firmware_version")
  lastSyncedAt        DateTime?          @map("last_synced_at")
  isActive            Boolean            @default(true) @map("is_active")

  // Relations
  deviceLogs          AttendanceDeviceLog[]

  // Audits and Soft Delete
  isDeleted           Boolean            @default(false) @map("is_deleted")
  deletedAt           DateTime?          @map("deleted_at")
  createdAt           DateTime           @default(now()) @map("created_at")
  updatedAt           DateTime           @updatedAt @map("updated_at")
  createdBy           String?            @map("created_by")

  @@unique([tenantId, deviceSerialNumber])
  @@index([tenantId, isActive])
  @@index([tenantId, locationType, locationId])
  @@map("attendance_devices")
}

model AttendanceDeviceLog {
  id              String           @id @default(cuid()) @map("log_id")
  tenantId        String           @map("tenant_id")
  deviceId        String           @map("device_id")
  device          AttendanceDevice @relation(fields: [deviceId], references: [id])
  employeeId      String           @map("employee_id")
  employee        Employee         @relation(fields: [employeeId], references: [id])
  punchTime       DateTime         @map("punch_time")
  punchType       PunchType        @map("punch_type")
  isProcessed     Boolean          @default(false) @map("is_processed")
  isDuplicate     Boolean          @default(false) @map("is_duplicate")
  rawDeviceCode   String?          @map("raw_device_code")           // Original code from device

  // Immutable — no updatedAt, no soft delete, no isDeleted
  createdAt       DateTime         @default(now()) @map("created_at")

  @@index([tenantId, employeeId, punchTime(sort: Desc)])
  @@index([tenantId, deviceId, punchTime(sort: Desc)])
  @@index([tenantId, isProcessed])
  @@map("attendance_device_logs")
}
```

---

## 2. Model Summary Table

| Model | Type | Soft Delete | Immutable | Key Unique Constraint |
|---|---|---|---|---|
| `Department` | Master | ✅ | ❌ | `(tenantId, departmentCode)` |
| `Designation` | Master | ✅ | ❌ | `(tenantId, designationCode)` |
| `Employee` | Transaction | ✅ | ❌ | `(tenantId, employeeCode)`, `(tenantId, pan)` |
| `EmployeeProfile` | Detail | ❌ | ❌ | `employeeId` (1:1) |
| `EmployeeBank` | Detail | ✅ | ❌ | — |
| `Shift` | Master | ✅ | ❌ | `(tenantId, shiftCode)` |
| `Holiday` | Master | ✅ | ❌ | `(tenantId, branchId, holidayDate)` |
| `AttendanceDevice` | Master | ✅ | ❌ | `(tenantId, deviceSerialNumber)` |
| `AttendanceDeviceLog` | Audit Log | ❌ | ✅ | — |

> [!NOTE]
> `AttendanceDeviceLog` is strictly immutable — no `updatedAt`, no `isDeleted`, no soft delete. This mirrors the `StockMovement` and `Scrap` ledger pattern. All corrections to attendance are applied in the processed attendance layer, never on raw device logs.

> [!IMPORTANT]
> `Employee.aadhaarMasked` stores only the last 4 digits of the Aadhaar number as a display reference. Full Aadhaar storage is governed by UIDAI regulations and must never be stored in plaintext.

---
*Prepared by the HRMS Schema Engineering team – June 2026.*
