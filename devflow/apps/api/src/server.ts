import { env } from "./env.js";
import { buildApp } from "./app.js";
import { prisma } from "@devflow/db";

const app = await buildApp();

try {
  await app.listen({ port: env.API_PORT, host: "0.0.0.0" });
  app.log.info(`DevFlow API listening on http://localhost:${env.API_PORT}`);
} catch (error) {
  app.log.error(error);
  process.exit(1);
}

async function shutdown(signal: string) {
  app.log.info(`Received ${signal}; shutting down`);
  await app.close();
  await prisma.$disconnect();
  process.exit(0);
}

process.on("SIGINT", () => void shutdown("SIGINT"));
process.on("SIGTERM", () => void shutdown("SIGTERM"));
