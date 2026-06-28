import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { PrismaClient } from "@prisma/client";

// Invariant test (Phase 0): the audit trail is append-only.
// Inserts succeed; UPDATE and DELETE must be rejected by the database trigger,
// independent of the application layer. This guards an AS9100 record-integrity
// requirement, so it is tested against a real database connection.
const prisma = new PrismaClient();

let createdId: string;

beforeAll(async () => {
  const entry = await prisma.auditEntry.create({
    data: {
      entity: "TestEntity",
      entityId: "test-" + Date.now(),
      action: "CREATE",
      after: { sample: true },
      reason: "immutability test fixture",
    },
  });
  createdId = entry.id;
});

afterAll(async () => {
  await prisma.$disconnect();
});

describe("AuditEntry immutability", () => {
  it("allows INSERT", () => {
    expect(createdId).toBeTruthy();
  });

  it("rejects UPDATE at the database level", async () => {
    await expect(
      prisma.auditEntry.update({
        where: { id: createdId },
        data: { reason: "tampered" },
      }),
    ).rejects.toThrow(/append-only/i);
  });

  it("rejects DELETE at the database level", async () => {
    await expect(
      prisma.auditEntry.delete({ where: { id: createdId } }),
    ).rejects.toThrow(/append-only/i);
  });

  it("row is unchanged after blocked mutation attempts", async () => {
    const row = await prisma.auditEntry.findUnique({ where: { id: createdId } });
    expect(row?.reason).toBe("immutability test fixture");
  });
});
