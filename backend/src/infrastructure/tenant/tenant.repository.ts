import { Service } from 'typedi';
import { Tenant, Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { LoggerService } from '../logger/logger.service';

// ─── Interface ───────────────────────────────────────────────────────────────

export interface ITenantRepository {
  create(data: Prisma.TenantCreateInput): Promise<Tenant>;
  findById(id: string): Promise<Tenant | null>;
  findBySubdomain(subdomain: string): Promise<Tenant | null>;
  update(id: string, data: Prisma.TenantUpdateInput): Promise<Tenant>;
  softDelete(id: string): Promise<Tenant>;
  findMany(params: {
    where?: Prisma.TenantWhereInput;
    skip?: number;
    take?: number;
    orderBy?: Prisma.TenantOrderByWithRelationInput;
  }): Promise<Tenant[]>;
  count(where?: Prisma.TenantWhereInput): Promise<number>;
}

// ─── Implementation ───────────────────────────────────────────────────────────

@Service()
export class TenantRepository implements ITenantRepository {
  constructor(
    private readonly prisma: PrismaService,
    private readonly logger: LoggerService,
  ) {}

  async create(data: Prisma.TenantCreateInput): Promise<Tenant> {
    this.logger.debug('TenantRepository.create', { data });
    return this.prisma.tenant.create({ data });
  }

  async findById(id: string): Promise<Tenant | null> {
    this.logger.debug('TenantRepository.findById', { id });
    return this.prisma.tenant.findFirst({
      where: { id, isDeleted: false },
    });
  }

  async findBySubdomain(subdomain: string): Promise<Tenant | null> {
    this.logger.debug('TenantRepository.findBySubdomain', { subdomain });
    return this.prisma.tenant.findFirst({
      where: { subdomain, isDeleted: false },
    });
  }

  async update(id: string, data: Prisma.TenantUpdateInput): Promise<Tenant> {
    this.logger.debug('TenantRepository.update', { id });
    return this.prisma.tenant.update({
      where: { id },
      data,
    });
  }

  async softDelete(id: string): Promise<Tenant> {
    this.logger.debug('TenantRepository.softDelete', { id });
    return this.prisma.tenant.update({
      where: { id },
      data: { isDeleted: true, deletedAt: new Date() },
    });
  }

  async findMany(params: {
    where?: Prisma.TenantWhereInput;
    skip?: number;
    take?: number;
    orderBy?: Prisma.TenantOrderByWithRelationInput;
  }): Promise<Tenant[]> {
    const { where, skip, take, orderBy } = params;
    this.logger.debug('TenantRepository.findMany', { where, skip, take });
    return this.prisma.tenant.findMany({
      where: { ...where, isDeleted: false },
      skip,
      take,
      orderBy,
    });
  }

  async count(where?: Prisma.TenantWhereInput): Promise<number> {
    return this.prisma.tenant.count({
      where: { ...where, isDeleted: false },
    });
  }
}
