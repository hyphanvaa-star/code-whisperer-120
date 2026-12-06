import { afterEach, describe, expect, it } from "vitest";
import { airportTz, normTzOffset, setAirportTzOverrides, withTzOverride } from "../airport_tz";
import { Db, public_flights } from "../fpl_tool";
import { iataUtcOffsetH } from "../omni";

afterEach(() => setAirportTzOverrides({}));

describe("admin airport time-zone corrections", () => {
  it("accepts common ways of writing an offset and rejects impossible ones", () => {
    expect(normTzOffset("+7")).toBe("07:00");
    expect(normTzOffset("UTC+5:30")).toBe("05:30");
    expect(normTzOffset("-0330")).toBe("-03:30");
    expect(normTzOffset("15")).toBeNull();
    expect(normTzOffset("07:10")).toBeNull();
    expect(normTzOffset("abc")).toBeNull();
  });
  it("a corrected airport changes the Flight Planning UTC column, by ICAO and by IATA", () => {
    const flight = { row: 1, flt: "100", date: "26/11/26", dep: "SGN", arr: "HAN", etd: "17:45", eta: "19:00" };
    expect(public_flights(new Db({ flights: [flight] }), [], null)[0]?.["utc"]).toBe("1045");
    setAirportTzOverrides({ VVTS: "08:00" });
    expect(airportTz("VVTS")).toBe("08:00");
    expect(airportTz("SGN")).toBe("08:00");
    expect(public_flights(new Db({ flights: [flight] }), [], null)[0]?.["utc"]).toBe("0945");
    expect(iataUtcOffsetH("SGN")).toBe(8);
  });
  it("the correction wins over built-in special tables, and other airports are untouched", () => {
    setAirportTzOverrides({ RPLL: "09:00" });
    expect(iataUtcOffsetH("MNL")).toBe(9);
    expect(iataUtcOffsetH("HKG")).toBe(8);
    expect(airportTz("VVNB")).toBe("07:00");
  });
  it("saving the default value or an empty value removes the correction", () => {
    expect(withTzOverride({}, "VVTS", "08:00")).toEqual({ VVTS: "08:00" });
    expect(withTzOverride({ VVTS: "08:00" }, "VVTS", "07:00")).toEqual({});
    expect(withTzOverride({ VVTS: "08:00", RPLL: "09:00" }, "VVTS", null)).toEqual({ RPLL: "09:00" });
  });
});
