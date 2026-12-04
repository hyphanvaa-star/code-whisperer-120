import { describe, expect, it } from "vitest";
import { Flight } from "../../core/models";
import {
  fleetVerdict,
  verdictOf,
  hitCutsArea,
  hitOnRoute,
  awySegmentAffects,
} from "../notam_verdict";
import { runDomesticFleet } from "../notam_track";
const flight = new Flight({
  id: 1,
  callsign: "VJC1",
  dep_icao: "VVTS",
  dest_icao: "VVNB",
  std: new Date("2026-10-10T06:00:00Z"),
  sta: new Date("2026-10-10T08:00:00Z"),
});
const hit = {
  ident: "A1/26",
  icao: "VVHN",
  kind: "FIR",
  qsubj: "WM",
  shape: "polygon",
  impact: "hot",
  dist_nm: 0,
};
const section = (v: ReturnType<typeof verdictOf>, key: string) =>
  v.sections.find((s) => s.key === key);
describe("Original NOTAM verdict parity", () => {
  it("keeps both assessed RJTT runway closures even outside the legacy arrival window", () => {
    const arrival = new Flight({ id: 820, callsign: "VJC820", dep_icao: "VVTS", dest_icao: "RJTT",
      std: new Date("2026-11-06T10:20:00Z"), sta: new Date("2026-11-06T15:50:00Z") });
    const places = [{ code: "RJTT", kind: "A", uses: [{ cs: "VJC820", role: "ARR" }], notams: [
      { ident: "J2241/26", qsubj: "MR", qcond: "LC", e_field: "RWY 16L/34R CLOSED",
        start: "2026-11-06T18:00:00Z", end: "2026-11-06T21:30:00Z", level: "DELAY-ONLY" },
      { ident: "J2240/26", qsubj: "MR", qcond: "LC", e_field: "RWY 04/22 CLOSED",
        start: "2026-11-06T14:30:00Z", end: "2026-11-06T21:00:00Z", level: "CRITICAL" },
    ] }];
    const rows = section(verdictOf(places, arrival, []), "rwy")?.rows;
    expect(rows?.map(r => r.ident)).toEqual(["J2241/26", "J2240/26"]);
    expect(rows?.map(r => r.value)).toEqual(["16L/34R", "04/22"]);
  });
  it("excludes assessed NO IMPACT closures instead of reintroducing them through legacy timing", () => {
    const places = [{ code: "VVNB", kind: "A", notams: [
      { ident: "J2241/26", qsubj: "MR", qcond: "LC", e_field: "RWY 16L/34R CLOSED", level: "NO IMPACT" },
    ] }];
    expect(section(verdictOf(places, flight, []), "rwy")?.rows).toEqual([]);
  });
  it("does not turn distant, unresolved, dot or above-ceiling areas into affected flights", () => {
    for (const patch of [
      { dist_nm: 50 },
      { dist_nm: null },
      { dist_nm: "" },
      { shape: "dot" },
      { impact: "ref" },
      { impact: "dot" },
    ]) {
      const h = { ...hit, ...patch };
      expect(hitCutsArea(h)).toBe(false);
      const v = verdictOf([], flight, [h]);
      const fleet = fleetVerdict([
        {
          cs: flight.callsign,
          dep: flight.dep_icao,
          dest: flight.dest_icao,
          hit_count: 1,
          verdict: v,
        },
      ]);
      expect(v.status).toBe("clear");
      expect(fleet.risk).toBe(0);
      expect(section(v, "area")?.hit).toBe(false);
    }
  });
  it("area must cut route within 0.05 NM and be active when the aircraft passes", () => {
    expect(hitCutsArea({ ...hit, dist_nm: 0.06 })).toBe(false);
    const v = verdictOf([], flight, [hit]);
    expect(v.status).toBe("risk");
    expect(section(v, "area")?.groups?.[0].rows).toHaveLength(1);
    // A4610/26: D) DAILY 0000-0330, aircraft crosses at 13:10Z → cut geometry but not affected.
    const off = verdictOf([], flight, [{ ...hit, eta_ok: false, d_ok: false }]);
    expect(section(off, "area")?.hit).toBe(false);
    expect(off.status).not.toBe("risk");
    expect(section(verdictOf([], flight, [{ ...hit, eta_ok: false }]), "area")?.hit).toBe(false);
    expect(hitOnRoute({ ...hit, dist_nm: 10 })).toBe(true);
    expect(hitOnRoute({ ...hit, dist_nm: 10.01 })).toBe(false);
  });
  it("original fleet merge groups ATS by flight, GPS by place, deduplicates RWY, and counts verdict risk", () => {
    const r = { label: "VVDN", value: "17R/35L", ident: "A2810/26", icao: "VVDN" };
    const g = { label: "VVHM", value: "J0003/26", ident: "J0003/26", icao: "VVHM" };
    const a = { label: "W2", value: "A3587/26", ident: "A3587/26" };
    const v = fleetVerdict([
      {
        id: 1,
        cs: "VJC439",
        dep: "VVNB",
        dest: "VVPC",
        hit_count: 99,
        verdict: {
          status: "risk",
          sections: [
            { key: "rwy", hit: true, rows: [r] },
            { key: "ats", hit: true, rows: [a] },
            { key: "gps", hit: true, rows: [g] },
          ],
        },
      },
      {
        id: 2,
        cs: "VJC145",
        dep: "VVNB",
        dest: "VVTS",
        hit_count: 99,
        verdict: {
          status: "clear",
          sections: [
            { key: "rwy", hit: true, rows: [r] },
            { key: "ats", hit: true, rows: [a] },
            { key: "gps", hit: true, rows: [g] },
          ],
        },
      },
    ]);
    expect(v.risk).toBe(1);
    expect(v.headline).toContain("có RWY đóng");
    for (const key of ["rwy", "ats", "gps"])
      expect(v.sections.find((s) => s.key === key)?.groups?.map((g) => g.title)).toEqual([
        "VJC439 VVNB–VVPC:",
        "VJC145 VVNB–VVTS:",
      ]);
    expect(v.sections.find((s) => s.key === "rwy")?.groups?.[0].rows).toEqual([r]);
  });
  it("reads airport closures independently from military geometry and respects per-flight airport scope/time", () => {
    const p = {
      kind: "A",
      code: "VVNB",
      uses: [{ cs: "VJC1", role: "ARR" }],
      notams: [
        {
          ident: "AD1",
          qsubj: "FA",
          qcond: "LC",
          start: "2026-10-10T07:00:00Z",
          end: "2026-10-10T09:00:00Z",
        },
      ],
    };
    expect(section(verdictOf([p], flight, []), "ad")?.hit).toBe(true);
    expect(
      section(verdictOf([{ ...p, uses: [{ cs: "VJC2", role: "ARR" }] }], flight, []), "ad")?.hit,
    ).toBe(false);
    expect(
      section(
        verdictOf(
          [{ ...p, notams: [{ ...p.notams[0], start: "2026-10-11T07:00:00Z" }] }],
          flight,
          [],
        ),
        "ad",
      )?.hit,
    ).toBe(false);
  });
  it("checks the published airway slice, not just the shared airway name", () => {
    const n = { e_field: "W2: VIN - NAH" };
    expect(awySegmentAffects(n, [{ name: "OTHER", airway: "W2" }])).toBe(false);
    expect(awySegmentAffects(n, [{ name: "VIN", airway: "W2" }])).toBe(true);
    expect(
      awySegmentAffects(n, [{ name: "MIDDLE", airway: "W2", lat: 11, lon: 101 }], {
        ver: 1,
        cycle: "",
        effective: "",
        airports: [],
        waypoints: [],
        navaids: [],
        routes: [
          {
            name: "W2",
            fixes: ["VIN", "MIDDLE", "NAH", "OTHER"],
            pts: [
              [10, 100],
              [11, 101],
              [12, 102],
              [13, 103],
            ],
          },
        ],
      }),
    ).toBe(true);
  });
  it("domestic fleet loads OFP per flight and returns real verdict sections even with no KML", async () => {
    const texts: number[] = [];
    const result = await runDomesticFleet(
      [flight, new Flight({ id: 2, dep_icao: "VVTS", dest_icao: "RJTT" })],
      {
        fetchOfpText: async (f) => {
          texts.push(f.id);
          return "(FPL-VJC1-IS-A320/M-S/C-VVTS0600-N0450F330 W2-VVNB0200-PBN/A1)";
        },
        fetchPlaces: async () => [],
        fetchAllPlaces: async () => [],
        fetchTrack: async () => ({
          track: { plan: "", via: "", points: [], line: [] },
          error: "No KML",
        }),
      },
    );
    expect(texts).toEqual([1]);
    if (!("fleet_verdict" in result)) throw new Error("missing fleet verdict");
    expect(result.fleet_verdict.sections).toHaveLength(9);
    expect(result.fleet_verdict.risk).toBe(0);
  });
});

describe("ATS route time/ceiling gate", () => {
  const fl = { id: 1, callsign: "VJC718", dep_icao: "VVPQ", dest_icao: "VVDN" } as never;
  const h = { ident: "A4397/26", icao: "VVHM", kind: "FIR", area: "W8", dist_nm: 0, text: "ATS RTE SEGMENT W8 CLOSED", e_field: "DO NOT USE ATS RTE SEGMENT W8 (PQU - TUNPO) CLOSED", qsubj: "AR", qcond: "LC", fl_ft: 9800, fl_lo: 0, fl_hi: 8000 };
  const ats = (v: ReturnType<typeof verdictOf>) => v.sections.find((s) => s.key === "ats")?.rows ?? [];
  it("drops route hit outside D/B–C window", () => {
    expect(ats(verdictOf([], fl, [{ ...h, eta_ok: false }]))).toHaveLength(0);
  });
  it("keeps route hit in window within ceiling + 10000ft buffer", () => {
    expect(ats(verdictOf([], fl, [{ ...h, eta_ok: true }])).length).toBeGreaterThan(0);
  });
  it("drops route hit above ceiling + buffer", () => {
    expect(ats(verdictOf([], fl, [{ ...h, eta_ok: true, fl_ft: 19000 }]))).toHaveLength(0);
  });
});
