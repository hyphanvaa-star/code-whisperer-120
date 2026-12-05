import { describe, expect, it } from "vitest";
import { cleanProcRwyBook, learnFromPlaces, learnProcRwy, procRwyConflicts, procRwyPairs, rwyList, type ProcRwyBook } from "../proc_rwy";

describe("SID/STAR ↔ RWY pairs stated in text", () => {
  it("reads runway lists", () => {
    expect(rwyList("25L/R")).toEqual(["25L", "25R"]);
    expect(rwyList("07L AND 07R")).toEqual(["07L", "07R"]);
    expect(rwyList("13")).toEqual(["13"]);
  });
  it("learns the Chinese NOTAM form", () => {
    expect(procRwyPairs("E)ZSNB-7A SID RWY13 HSN-11D:SEGMENT OVNEV-HSN.\nZSNB-7B SID RWY31 HSN-01D:SEGMENT OVNEV-HSN.", "ZSNB")).toEqual([
      { proc: "HSN11D", rwys: ["13"], kind: "SID" },
      { proc: "HSN01D", rwys: ["31"], kind: "SID" },
    ]);
    expect(procRwyPairs("ZSNB-9A STAR RWY13 HSN-11A,HSN-12A: SEGMENT HSN-OVNEV.", "ZSNB").map(p => p.proc)).toEqual(["HSN11A", "HSN12A"]);
  });
  it("learns 'SID RWY 25L/R: DALAP 1A' and compact names", () => {
    expect(procRwyPairs("SID RWY 25L/R: DALAP 1A, TANSO1A NOT AVBL")).toEqual([
      { proc: "DALAP1A", rwys: ["25L", "25R"], kind: "SID" },
      { proc: "TANSO1A", rwys: ["25L", "25R"], kind: "SID" },
    ]);
  });
  it("learns chart titles that name the runway", () => {
    expect(procRwyPairs("20-3F PIGOK 2 (RNAV) DEP (RWYS 16L/R)")).toEqual([]);
    expect(procRwyPairs("10-3 ANKIN, BANKE & SOTEN 1B, KOPOM 1A RNP DEPS RWY 02L/R").map(p => p.proc)).toEqual(["ANKIN1B", "BANKE1B", "SOTEN1B", "KOPOM1A"]);
    expect(procRwyPairs("10-2C KARAN 1A & 1B ARRS RWY 20").map(p => p.proc)).toEqual(["KARAN1A", "KARAN1B"]);
  });
  it("learns nothing without a runway, a procedure word, or from other facilities", () => {
    expect(procRwyPairs("10-3A FURAL 1A, NIHOA 1A RNP DEPS")).toEqual([]);
    expect(procRwyPairs("RWY 25L CLSD DUE WIP")).toEqual([]);
    expect(procRwyPairs("ILS Z RWY 07R")).toEqual([]);
    expect(procRwyPairs("HLDG PATTERN DALAP RWY 25L SID")).toEqual([]);
    expect(procRwyPairs("SID RWY 25L DALAP 1A, RWY 07R ANHOA 5C")).toEqual([]);
    expect(procRwyPairs("SID AND STAR RWY 25L DALAP 1A")).toEqual([]);
  });
});

describe("book and closed-runway conflicts", () => {
  const book = (): ProcRwyBook => ({ VVTS: { DALAP1A: { rwys: ["25L", "25R"], kind: "SID", src: "notam" }, ANHOA5C: { rwys: ["07L"], kind: "SID", src: "manual" }, ELSAS5C: { rwys: ["07L"], kind: "STAR", src: "notam" } } });
  it("warns only when every runway of the flight's procedure is closed", () => {
    expect(procRwyConflicts(book(), "VVTS", "DEP", ["DALAP1A"], ["25L"])).toEqual([]);
    expect(procRwyConflicts(book(), "VVTS", "DEP", ["DALAP1A"], ["25L", "25R"]).map(c => c.proc)).toEqual(["DALAP1A"]);
  });
  it("counts the reciprocal end as closed", () => {
    expect(procRwyConflicts(book(), "VVTS", "DEP", ["ANHOA5C"], ["25R"]).map(c => c.proc)).toEqual(["ANHOA5C"]);
  });
  it("keeps SID for departures and STAR for arrivals, and never warns for unknown procedures", () => {
    expect(procRwyConflicts(book(), "VVTS", "ARR", ["ANHOA5C"], ["07L"])).toEqual([]);
    expect(procRwyConflicts(book(), "VVTS", "ARR", ["ELSAS5C"], ["07L"]).map(c => c.proc)).toEqual(["ELSAS5C"]);
    expect(procRwyConflicts(book(), "VVTS", "DEP", ["BIXEX5K"], ["07L", "25R"])).toEqual([]);
    expect(procRwyConflicts(book(), "VVDN", "DEP", ["DALAP1A"], ["25L", "25R"])).toEqual([]);
    expect(procRwyConflicts(book(), "VVTS", "ALT", ["ELSAS5C"], ["07L"])).toEqual([]);
  });
  it("never lets a learned pairing replace a hand-entered one", () => {
    const b = book();
    expect(learnProcRwy(b, "VVTS", [{ proc: "ANHOA 5C", rwys: ["25L"], kind: "SID" }], "notam", "A1/26")).toBe(false);
    expect(b["VVTS"]?.["ANHOA5C"]?.rwys).toEqual(["07L"]);
    expect(learnProcRwy(b, "VVTS", [{ proc: "DALAP1A", rwys: ["25R", "25L"], kind: "SID" }], "notam")).toBe(false);
    expect(learnProcRwy(b, "VVTS", [{ proc: "DALAP1A", rwys: ["25L"], kind: "SID" }], "manual")).toBe(true);
  });
  it("widens a learned list instead of narrowing it, so one NOTAM naming one runway cannot cause a false alarm", () => {
    const b: ProcRwyBook = {};
    learnProcRwy(b, "ZBAA", [{ proc: "BOTPU7X", rwys: ["01", "36L"], kind: "SID" }], "notam");
    expect(learnProcRwy(b, "ZBAA", [{ proc: "BOTPU7X", rwys: ["36R"], kind: "SID" }], "notam")).toBe(true);
    expect(b["ZBAA"]?.["BOTPU7X"]?.rwys).toEqual(["01", "36L", "36R"]);
    expect(procRwyConflicts(b, "ZBAA", "DEP", ["BOTPU7X"], ["36R"])).toEqual([]);
  });
  it("learns from airport NOTAMs only and cleans stored data", () => {
    const b: ProcRwyBook = {};
    expect(learnFromPlaces(b, [
      { kind: "A", code: "ZSNB", notams: [{ ident: "C1/26", e_field: "ZSNB-7A SID RWY13 HSN-11D:SEGMENT OVNEV-HSN." }] },
      { kind: "FIR", code: "ZSHA", notams: [{ ident: "C2/26", e_field: "SID RWY13 ABC-11D" }] },
    ])).toBe(true);
    expect(b).toEqual({ ZSNB: { HSN11D: { rwys: ["13"], kind: "SID", src: "notam", ref: "C1/26" } } });
    expect(cleanProcRwyBook({ ZSNB: { HSN11D: { rwys: ["13", "99"], kind: "x" } }, bad: 1 })).toEqual({ ZSNB: { HSN11D: { rwys: ["13"], kind: "", src: "notam" } } });
  });
});
