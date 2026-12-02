import { count, eq } from "drizzle-orm";
import AdminNav from "@/components/admin/AdminNav";
import { requirePageSession } from "@/lib/admin/auth/session";
import { getDb } from "@/lib/admin/db/client";
import { businesses } from "@/lib/admin/db/schema";

export const dynamic = "force-dynamic";

export default async function AdminAppLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  await requirePageSession();
  const [{ selected }] = await getDb().select({ selected: count() }).from(businesses).where(eq(businesses.status, "selected"));
  return (
    <>
      <AdminNav selectedCount={selected} />
      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-12">{children}</main>
    </>
  );
}
