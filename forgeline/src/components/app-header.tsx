import Link from "next/link";
import { logoutAction } from "@/actions/session";
import { Badge, Button } from "@/components/ui";
import type { Role } from "@prisma/client";

export function AppHeader({ name, role }: { name?: string | null; role: Role }) {
  return (
    <header className="border-b border-[var(--border)] bg-[var(--surface)]">
      <div className="mx-auto max-w-6xl flex items-center justify-between px-6 py-3">
        <div className="flex items-center gap-6">
          <Link href="/dashboard" className="text-xl font-bold">
            ForgeLine
          </Link>
          <nav className="flex items-center gap-4 text-sm text-[var(--muted)]">
            <Link href="/dashboard" className="hover:text-[var(--foreground)]">
              Dashboard
            </Link>
            <Link href="/audit" className="hover:text-[var(--foreground)]">
              Audit Log
            </Link>
          </nav>
        </div>
        <div className="flex items-center gap-3">
          <span className="text-sm text-[var(--muted)]">{name}</span>
          <Badge tone="accent">{role.replace(/_/g, " ")}</Badge>
          <form action={logoutAction}>
            <Button variant="secondary" type="submit" className="px-3 py-2 min-h-0 text-sm">
              Sign out
            </Button>
          </form>
        </div>
      </div>
    </header>
  );
}
