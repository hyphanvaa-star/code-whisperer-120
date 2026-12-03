import { describe, expect, it } from "vitest";
import { notamGeoms, obstacleSitesOf } from "../notam_track";
import { obstacleReport, runwayPosition, splitObstacleSites, type RwyRow } from "../notam_obstacle";
import RWY from "../../data/rwy_thr.json";

const WMKP = (RWY as unknown as Record<string, RwyRow[]>)["WMKP"]!;
const E = `CRANE ERECTED AT
1) 51720.31N 1111548.15E
2) 51710.98N 1001549.41E
3) 51705.55N 1001603.70E
4) 51702.17N 1001542.03E
MAX HGT : 105FT
RMK : CRANE WITH CHEQUERED FLAG AND LGT`;
const crane = {
  ident: "A4868/26", qsubj: "OB", qcond: "CE", coords: "0517N10016E002", e_field: E,
  text: `Q)WMFC/QOBCE/IV/M/A/0/2/0517N10016E002\nA)WMKP B)202612020100 C)202701021100\nE)${E}\nF)GND G)150FT`,
};

describe("obstacle NOTAM points", () => {
  it("A4868/26: cranes stay separate points and the mistyped 111E coordinate is not drawn", () => {
    const geoms = notamGeoms(crane);
    expect(geoms.map((g) => g.shape)).toEqual(["dot", "dot", "dot"]);
    expect(geoms.map((g) => g.name)).toEqual(["OBST 2", "OBST 3", "OBST 4"]);
    expect(geoms.every((g) => Math.abs(g.lon! - 100.26) < 0.02)).toBe(true);
    const split = obstacleSitesOf(crane)!;
    expect(split.suspect.map((s) => s.n)).toEqual([1]);
    expect(Math.round(split.suspect[0]!.dist_nm)).toBeGreaterThan(600);
  });
  it("reports each crane against RWY 04/22 and names the suspect coordinate", () => {
    const rep = obstacleReport(obstacleSitesOf(crane)!, WMKP, E)!;
    expect(rep.height).toBe("105 FT");
    expect(rep.sites.map((s) => s[0])).toEqual([2, 3, 4]);
    expect(rep.lines).toHaveLength(4);
    expect(rep.lines[0]).toMatch(/^Điểm 1: .*nghi gõ nhầm/);
    expect(rep.lines[1]).toMatch(/^Điểm 2: lệch ~\d+ m về phía .* tim RWY 04\/22/);
  });
  it("measures offset, side and threshold distance on a known geometry", () => {
    // North–south runway 2 km long; point 300 m east of the centreline, 500 m north of THR 36.
    const rwy: RwyRow[] = [["36", 10, 100, "18", 10 + 2000 / 111320, 100]];
    const pos = runwayPosition(10 + 500 / 111320, 100 + 300 / (111320 * Math.cos((10 * Math.PI) / 180)), rwy)!;
    expect(Math.round(pos.offset_m)).toBe(300);
    expect(pos.side).toBe("E");
    expect(pos.zone).toBe("abeam");
    expect(pos.thr).toBe("36");
    expect(Math.round(pos.thr_m)).toBe(500);
    const beyond = runwayPosition(10 - 800 / 111320, 100, rwy)!;
    expect(beyond.zone).toBe("beyond");
    expect(beyond.thr).toBe("36");
    expect(Math.round(beyond.thr_m)).toBe(800);
  });
  it("keeps a bounded work area as a polygon", () => {
    const n = { qsubj: "OB", e_field: "CRANES OPR WI AREA BOUNDED BY 051720N1001548E 051710N1001549E 051705N1001603E 051702N1001542E" };
    expect(notamGeoms(n).map((g) => g.shape)).toEqual(["polygon"]);
    expect(obstacleSitesOf(n)).toBeNull();
  });
  it("leaves airspace NOTAMs with listed coordinates untouched", () => {
    const n = { qsubj: "WU", e_field: "UNMANNED ACFT WILL TAKE PLACE AT\n1) 051720N1001548E\n2) 051710N1011549E\n3) 051705N1001603E" };
    expect(obstacleSitesOf(n)).toBeNull();
    expect(notamGeoms(n).map((g) => g.shape)).toEqual(["polygon"]);
  });
  it("does not call a point suspect when the Q-line matches none of them", () => {
    const split = splitObstacleSites([[5.28, 100.26], [5.29, 100.27]], [20, 105, 2]);
    expect(split.suspect).toEqual([]);
    expect(split.good).toHaveLength(2);
  });
});
