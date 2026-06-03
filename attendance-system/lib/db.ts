import { PrismaClient } from "@prisma/client";

const globalForPrisma = globalThis as unknown as { prisma: PrismaClient | undefined };

function createPrismaClient() {
  return new PrismaClient({
    log: process.env.NODE_ENV === "development" ? ["error", "warn"] : ["error"],
  });
}

function isStaleClient(client: PrismaClient) {
  return !("systemSettings" in client) || !(client as PrismaClient).systemSettings;
}

function getPrismaClient() {
  const cached = globalForPrisma.prisma;

  if (cached && !isStaleClient(cached)) {
    return cached;
  }

  if (cached && process.env.NODE_ENV !== "production") {
    void cached.$disconnect();
  }

  const client = createPrismaClient();
  if (process.env.NODE_ENV !== "production") {
    globalForPrisma.prisma = client;
  }
  return client;
}

export const prisma = getPrismaClient();
