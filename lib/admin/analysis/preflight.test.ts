import { describe, expect, it } from "vitest";
import { AdminError } from "../errors";
import { assertAnalysisConfigured } from "./preflight";

describe("assertAnalysisConfigured", () => {
  it("passes when both keys are set", () => {
    expect(() => assertAnalysisConfigured({ ANTHROPIC_API_KEY: "k", BLOB_READ_WRITE_TOKEN: "t" })).not.toThrow();
  });

  it.each([
    [{ BLOB_READ_WRITE_TOKEN: "t" }, "ANTHROPIC_API_KEY"],
    [{ ANTHROPIC_API_KEY: "k", BLOB_READ_WRITE_TOKEN: " " }, "BLOB_READ_WRITE_TOKEN"],
  ])("names the missing variable before any paid call is made", (env, name) => {
    try {
      assertAnalysisConfigured(env);
      throw new Error("should have thrown");
    } catch (error) {
      expect(error).toBeInstanceOf(AdminError);
      expect((error as AdminError).code).toBe("analysis_not_configured");
      expect((error as AdminError).message).toContain(name);
    }
  });
});
