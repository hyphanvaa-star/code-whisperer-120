import { describe, expect, it } from "vitest";
import { altitudeFt, altitudeAgl } from "../notam_altitude";
import { notamAltBand, flOverlap, geomTrackNear } from "../notam_track";
import { assessNotam, DEFAULT_ASSESS_CFG, type AssessFlight } from "../notam_assess";

const etd = new Date("2026-11-29T06:00:00Z");
const eta = new Date("2026-11-29T07:00:00Z");
const notice = {
  ident: "A4664/26", qfir: "VVHN", qsubj: "WP", scope: "W",
  start: "2026-11-29 00:00", end: "2026-11-30 00:00",
  e_field: "AERIAL PHOTOGRAPHY USING LIDAR WILL TAKE PLACE WI 3NM RADIUS OF 2100N10545E",
  coords: "2100N10545E003", f_field: "GND", g_field: "2000M AGL", lower: "000", upper: "179",
};
const flight = (ft: number): AssessFlight => ({
  etd, eta, roles: { VVTS: "DEP", VVNB: "ARR" }, firs: { VVHN: [etd, eta] },
  points: [{ lat: 21, lon: 105.75, fl_ft: ft, ete_min: 40, name: "APPROACH" }],
  tokens: new Set(), sid: null, star: null, acType: "A321",
});
const cfg = { ...DEFAULT_ASSESS_CFG, alt_buffer_ft: 0 };

describe("NOTAM metres and approach altitude", () => {
  it("2000M AGL is 6561.68 feet, not 2000 feet", () => {
    expect(notamAltBand(notice)[1]).toBeCloseTo(6561.68, 2);
  });
  it.each(["2000M", "2000 M AMSL", "2000 METERS", "2000 METRES", "2,000M AGL"])("reads %s in metres", raw => {
    expect(altitudeFt(raw)).toBeCloseTo(6561.68, 2);
  });
  it("500 metres is 1640.42 feet", () => {
    expect(altitudeFt("500M AGL")).toBeCloseTo(1640.42, 2);
  });
  it("explicit feet and FL keep their units", () => {
    expect(altitudeFt("500FT AMSL")).toBe(500);
    expect(altitudeFt("FL070")).toBe(7000);
    expect(altitudeFt("6,500 FEET")).toBe(6500);
  });
  it("Q-line numeric lower/upper stay in hundreds of feet", () => {
    expect(notamAltBand({ lower: "000", upper: "179" })).toEqual([0, 17900]);
  });
  it("reads F/G from the body when separate fields are absent", () => {
    expect(notamAltBand({ text: "E) AERIAL SURVEY\nF) GND G) 2000M AGL", upper: "179" })[1]).toBeCloseTo(6561.68, 2);
  });
  it.each([5000, 6000, 4200])("warns for approach at %s ft inside the active Lidar area", ft => {
    expect(assessNotam(notice, "VVHN", "FIR", flight(ft), cfg).level).toBe("CRITICAL");
  });
  it("does not clear an AGL area above its nominal feet without terrain elevation", () => {
    expect(altitudeAgl(notice)).toBe(true);
    expect(assessNotam(notice, "VVHN", "FIR", flight(17800), cfg).level).toBe("NEED MANUAL CHECK");
  });
  it("known AMSL ceiling still clears a flight above the configured buffer", () => {
    expect(assessNotam({ ...notice, g_field: "2000M AMSL" }, "VVHN", "FIR", flight(17800), cfg).level).toBe("NO IMPACT");
  });
  it("retains the existing altitude buffer, without adding a new approach threshold", () => {
    expect(flOverlap(7000, 0, notamAltBand(notice)[1], 500)).toBe(true);
    expect(flOverlap(7100, 0, notamAltBand(notice)[1], 500)).toBe(false);
  });
  it("off-time AGL areas remain NO IMPACT", () => {
    expect(assessNotam({ ...notice, start: "2026-12-01 00:00", end: "2026-12-02 00:00" }, "VVHN", "FIR", flight(5000), cfg).level).toBe("NO IMPACT");
  });
  it("off-route AGL areas remain NO IMPACT", () => {
    const f = flight(5000);
    f.points = [{ lat: 10, lon: 106, fl_ft: 5000, ete_min: 40 }];
    expect(assessNotam(notice, "VVHN", "FIR", f, cfg).level).toBe("NO IMPACT");
  });
  it.each(["polygon", "line"] as const)("uses the approach point, not the departure, for a %s", shape => {
    const points = [
      { lat: 10, lon: 106, fl_ft: 0, ete_min: 0, name: "VVTS" },
      { lat: 21, lon: 105.75, fl_ft: 4200, ete_min: 40, name: "APPROACH" },
    ];
    const ring: [number, number][] = shape === "polygon"
      ? [[20.95, 105.7], [21.05, 105.7], [21.05, 105.8], [20.95, 105.8]]
      : [[21, 105.7], [21, 105.8]];
    const near = geomTrackNear({ name: "LIDAR", shape, ring }, points);
    expect(near.idx).toBe(1);
    expect(near.fl_ft).toBe(4200);
    expect(near.ete_min).toBe(40);
  });
});