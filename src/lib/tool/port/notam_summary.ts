import type { Verdict, VerdictRow } from './notam_verdict';

/** Reconcile the geometry-safe verdict with the current, per-place assessment. */
export function assessedVerdict(
  base: Verdict,
  places: Record<string, unknown>[],
  classify: (notice: Record<string, unknown>, place: Record<string, unknown>) => string[],
): Verdict {
  const grades = new Map<string, string>();
  const additions = new Map<string, VerdictRow[]>();
  const items: Record<string, unknown>[] = [];
  const keyOf = (icao: unknown, ident: unknown) => `${String(icao || '').toUpperCase()}\t${String(ident || '').toUpperCase()}`;
  const categories: Record<string, string> = { ad_closed: 'ad', alt_unavailable: 'alt', rwy_closed: 'rwy', gps: 'gps', rffs: 'rffs', note: 'note' };
  for (const place of places || []) {
    const notices = [...(Array.isArray(place.notams) ? place.notams : []), ...(Array.isArray(place.dropped) ? place.dropped : [])];
    for (const raw of notices) {
      if (!raw || typeof raw !== 'object') continue;
      const n = raw as Record<string, unknown>;
      const ident = String(n.ident || '');
      const icao = String(place.code || n.icao || '').toUpperCase();
      const level = String(n.level || '');
      if (!ident || !level) continue;
      grades.set(keyOf(icao, ident), level);
      if (!['CRITICAL', 'DELAY-ONLY'].includes(level)) continue;
      if (n.vip_hold === true) {
        const rows = additions.get('vip') || [];
        const when = ((Array.isArray(n.reasons) ? n.reasons : []).map(String).find(r => r.startsWith('VIP ')) || '').split(' tại ')[0] || 'VIP';
        rows.push({ label: icao + ' ' + when, value: ident, ident, icao, hit: true });
        additions.set('vip', rows);
      }
      const tags = classify(n, place);
      const text = [n.e_field, n.text].join(' ').toUpperCase();
      // Every designator written after RWY/RUNWAY, whatever stands between it and the closing word
      // ("RWY 10R/28L TEMPO CLSD", "SOUTH RWY (RWY 07R/25L) CLOSED"). Self-contained: inlined into the page.
      const runwayLabels: string[] = [];
      for (const chunk of text.matchAll(/\b(?:RWY|RUNWAY)S?\s*((?:(?!RWY|RUNWAY)[0-9LCR/, AND&-]){1,40})/g)) {
        const des = (chunk[1] || '').match(/\b\d{2}[LCR]?\b/g) || [];
        const label = des.join('/');
        if (label && !runwayLabels.includes(label)) runwayLabels.push(label);
      }
      const runwayValue = runwayLabels.join(', ') || '?';
      for (const tag of tags) {
        const section = categories[tag];
        if (!section || (['ad', 'rwy'].includes(section) && String(place.kind).toUpperCase() !== 'A')) continue;
        const rows = additions.get(section) || [];
        rows.push({ label: icao, value: section === 'rwy' ? runwayValue : ident, ident, icao, hit: true });
        additions.set(section, rows);
      }
      items.push({ ...n, icao, kind: place.kind, tags });
    }
  }
  const keep = (r: VerdictRow) => {
    const ids = String(r.ident || '').toUpperCase().match(/\b[A-Z]{1,2}\d{3,5}\/\d{2}\b/g) || [String(r.ident || '').toUpperCase()];
    return ids.some(id => grades.get(keyOf(r.icao || r.label, id)) !== 'NO IMPACT');
  };
  const baseSections = [...(base.sections || [])];
  if (additions.has('alt') && !baseSections.some(s => s.key === 'alt'))
    baseSections.push({ key: 'alt', title: 'Sân dự bị không khả dụng', hit: false, rows: [] });
  if (additions.has('vip') && !baseSections.some(s => s.key === 'vip')) {
    const at = baseSections.findIndex(s => s.key === 'rwy');
    baseSections.splice(at >= 0 ? at + 1 : 0, 0, { key: 'vip', title: 'VIP MOV · Extra fuel holding', hit: false, rows: [] });
  }
  const sections = baseSections.map(section => {
    let rows = (section.rows || []).filter(keep);
    // Replace each assessed airport/category row, not an entire airport or section.
    const extra = additions.get(section.key) || [];
    const replacements = new Set(extra.map(r => keyOf(r.icao, r.ident)));
    rows = rows.filter(r => !replacements.has(keyOf(r.icao, r.ident)));
    const seen = new Set<string>();
    rows = [...rows, ...extra].filter(r => {
      const k = keyOf(r.icao, r.ident) + '\t' + r.value;
      if (seen.has(k)) return false;
      seen.add(k); return true;
    });
    const groups = (section.groups || []).map(g => ({ ...g, rows: g.rows.filter(keep) })).filter(g => g.rows.length);
    const hit = rows.length > 0 || groups.some(g => g.rows.length > 0);
    return { ...section, rows, ...(section.groups ? { groups } : {}), hit,
      answer: section.key === 'ad' ? `${hit ? 'có' : 'không có'} đóng cửa sân bay`
        : section.key === 'rwy' ? `${hit ? 'có' : 'không có'} đóng cửa rwy`
        : section.key === 'vip' ? (hit ? 'chuyến đáp trong giờ VIP — cần extra fuel holding' : 'không có chuyến đáp trong giờ VIP')
        : section.key === 'ats' && hit && rows.every(r => r.soft) ? 'giới hạn FL'
        : `${hit ? 'có' : 'không'} ảnh hưởng` };
  });
  // Route FL-limit rows are informational: they never make the flight "risk" on their own.
  const hard = (s: (typeof sections)[number]) => s.key === 'ats' ? (s.rows || []).some(r => !r.soft) : s.hit;
  // A closed runway at one of the flight's airports is a critical finding like a closed aerodrome.
  const risk = sections.some(s => ['ad', 'rwy', 'alt', 'vip', 'area', 'ats', 'sidstar'].includes(s.key) && hard(s));
  return { ...base, sections, status: risk ? 'risk' : 'clear', items: [...(base.items || []), ...items] };
}