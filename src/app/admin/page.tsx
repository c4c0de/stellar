import { env } from "@/lib/env";
import { isAdmin } from "@/lib/admin";
import { listLeads } from "@/lib/store";
import { AdminLogin } from "@/components/AdminLogin";
import { AdminDashboard } from "@/components/AdminDashboard";

export const dynamic = "force-dynamic";
export const metadata = { robots: { index: false, follow: false } };

export default async function AdminPage() {
  if (!env.adminPassword) {
    return (
      <main className="flex-1 grid place-items-center px-6 py-32 text-center text-muted">
        <p>
          Admin is disabled. Set <code>ADMIN_PASSWORD</code> in your environment to enable it.
        </p>
      </main>
    );
  }

  if (!(await isAdmin())) {
    return (
      <main className="flex-1">
        <AdminLogin />
      </main>
    );
  }

  const leads = await listLeads();
  return (
    <main className="flex-1">
      <AdminDashboard leads={leads} />
    </main>
  );
}
