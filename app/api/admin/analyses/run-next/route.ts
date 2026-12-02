import { adminRoute } from "@/lib/admin/api";
import { capturePage } from "@/lib/admin/analysis/browser";
import { assertAnalysisConfigured } from "@/lib/admin/analysis/preflight";
import { judgeSite } from "@/lib/admin/analysis/judge";
import { runNext } from "@/lib/admin/analysis/queue";
import { blobStore } from "@/lib/admin/analysis/storage";
import { getDb } from "@/lib/admin/db/client";

// One analysis per call: a page load, two screenshots sets and a model call.
export const maxDuration = 120;

export const POST = adminRoute(async () => {
  assertAnalysisConfigured();
  return Response.json(await runNext(getDb(), { capturePage, judgeSite, store: blobStore }));
});
