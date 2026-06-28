import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { currentUser } from "@/lib/rbac";

// Landing: route by state. No users yet -> first-run registration.
// Authenticated -> dashboard. Otherwise -> login.
export default async function Home() {
  const userCount = await prisma.user.count();
  if (userCount === 0) redirect("/register");

  const user = await currentUser();
  if (user) redirect("/dashboard");
  redirect("/login");
}
