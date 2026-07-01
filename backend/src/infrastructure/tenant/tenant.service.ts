import { Service } from 'typedi';
import { Tenant, TenantStatus, Prisma } from '@prisma/client';
import { TenantRepository } from './tenant.repository';
import { PrismaService } from '../prisma/prisma.service';
import { LoggerService } from '../logger/logger.service';

// ─── Domain Error ────────────────────────────────────────────────────────────

export class TenantError extends Error {
  public readonly code: string;
  public readonly statusCode: number;

  constructor(message: string, code = 'TENANT_ERROR', statusCode = 400) {
    super(message);
    this.name = 'TenantError';
    this.code = code;
    this.statusCode = statusCode;
  }
}

// ─── DTOs ────────────────────────────────────────────────────────────────────

export interface CreateTenantInput {
  corporateName: string;
  legalName?: string;
  subdomain: string;
  taxIdentifier?: string;
  fiscalYearStartMonth?: number;
  baseCurrency?: string;
  contactEmail: string;
  contactPhone: string;
  addressLine1?: string;
  addressLine2?: string;
  city?: string;
  state?: string;
  postalCode?: string;
}

export interface UpdateTenantInput {
  corporateName?: string;
  legalName?: string;
  taxIdentifier?: string;
  fiscalYearStartMonth?: number;
  baseCurrency?: string;
  contactEmail?: string;
  contactPhone?: string;
  addressLine1?: string;
  addressLine2?: string;
  city?: string;
  state?: string;
  postalCode?: string;
  status?: TenantStatus;
}

export interface SearchTenantInput {
  corporateName?: string;
  subdomain?: string;
  status?: TenantStatus;
  page?: number;
  pageSize?: number;
}

export interface PaginatedTenants {
  data: Tenant[];
  total: number;
  page: number;
  pageSize: number;
}

// ─── Service ─────────────────────────────────────────────────────────────────

@Service()
export class TenantService {
  constructor(
    private readonly tenantRepo: TenantRepository,
    private readonly prisma: PrismaService,
    private readonly logger: LoggerService,
  ) {}

  /**
   * Create a new tenant.
   * Business rules:
   *   1. Subdomain must be unique.
   *   2. corporateName must be unique (case-insensitive).
   */
  async createTenant(input: CreateTenantInput): Promise<Tenant> {
    this.logger.info('TenantService.createTenant – start', { subdomain: input.subdomain });

    // Rule 1: unique subdomain
    const existingBySubdomain = await this.tenantRepo.findBySubdomain(input.subdomain);
    if (existingBySubdomain) {
      throw new TenantError(
        `Subdomain '${input.subdomain}' is already in use.`,
        'TENANT_SUBDOMAIN_DUPLICATE',
        409,
      );
    }

    // Rule 2: unique corporateName (case-insensitive)
    const existingByName = await this.tenantRepo.findMany({
      where: { corporateName: { equals: input.corporateName, mode: 'insensitive' } },
      take: 1,
    });
    if (existingByName.length > 0) {
      throw new TenantError(
        `Corporate name '${input.corporateName}' is already registered.`,
        'TENANT_NAME_DUPLICATE',
        409,
      );
    }

    const tenant = await this.tenantRepo.create({
      corporateName: input.corporateName,
      legalName: input.legalName,
      subdomain: input.subdomain,
      taxIdentifier: input.taxIdentifier,
      fiscalYearStartMonth: input.fiscalYearStartMonth ?? 4,
      baseCurrency: input.baseCurrency ?? 'INR',
      contactEmail: input.contactEmail,
      contactPhone: input.contactPhone,
      addressLine1: input.addressLine1,
      addressLine2: input.addressLine2,
      city: input.city,
      state: input.state,
      postalCode: input.postalCode,
    });

    this.logger.info('TenantService.createTenant – success', { id: tenant.id });
    return tenant;
  }

  /**
   * Get a single tenant by ID. Throws if not found.
   */
  async getTenantById(id: string): Promise<Tenant> {
    this.logger.debug('TenantService.getTenantById', { id });
    const tenant = await this.tenantRepo.findById(id);
    if (!tenant) {
      throw new TenantError(`Tenant '${id}' not found.`, 'TENANT_NOT_FOUND', 404);
    }
    return tenant;
  }

  /**
   * Update an existing tenant.
   * Business rules:
   *   1. Tenant must exist.
   *   2. corporateName (if changed) must remain unique.
   */
  async updateTenant(id: string, input: UpdateTenantInput): Promise<Tenant> {
    this.logger.info('TenantService.updateTenant – start', { id });

    // Rule 1: must exist
    const existing = await this.tenantRepo.findById(id);
    if (!existing) {
      throw new TenantError(`Tenant '${id}' not found.`, 'TENANT_NOT_FOUND', 404);
    }

    // Rule 2: unique corporateName if being changed
    if (input.corporateName && input.corporateName.toLowerCase() !== existing.corporateName.toLowerCase()) {
      const duplicate = await this.tenantRepo.findMany({
        where: { corporateName: { equals: input.corporateName, mode: 'insensitive' } },
        take: 1,
      });
      if (duplicate.length > 0) {
        throw new TenantError(
          `Corporate name '${input.corporateName}' is already in use.`,
          'TENANT_NAME_DUPLICATE',
          409,
        );
      }
    }

    const updated = await this.tenantRepo.update(id, input as Prisma.TenantUpdateInput);
    this.logger.info('TenantService.updateTenant – success', { id });
    return updated;
  }

  /**
   * Soft-delete a tenant.
   * Business rule: tenant must have no active companies before deletion.
   */
  async deleteTenant(id: string): Promise<Tenant> {
    this.logger.info('TenantService.deleteTenant – start', { id });

    const result = await this.prisma.runInTransaction(async (tx) => {
      // Rule 1: must exist
      const tenant = await tx.tenant.findFirst({ where: { id, isDeleted: false } });
      if (!tenant) {
        throw new TenantError(`Tenant '${id}' not found.`, 'TENANT_NOT_FOUND', 404);
      }

      // Rule 2: no active companies
      const activeCompanyCount = await tx.company.count({
        where: { tenantId: id, isDeleted: false },
      });
      if (activeCompanyCount > 0) {
        throw new TenantError(
          `Cannot delete tenant '${id}' — ${activeCompanyCount} active company/companies exist. Remove them first.`,
          'TENANT_HAS_ACTIVE_COMPANIES',
          409,
        );
      }

      return tx.tenant.update({
        where: { id },
        data: { isDeleted: true, deletedAt: new Date() },
      });
    });

    this.logger.info('TenantService.deleteTenant – success', { id: result.id });
    return result;
  }

  /**
   * Search / list tenants with pagination.
   */
  async searchTenants(input: SearchTenantInput): Promise<PaginatedTenants> {
    const page = input.page ?? 1;
    const pageSize = Math.min(input.pageSize ?? 20, 100);
    const skip = (page - 1) * pageSize;

    const where: Prisma.TenantWhereInput = {};
    if (input.corporateName) {
      where.corporateName = { contains: input.corporateName, mode: 'insensitive' };
    }
    if (input.subdomain) {
      where.subdomain = { contains: input.subdomain, mode: 'insensitive' };
    }
    if (input.status) {
      where.status = input.status;
    }

    this.logger.debug('TenantService.searchTenants', { where, skip, pageSize });

    const [data, total] = await Promise.all([
      this.tenantRepo.findMany({ where, skip, take: pageSize, orderBy: { createdAt: 'desc' } }),
      this.tenantRepo.count(where),
    ]);

    return { data, total, page, pageSize };
  }
}
