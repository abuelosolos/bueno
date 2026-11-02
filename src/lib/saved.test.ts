import { describe, expect, it } from "vitest";
import { MAX_SAVED, sanitizeIds } from "./saved";

const A = "3f2b8c1e-5a4d-4e6f-9a1b-0c2d3e4f5a6b";

describe("sanitizeIds", () => {
  it("keeps uuids, drops junk and duplicates", () => {
    expect(sanitizeIds([A, A, "nope", 5, null, "x; drop table"], false)).toEqual([A]);
  });
  it("accepts slugs only for the demo catalogue", () => {
    expect(sanitizeIds(["xbk-hoodie"], true)).toEqual(["xbk-hoodie"]);
    expect(sanitizeIds(["xbk-hoodie"], false)).toEqual([]);
  });
  it("rejects non-arrays and caps the length", () => {
    expect(sanitizeIds("abc", false)).toEqual([]);
    const many = Array.from({ length: 80 }, (_, i) => `00000000-0000-4000-8000-${String(i).padStart(12, "0")}`);
    expect(sanitizeIds(many, false)).toHaveLength(MAX_SAVED);
  });
});
