import { requireUser } from "@/lib/rbac";
import { prisma } from "@/lib/db";
import { AppHeader } from "@/components/app-header";
import { Badge, Card } from "@/components/ui";

// Read-only audit trail viewer. Proves the append-only trail end-to-end.
// All authenticated users can view; later phases scope sensitive detail by role.
export default async function AuditPage() {
  const user = await requireUser();
  const entries = await prisma.auditEntry.findMany({
    orderBy: { createdAt: "desc" },
    take: 100,
    include: { actor: { select: { name: true, email: true } } },
  });

  return (
    <div className="min-h-screen">
      <AppHeader name={user.name} role={user.role} />
      <main className="mx-auto max-w-6xl px-6 py-8">
        <h1 className="text-2xl font-bold mb-2">Audit Log</h1>
        <p className="text-[var(--muted)] mb-6">
          Append-only. Rows here cannot be edited or deleted — enforced by a database trigger.
        </p>
        <Card className="p-0 overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-[var(--surface-2)] text-[var(--muted)] text-left">
              <tr>
                <th className="px-4 py-3 font-medium">When</th>
                <th className="px-4 py-3 font-medium">Actor</th>
                <th className="px-4 py-3 font-medium">Action</th>
                <th className="px-4 py-3 font-medium">Entity</th>
                <th className="px-4 py-3 font-medium">Reason</th>
              </tr>
            </thead>
            <tbody>
              {entries.length === 0 && (
                <tr>
                  <td colSpan={5} className="px-4 py-6 text-center text-[var(--muted)]">
                    No audit entries yet.
                  </td>
                </tr>
              )}
              {entries.map((e) => (
                <tr key={e.id} className="border-t border-[var(--border)] align-top">
                  <td className="px-4 py-3 whitespace-nowrap text-[var(--muted)]">
                    {e.createdAt.toISOString().replace("T", " ").slice(0, 19)}
                  </td>
                  <td className="px-4 py-3">{e.actor?.name ?? "system"}</td>
                  <td className="px-4 py-3">
                    <Badge tone={badgeTone(e.action)}>{e.action}</Badge>
                  </td>
                  <td className="px-4 py-3">
                    {e.entity}
                    <span className="text-[var(--muted)]"> · {e.entityId.slice(0, 8)}…</span>
                  </td>
                  <td className="px-4 py-3 text-[var(--muted)]">{e.reason ?? "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      </main>
    </div>
  );
}

function badgeTone(action: string): "success" | "danger" | "warning" | "accent" | "neutral" {
  switch (action) {
    case "CREATE":
      return "success";
    case "DELETE":
      return "danger";
    case "DISPOSITION":
      return "warning";
    case "SIGN_OFF":
    case "LOGIN":
      return "accent";
    default:
      return "neutral";
  }
}
