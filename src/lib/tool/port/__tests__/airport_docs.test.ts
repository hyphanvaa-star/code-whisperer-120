import { describe, expect, it } from "vitest";
import { classifyDocPage, cleanDocCond, docIcaoOfFile, docPageHash, docRuleHit, rulesNeedingReview, type DocFlight, type DocRule } from "../airport_docs";

const flight = (over: Partial<DocFlight> = {}): DocFlight => ({ role: "ARR", hmUtc: 14 * 60, tzMin: 600, ac: "A321", reg: "VN-A688", today: "2026-12-06", ...over });
const rule = (over: Partial<DocRule> = {}): DocRule => ({ icao: "YMML", title: "Night runway modes", severity: "red", cond: {}, status: "approved", chart_id: "20-4", ...over });

describe("airport document pages", () => {
  it("reads the Jeppesen briefing header", () => {
    const p = classifyDocPage("+ JEPPESEN\n10-1P .Eff.22.Jan.1600Z. .AIRPORT.BRIEFING.\n17 JAN 25\n\nZJHK/HAK\n\nHAIKOU, PR OF CHINA\n\n1. GENERAL\n1.1.\nATIS");
    expect(p).toMatchObject({ kind: "briefing", chart_id: "10-1P", eff: "17 JAN 25 · Eff 22 Jan" });
  });
  it("classifies noise, SID, airport and approach pages by chart index", () => {
    expect(classifyDocPage("10-4\nJEPPESEN\n.NOISE.\nNOISE ABATEMENT\nUHMP/PWE\n9 OCT 26").kind).toBe("noise");
    expect(classifyDocPage("ZJHK/HAK\n74\n\n10-3H\n\n27 OCT 23\n\nMEILAN\nJEPPESEN\n.Eff.1.Nov.1600.\n.SID.").kind).toBe("sid");
    expect(classifyDocPage("ZJHK/HAK\nJEPPESEN\n31 JAN 25\n10-9A\nADDITIONAL RUNWAY INFORMATION").kind).toBe("airport");
    expect(classifyDocPage("UHMP/PWE\nJEPPESEN\n11-1\n9 OCT 26\nILS Rwy 35\nSTRAIGHT-IN LANDING").kind).toBe("approach");
    expect(classifyDocPage("YMML/MEL JEPPESEN\n20-8G\n(MOWP 07/25)\nRESTRICTIONS TO AIRCRAFT OPERATIONS").kind).toBe("works");
  });
  it("does not take a latitude tick for a chart index", () => {
    expect(classifyDocPage("PEVEK\n69-30\n70-00\n166-30\nno header here").chart_id).toBe("");
  });
  it("accepts only bare ICAO file names", () => {
    expect(docIcaoOfFile("charts/UHMP.pdf")).toBe("UHMP");
    expect(docIcaoOfFile("UHMP_old.pdf")).toBe("");
  });
  it("hash ignores spacing and reading order, not content", () => {
    expect(docPageHash("RWY 16\nCLOSED")).toBe(docPageHash("CLOSED   RWY 16"));
    expect(docPageHash("A B C")).not.toBe(docPageHash("A B D"));
  });
  it("flags approved rules whose page text is gone", () => {
    expect(rulesNeedingReview([{ id: "1", status: "approved", page_hash: "aa" }, { id: "2", status: "approved", page_hash: "bb" }, { id: "3", status: "ignored", page_hash: "zz" }], ["aa"])).toEqual(["2"]);
  });
});

describe("airport document rules", () => {
  it("only approved or to-review rules alert", () => {
    expect(docRuleHit(rule({ status: "suggested" }), flight())).toBeNull();
    expect(docRuleHit(rule({ status: "ignored" }), flight())).toBeNull();
    expect(docRuleHit(rule(), flight())?.sev).toBe("critical");
    expect(docRuleHit(rule({ severity: "amber" }), flight())?.sev).toBe("warning");
  });
  it("YMML night window 2300–0600 local: 1400Z at +10:00 is 0000 LT", () => {
    const night = rule({ cond: { lt_from: "2300", lt_to: "0600" } });
    expect(docRuleHit(night, flight({ hmUtc: 14 * 60 }))?.sev).toBe("critical");
    expect(docRuleHit(night, flight({ hmUtc: 2 * 60 }))).toBeNull(); // 1200 LT
  });
  it("unknown time or timezone stays a warning, never clear and never red", () => {
    const night = rule({ cond: { lt_from: "2300", lt_to: "0600" } });
    expect(docRuleHit(night, flight({ hmUtc: null }))?.sev).toBe("warning");
    expect(docRuleHit(night, flight({ tzMin: null }))?.sev).toBe("warning");
  });
  it("role filter", () => {
    expect(docRuleHit(rule({ cond: { roles: ["DEP"] } }), flight({ role: "ARR" }))).toBeNull();
    expect(docRuleHit(rule({ cond: { roles: ["ARR", "ALT"] } }), flight({ role: "ALT" }))?.sev).toBe("critical");
  });
  it("aircraft type and registration filter", () => {
    expect(docRuleHit(rule({ cond: { types: ["A330"] } }), flight({ ac: "A321" }))).toBeNull();
    expect(docRuleHit(rule({ cond: { types: ["A330"] } }), flight({ ac: "A330-300" }))?.sev).toBe("critical");
    expect(docRuleHit(rule({ cond: { types: ["A330"] } }), flight({ ac: "" }))?.sev).toBe("warning");
    expect(docRuleHit(rule({ cond: { regs: ["A688"] } }), flight())?.sev).toBe("critical");
    expect(docRuleHit(rule({ cond: { regs: ["A699"] } }), flight())).toBeNull();
  });
  it("works notice ends after its last day (YMML taxiway A until 29 JAN 2027)", () => {
    const works = rule({ severity: "amber", cond: { valid_to: "2027-01-29" } });
    expect(docRuleHit(works, flight({ today: "2027-01-29" }))?.sev).toBe("warning");
    expect(docRuleHit(works, flight({ today: "2027-01-30" }))).toBeNull();
  });
  it("en-route alternate uses the whole ETD→ETA span", () => {
    const night = rule({ cond: { lt_from: "2300", lt_to: "0600" } });
    expect(docRuleHit(night, flight({ role: "ERA", hmUtc: null, spanUtc: [10 * 60, 14 * 60] }))?.sev).toBe("critical");
    expect(docRuleHit(night, flight({ role: "ERA", hmUtc: null, spanUtc: [0, 4 * 60] }))).toBeNull();
    expect(docRuleHit(night, flight({ role: "ERA", hmUtc: null, spanUtc: [null, null] }))?.sev).toBe("warning");
  });
  it("a rule waiting for re-approval is a warning", () => {
    expect(docRuleHit(rule({ status: "review" }), flight())?.sev).toBe("warning");
  });
  it("cleans admin conditions", () => {
    expect(cleanDocCond({ roles: "dep, arr, xyz", lt_from: "23:00", lt_to: "0600", types: ["a321"], valid_to: "2027-01-29", junk: 1 }))
      .toEqual({ roles: ["DEP", "ARR"], lt_from: "2300", lt_to: "0600", types: ["A321"], valid_to: "2027-01-29" });
    expect(cleanDocCond({ lt_from: "2300" })).toEqual({});
  });
});
