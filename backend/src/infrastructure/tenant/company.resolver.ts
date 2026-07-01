import { Service } from 'typedi';
import { PrismaService } from '../prisma/prisma.service';
import { LoggerService } from '../logger/logger.service';

export interface ResolvedCompany {
  companyId: string;
  companyName: string;
  legalName: string;
  gstin?: string | null;
  baseCurrency: string;
}

@Service()
export class CompanyResolver {
  constructor(
    private readonly prisma: PrismaService,
    private readonly logger: LoggerService
  ) {}

  /**
   * Resolve a company by ID, scoped to a tenant.
   * Prevents cross-tenant data leakage by enforcing tenantId in the query.
   */
  async resolve(tenantId: string, companyId: string): Promise<ResolvedCompany> {
    const company = await this.prisma.company.findFirst({
      where: {
        id: companyId,
        tenantId,
        isDeleted: false,
      },
      select: {
        id: true,
        companyName: true,
        legalName: true,
        gstin: true,
        baseCurrency: true,
      },
    });

    if (!company) {
      this.logger.warn(`Company '${companyId}' not found in tenant '${tenantId}'`);
      throw new Error(`Company '${companyId}' not found or does not belong to this tenant.`);
    }

    return {
      companyId: company.id,
      companyName: company.companyName,
      legalName: company.legalName,
      gstin: company.gstin,
      baseCurrency: company.baseCurrency,
    };
  }
}
