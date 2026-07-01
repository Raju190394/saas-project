/**
 * Enumeration of all resources in the ERP system.
 * Pattern: <module> resource names.
 */
export enum Resource {
  // Core Platform
  TENANT = 'tenant',
  USER = 'user',
  ROLE = 'role',
  MODULE = 'module',

  // CRM
  LEAD = 'lead',
  CUSTOMER = 'customer',

  // Sales
  SALES_ORDER = 'sales_order',
  SALES_INVOICE = 'sales_invoice',
  SALES_RETURN = 'sales_return',
  CUSTOMER_PAYMENT = 'customer_payment',
  DISPATCH = 'dispatch',

  // Purchase
  PURCHASE_REQUEST = 'purchase_request',
  PURCHASE_ORDER = 'purchase_order',
  GOODS_RECEIPT = 'goods_receipt',
  PURCHASE_RETURN = 'purchase_return',
  SUPPLIER_PAYMENT = 'supplier_payment',

  // Inventory
  PRODUCT = 'product',
  STOCK = 'stock',
  WAREHOUSE = 'warehouse',
  STOCK_TRANSFER = 'stock_transfer',

  // Manufacturing
  BOM = 'bom',
  PRODUCTION_ORDER = 'production_order',
  WORK_ORDER = 'work_order',
  ROUTING = 'routing',
  MACHINE = 'machine',

  // Quality
  QUALITY_INSPECTION = 'quality_inspection',
  NCR = 'ncr',

  // Maintenance
  MAINTENANCE_REQUEST = 'maintenance_request',
  MAINTENANCE_ORDER = 'maintenance_order',

  // HRMS
  EMPLOYEE = 'employee',
  DEPARTMENT = 'department',
  ATTENDANCE = 'attendance',
  LEAVE = 'leave',

  // Payroll
  PAYROLL_RUN = 'payroll_run',
  PAYSLIP = 'payslip',

  // Accounting
  LEDGER = 'ledger',
  VOUCHER = 'voucher',
  JOURNAL = 'journal',

  // Asset
  ASSET = 'asset',

  // Reports
  REPORT = 'report',
}

/**
 * Enumeration of all possible actions.
 */
export enum Action {
  CREATE = 'create',
  READ = 'read',
  UPDATE = 'update',
  DELETE = 'delete',
  APPROVE = 'approve',
  REJECT = 'reject',
  EXPORT = 'export',
  PRINT = 'print',
  SUBMIT = 'submit',
  CANCEL = 'cancel',
  ANY = '*',
}

/**
 * A permission is a resource + action pair (e.g., "sales_order:create").
 */
export type PermissionCode = `${Resource}:${Action}`;

/**
 * A role definition with its set of permissions.
 */
export interface Role {
  id: string;
  name: string;
  tenantId: string | null; // null = system-level role
  permissions: PermissionCode[];
}

/**
 * Context available during authorization policy evaluation.
 */
export interface AuthorizationContext {
  userId: string;
  tenantId: string;
  email: string;
  role: string;
  permissions: PermissionCode[];
}

/**
 * Policy requirement for a route or action.
 */
export interface PolicyRequirement {
  resource: Resource;
  action: Action;
}
