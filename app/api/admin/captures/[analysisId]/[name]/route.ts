import { eq } from "drizzle-orm";
import { adminRoute } from "@/lib/admin/api";
import { blobStore, isCaptureName } from "@/lib/admin/analysis/storage";
import { getDb } from "@/lib/admin/db/client";
import { analyses } from "@/lib/admin/db/schema";
import { isUuid } from "@/lib/admin/searches";

const notFound = () => Response.json({ error: "not_found", message: "Cette capture n'existe pas." }, { status: 404 });

export const GET = adminRoute<{ analysisId: string; name: string }>(async (_request, { params }) => {
  if (!isUuid(params.analysisId) || !isCaptureName(params.name)) return notFound();
  const [row] = await getDb().select({ captures: analyses.captures }).from(analyses).where(eq(analyses.id, params.analysisId));
  const key = row?.captures?.[params.name];
  if (!key) return notFound();
  const file = await blobStore.read(key);
  if (!file) return notFound();
  return new Response(file.body as BodyInit, {
    headers: { "Content-Type": file.contentType, "Cache-Control": "private, max-age=3600" },
  });
});
