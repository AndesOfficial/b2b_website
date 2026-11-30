import { describe, expect, it } from "vitest";
import { isHiddenIssue, withoutHiddenIssues } from "../hiddenIssues";

const CUT = Date.parse("2026-11-30T09:27:00Z");

describe("hidden issues", () => {
  it("hides issues registered before the cutoff, keeps later ones", () => {
    expect(isHiddenIssue({ createdAt: "2026-11-30T07:08:19Z" }, CUT)).toBe(true);
    expect(isHiddenIssue({ createdAt: "2026-11-30T09:28:00Z" }, CUT)).toBe(false);
    expect(isHiddenIssue({ createdAtRaw: { seconds: Date.parse("2026-12-01T00:00:00Z") / 1000 } }, CUT)).toBe(false);
    expect(isHiddenIssue({ createdAt: { toMillis: () => CUT - 1 } }, CUT)).toBe(true);
  });
  it("uses the date when there is no time, and hides records with nothing", () => {
    expect(isHiddenIssue({ date: "2026-07-23" }, CUT)).toBe(true);
    expect(isHiddenIssue({ date: "2026-11-30" }, CUT)).toBe(false); // today's date-only issue stays
    expect(isHiddenIssue({}, CUT)).toBe(true);
  });
  it("removes hidden issue records and clears the mark on orders, never removing orders", () => {
    const records = [
      { id: "o1", type: "regular" },
      { id: "i-old", type: "issue", createdAt: "2026-10-01T00:00:00Z" },
      { id: "i-new", category: "ISSUES", createdAt: "2026-12-01T00:00:00Z" },
      { id: "o2", type: "regular", hasIssue: true, issueDetails: { createdAt: "2026-10-01T00:00:00Z" } },
      { id: "o3", type: "regular", hasIssue: true, issueDetails: { createdAt: "2026-12-02T00:00:00Z" } },
    ];
    const out = withoutHiddenIssues(records, CUT);
    expect(out.map((r) => r.id)).toEqual(["o1", "i-new", "o2", "o3"]);
    expect(out.find((r) => r.id === "o2")).toEqual({ id: "o2", type: "regular", hasIssue: false });
    expect(out.find((r) => r.id === "o3").hasIssue).toBe(true);
  });
});
