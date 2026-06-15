import { env } from "@/lib/env";
import { isAdmin } from "@/lib/admin";
import { AdminLogin } from "@/components/AdminLogin";
import { AdminNav } from "@/components/AdminNav";
import { BulkScan } from "@/components/BulkScan";

export const dynamic = "force-dynamic";
export const metadata = { robots: { index: false, follow: false } };

export default async function ScanPage() {
  if (!env.adminPassword) {
    return (
      <main className="flex-1 grid place-items-center px-6 py-32 text-center text-muted">
        <p>
          Admin is disabled. Set <code>ADMIN_PASSWORD</code> to enable it.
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
  return (
    <main className="flex-1 mx-auto max-w-6xl px-6 py-8">
      <AdminNav active="scan" />
      <div className="mt-6">
        <BulkScan />
      </div>
    </main>
  );
}
