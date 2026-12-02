import { describe, expect, it } from "vitest";
import * as ft from "../fpl_tool";
import { expectedCiTaxi } from "../ofp_ci_taxi";

const q4 = {
  month: "DEC", months: ["OCT", "NOV", "DEC"], source: "Q4.xlsx",
  rows: [{ airport: "SGN", type: "A321", oct: "150", nov: "160", dec: "170" }],
};
const q1Rows = [{ airport: "SGN", type: "A321", oct: "210", nov: "220", dec: "230" }];
const saved = ft.save_taxi(q4, q1Rows, ["JAN", "FEB", "MAR"], "Q1.xlsx");
const db = new ft.Db({ flights: [], neo: [] }, { taxiDoc: saved });

describe("Taxi fuel by the flight's UTC departure month", () => {
  it("remembers the replaced quarter when a new quarter is saved", () => {
    expect(saved.months).toEqual(["JAN", "FEB", "MAR"]);
    expect(saved.prev.months).toEqual(["OCT", "NOV", "DEC"]);
    expect(ft.taxiPrevMonths(saved)).toEqual(["OCT", "NOV", "DEC"]);
  });
  it("a flight departing 2355Z on 31 Dec uses the old table, 0000Z on 1 Jan the new one", () => {
    expect(String(ft._tx(db, "321", "VN-A600", "SGN", new Date("2026-12-31T23:55:00Z")))).toBe("170");
    expect(String(ft._tx(db, "321", "VN-A600", "SGN", new Date("2027-01-01T00:00:00Z")))).toBe("210");
    expect(String(ft._tx(db, "321", "VN-A600", "SGN", new Date("2026-12-30T23:55:00Z")))).toBe("170");
  });
  it("takes the month from the UTC departure, not the local Crewlist date", () => {
    const early = ft.etd_utc_when(db, { date: "01/01/2027", etd: "06:55", dep: "SGN" });
    const later = ft.etd_utc_when(db, { date: "01/01/2027", etd: "07:00", dep: "SGN" });
    expect(String(ft._tx(db, "321", "VN-A600", "SGN", early))).toBe("170");
    expect(String(ft._tx(db, "321", "VN-A600", "SGN", later))).toBe("210");
  });
  it("checks the OFP taxi against the departure month too", () => {
    const f = { dep: "SGN", arr: "HAN", acType: "A321", reg: "VN-A600" };
    expect(expectedCiTaxi(db as any, { ...f, when: new Date("2026-12-31T23:55:00Z") }).taxi).toBe(170);
    expect(expectedCiTaxi(db as any, { ...f, when: new Date("2027-01-01T00:00:00Z") }).taxi).toBe(210);
  });
  it("an airport missing from the month's table gets the standard, never another month's value", () => {
    expect(ft._tx(db, "321", "VN-A600", "HAN", new Date("2027-01-01T00:00:00Z"))).toBe(200);
  });
  it("editing the same quarter keeps the remembered one", () => {
    const again = ft.save_taxi(saved, [{ airport: "SGN", type: "A321", oct: "215", nov: "220", dec: "230" }], ["JAN", "FEB", "MAR"]);
    expect(again.prev.months).toEqual(["OCT", "NOV", "DEC"]);
    expect(again.prev.rows[0].dec).toBe("170");
  });
});
