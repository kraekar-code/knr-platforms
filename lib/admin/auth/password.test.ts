import { afterEach, describe, expect, it, vi } from "vitest";
import { hashPassword, verifyCredentials, verifyPassword } from "./password";

describe("password hashing", () => {
  it("produces a scrypt hash without a dollar sign", () => {
    const h = hashPassword("correct horse");
    expect(h.startsWith("scrypt:")).toBe(true);
    expect(h.includes("$")).toBe(false);
  });
  it("salts each hash", () => {
    expect(hashPassword("same")).not.toBe(hashPassword("same"));
  });
  it("verifies the right password only", () => {
    const h = hashPassword("correct horse");
    expect(verifyPassword("correct horse", h)).toBe(true);
    expect(verifyPassword("wrong", h)).toBe(false);
    expect(verifyPassword("", h)).toBe(false);
  });
  it("returns false for a malformed stored hash", () => {
    expect(verifyPassword("x", "n'importe quoi")).toBe(false);
    expect(verifyPassword("x", "scrypt:zz:zz")).toBe(false);
    expect(verifyPassword("x", "")).toBe(false);
  });
});

describe("verifyCredentials", () => {
  afterEach(() => vi.unstubAllEnvs());
  const setup = () => {
    vi.stubEnv("ADMIN_EMAIL", "Owner@Example.fr");
    vi.stubEnv("ADMIN_PASSWORD_HASH", hashPassword("s3cret-pass"));
  };
  it("accepts the configured account, email case-insensitive", () => {
    setup();
    expect(verifyCredentials("owner@example.fr", "s3cret-pass")).toBe(true);
    expect(verifyCredentials("  OWNER@example.fr ", "s3cret-pass")).toBe(true);
  });
  it("rejects a wrong email or a wrong password", () => {
    setup();
    expect(verifyCredentials("other@example.fr", "s3cret-pass")).toBe(false);
    expect(verifyCredentials("owner@example.fr", "nope")).toBe(false);
  });
  it("rejects everything when the account is not configured", () => {
    vi.stubEnv("ADMIN_EMAIL", "");
    vi.stubEnv("ADMIN_PASSWORD_HASH", "");
    expect(verifyCredentials("", "")).toBe(false);
    expect(verifyCredentials("owner@example.fr", "s3cret-pass")).toBe(false);
  });
});
