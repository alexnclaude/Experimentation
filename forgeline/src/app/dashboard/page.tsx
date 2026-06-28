import { requireUser } from "@/lib/rbac";
import { prisma } from "@/lib/db";
import { AppHeader } from "@/components/app-header";
import { Card } from "@/components/ui";

export default async function DashboardPage() {
  const user = await requireUser();
  const [userCount, auditCount] = await Promise.all([
    prisma.user.count(),
    prisma.auditEntry.count(),
  ]);

  return (
    <div className="min-h-screen">
      <AppHeader name={user.name} role={user.role} />
      <main className="mx-auto max-w-6xl px-6 py-8">
        <h1 className="text-2xl font-bold mb-2">Dashboard</h1>
        <p className="text-[var(--muted)] mb-6">
          Phase 0 foundation: authentication, RBAC, and the immutable audit trail are live.
          Engineering and quality modules arrive in later phases.
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <Card>
            <div className="text-sm text-[var(--muted)]">Your role</div>
            <div className="text-xl font-semibold mt-1">{user.role.replace(/_/g, " ")}</div>
          </Card>
          <Card>
            <div className="text-sm text-[var(--muted)]">Users</div>
            <div className="text-3xl font-bold mt-1">{userCount}</div>
          </Card>
          <Card>
            <div className="text-sm text-[var(--muted)]">Audit entries</div>
            <div className="text-3xl font-bold mt-1">{auditCount}</div>
          </Card>
        </div>
      </main>
    </div>
  );
}
