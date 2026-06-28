import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { RegisterForm } from "./register-form";

// First-run registration only: open exactly when zero users exist.
export default async function RegisterPage() {
  const userCount = await prisma.user.count();
  if (userCount > 0) redirect("/login");

  return (
    <main className="min-h-screen flex items-center justify-center p-6">
      <div className="w-full max-w-md">
        <h1 className="text-3xl font-bold mb-1">ForgeLine — First Run</h1>
        <p className="text-[var(--muted)] mb-6">
          Create the initial administrator account. This is the only open registration;
          afterwards, accounts are created by an admin.
        </p>
        <RegisterForm />
      </div>
    </main>
  );
}
