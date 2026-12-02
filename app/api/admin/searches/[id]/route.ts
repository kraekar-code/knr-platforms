import { adminRoute } from "@/lib/admin/api";
import { getDb } from "@/lib/admin/db/client";
import { getRanking } from "@/lib/admin/searches";

export const GET = adminRoute<{ id: string }>(async (request, { params }) => {
  const includeDismissed = new URL(request.url).searchParams.get("dismissed") === "1";
  const ranking = await getRanking(getDb(), params.id, { includeDismissed });
  if (!ranking) return Response.json({ error: "not_found", message: "Cette recherche n'existe plus." }, { status: 404 });
  return Response.json(ranking);
});
