import { describe, expect, it } from "vitest";
import { Db, eta_utc_when, etd_utc_when } from "../fpl_tool";
import { withPlanDate } from "../plan_date";

describe("Planning date edited by the dispatcher", () => {
  // VJ968 PQC-PUS: STD 23:40 on 27/11, delayed to 00:20 on 28/11 local.
  const flight = { row: 1, flt: "968", date: "27/11/26", dep: "PQC", arr: "PUS", etd: "00:20", eta: "07:10" };
  const db = new Db({ flights: [flight] });
  it("Crewlist date alone puts the delayed flight one day early", () => {
    expect(eta_utc_when(db, flight)?.toISOString()).toBe("2026-11-26T22:10:00.000Z");
  });
  it("date changed to 28/11 moves ETD/ETA to 27/11 UTC", () => {
    const f = withPlanDate(flight, "28/11/26");
    expect(etd_utc_when(db, f)?.toISOString()).toBe("2026-11-27T17:20:00.000Z");
    expect(eta_utc_when(db, f)?.toISOString()).toBe("2026-11-27T22:10:00.000Z");
  });
  it("ignores empty, invalid or far-away dates", () => {
    for (const d of ["", "abc", "31/02/26", "30/11/26", "28/11"]) expect(withPlanDate(flight, d)).toBe(flight);
    expect(withPlanDate(flight, "27/11/2026")).toBe(flight);
  });
});
