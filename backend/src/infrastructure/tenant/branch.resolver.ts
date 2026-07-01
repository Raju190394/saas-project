import { Service } from 'typedi';
import { PrismaService } from '../prisma/prisma.service';
import { LoggerService } from '../logger/logger.service';

export interface ResolvedBranch {
  branchId: string;
  branchName: string;
  stateCode: string;
  gstin?: string | null;
  city?: string | null;
}

@Service()
export class BranchResolver {
  constructor(
    private readonly prisma: PrismaService,
    private readonly logger: LoggerService
  ) {}

  /**
   * Resolve a branch by ID, scoped to a tenant and company.
   * Enforces that the branch belongs to the specified company within the tenant.
   */
  async resolve(
    tenantId: string,
    companyId: string,
    branchId: string,
  ): Promise<ResolvedBranch> {
    const branch = await this.prisma.branch.findFirst({
      where: {
        id: branchId,
        tenantId,
        companyId,
        isDeleted: false,
      },
      select: {
        id: true,
        branchName: true,
        stateCode: true,
        gstin: true,
        city: true,
      },
    });

    if (!branch) {
      this.logger.warn(
        `Branch '${branchId}' not found for tenant '${tenantId}' and company '${companyId}'`,
      );
      throw new Error(
        `Branch '${branchId}' not found for tenant '${tenantId}' and company '${companyId}'`,
      );
    }

    return {
      branchId: branch.id,
      branchName: branch.branchName,
      stateCode: branch.stateCode,
      gstin: branch.gstin,
      city: branch.city,
    };
  }
}
