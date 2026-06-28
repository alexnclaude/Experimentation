import { Prisma, type PrismaClient, type AuditAction } from "@prisma/client";
import { prisma } from "./db";

/**
 * The single entry point for writing the immutable audit trail.
 *
 * Every controlled create/update/disposition MUST go through here. The
 * AuditEntry table additionally has a database-level trigger that blocks any
 * UPDATE or DELETE, so even a bug or a direct query cannot mutate history.
 *
 * Pass a transaction client (`tx`) when the audited change and its audit row
 * must commit atomically — which is almost always. Example:
 *
 *   await prisma.$transaction(async (tx) => {
 *     const wo = await tx.workOrder.create({ data });
 *     await writeAudit({ actorId, entity: "WorkOrder", entityId: wo.id,
 *                        action: "CREATE", after: wo, tx });
 *   });
 */
export type AuditInput = {
  actorId: string | null;
  entity: string;
  entityId: string;
  action: AuditAction;
  before?: unknown;
  after?: unknown;
  reason?: string | null;
  /** Transaction client; defaults to the shared prisma instance. */
  tx?: Prisma.TransactionClient | PrismaClient;
};

export async function writeAudit(input: AuditInput) {
  const client = input.tx ?? prisma;
  return client.auditEntry.create({
    data: {
      actorId: input.actorId,
      entity: input.entity,
      entityId: input.entityId,
      action: input.action,
      before: toJson(input.before),
      after: toJson(input.after),
      reason: input.reason ?? null,
    },
  });
}

// Normalize arbitrary values into Prisma-acceptable JSON. Null/undefined map to
// the JsonNull sentinel so CREATE (no before) / DELETE (no after) record cleanly.
function toJson(value: unknown): Prisma.InputJsonValue | typeof Prisma.JsonNull {
  if (value === undefined || value === null) return Prisma.JsonNull;
  return JSON.parse(JSON.stringify(value)) as Prisma.InputJsonValue;
}
