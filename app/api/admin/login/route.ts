import { handleLogin } from "@/lib/admin/auth/login";
import { getDb } from "@/lib/admin/db/client";

export async function POST(request: Request) {
  return handleLogin(request, getDb());
}
