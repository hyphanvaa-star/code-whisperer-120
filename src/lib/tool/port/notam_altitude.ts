// Self-contained functions: shared by assessment/tracking and the isolated tool document.
export function altitudeFt(raw: unknown, fallback: number | null = null): number | null {
  const text = String(raw ?? "").trim().toUpperCase();
  if (!text || /^(?:UNL|UNLIM|UNLIMITED|PERM)$/.test(text)) return fallback;
  if (/^(?:SFC|GND|GROUND|MSL)(?:\s+(?:AGL|AMSL))?$/.test(text)) return 0;
  const fl = /\bFL\s*(\d{1,3})\b/.exec(text);
  if (fl?.[1]) return Number(fl[1]) * 100;
  // Comma-separated thousands, decimals and explicit units; never infer metres as FL/FT.
  const unit = /(?:^|\s)(\d{1,3}(?:,\d{3})+(?:\.\d+)?|\d+(?:\.\d+)?)\s*(FT|FEET|FOOT|M|METERS?|METRES?)\b/.exec(text);
  if (unit?.[1] && unit[2]) {
    const value = Number(unit[1].replace(/,/g, ""));
    return /^M/.test(unit[2]) ? value * 3.28084 : value;
  }
  // Retain the legacy bare-number convention only for truly unitless fields.
  if (/^\d+$/.test(text)) { const value = Number(text); return value < 1000 ? value * 100 : value; }
  return fallback;
}

export function altitudeAgl(n: Record<string, unknown>): boolean {
  const raw = n.g_field || /\bG\)\s*([^\n]*)/i.exec(String(n.text ?? ""))?.[1] || "";
  return /\bAGL\b|ABOVE\s+(?:GROUND|SURFACE)/i.test(String(raw));
}

export function altitudeBand(n: Record<string, unknown>): [number, number] {
  const text = String(n.text ?? "");
  const f = n.f_field || /\bF\)\s*([^]*?)(?=\s*G\)|\n|$)/i.exec(text)?.[1];
  const g = n.g_field || /\bG\)\s*([^\n]*)/i.exec(text)?.[1];
  let lo = altitudeFt(f), hi = altitudeFt(g);
  if (lo === null && n.lower != null && n.lower !== "" && Number.isFinite(Number(n.lower))) lo = Number(n.lower) * 100;
  if (hi === null && n.upper != null && n.upper !== "" && Number.isFinite(Number(n.upper))) hi = Number(n.upper) * 100;
  return [lo ?? 0, hi ?? 99999];
}

export function patchNotamAltitudePage(html: string): string {
  return html.replace('function nmHeadAlt(n){', () => `const nmAltitudeFt = ${altitudeFt.toString()};\nfunction nmHeadAlt(n){`)
    .replace('  f = norm(f); g = norm(g);', `  const convert = s => {
    const ft = nmAltitudeFt(s);
    return /\\d\\s*(?:M|METERS?|METRES?)\\b/i.test(s) && ft !== null
      ? s.trim() + " (≈ " + Math.round(ft) + " ft)" : norm(s);
  };
  f = convert(f); g = convert(g);`);
}