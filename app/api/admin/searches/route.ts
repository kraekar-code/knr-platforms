import { z } from "zod";
import { adminRoute } from "@/lib/admin/api";
import { RADIUS_MAX_KM, RADIUS_MIN_KM } from "@/lib/admin/config";
import { getDb } from "@/lib/admin/db/client";
import { createSearch } from "@/lib/admin/searches";

const Body = z.object({
  queryLocation: z.string().trim().min(1).max(200),
  resolvedLocation: z.string().trim().min(1).max(300),
  center: z.object({ lat: z.number().min(-90).max(90), lng: z.number().min(-180).max(180) }),
  radiusKm: z.number().int().min(RADIUS_MIN_KM).max(RADIUS_MAX_KM),
  category: z.string().trim().min(1).max(100),
});

// One Google search can take three sequential page requests.
export const maxDuration = 60;

export const POST = adminRoute(async (request) => {
  const input = Body.parse(await request.json().catch(() => null));
  const { searchId } = await createSearch(getDb(), input);
  return Response.json({ searchId });
});
