import { Service } from 'typedi';
import { PrismaService } from '../prisma/prisma.service';
import { LoggerService } from '../logger/logger.service';

export interface ResolvedPlant {
  plantId: string;
  plantName: string;
  address?: string | null;
}

@Service()
export class PlantResolver {
  constructor(
    private readonly prisma: PrismaService,
    private readonly logger: LoggerService
  ) {}

  /**
   * Resolve a plant by ID, scoped to tenant and branch.
   * Used for manufacturing-specific operations where a plant is required.
   */
  async resolve(
    tenantId: string,
    branchId: string,
    plantId: string
  ): Promise<ResolvedPlant> {
    const plant = await this.prisma.plant.findFirst({
      where: {
        id: plantId,
        tenantId,
        branchId,
        isDeleted: false,
      },
      select: {
        id: true,
        plantName: true,
        address: true,
      },
    });

    if (!plant) {
      this.logger.warn(
        `Plant '${plantId}' not found for branch '${branchId}' in tenant '${tenantId}'`
      );
      throw new Error(
        `Plant '${plantId}' not found or does not belong to branch '${branchId}'.`
      );
    }

    return {
      plantId: plant.id,
      plantName: plant.plantName,
      address: plant.address,
    };
  }
}
