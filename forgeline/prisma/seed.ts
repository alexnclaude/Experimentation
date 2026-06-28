import { PrismaClient } from "@prisma/client";
import * as argon2 from "argon2";

// Phase 0 seed: a single Admin user so the app is reachable without going
// through first-run registration. All credentials here are SYNTHETIC and for
// local development only. Never seed real personnel data.
const prisma = new PrismaClient();

async function main() {
  const email = "admin@forgeline.local";
  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    console.log(`Seed: user ${email} already exists, skipping.`);
    return;
  }

  const passwordHash = await argon2.hash("changeme123");
  const user = await prisma.user.create({
    data: { name: "Seed Admin", email, passwordHash, role: "ADMIN" },
  });

  await prisma.auditEntry.create({
    data: {
      actorId: user.id,
      entity: "User",
      entityId: user.id,
      action: "CREATE",
      after: { id: user.id, name: user.name, email: user.email, role: user.role },
      reason: "Database seed (development only)",
    },
  });

  console.log(`Seed: created admin ${email} (password: changeme123)`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
