// Loads the admin's airport time-zone corrections into `port/airport_tz` before a request converts times.
import type { Ctx } from "./types";
import { setAirportTzOverrides } from "./port/airport_tz";

export const AIRPORT_TZ_KEY = "airport.tz";
const TTL_MS = 20_000;
let readAt = 0;

export async function ensureAirportTz(supabase: Ctx["supabase"]): Promise<void> {
  if (Date.now() - readAt < TTL_MS) return;
  try {
    const { data, error } = await supabase.from("app_settings").select("value").eq("key", AIRPORT_TZ_KEY).maybeSingle();
    if (error) return; // keep the last good copy
    setAirportTzOverrides((data?.value as { rows?: unknown } | null)?.rows);
    readAt = Date.now();
  } catch { /* keep the last good copy */ }
}

export function airportTzSaved(rows: unknown): void {
  setAirportTzOverrides(rows);
  readAt = Date.now();
}
