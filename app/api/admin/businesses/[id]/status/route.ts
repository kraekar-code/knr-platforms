import { z } from "zod";
import { adminRoute } from "@/lib/admin/api";
import { getDb } from "@/lib/admin/db/client";
import { setBusinessStatus } from "@/lib/admin/searches";

const Body = z.object({ status: z.enum(["new", "selected", "dismissed"]) });

export const PATCH = adminRoute<{ id: string }>(async (request, { params }) => {
  const { status } = Body.parse(await request.json().catch(() => null));
  const updated = await setBusinessStatus(getDb(), [params.id], status);
  if (updated === 0) return Response.json({ error: "not_found", message: "Ce commerce n'existe plus." }, { status: 404 });
  return Response.json({ ok: true });
});
