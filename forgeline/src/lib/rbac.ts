import { auth } from "./auth";
import type { Role } from "@prisma/client";

/**
 * RBAC guards. These ENFORCE authorization in server actions and route handlers
 * — never rely on hiding UI alone. Throwing here stops the action server-side.
 */

export class AuthError extends Error {
  constructor(
    message: string,
    public readonly code: "UNAUTHENTICATED" | "FORBIDDEN",
  ) {
    super(message);
    this.name = "AuthError";
  }
}

export type SessionUser = { id: string; role: Role; email?: string | null; name?: string | null };

/** Require an authenticated user; throws UNAUTHENTICATED otherwise. */
export async function requireUser(): Promise<SessionUser> {
  const session = await auth();
  if (!session?.user?.id) {
    throw new AuthError("Authentication required", "UNAUTHENTICATED");
  }
  return session.user as SessionUser;
}

/** Require the user to hold one of the allowed roles; throws FORBIDDEN otherwise. */
export async function requireRole(...allowed: Role[]): Promise<SessionUser> {
  const user = await requireUser();
  if (!allowed.includes(user.role)) {
    throw new AuthError(
      `Requires role: ${allowed.join(" or ")} (you are ${user.role})`,
      "FORBIDDEN",
    );
  }
  return user;
}

/** Non-throwing helper for conditional UI rendering. */
export async function currentUser(): Promise<SessionUser | null> {
  const session = await auth();
  return (session?.user as SessionUser) ?? null;
}
