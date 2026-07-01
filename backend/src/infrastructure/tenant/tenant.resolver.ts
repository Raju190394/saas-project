import { Service } from 'typedi';
import { PrismaService } from '../prisma/prisma.service';
import { LoggerService } from '../logger/logger.service';

export interface ResolvedTenant {
  tenantId: string;
  subdomain: string;
  corporateName: string;
  status: string;
  baseCurrency: string;
  fiscalYearStartMonth: number;
}

@Service()
export class TenantResolver {
  constructor(
    private readonly prisma: PrismaService,
    private readonly logger: LoggerService
  ) {}

  /**
   * Resolve a tenant by its ID.
   * Validates the tenant is active and not soft-deleted.
   */
  async resolveById(tenantId: string): Promise<ResolvedTenant> {
    const tenant = await this.prisma.tenant.findFirst({
      where: {
        id: tenantId,
        isDeleted: false,
      },
      select: {
        id: true,
        subdomain: true,
        corporateName: true,
        status: true,
        baseCurrency: true,
        fiscalYearStartMonth: true,
      },
    });

    if (!tenant) {
      this.logger.warn(`Tenant not found or inactive: ${tenantId}`);
      throw new Error(`Tenant '${tenantId}' not found or has been deactivated.`);
    }

    if (tenant.status === 'SUSPENDED' || tenant.status === 'ARCHIVED') {
      this.logger.warn(`Tenant '${tenantId}' has status: ${tenant.status}`);
      throw new Error(`Tenant '${tenantId}' is ${tenant.status}. Access denied.`);
    }

    return {
      tenantId: tenant.id,
      subdomain: tenant.subdomain,
      corporateName: tenant.corporateName,
      status: tenant.status,
      baseCurrency: tenant.baseCurrency,
      fiscalYearStartMonth: tenant.fiscalYearStartMonth,
    };
  }

  /**
   * Resolve a tenant by its subdomain (used for subdomain-based routing).
   */
  async resolveBySubdomain(subdomain: string): Promise<ResolvedTenant> {
    const tenant = await this.prisma.tenant.findFirst({
      where: {
        subdomain,
        isDeleted: false,
      },
      select: {
        id: true,
        subdomain: true,
        corporateName: true,
        status: true,
        baseCurrency: true,
        fiscalYearStartMonth: true,
      },
    });

    if (!tenant) {
      this.logger.warn(`Tenant not found for subdomain: ${subdomain}`);
      throw new Error(`Tenant with subdomain '${subdomain}' not found.`);
    }

    return {
      tenantId: tenant.id,
      subdomain: tenant.subdomain,
      corporateName: tenant.corporateName,
      status: tenant.status,
      baseCurrency: tenant.baseCurrency,
      fiscalYearStartMonth: tenant.fiscalYearStartMonth,
    };
  }
}
