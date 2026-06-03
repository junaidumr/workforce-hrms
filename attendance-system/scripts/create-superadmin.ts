/**
 * Create or update a SuperAdmin account (backend only).
 * Usage: SUPERADMIN_EMAIL=... SUPERADMIN_PASSWORD=... SUPERADMIN_NAME=... npx tsx scripts/create-superadmin.ts
 */
import bcrypt from "bcryptjs";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  const email = process.env.SUPERADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.SUPERADMIN_PASSWORD;
  const name = process.env.SUPERADMIN_NAME ?? "Super Admin";

  if (!email || !password) {
    console.error("Set SUPERADMIN_EMAIL and SUPERADMIN_PASSWORD environment variables.");
    process.exit(1);
  }

  const passwordHash = await bcrypt.hash(password, 12);
  const existing = await prisma.superAdmin.findUnique({ where: { email } });

  if (existing) {
    await prisma.superAdmin.update({
      where: { email },
      data: { passwordHash, name, isActive: true },
    });
    console.log(`Updated super admin: ${email}`);
  } else {
    await prisma.superAdmin.create({
      data: { email, passwordHash, name, isActive: true },
    });
    console.log(`Created super admin: ${email}`);
  }
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
