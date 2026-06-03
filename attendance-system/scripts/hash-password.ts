/**
 * Generate a bcrypt hash for manual SuperAdmin inserts.
 * Usage: npx tsx scripts/hash-password.ts YourPasswordHere
 */
import bcrypt from "bcryptjs";

const password = process.argv[2];

if (!password) {
  console.error("Usage: npx tsx scripts/hash-password.ts <password>");
  process.exit(1);
}

const hash = bcrypt.hashSync(password, 12);

console.log("\nPassword hash (copy into SuperAdmin.passwordHash):\n");
console.log(hash);
console.log("\nExample SQL:\n");
console.log(`INSERT INTO "SuperAdmin" (id, email, "passwordHash", name, "isActive", "createdAt", "updatedAt")
VALUES (
  gen_random_uuid()::text,
  'your@email.com',
  '${hash}',
  'Your Name',
  true,
  NOW(),
  NOW()
);\n`);
