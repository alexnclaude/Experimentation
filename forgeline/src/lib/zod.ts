import { z } from "zod";

// Shared validation schemas. Zod guards every trust boundary (server actions,
// route handlers, auth). Keep field-level rules here so they stay consistent.

export const emailSchema = z.string().trim().toLowerCase().email();

// Phase 0 password policy is intentionally minimal (>= 8 chars). A fuller
// policy (complexity, rotation, breach checks) is deferred to Phase 5.
export const passwordSchema = z.string().min(8, "Password must be at least 8 characters");

export const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, "Password is required"),
});

export const ROLES = [
  "OPERATOR",
  "INSPECTOR",
  "MANUFACTURING_ENGINEER",
  "QUALITY_MANAGER",
  "ADMIN",
] as const;

export const registerSchema = z.object({
  name: z.string().trim().min(1, "Name is required").max(120),
  email: emailSchema,
  password: passwordSchema,
});

export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
