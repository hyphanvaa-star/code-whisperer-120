/** Planning date typed by the dispatcher (e.g. a delay past local midnight) used only to
 *  place ETD/ETA on the calendar for weather checks; Crewlist identity stays untouched. */
type Raw = Record<string, any>;

function parse(s: unknown): number | null {
  const m = /^(\d{1,2})\/(\d{1,2})\/(\d{2,4})$/.exec(String(s ?? "").trim());
  if (!m) return null;
  let y = parseInt(m[3]!, 10);
  if (y < 100) y += 2000;
  const mo = parseInt(m[2]!, 10), d = parseInt(m[1]!, 10);
  const t = Date.UTC(y, mo - 1, d);
  const dt = new Date(t);
  if (dt.getUTCMonth() !== mo - 1 || dt.getUTCDate() !== d) return null;
  return t;
}

/** Accept only a valid date at most one day away from the Crewlist date. */
export function withPlanDate(flight: Raw, planDate: unknown): Raw {
  const own = parse(flight["date"]);
  const want = parse(planDate);
  if (own === null || want === null || own === want) return flight;
  if (Math.abs(want - own) > 86400000) return flight;
  return { ...flight, date: String(planDate).trim() };
}
