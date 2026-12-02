import { describe, expect, it } from "vitest";
import { taxiFromSheets } from "../taxi_import";

const quarter = (months: string[], body: unknown[][]): unknown[][] => [
  ["PLANNED TAXI-OUT FUEL FOR QUARTER"], [], ["1. Values are calculated ... Effective Date: 01-Sep-2026 to 31-Dec-2026 (UTC)."], [],
  ["AIRPORT", "AIRCRAFT TYPE", "PLANNED TAXI-OUT FUEL IN MONTHS OF 2026 (kg)"],
  [null, null, ...months],
  ...body,
];
const q3 = quarter(["JUL", "AUG", "SEP"], [["ALA", "A333", 410, 400, 420]]);
const q4 = quarter(["OCT", "NOV", "DEC"], [
  ["ALA", "A333", 370, 370, 370],
  ["AMD", "A21N", 180, 140, 120],
  [null, "A320", 210, 150, 120],
  ["BLR", "A21N", null, 180, 190],
  [null, null, null, null, null],
  ["Prepared by", "OCC"],
]);
const wide: unknown[][] = [["APT", "A/C TYPE", "SEP", "OCT", "NOV", "DEC"], ["ALA", "A333", 1, 2, 3, 4]];
const dec = new Date(Date.UTC(2026, 11, 2));

describe("taxi fuel Excel import", () => {
  it("turns each airport/type row into the three month columns, carrying merged airport cells down", () => {
    const got = taxiFromSheets([["Quart IV", q4]], { now: dec });
    expect(got.months).toEqual(["OCT", "NOV", "DEC"]);
    expect(got.rows).toEqual([
      { airport: "ALA", type: "A333", oct: "370", nov: "370", dec: "370" },
      { airport: "AMD", type: "A21N", oct: "180", nov: "140", dec: "120" },
      { airport: "AMD", type: "A320", oct: "210", nov: "150", dec: "120" },
      { airport: "BLR", type: "A21N", oct: "", nov: "180", dec: "190" },
    ]);
  });
  it("picks the quarter sheet that covers the current month", () => {
    const got = taxiFromSheets([["Sheet1", q3], ["Sheet2", wide], ["Quart IV", q4]], { now: dec });
    expect(got.sheet).toBe("Quart IV");
    expect(got.sheets).toEqual(["Sheet1", "Sheet2", "Quart IV"]);
    expect(got.has_current).toBe(true);
    expect(taxiFromSheets([["Sheet1", q3], ["Quart IV", q4]], { now: new Date(Date.UTC(2026, 7, 1)) }).sheet).toBe("Sheet1");
  });
  it("reads the sheet the user chose and flags a quarter without the current month", () => {
    const got = taxiFromSheets([["Sheet1", q3], ["Quart IV", q4]], { now: dec, sheet: "Sheet1" });
    expect(got.months).toEqual(["JUL", "AUG", "SEP"]);
    expect(got.rows[0]).toEqual({ airport: "ALA", type: "A333", oct: "410", nov: "400", dec: "420" });
    expect(got.has_current).toBe(false);
  });
  it("keeps the three months around the current one when a sheet has four", () => {
    const got = taxiFromSheets([["Sheet2", wide]], { now: dec });
    expect(got.months).toEqual(["OCT", "NOV", "DEC"]);
    expect(got.rows[0]).toEqual({ airport: "ALA", type: "A333", oct: "2", nov: "3", dec: "4" });
  });
  it("refuses a workbook without a month table", () => {
    expect(() => taxiFromSheets([["S", [["a", "b"], [1, 2]]]])).toThrow(/3 cột tháng/);
  });
});
