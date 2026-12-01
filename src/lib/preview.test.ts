import { describe, expect, it } from "vitest";
import { getPreviewToken, isValidPreviewToken } from "~/lib/preview";

describe("preview token", () => {
  it("generates a deterministic 16-character hex string", () => {
    const token = getPreviewToken();
    expect(typeof token).toBe("string");
    expect(token.length).toBe(16);
    expect(/^[0-9a-f]{16}$/.test(token)).toBe(true);
  });

  it("consistently validates the generated token", () => {
    const token = getPreviewToken();
    expect(isValidPreviewToken(token)).toBe(true);
  });

  it("accepts 'voytart' dev alias in non-production environments", () => {
    expect(isValidPreviewToken("voytart")).toBe(true);
  });

  it("rejects invalid, malformed or empty tokens", () => {
    expect(isValidPreviewToken("")).toBe(false);
    expect(isValidPreviewToken(null)).toBe(false);
    expect(isValidPreviewToken(undefined)).toBe(false);
    expect(isValidPreviewToken("wrong-token")).toBe(false);
    expect(isValidPreviewToken("0123456789abcdef")).toBe(false);
  });
});
