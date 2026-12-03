import { describe, expect, it } from "vitest";
import { assessNotam, DEFAULT_ASSESS_CFG, type AssessFlight, type Role } from "../notam_assess";

const caution = "EXERCISE CTN WHEN OPR GA MOV AREA DUE PRESENCE OF POTHOLE AT COORD: 143107.00N 1210023.98E.";
const run = (e: string, role: Role = "ARR", end = "202612252359", qcode = "QMAXX") => {
  const flight: AssessFlight = {
    etd: new Date("2026-12-03T15:05:00Z"), eta: new Date("2026-12-03T17:17:00Z"),
    roles: { VVDN: "DEP", RPLL: role }, firs: {},
    points: [{ name: "RPLL", lat: 14.51, lon: 121.02, fl_ft: 0, ete_min: 132 }],
    tokens: new Set(), sid: null, star: null, acType: "A321",
  };
  return assessNotam({
    start: "202609251358", end, e_field: e, qsubj: qcode.slice(1, 3), qcond: qcode.slice(3),
    scope: "A", qfir: "RPHI", f_field: "SFC", g_field: "UNL",
    text: `Q)RPHI/${qcode}/IV/BO/A/0/999/1430N12100E\nA)RPLL\nE)${e}`,
  }, "RPLL", "A", flight, DEFAULT_ASSESS_CFG);
};

describe("GA movement-area surface caution", () => {
  it("B5069/26 pothole caution at RPLL arrival is briefing info", () => {
    expect(run(caution).level).toBe("BRIEFING INFO");
  });
  it.each(["GENERAL AVIATION MOVEMENT AREA", "GA MOVEMENT AREA", "GA MOV AREA"])("recognizes %s", area => {
    expect(run(`EXERCISE CAUTION WHEN OPERATING IN ${area} DUE TO POTHOLES.`).level).toBe("BRIEFING INFO");
  });
  it("keeps a concurrent runway closure critical", () => {
    expect(run(`${caution} RWY 06/24 CLSD.`).level).toBe("CRITICAL");
  });
  it("keeps an aerodrome closure critical", () => {
    expect(run(`${caution} AD CLSD.`).level).toBe("CRITICAL");
  });
  it("keeps a minima change requiring manual check", () => {
    expect(run(`${caution} LDG MINIMA CHANGED.`).level).toBe("NEED MANUAL CHECK");
  });
  it("does not downgrade a movement-area closure", () => {
    expect(run("GA MOV AREA CLSD DUE TO POTHOLE.").level).toBe("CRITICAL");
  });
  it("does not downgrade QMAXX without an explicit GA surface caution", () => {
    expect(run("MOVEMENT AREA RESTRICTED.").level).toBe("CRITICAL");
  });
  it("does not downgrade a runway closure encoded in the Q-code", () => {
    expect(run(caution, "ARR", "202612252359", "QMRLC").level).toBe("CRITICAL");
  });
  it("still rejects an expired caution", () => {
    expect(run(caution, "ARR", "202612020000").level).toBe("NO IMPACT");
  });
});