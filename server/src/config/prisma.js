import { PrismaClient } from '@prisma/client';

let instance;

export function getPrisma() {
  if (!instance) {
    instance = new PrismaClient({
      log: process.env.NODE_ENV === 'development' ? ['warn', 'error'] : ['error'],
    });
  }
  return instance;
}
