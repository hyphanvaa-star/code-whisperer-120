import { describe, expect, it } from "vitest";
import { verdictOf } from "../notam_verdict";
import { Flight } from "../../core/models";
import type { ProcRwyBook } from "../proc_rwy";

const flight = new Flight({ id: 1, callsign: "VJC123", dep_icao: "VVTS", dest_icao: "VVDN", std: new Date("2026-12-06T02:00:00Z"), sta: new Date("2026-12-06T03:20:00Z") });
const ofp = "(FPL-VJC123-IS\n-A321/M-SDGHIRWYZ/LB1\n-VVTS0200\n-N0455F310 DALAP1A DALAP W1 PLK\n-VVDN0120 VVCR)";
const places = (e: string) => [{ kind: "A", code: "VVTS", uses: [{ cs: "VJC123", role: "DEP" }], notams: [{ ident: "A9/26", qsubj: "MR", qcond: "LC", e_field: e, start: "2026-12-06T00:00:00Z", end: "2026-12-06T23:59:00Z" }] }];
const rwyRows = (v: ReturnType<typeof verdictOf>) => v.sections.find((s) => s.key === "rwy")?.rows ?? [];
const run = (e: string, book?: ProcRwyBook) => verdictOf(places(e), flight, [], ofp, [], null, 10000, undefined, book);

describe("closed runway vs the flight's own SID", () => {
  const book: ProcRwyBook = { VVTS: { DALAP1A: { rwys: ["25L", "25R"], kind: "SID", src: "notam" } } };
  it("flags the flight when every runway of its SID is closed", () => {
    const v = run("RWY 07L/25R AND RWY 07R/25L CLSD DUE TO WIP", book);
    expect(rwyRows(v)[0]?.value).toContain("SID DALAP1A");
    expect(v.status).toBe("risk");
  });
  it("only lists the closure while another runway of the SID stays open", () => {
    const v = run("RWY 07L/25R CLSD DUE TO WIP", book);
    expect(rwyRows(v)).toHaveLength(1);
    expect(rwyRows(v)[0]?.value).not.toContain("DALAP1A");
    expect(v.status).toBe("risk"); // a closed runway is critical by itself
  });
  it("names no procedure without a known pairing", () => {
    const v = run("RWY 07L/25R AND RWY 07R/25L CLSD DUE TO WIP");
    expect(rwyRows(v)[0]?.value).not.toContain("DALAP1A");
    expect(v.status).toBe("risk"); // a closed runway is critical by itself
  });
});
