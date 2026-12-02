import { describe, expect, it, vi } from "vitest";

// A layout check alone does not protect a page: Next.js can render a page segment without
// re-running its layout. Every admin page must refuse a visitor before it reads anything.
const SIGNED_OUT = new Error("redirect:/admin/login");
const dbTouched = vi.fn(() => {
  throw new Error("the database was read before the session was checked");
});

vi.mock("@/lib/admin/auth/session", () => ({
  requirePageSession: vi.fn(async () => {
    throw SIGNED_OUT;
  }),
}));
vi.mock("@/lib/admin/db/client", () => ({ getDb: dbTouched }));

describe("admin pages without a session", () => {
  it.each([
    ["searches", () => import("./(app)/page"), undefined],
    ["ranking", () => import("./(app)/recherches/[id]/page"), { params: Promise.resolve({ id: "x" }) }],
    ["selection", () => import("./(app)/selection/page"), undefined],
  ] as const)("the %s page redirects before touching the database", async (_name, load, props) => {
    const page = (await load()).default as (props?: unknown) => Promise<unknown>;
    await expect(page(props)).rejects.toBe(SIGNED_OUT);
    expect(dbTouched).not.toHaveBeenCalled();
  });
});
