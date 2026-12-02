import { adminRoute } from "@/lib/admin/api";
import { geocode } from "@/lib/admin/google/geocode";

export const GET = adminRoute(async (request) => {
  const query = new URL(request.url).searchParams.get("q") ?? "";
  return Response.json(await geocode(query));
});
