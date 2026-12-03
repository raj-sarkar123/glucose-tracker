import app from './app.js';
import { env, validateEnv } from './config/env.js';
import prisma from './config/prisma.js';

async function startServer() {
  validateEnv();
  await prisma.$connect();

  const server = app.listen(env.PORT, () => {
    console.log(`Sweety server running on http://localhost:${env.PORT} (${env.NODE_ENV})`);
  });

  const shutdown = async (signal) => {
    console.log(`${signal} received. Closing server gracefully...`);
    server.close(async () => {
      await prisma.$disconnect();
      process.exit(0);
    });
  };

  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
}

startServer().catch((error) => {
  console.error('Failed to start server:', error);
  process.exit(1);
});
