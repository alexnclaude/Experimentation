import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import * as argon2 from "argon2";
import { prisma } from "./db";
import { writeAudit } from "./audit";
import { loginSchema } from "./zod";
import { authConfig } from "./auth.config";

// Full Auth.js instance for the Node runtime (route handler + server actions).
// Extends the edge-safe authConfig with the DB-backed Credentials provider.
export const { handlers, auth, signIn, signOut } = NextAuth({
  ...authConfig,
  providers: [
    Credentials({
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      async authorize(raw) {
        const parsed = loginSchema.safeParse(raw);
        if (!parsed.success) return null;

        const { email, password } = parsed.data;
        const user = await prisma.user.findUnique({ where: { email } });
        if (!user || !user.active) return null;

        const ok = await argon2.verify(user.passwordHash, password);
        if (!ok) return null;

        // Record an attributed LOGIN event in the audit trail.
        await writeAudit({
          actorId: user.id,
          entity: "User",
          entityId: user.id,
          action: "LOGIN",
        });

        return { id: user.id, email: user.email, name: user.name, role: user.role };
      },
    }),
  ],
});
