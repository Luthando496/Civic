import { describe, expect, it } from "vitest";
import { safeNextPath } from "./paths";
import { loginSchema, registerSchema, resetSchema } from "./schema";

describe("safeNextPath", () => {
  it("keeps addresses on this site", () => {
    expect(safeNextPath("/report/new")).toBe("/report/new");
    expect(safeNextPath("/reports?page=2")).toBe("/reports?page=2");
  });

  it("refuses addresses that lead somewhere else", () => {
    for (const value of [
      "https://evil.example",
      "//evil.example",
      "/\\evil.example",
      "/\t/evil.example",
      "/.//evil.example",
      "reports",
      undefined,
    ]) {
      expect(safeNextPath(value)).toBe("/dashboard");
    }
  });
});

describe("account form rules", () => {
  it("tidies the email address", () => {
    const result = loginSchema.parse({ email: "  Person@Example.COM ", password: "x" });
    expect(result.email).toBe("person@example.com");
  });

  it("rejects a short password and a one-letter name", () => {
    const result = registerSchema.safeParse({ displayName: " a ", email: "a@b.co", password: "short" });
    expect(result.success).toBe(false);
    expect(result.error?.issues.map((issue) => issue.path[0]).sort()).toEqual(["displayName", "password"]);
  });

  it("requires the two new passwords to match", () => {
    expect(resetSchema.safeParse({ password: "longenough1", confirm: "longenough2" }).success).toBe(false);
  });
});
