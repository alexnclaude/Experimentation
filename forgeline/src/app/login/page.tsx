import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { currentUser } from "@/lib/rbac";
import { LoginForm } from "./login-form";

export default async function LoginPage() {
  const user = await currentUser();
  if (user) redirect("/dashboard");

  // If no users exist, send to first-run registration instead.
  const userCount = await prisma.user.count();
  if (userCount === 0) redirect("/register");

  return (
    <main className="min-h-screen flex items-center justify-center p-6">
      <div className="w-full max-w-md">
        <h1 className="text-3xl font-bold mb-1">ForgeLine</h1>
        <p className="text-[var(--muted)] mb-6">Sign in to continue.</p>
        <LoginForm />
      </div>
    </main>
  );
}
