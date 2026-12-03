import { describe, expect, it } from "vitest";
import { assessNotam, DEFAULT_ASSESS_CFG, type AssessFlight } from "../notam_assess";

const f: AssessFlight = {
  etd: new Date("2026-12-03T15:05:00Z"), eta: new Date("2026-12-03T17:17:00Z"),
  roles: { VVDN: "DEP", RPLL: "ARR" }, firs: {},
  points: [{ name: "VVDN", lat: 16.04, lon: 108.2, fl_ft: 0, ete_min: 0 }],
  tokens: new Set(), sid: null, star: null, acType: "A321",
};
const outage = "DOPPLER WX RADAR SYSTEM (METEOR 60DX10-S) UNSERVICEABLE FOR REPAIR";
const run = (e: string, flight = f, start = "202610310911", end = "202612311659") => assessNotam({
  start, end, e_field: e, qsubj: "FM", qcond: "AU", scope: "A", qfir: "VVHM",
  text: `Q)VVHM/QFMAU/IV/BO/A/0/999/1602N10812E\nE)${e}`,
  f_field: "SFC", g_field: "UNL",
}, "VVDN", "A", flight, DEFAULT_ASSESS_CFG);

describe("ground weather radar outage", () => {
  it("A4214/26 with LLWAS NML OPS is briefing rather than critical", () => {
    const r = run(`${outage}\nRMK: LOW-LEVEL WS ALERT SYSTEM (LLWAS) NML OPS.`);
    expect(r.level).toBe("BRIEFING INFO");
    expect(r.match_type).toBe("BRIEFING-INFO");
  });
  it.each(["WEATHER RADAR U/S", "DOPPLER WEATHER RADAR NOT AVBL", "WX RADAR OUT OF SERVICE"])("recognizes %s", e => {
    expect(run(e).level).toBe("BRIEFING INFO");
  });
  it("works at arrival as well as departure", () => {
    expect(run(outage, { ...f, roles: { VVDN: "ARR" } }).level).toBe("BRIEFING INFO");
  });
  it("does not downgrade all meteorological service QFMAU outages", () => {
    expect(run("MET OBS NOT AVBL").level).toBe("CRITICAL");
  });
  it("keeps a concurrent LLWAS failure critical", () => {
    expect(run(`${outage}. LLWAS U/S.`).level).toBe("CRITICAL");
  });
  it("keeps a runway closure critical", () => {
    expect(run(`${outage}. RWY 17L/35R CLSD.`).level).toBe("CRITICAL");
  });
  it("keeps a minima change requiring manual check", () => {
    expect(run(`${outage}. TKOF MINIMA CHANGED.`).level).toBe("NEED MANUAL CHECK");
  });
  it("still drops an expired radar outage", () => {
    expect(run(outage, f, "202610310911", "202612020000").level).toBe("NO IMPACT");
  });
});