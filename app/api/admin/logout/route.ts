import { handleLogout } from "@/lib/admin/auth/login";

export async function POST() {
  return handleLogout();
}
