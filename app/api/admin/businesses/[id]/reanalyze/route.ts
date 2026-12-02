import { eq } from "drizzle-orm";
import { adminRoute } from "@/lib/admin/api";
import { enqueueAnalysis } from "@/lib/admin/analysis/queue";
import { getDb } from "@/lib/admin/db/client";
import { businesses } from "@/lib/admin/db/schema";
import { isUuid } from "@/lib/admin/searches";

const notFound = () => Response.json({ error: "not_found", message: "Ce commerce n'existe plus." }, { status: 404 });

/** Queues a fresh analysis, whatever the age of the last one. Also what "Réessayer" calls. */
export const POST = adminRoute<{ id: string }>(async (_request, { params }) => {
  if (!isUuid(params.id)) return notFound();
  const db = getDb();
  const [business] = await db.select({ id: businesses.id }).from(businesses).where(eq(businesses.id, params.id));
  if (!business) return notFound();
  return Response.json({ result: await enqueueAnalysis(db, business.id, { force: true }) });
});
