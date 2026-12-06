import { describe, expect, it } from "vitest";
import { parseTafBlock } from "../taf";
import { taf_enroute } from "../fpl_tool";

const now = new Date();
const dd = (d: Date) => String(d.getUTCDate()).padStart(2, "0");
const next = new Date(now.getTime() + 24 * 3600000);
// Valid from today 00Z to tomorrow 06Z; thunderstorm TEMPO today 10–12Z.
const raw = (icao: string, tempo: string) =>
  `TAF ${icao} ${dd(now)}0000Z ${dd(now)}00/${dd(next)}06 24008KT 9999 SCT020${tempo}=`;
const at = (h: number) => new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate(), h));

describe("enroute alternate TAF pack", () => {
  const tafs = {
    WBKK: parseTafBlock(raw("WBKK", ` TEMPO ${dd(now)}10/${dd(now)}12 0800 +TSRA BKN003CB`))!,
    RKSI: parseTafBlock(raw("RKSI", ""))!,
  };
  it("covers the whole ETD→ETA span and is labelled RALT", () => {
    const p = taf_enroute("BKI", at(8), at(13), tafs)!;
    expect(p.role).toBe("RALT");
    expect(p.icao).toBe("WBKK");
    expect(p.when).toBe("08:00–13:00Z");
    expect(p.status).toBe("bad");
    expect(p.extra).toBe(0);
  });
  it("stays ok when bad weather is outside the flight span", () => {
    expect(taf_enroute("BKI", at(13), at(16), tafs)!.status).toBe("ok");
    expect(taf_enroute("RKSI", at(8), at(13), tafs)!.status).toBe("ok");
  });
  it("reports a missing TAF and refuses unknown times or codes", () => {
    expect(taf_enroute("WAAA", at(8), at(13), tafs)!.status).toBe("missing");
    expect(taf_enroute("BKI", null, at(13), tafs)).toBeNull();
    expect(taf_enroute("A", at(8), at(13), tafs)).toBeNull();
  });
});
