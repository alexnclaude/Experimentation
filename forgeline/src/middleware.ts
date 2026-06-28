import NextAuth from "next-auth";
import { authConfig } from "@/lib/auth.config";

// Edge-safe middleware: uses ONLY authConfig (no Prisma/argon2). The `authorized`
// callback in authConfig decides access and redirects unauthenticated users to
// the sign-in page. Server actions/pages re-check with requireRole() as the
// authoritative enforcement layer.
export const { auth: middleware } = NextAuth(authConfig);

export default middleware;

export const config = {
  // Run on everything except Next internals and static assets.
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
