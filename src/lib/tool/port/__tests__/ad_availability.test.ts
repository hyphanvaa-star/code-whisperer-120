import { describe, expect, it } from "vitest";
import { Flight } from "../../core/models";
import { alternateUnavailable, aerodromeClosed, patchAdAvailabilityPage } from "../ad_availability";
import { assessNotam, DEFAULT_ASSESS_CFG, type AssessFlight, type Role } from "../notam_assess";
import { classifyEffect, verdictOf } from "../notam_verdict";
import { assessedVerdict } from "../notam_summary";
import page from "../../../../tool/page.html?raw";

const E = "BUON MA THUOT DOM AD NOT AVBL FOR ALTN AD.";
const notice = { ident: "C0664/26", qsubj: "FA", qcond: "LT", scope: "A", e_field: E,
  start: "2026-11-29 00:00", end: "2026-11-30 00:00", lower: "0", upper: "999" };
const etd = new Date("2026-11-29T06:00:00Z"), eta = new Date("2026-11-29T08:00:00Z");
const f = (role: Role): AssessFlight => ({ etd, eta, roles: { VVBM: role }, firs: {}, points: [], tokens: new Set(), sid: null, star: null, acType: "A321" });
const grade = (role: Role, patch = {}) => assessNotam({ ...notice, ...patch }, "VVBM", "A", f(role), DEFAULT_ASSESS_CFG);

describe("C0664/26 alternate-only availability", () => {
  it("does not classify the user's NOTAM as an airport closure", () => {
    expect(alternateUnavailable(E)).toBe(true);
    expect(aerodromeClosed(E, "FA", "LT")).toBe(false);
    expect(classifyEffect(notice, { kind: "A" })).toEqual(["alt_unavailable"]);
  });
  it.each(["DEP", "ARR"] as const)("does not affect a %s flight", role => {
    expect(grade(role).level).toBe("NO IMPACT");
    expect(grade(role).match_type).toBe("ALTERNATE-ONLY");
  });
  it.each(["ALT", "RALT", "TALT"] as const)("warns when VVBM is selected as %s", role => {
    expect(grade(role).level).toBe("CRITICAL");
    expect(grade(role).match_type).toBe("ALTERNATE-UNAVAILABLE");
  });
  it("keeps the existing time gates for alternates", () => {
    expect(grade("ALT", { start: "2026-12-01 00:00", end: "2026-12-02 00:00" }).level).toBe("NO IMPACT");
  });
  it.each(["AD NOT AVBL AS ALTN", "AIRPORT NOT AVAILABLE FOR AN ALTERNATE", "AERODROME NOT AVBL FOR ALTERNATE AD", "ALTN AD NOT AVBL", "ALTERNATE AIRPORT IS NOT AVAILABLE"])("accepts alternate-only wording %s", text => {
    expect(alternateUnavailable(text)).toBe(true);
    expect(aerodromeClosed(text, "FA", "LT")).toBe(false);
  });
  it("never masks a separate real aerodrome or runway closure", () => {
    expect(aerodromeClosed(E + " AD CLSD DUE WIP.", "FA", "LT")).toBe(true);
    expect(classifyEffect({ ...notice, e_field: E + " RWY 09/27 CLOSED." }, { kind: "A" })).toContain("rwy_closed");
    expect(grade("ARR", { e_field: E + " RWY 09/27 CLOSED." }).level).toBe("CRITICAL");
    expect(aerodromeClosed("VINH DOM AD NOT AVBL", "FA", "LT")).toBe(true);
  });
  it("shows alternate restriction separately from airport closures in the verdict", () => {
    const flight = new Flight({ id: 1, callsign: "VJC1", dep_icao: "VVTS", dest_icao: "VVNB", std: etd, sta: eta });
    const places = [{ code: "VVBM", kind: "A", uses: [{ cs: "VJC1", role: "ALT" }], notams: [{ ...notice, level: "CRITICAL" }] }];
    const v = verdictOf(places, flight, []);
    expect(v.sections.find(s => s.key === "ad")?.hit).toBe(false);
    expect(v.sections.find(s => s.key === "alt")?.rows?.map(r => r.ident)).toEqual(["C0664/26"]);
    expect(v.status).toBe("risk");
    const reconciled = assessedVerdict(v, places, classifyEffect);
    expect(reconciled.sections.find(s => s.key === "ad")?.hit).toBe(false);
    expect(reconciled.sections.find(s => s.key === "alt")?.hit).toBe(true);
    expect(reconciled.status).toBe("risk");
  });
  it("patches the original browser classifier with the same closure decision", () => {
    const html = patchAdAvailabilityPage(page);
    const script = html.match(/const nmAlternateUnavailable =[\s\S]*?(?=function nmMs\()/)?.[0];
    expect(script).toBeTruthy();
    if (!script) return;
    const classify = new Function("nmQ2", "nmNotamBlob", "nmPhraseIn", "nmIsExercise", "nmIsFlowControl", script + "; return nmClassifyEffect;")(
      (s: string) => s, (n: typeof notice) => n.e_field, (b: string, p: string) => b.includes(p), () => false, () => false,
    ) as typeof classifyEffect;
    expect(classify(notice, { kind: "A" })).toEqual(["alt_unavailable"]);
    expect(classify({ ...notice, e_field: "AD CLSD" }, { kind: "A" })).toContain("ad_closed");
  });
});