// Port of tests/test_omni_window.py — Omni EST: hôm nay + mai; chuyến hôm nay
// không ăn payload ngày mai.
import { describe, it, expect } from "vitest";
import * as omni from "../omni";
import { Flight } from "../../core/models";

function mkOmni(
  digits: string,
  day: { y: number; m: number; d: number },
  hhmm = "23:30",
  est = 1000.0,
  dep = "SGN",
  arr = "HAN",
): omni.OmniFlight {
  const [h, m] = hhmm.split(":").map(Number);
  return {
    flt: "VJ" + digits,
    digits,
    dep,
    arr,
    std_local: new Date(Date.UTC(day.y, day.m, day.d, h, m)),
    reg: "",
    ac_type: "",
    flight_type: "",
    est_payload: est,
    pax_weight: null,
    bag_weight: null,
    cargo_confirm: null,
    cargo_capacity: null,
    tare: null,
    cot_utc: null,
    est_time_utc: null,
  };
}

function mkFb(digits: string, stdUtc: Date, dep = "SGN", arr = "HAN"): Flight {
  return new Flight({ id: Number(digits), callsign: "VJC" + digits, dep_iata: dep, dest_iata: arr, std: stdUtc });
}

describe("omni.ts — default_span", () => {
  it("is today and tomorrow", () => {
    const [a, b] = omni.defaultSpan(new Date(Date.UTC(2026, 7, 16)));
    expect(a).toBe("2026-08-16");
    expect(b).toBe("2026-08-17");
  });
});

describe("omni.ts — fetchOmni window", () => {
  it("default asks today and tomorrow only", async () => {
    const asked: string[] = [];
    const rows = await omni.fetchOmni(
      { username: "u", password: "p" },
      {
        fromDate: "2026-08-16",
        toDate: "2026-08-17",
        session: { token: "t" },
        fetchDay: async (_s, day) => {
          asked.push(day);
          return [mkOmni("1", parseDayLocal(day))];
        },
      },
    );
    expect(asked).toEqual(["2026-08-16", "2026-08-17"]);
    expect(rows.length).toBe(2);
  });

  function parseDayLocal(s: string) {
    const m = s.match(/^(\d{4})-(\d{2})-(\d{2})$/)!;
    return { y: +m[1], m: +m[2] - 1, d: +m[3] };
  }

  async function fetchBoth(early: omni.OmniFlight, late: omni.OmniFlight) {
    return omni.fetchOmni(
      { username: "u", password: "p" },
      {
        fromDate: "2026-08-16",
        toDate: "2026-08-17",
        session: { token: "t" },
        fetchDay: async (_s, day) => (day === "2026-08-16" ? [early] : [late]),
      },
    );
  }

  it("a flight on the earlier local day keeps that day's page", async () => {
    const day = { y: 2026, m: 7, d: 16 };
    const rows = await fetchBoth(mkOmni("915", day, "08:00", 1111.0), mkOmni("915", day, "08:00", 2222.0));
    expect(rows[0]!.est_payload).toBe(1111.0);
  });

  it("a flight listed on both pages takes the page of its own local day, whatever the hour", async () => {
    const day = { y: 2026, m: 7, d: 17 };
    for (const hhmm of ["00:00", "00:30", "09:00"]) {
      const rows = await fetchBoth(mkOmni("915", day, hhmm, 1111.0), mkOmni("915", day, hhmm, 2222.0));
      expect(rows[0]!.est_payload).toBe(2222.0);
    }
  });
});

describe("omni.ts — fetchOmni export fallback", () => {
  it("posts one flight date via /api/v1/cargo/flights/export name", () => {
    expect(omni.FLIGHTS_EXPORT).toBe("/api/v1/cargo/flights/export");
  });
});

describe("omni.ts — match()", () => {
  it("same day beats a closer other day", () => {
    const fb = mkFb("915", new Date(Date.UTC(2026, 7, 16, 16, 0))); // 23:00 ICT 16/08
    const rows = [
      mkOmni("915", { y: 2026, m: 7, d: 16 }, "23:00", 8000.0), // lệch 7h
      mkOmni("915", { y: 2026, m: 7, d: 17 }, "01:00", 15000.0), // lệch 9h
    ];
    const got = omni.match([fb], rows);
    expect(got.get(915)!.omni.est_payload).toBe(8000.0);
  });

  it("tomorrow flitebrief takes tomorrow omni", () => {
    const fb = mkFb("915", new Date(Date.UTC(2026, 7, 17, 16, 30)));
    const rows = [
      mkOmni("915", { y: 2026, m: 7, d: 16 }, "23:30", 8000.0),
      mkOmni("915", { y: 2026, m: 7, d: 17 }, "23:30", 15000.0),
    ];
    const got = omni.match([fb], rows);
    expect(got.get(915)!.omni.est_payload).toBe(15000.0);
  });

  it("after 17:00Z may use next local day (18:00Z = 01:00 ICT next day)", () => {
    const fb = mkFb("915", new Date(Date.UTC(2026, 7, 16, 18, 0)));
    const rows = [
      mkOmni("915", { y: 2026, m: 7, d: 16 }, "23:00", 8000.0),
      mkOmni("915", { y: 2026, m: 7, d: 17 }, "01:00", 15000.0),
    ];
    const got = omni.match([fb], rows);
    expect(got.get(915)!.omni.est_payload).toBe(15000.0);
  });

  it("VJ5029 TXN 17:45 LT is 09:45Z (UTC+8 from Airport Database), not the empty 17:00 record", () => {
    expect(omni.iataUtcOffsetH("TXN")).toBe(8);
    const fb = mkFb("5029", new Date(Date.UTC(2026, 10, 26, 9, 45)), "TXN", "SGN");
    const rows = [
      mkOmni("5029", { y: 2026, m: 10, d: 26 }, "17:00", 0, "TXN", "SGN"),
      mkOmni("5029", { y: 2026, m: 10, d: 26 }, "17:45", 20140.0, "TXN", "SGN"),
    ];
    expect(omni.match([fb], rows).get(5029)!.omni.est_payload).toBe(20140.0);
  });

  describe("VJ32 flies PRG-ALA then ALA-HAN under one number", () => {
    const prgAla = mkOmni("32", { y: 2026, m: 11, d: 8 }, "18:25", 21660.0, "PRG", "ALA");
    const alaHan = mkOmni("32", { y: 2026, m: 11, d: 9 }, "07:00", 24378.0, "ALA", "HAN");
    const fbPrg = mkFb("32", new Date(Date.UTC(2026, 11, 8, 17, 25)), "PRG", "ALA"); // 18:25 Prague, same evening
    const fbAla = new Flight({ id: 33, callsign: "VJC32", dep_iata: "ALA", dest_iata: "HAN", std: new Date(Date.UTC(2026, 11, 9, 2, 0)) });

    it("each sector takes its own payload, although PRG-ALA leaves after 17:00Z", () => {
      const got = omni.match([fbPrg, fbAla], [alaHan, prgAla]);
      expect(got.get(32)!.omni.est_payload).toBe(21660.0);
      expect(got.get(33)!.omni.est_payload).toBe(24378.0);
    });
    it("a missing sector stays empty instead of borrowing the other sector", () => {
      expect(omni.match([fbPrg], [alaHan]).has(32)).toBe(false);
      expect(omni.match([fbAla], [prgAla]).has(33)).toBe(false);
    });
    it("the departure day is the departure airport's local day, not Vietnam's", () => {
      const nextEvening = mkOmni("32", { y: 2026, m: 11, d: 9 }, "18:25", 19000.0, "PRG", "ALA");
      expect(omni.match([fbPrg], [nextEvening]).has(32)).toBe(false);
      expect(omni.match([fbPrg], [nextEvening, prgAla]).get(32)!.omni.est_payload).toBe(21660.0);
    });
  });

  it("MNL 03:00 LT is 19:00Z so today board takes next local day", () => {
    expect(omni.omniStdUtc(mkOmni("859", { y: 2026, m: 7, d: 17 }, "03:00", 0, "MNL", "SGN"))).toEqual(
      new Date(Date.UTC(2026, 7, 16, 19, 0)),
    );
    const fb = mkFb("859", new Date(Date.UTC(2026, 7, 16, 19, 0)), "MNL", "SGN");
    const rows = [
      mkOmni("859", { y: 2026, m: 7, d: 16 }, "03:00", 9840.0, "MNL", "SGN"),
      mkOmni("859", { y: 2026, m: 7, d: 17 }, "03:00", 11315.0, "MNL", "SGN"),
    ];
    const got = omni.match([fb], rows);
    expect(got.get(859)!.omni.est_payload).toBe(11315.0);
  });
});
