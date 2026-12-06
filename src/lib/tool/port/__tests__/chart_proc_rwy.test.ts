import { describe, expect, it } from "vitest";
import { airportRwyEnds, buildChartProcRwyBook, chartProcRwyPairs, mergeChartProcRwy } from "../chart_proc_rwy";
import { learnProcRwy, procRwyConflicts, type ProcRwyBook } from "../proc_rwy";

const page = (...lines: string[]) => ["VVTS/SGN", "", "JEPPESEN", "", ...lines, "", "4000", "CONTOUR", "INTERVALS"].join("\n");
const names = (body: string, kind = "sid") => chartProcRwyPairs(body, kind).map(p => `${p.kind} ${p.proc} ${p.rwys.join("/")}`);

describe("chartProcRwyPairs", () => {
  it("reads the title block with database codes", () => {
    expect(names(page("BIXEX 5B [BIXE5B]", "DOVIN 5B [DOVI5B]", "RNAV DEPARTURES", "(RWYS 25L/R)"))).toEqual([
      "SID DOVIN5B 25L/25R", "SID DOVI5B 25L/25R", "SID BIXEX5B 25L/25R", "SID BIXE5B 25L/25R",
    ]);
  });
  it("keeps the navaid alias and several names on one line", () => {
    expect(names(page("ANYANG 2A (SEL 2A)", "KUDOS 1A [KUDO1A], KUDOS 1C [KUDO1C]", "DEPARTURES", "(RWYS 33L/R)")).sort()).toEqual([
      "SID ANYANG2A 33L/33R", "SID KUDO1A 33L/33R", "SID KUDO1C 33L/33R", "SID KUDOS1A 33L/33R", "SID KUDOS1C 33L/33R", "SID SEL2A 33L/33R",
    ]);
  });
  it("reads a single-procedure heading and the slashed zero", () => {
    expect(names(page("ANBU 1C ARRIVAL", "[APU1C]", "(RWY 10)"), "star")).toEqual(["STAR APU1C 10", "STAR ANBU1C 10"]);
    expect(names(page("BOPTU ~1D [BOP~1D]", "DEPARTURES", "(RWY 18)"))).toEqual(["SID BOPTU01D 18", "SID BOP01D 18"]);
  });
  it("takes the kind from the heading, not the page", () => {
    expect(names(page("ZOYSA 1B [ZOYS1B]", "RNP ARRIVALS", "(RWY 18)"), "sid")).toEqual(["STAR ZOYSA1B 18", "STAR ZOYS1B 18"]);
  });
  it("learns nothing from notes, tables, ALL RWYS or a heading without names", () => {
    expect(names(page("3. TEBUN 1B shall be the default STAR for RWY 20.", "RWY 07L: DER - 2.1 NM from DER"))).toEqual([]);
    expect(names(page("CLIFT 3 RNAV DEPARTURE", "[CLIFT3]", "(ALL RWYS)"))).toEqual([]);
    expect(names(page("FL120", "", "DEPARTURES", "(RWY 06)"))).toEqual([]);
    expect(names(page("BERNI 5A (RNAV) ARRIVAL", "[BERN5A]", "(RWY 32)"), "star")).toEqual(["STAR BERN5A 32", "STAR BERNI5A 32"]);
  });
});

describe("buildChartProcRwyBook", () => {
  it("widens across pages and drops a procedure also printed on an unread title page", () => {
    const { book, dropped } = buildChartProcRwyBook([
      { icao: "VVTS", page: 45, kind: "sid", body: page("BIXEX 5B [BIXE5B]", "PATMA 5B [PATM5B]", "DEPARTURES", "(RWY 25L)") },
      { icao: "VVTS", page: 46, kind: "sid", body: page("BIXEX 5B [BIXE5B]", "DEPARTURES", "(RWY 25R)") },
      { icao: "VVTS", page: 47, kind: "sid", body: page("PATMA 5B and others", "DEPARTURES", "(RWY 07L)") },
      { icao: "VVTS", page: 9, kind: "approach", body: page("XYZ 1A [XYZ1A]", "DEPARTURES", "(RWY 07L)") },
    ]);
    expect(book["VVTS"]?.["BIXEX5B"]).toEqual({ rwys: ["25L", "25R"], kind: "SID", src: "chart", ref: "p46" });
    expect(book["VVTS"]?.["PATMA5B"]).toBeUndefined();
    expect(book["VVTS"]?.["XYZ1A"]).toBeUndefined();
    expect(dropped).toBe(1);
  });
});

describe("ALL RWYS", () => {
  const body = page("CLIFT 3 RNAV DEPARTURE", "[CLIFT3]", "(ALL RWYS)");
  it("reads runway ends from Airport Info fields, leaving out grass and helipads", () => {
    expect(airportRwyEnds({ "runway.07L.length": "3050 m", "runway.25R.pair": "07L/25R", "runway.7R.width": "45", "runway.09G.length": "600 m", "runway.H1.length": "30 m", "overview.timezone": "ICT" })).toEqual(["07L", "07R", "25R"]);
  });
  it("gives the procedure every runway of the airport, and warns only when all of them are closed", () => {
    const { book } = buildChartProcRwyBook([{ icao: "KBUR", page: 3, kind: "sid", body }], { KBUR: ["08", "15", "26", "33"] });
    expect(book["KBUR"]?.["CLIFT3"]?.rwys).toEqual(["08", "15", "26", "33"]);
    expect(procRwyConflicts(book, "KBUR", "DEP", ["CLIFT3"], ["08", "26"])).toEqual([]);
    expect(procRwyConflicts(book, "KBUR", "DEP", ["CLIFT3"], ["08", "15"]).map(c => c.proc)).toEqual(["CLIFT3"]);
  });
  it("still learns nothing when the airport has no runway inventory", () => {
    expect(buildChartProcRwyBook([{ icao: "KBUR", page: 3, kind: "sid", body }]).book["KBUR"]).toBeUndefined();
  });
});

describe("mergeChartProcRwy", () => {
  const chart: ProcRwyBook = { VVTS: { BIXEX5B: { rwys: ["25L", "25R"], kind: "SID", src: "chart", ref: "p45" } } };
  it("lets a hand entry win and only widens a NOTAM-learned one", () => {
    expect(mergeChartProcRwy({ VVTS: { BIXEX5B: { rwys: ["07L"], kind: "SID", src: "manual" } } }, chart)["VVTS"]?.["BIXEX5B"]?.rwys).toEqual(["07L"]);
    expect(mergeChartProcRwy({ VVTS: { BIXEX5B: { rwys: ["25L"], kind: "SID", src: "notam" } } }, chart)["VVTS"]?.["BIXEX5B"]).toMatchObject({ rwys: ["25L", "25R"], src: "notam" });
  });
  it("warns only when every chart runway of the flight's SID is closed, even after a NOTAM names one of them", () => {
    const book = mergeChartProcRwy({}, chart);
    learnProcRwy(book, "VVTS", [{ proc: "BIXEX5B", rwys: ["25L"], kind: "SID" }], "notam", "A1234/26");
    expect(book["VVTS"]?.["BIXEX5B"]?.rwys).toEqual(["25L", "25R"]);
    expect(procRwyConflicts(book, "VVTS", "DEP", ["BIXEX5B"], ["25L"])).toEqual([]);
    expect(procRwyConflicts(book, "VVTS", "DEP", ["BIXEX5B"], ["25L", "25R"]).map(c => c.proc)).toEqual(["BIXEX5B"]);
  });
});
