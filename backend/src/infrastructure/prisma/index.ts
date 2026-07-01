import { Container } from 'typedi';
import { PrismaService } from './prisma.service';

export * from './prisma.service';

// Export a singleton instance of PrismaService for usage without dependency injection
export const prisma = Container.get(PrismaService);
