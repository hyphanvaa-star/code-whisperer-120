// Airport UTC offsets: bundled world_tz plus the admin's team-wide corrections (app_settings `airport.tz`).
// The corrections are one team copy, identical for every user, so holding the last-read copy in the
// module is safe; `airport_tz.server.ts` refreshes it per request.
import WORLD_TZ from "../data/world_tz.json";
import { icaoFromIata } from "./airport_icao";

const BASE = WORLD_TZ as Record<string, string>;
let overrides: Record<string, string> = {};

/** "+7", "07:00", "UTC+5:30", "-0330" → "07:00" / "05:30" / "-03:30"; null when not a real UTC offset. */
export function normTzOffset(v: unknown): string | null {
  const m = /^(?:UTC|GMT)?\s*([+-]?)\s*(\d{1,2})(?::?(\d{2}))?$/i.exec(String(v ?? "").trim());
  if (!m) return null;
  const h = Number(m[2]), min = Number(m[3] ?? "0");
  if (![0, 15, 30, 45].includes(min)) return null;
  const total = (m[1] === "-" ? -1 : 1) * (h * 60 + min);
  if (total < -720 || total > 840) return null;
  const abs = Math.abs(total);
  return `${total < 0 ? "-" : ""}${String(Math.floor(abs / 60)).padStart(2, "0")}:${String(abs % 60).padStart(2, "0")}`;
}

/** Keep only 4-letter ICAO keys with a valid offset. */
export function cleanTzOverrides(rows: unknown): Record<string, string> {
  const out: Record<string, string> = {};
  if (!rows || typeof rows !== "object") return out;
  for (const [k, v] of Object.entries(rows as Record<string, unknown>)) {
    const icao = k.trim().toUpperCase(), off = normTzOffset(v);
    if (/^[A-Z]{4}$/.test(icao) && off) out[icao] = off;
  }
  return out;
}

export function setAirportTzOverrides(rows: unknown): void {
  overrides = cleanTzOverrides(rows);
}

/** Admin correction for an ICAO or IATA code, "" when the airport was not corrected. */
export function airportTzOverride(code: unknown): string {
  const key = String(code ?? "").trim().toUpperCase();
  return overrides[key] || overrides[icaoFromIata(key)] || "";
}

/** Bundled offset of an ICAO/IATA code, "" when unknown. */
export function airportTzDefault(code: unknown): string {
  const key = String(code ?? "").trim().toUpperCase();
  return BASE[key] || BASE[icaoFromIata(key)] || "";
}

/** Offset used for time conversion: admin correction first, then the bundled table. */
export function airportTz(code: unknown): string {
  return airportTzOverride(code) || airportTzDefault(code);
}

/** New overrides doc after setting (or, with an empty/default value, clearing) one airport. */
export function withTzOverride(rows: unknown, icao: string, offset: string | null): Record<string, string> {
  const next = cleanTzOverrides(rows);
  if (!offset || offset === BASE[icao]) delete next[icao];
  else next[icao] = offset;
  return next;
}
