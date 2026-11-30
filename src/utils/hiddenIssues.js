// Issues registered before this moment are hidden from the website. The records
// stay in the database; only issues registered after this time are shown.
// To show the old ones again, set this to 0.
export const ISSUES_HIDDEN_BEFORE_MS = Date.parse("2026-11-30T09:27:00Z");

const toMs = (v) => {
  if (v == null || v === "") return null;
  if (typeof v === "number") return Number.isFinite(v) ? v : null;
  if (typeof v.toMillis === "function") return v.toMillis();
  if (typeof v.toDate === "function") return v.toDate().getTime();
  const seconds = v.seconds ?? v._seconds;
  if (typeof seconds === "number") return seconds * 1000;
  if (v instanceof Date) return v.getTime();
  if (typeof v === "string") {
    const t = Date.parse(v);
    return Number.isFinite(t) ? t : null;
  }
  return null;
};

/** When an issue was registered, in ms; null when it has no usable time. */
export function issueTimeMs(record) {
  if (!record) return null;
  for (const key of ["createdAt", "createdAtRaw", "timestamp", "orderTimestamp"]) {
    const t = toMs(record[key]);
    if (t != null) return t;
  }
  // A date with no time (YYYY-MM-DD): count it as the end of that day in India,
  // so an issue dated today is not hidden by mistake.
  const day = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(record.date || ""));
  if (day) return Date.parse(`${day[1]}-${day[2]}-${day[3]}T23:59:59+05:30`);
  return null;
}

/** True for an issue registered before the cutoff (or with no time at all). */
export function isHiddenIssue(record, cutoffMs = ISSUES_HIDDEN_BEFORE_MS) {
  const t = issueTimeMs(record);
  return t == null || t < cutoffMs;
}

const isIssueRecord = (o) => o?.category === "ISSUES" || o?.type === "issue";

/**
 * Drops hidden issue records, and clears the "has an issue" mark an order
 * carries for a hidden issue. Orders themselves are never removed.
 */
export function withoutHiddenIssues(records, cutoffMs = ISSUES_HIDDEN_BEFORE_MS) {
  const out = [];
  for (const o of records) {
    if (isIssueRecord(o)) {
      if (isHiddenIssue(o, cutoffMs)) continue;
      out.push(o);
    } else if (o?.hasIssue && o.issueDetails && isHiddenIssue(o.issueDetails, cutoffMs)) {
      const { issueDetails, ...rest } = o; // eslint-disable-line no-unused-vars
      out.push({ ...rest, hasIssue: false });
    } else {
      out.push(o);
    }
  }
  return out;
}
