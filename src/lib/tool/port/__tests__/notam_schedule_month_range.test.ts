import { describe, expect, it } from "vitest";
import { assessNotam, DEFAULT_ASSESS_CFG, parseSchedule, scheduleActiveAt, type AssessFlight } from "../notam_assess";
import { notamDActiveNear } from "../notam_track";

const schedule = "NOV 27-DEC 01 1300-2300, DEC 02 1600-2300, DEC 03-15 1300-2300";
const active = (raw: string, iso: string) => scheduleActiveAt(parseSchedule(raw), new Date(iso), null);

describe("C6941/26 cross-month item D", () => {
  it("understands the complete published schedule", () => {
    expect(parseSchedule(schedule).unsupported).toEqual([]);
  });
  it.each([
    ["2026-11-26T14:00:00Z", false],
    ["2026-11-27T13:00:00Z", true],
    ["2026-11-30T10:37:00Z", false],
    ["2026-11-30T14:00:00Z", true],
    ["2026-12-01T23:00:00Z", true],
    ["2026-12-02T14:00:00Z", false],
    ["2026-12-02T16:00:00Z", true],
    ["2026-12-03T14:00:00Z", true],
    ["2026-12-15T22:00:00Z", true],
    ["2026-12-16T14:00:00Z", false],
  ] as const)("published activity at %s = %s", (iso, expected) => {
    expect(active(schedule, iso)).toBe(expected);
  });
  it("track crossing before 1300Z is inactive with no time margin", () => {
    expect(notamDActiveNear({ d_field: schedule }, new Date("2026-11-30T10:37:00Z"), 0)).toBe(false);
  });
  it("grades the real alternate window without a schedule parse failure", () => {
    const f: AssessFlight = {
      etd: new Date("2026-11-30T09:00:00Z"), eta: new Date("2026-11-30T10:37:00Z"),
      roles: { VNB: "DEP", VTBS: "ARR", VTBU: "ALT" }, firs: {}, points: [],
      tokens: new Set(), sid: null, star: null, acType: "A321",
    };
    const n = { start: "202611271300", end: "202612152300", d_field: schedule,
      e_field: "RWY 18/36 CLOSED DUE TO CONST EXC ACFT IN STATE OF EMERG.", lower: "0", upper: "999" };
    const result = assessNotam(n, "VTBU", "AD", f, { ...DEFAULT_ASSESS_CFG, max_delay_minutes: 0 });
    expect(result.level).toBe("NO IMPACT");
    // Operational delay margins remain independent of date parsing.
    expect(assessNotam(n, "VTBU", "AD", f, DEFAULT_ASSESS_CFG).level).not.toBe("NEED MANUAL CHECK");
  });
});

describe("cross-month schedule variants", () => {
  it.each([
    "NOV 27 - DEC 01 1300-2300",
    "NOV27-DEC01 1300-2300",
    "NOVEMBER 27TH TO DECEMBER 1ST 1300-2300",
    "NOV 27/DEC 01 1300-2300",
  ])("accepts %s", (raw) => {
    expect(parseSchedule(raw).unsupported).toEqual([]);
    expect(active(raw, "2026-11-30T14:00:00Z")).toBe(true);
    expect(active(raw, "2026-12-02T14:00:00Z")).toBe(false);
  });
  it("wraps December through January without including February", () => {
    const raw = "DEC 30-JAN 02 2200-0200";
    expect(active(raw, "2027-01-03T01:00:00Z")).toBe(true);
    expect(active(raw, "2027-01-03T22:00:00Z")).toBe(false);
    expect(active(raw, "2027-02-01T23:00:00Z")).toBe(false);
  });
  it("includes intervening months in a longer range", () => {
    expect(active("NOV 27-JAN 02 1300-2300", "2026-12-15T14:00:00Z")).toBe(true);
  });
  it("rejects impossible endpoint dates instead of guessing", () => {
    expect(active("NOV 31-DEC 01 1300-2300", "2026-12-01T14:00:00Z")).toBeNull();
  });
});