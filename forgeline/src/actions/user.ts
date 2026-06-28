"use server";

import * as argon2 from "argon2";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db";
import { writeAudit } from "@/lib/audit";
import { registerSchema } from "@/lib/zod";
import { signIn } from "@/lib/auth";

export type ActionResult = { ok: true } | { ok: false; error: string };

/**
 * First-run registration.
 *
 * The FIRST user to register becomes ADMIN (bootstrap). Once any user exists,
 * this route is closed — additional users must be created by an Admin (Phase 0+).
 * This keeps a fresh install reachable without seeding, while preventing open
 * self-signup on a controlled system.
 *
 * Registration writes an attributed CREATE row to the audit trail. The actor is
 * the new user themselves (bootstrap), which is the only legitimate self-attributed
 * create in the system.
 */
export async function registerFirstAdmin(formData: FormData): Promise<ActionResult> {
  const parsed = registerSchema.safeParse({
    name: formData.get("name"),
    email: formData.get("email"),
    password: formData.get("password"),
  });
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }

  const existing = await prisma.user.count();
  if (existing > 0) {
    return { ok: false, error: "Registration is closed. Ask an administrator to create your account." };
  }

  const { name, email, password } = parsed.data;
  const passwordHash = await argon2.hash(password);

  try {
    await prisma.$transaction(async (tx) => {
      const user = await tx.user.create({
        data: { name, email, passwordHash, role: "ADMIN" },
      });
      // Self-attributed bootstrap create. We never log the password hash.
      await writeAudit({
        actorId: user.id,
        entity: "User",
        entityId: user.id,
        action: "CREATE",
        after: { id: user.id, name: user.name, email: user.email, role: user.role },
        reason: "First-run administrator registration",
        tx,
      });
    });
  } catch (e) {
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002") {
      return { ok: false, error: "An account with that email already exists." };
    }
    throw e;
  }

  return { ok: true };
}

/** Server-action wrapper around Auth.js credentials sign-in for the login form. */
export async function loginAction(formData: FormData): Promise<ActionResult> {
  try {
    await signIn("credentials", {
      email: formData.get("email"),
      password: formData.get("password"),
      redirect: false,
    });
    return { ok: true };
  } catch {
    // Auth.js throws on invalid credentials; keep the message generic.
    return { ok: false, error: "Invalid email or password." };
  }
}
