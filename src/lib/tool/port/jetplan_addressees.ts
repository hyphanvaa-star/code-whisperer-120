// JetPlan "View ICAO" (query=776) page fields, read from its form inputs.
// Browser-safe. Used to prefill the EXPORT TPL ATC addressees from the
// flight's own CFP; nothing outside the named inputs is ever scanned, so
// route text or Field 18 can never become an address.

const decode = (s: string) => s.replace(/&nbsp;/gi, " ").replace(/&amp;/gi, "&").replace(/&quot;/gi, '"').replace(/&#39;/g, "'");

/** Value of the named form input ("" when the input or its value is absent). */
export function icaoField(html: string, name: string): string {
  const want = name.toLowerCase();
  for (const m of String(html || "").matchAll(/<input\b[^>]*>/gi)) {
    const tag = m[0];
    const n = /\bname\s*=\s*["']?([\w-]+)/i.exec(tag)?.[1];
    if (!n || n.toLowerCase() !== want) continue;
    const v = /\bvalue\s*=\s*"([^"]*)"/i.exec(tag)?.[1] ?? /\bvalue\s*=\s*'([^']*)'/i.exec(tag)?.[1] ?? "";
    return decode(v).trim();
  }
  return "";
}

const ADDR_FIELDS = ["depAddr1", "depAddr2", "depAddr3"];

/** AFTN addressees of the ADDRESSEE(S) lines: exactly 8 letters, page order, no duplicates. */
export function parseAddressees(html: string): string[] {
  const out: string[] = [];
  for (const f of ADDR_FIELDS) {
    for (const tok of icaoField(html, f).toUpperCase().split(/[^A-Z0-9]+/)) {
      if (/^[A-Z]{8}$/.test(tok) && !out.includes(tok)) out.push(tok);
    }
  }
  return out;
}

/** The page's departure/destination equal the wanted ICAO pair; unknown on either side is a mismatch. */
export function icaoRouteMatches(html: string, dep: string, arr: string): boolean {
  const d = String(dep || "").toUpperCase(), a = String(arr || "").toUpperCase();
  if (d.length !== 4 || a.length !== 4) return false;
  return icaoField(html, "pod").toUpperCase() === d && icaoField(html, "poa").toUpperCase() === a;
}

/** Field 18 DOF/ of the page as YYMMDD ("" when absent). */
export function icaoDof(html: string): string {
  for (let i = 1; i <= 5; i++) {
    const m = /\bDOF\/(\d{6})\b/.exec(icaoField(html, "otherInfo" + i).toUpperCase());
    if (m) return m[1]!;
  }
  return "";
}

/** YYMMDD of a UTC instant ("" for 0). */
export function utcDof(t: number): string {
  if (!t) return "";
  const d = new Date(t), p = (n: number) => String(n).padStart(2, "0");
  return p(d.getUTCFullYear() % 100) + p(d.getUTCMonth() + 1) + p(d.getUTCDate());
}
