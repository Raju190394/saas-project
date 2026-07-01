import { Request, Response, NextFunction } from 'express';
import { Service } from 'typedi';
import { TenantService, TenantError, CreateTenantInput, UpdateTenantInput, SearchTenantInput } from './tenant.service';
import { TenantStatus } from '@prisma/client';

/**
 * Thin controller — delegates everything to TenantService.
 * Errors are forwarded to the global error-handler via next(err).
 */
@Service()
export class TenantController {
  constructor(private readonly tenantService: TenantService) {}

  // POST /tenants
  async createTenant(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const input: CreateTenantInput = req.body;
      const tenant = await this.tenantService.createTenant(input);
      res.status(201).json({ success: true, data: tenant });
    } catch (err) {
      next(err);
    }
  }

  // GET /tenants/:id
  async getTenantById(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { id } = req.params;
      const tenant = await this.tenantService.getTenantById(id);
      res.status(200).json({ success: true, data: tenant });
    } catch (err) {
      next(err);
    }
  }

  // PATCH /tenants/:id
  async updateTenant(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { id } = req.params;
      const input: UpdateTenantInput = req.body;
      const tenant = await this.tenantService.updateTenant(id, input);
      res.status(200).json({ success: true, data: tenant });
    } catch (err) {
      next(err);
    }
  }

  // DELETE /tenants/:id
  async deleteTenant(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { id } = req.params;
      const tenant = await this.tenantService.deleteTenant(id);
      res.status(200).json({ success: true, data: tenant });
    } catch (err) {
      next(err);
    }
  }

  // GET /tenants
  async searchTenants(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const input: SearchTenantInput = {
        corporateName: req.query.corporateName as string | undefined,
        subdomain: req.query.subdomain as string | undefined,
        status: req.query.status as TenantStatus | undefined,
        page: req.query.page ? Number(req.query.page) : undefined,
        pageSize: req.query.pageSize ? Number(req.query.pageSize) : undefined,
      };
      const result = await this.tenantService.searchTenants(input);
      res.status(200).json({ success: true, ...result });
    } catch (err) {
      next(err);
    }
  }
}
