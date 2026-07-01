import { Request, Response, NextFunction, RequestHandler } from 'express';
import { Container } from 'typedi';
import { TenantResolver } from './tenant.resolver';
import { CompanyResolver } from './company.resolver';
import { BranchResolver } from './branch.resolver';
import { PlantResolver } from './plant.resolver';
import { tenantContextStorage, TenantContextStore } from './tenant-context';
import { LoggerService } from '../logger/logger.service';
import { AuthenticatedRequest } from '../auth/types';

/**
 * Multi-tenant request context middleware.
 *
 * Resolution strategy (in order of precedence):
 *  1. tenantId  — from authenticated JWT payload (req.user.tenantId)
 *  2. companyId — from 'x-company-id' request header (optional)
 *  3. branchId  — from 'x-branch-id'  request header (optional, requires companyId)
 *  4. plantId   — from 'x-plant-id'   request header (optional, requires branchId)
 *
 * All resolved IDs are stored in AsyncLocalStorage (tenantContextStorage) 
 * for the lifetime of the request, making them available to any downstream 
 * service or repository without explicit parameter passing.
 *
 * Must be placed AFTER authenticateRequest middleware.
 */
export const tenantContextMiddleware: RequestHandler = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  const logger = Container.get(LoggerService);
  const tenantResolver = Container.get(TenantResolver);
  const companyResolver = Container.get(CompanyResolver);
  const branchResolver = Container.get(BranchResolver);
  const plantResolver = Container.get(PlantResolver);

  try {
    // 1. Resolve Tenant (mandatory — sourced from JWT payload)
    const tenantId = req.user?.tenantId;
    if (!tenantId) {
      res.status(401).json({
        status: 401,
        message: 'Tenant context missing. Ensure authentication token is valid.',
      });
      return;
    }

    const tenant = await tenantResolver.resolveById(tenantId);

    // 2. Resolve Company (optional — sourced from request header)
    const companyId = req.headers['x-company-id'] as string | undefined;
    let resolvedCompanyId: string | undefined;

    if (companyId) {
      const company = await companyResolver.resolve(tenantId, companyId);
      resolvedCompanyId = company.companyId;
    }

    // 3. Resolve Branch (optional — requires companyId)
    const branchId = req.headers['x-branch-id'] as string | undefined;
    let resolvedBranchId: string | undefined;

    if (branchId && resolvedCompanyId) {
      const branch = await branchResolver.resolve(tenantId, resolvedCompanyId, branchId);
      resolvedBranchId = branch.branchId;
    } else if (branchId && !resolvedCompanyId) {
      logger.warn('x-branch-id header provided without x-company-id — branch resolution skipped.');
    }

    // 4. Resolve Plant (optional — requires branchId)
    const plantId = req.headers['x-plant-id'] as string | undefined;
    let resolvedPlantId: string | undefined;

    if (plantId && resolvedBranchId) {
      const plant = await plantResolver.resolve(tenantId, resolvedBranchId, plantId);
      resolvedPlantId = plant.plantId;
    } else if (plantId && !resolvedBranchId) {
      logger.warn('x-plant-id header provided without x-branch-id — plant resolution skipped.');
    }

    // 5. Build and store context
    const contextStore: TenantContextStore = {
      tenantId: tenant.tenantId,
      tenantSubdomain: tenant.subdomain,
      companyId: resolvedCompanyId,
      branchId: resolvedBranchId,
      plantId: resolvedPlantId,
    };

    // Run downstream middleware and handlers inside the tenant context
    tenantContextStorage.run(contextStore, () => {
      logger.debug('Tenant context established.', {
        tenantId: contextStore.tenantId,
        companyId: contextStore.companyId,
        branchId: contextStore.branchId,
        plantId: contextStore.plantId,
      });
      next();
    });
  } catch (error) {
    // Resolution failures (invalid tenant, suspended, wrong company/branch)
    const status = (error as any)?.status || 403;
    const message = error instanceof Error ? error.message : 'Tenant context resolution failed.';
    res.status(status).json({ status, message });
  }
};
