import type { NextAuthConfig } from "next-auth";
// Type-only import so the `next-auth/jwt` module augmentation below resolves.
import type { JWT } from "next-auth/jwt";
import type { Role } from "@prisma/client";

// Reference the imported type so it is not flagged as unused; the augmentation
// merges additional fields onto this same interface.
type _JWTRef = JWT;

// Type-only extensions; safe in the Edge runtime (no DB/native imports here).
declare module "next-auth" {
  interface Session {
    user: {
      id: string;
      role: Role;
    } & import("next-auth").DefaultSession["user"];
  }
  interface User {
    role: Role;
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    id: string;
    role: Role;
  }
}

// Public routes reachable without authentication.
const PUBLIC_PREFIXES = ["/login", "/register", "/api/auth"];

/**
 * Edge-safe Auth.js config. This is the ONLY auth module the middleware imports,
 * so it must not pull in Prisma or argon2 (neither runs in the Edge runtime).
 * The DB-backed Credentials `authorize` lives in auth.ts and is added there.
 */
export const authConfig = {
  session: { strategy: "jwt" },
  trustHost: true,
  pages: { signIn: "/login" },
  providers: [], // real providers are attached in auth.ts
  callbacks: {
    // Route protection for middleware. Returning false redirects to signIn.
    authorized({ auth, request }) {
      const { pathname } = request.nextUrl;
      const isPublic = PUBLIC_PREFIXES.some((p) => pathname.startsWith(p));
      if (isPublic) return true;
      return !!auth?.user;
    },
    async jwt({ token, user }) {
      if (user) {
        token.id = user.id as string;
        token.role = user.role;
      }
      return token;
    },
    async session({ session, token }) {
      session.user.id = token.id;
      session.user.role = token.role;
      return session;
    },
  },
} satisfies NextAuthConfig;
