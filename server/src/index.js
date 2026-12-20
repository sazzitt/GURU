import { loadEnv } from './config/env.js';
import { getPrisma } from './config/prisma.js';
import { createApp } from './app.js';

const env = loadEnv();
const prisma = getPrisma();
const app = createApp({ prisma, env });

const server = app.listen(env.PORT, () => {
  console.log(`LEVEL UP 2027 API running on http://localhost:${env.PORT}/api/v1`);
});

async function shutdown(signal) {
  console.log(`\nReceived ${signal}. Shutting down gracefully...`);
  server.close(async () => {
    await prisma.$disconnect();
    process.exit(0);
  });
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));
