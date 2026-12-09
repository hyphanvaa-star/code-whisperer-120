/**
 * Flight Planning sector identity.
 *
 * A Crewlist row number is only an address inside one uploaded file: AIMS
 * inserts and removes crew lines, so the same number points at another flight
 * in the next file. A sector is therefore identified by flight number + date +
 * route; the row number is refreshed from the live catalogue and never trusted
 * on its own.
 */
type Row = Record<string, unknown>;

/** Flight number + date + route, independent of the Crewlist file. */
export function khbSectorKey(f: Row | null | undefined): string {
  if (!f) return '';
  let s = String(f['flt'] == null ? '' : f['flt']).trim().toUpperCase().replace(/\s/g, '');
  if (s.indexOf('VJC') === 0) s = s.slice(3);
  else if (s.indexOf('VJ') === 0) s = s.slice(2);
  const d = s.replace(/\D/g, '');
  const n = (v: unknown) => String(v == null ? '' : v).trim().toUpperCase();
  return [d ? String(parseInt(d, 10)) : s, n(f['date']), n(f['dep']), n(f['arr'])].join('|');
}

/**
 * Re-address saved rows against the live catalogue in one pass, so two rows can
 * never trade or overwrite each other's edits while row numbers shift. A row no
 * longer in the catalogue keeps its own data under a private negative id, which
 * can never address another flight.
 */
export function remapKhbSectors(
  rows: (Row | null)[], edit: Record<string, Row>, catalog: Row[], keyOf: (f: Row | null | undefined) => string,
): { rows: (Row | null)[]; edit: Record<string, Row> } {
  const n = (v: unknown) => String(v == null ? '' : v).trim().toUpperCase();
  const used = new Set<string>();
  const hits: (Row | null)[] = rows.map(() => null);
  // A row number that still names the same sector keeps it.
  rows.forEach((f, i) => {
    if (!f) return;
    const hit = catalog.find(c => String(c['id']) === String(f['id']) && keyOf(c) === keyOf(f) && !used.has(String(c['id'])));
    if (hit) { hits[i] = hit; used.add(String(hit['id'])); }
  });
  rows.forEach((f, i) => {
    if (!f || hits[i]) return;
    const candidates = catalog.filter(c => !used.has(String(c['id'])) && keyOf(c) === keyOf(f));
    const exact = candidates.filter(c => n(c['etd']) === n(f['etd']));
    const hit = exact.length === 1 ? exact[0] : candidates.length === 1 ? candidates[0] : null;
    if (hit) { hits[i] = hit; used.add(String(hit['id'])); }
  });
  const outRows: (Row | null)[] = [];
  const outEdit: Record<string, Row> = {};
  rows.forEach((f, i) => {
    if (!f) { outRows[i] = null; return; }
    const hit = hits[i];
    const id = hit ? hit['id'] : -(i + 1);
    // Source fields stay as saved: the Crewlist diff still has to compare them with the new file.
    outRows[i] = Object.assign({}, f, { id });
    const st = edit[String(f['id'])];
    // Edits follow the row only when they were made for this sector.
    if (st && (!st['sk'] || st['sk'] === keyOf(f))) { st['sk'] = keyOf(f); outEdit[String(id)] = st; }
  });
  return { rows: outRows, edit: outEdit };
}

/** Applied after the Crewlist, persistence and repeated-number patches. */
export function patchKhbSectorIdentityPage(html: string): string {
  return html
    .replace('function ftSt(f){\n  const id = String(f.id);\n  if(!ftEdit[id]) ftEdit[id] = {', `const ftSectorKey = ${khbSectorKey.toString()};
const ftRemapSectors = ${remapKhbSectors.toString()};
function ftSectorRemap(){
  if(!ftCatalog.length || !ftRows.some(Boolean)) return;
  const res = ftRemapSectors(ftRows, ftEdit, ftCatalog, ftSectorKey);
  ftRows = res.rows;
  for(const key of Object.keys(ftEdit)) delete ftEdit[key];
  Object.assign(ftEdit, res.edit);
}
function ftSt(f){
  const id = String(f.id);
  const sk = ftSectorKey(f);
  // Edits kept under this row number for another sector never leak into this one.
  if(ftEdit[id] && ftEdit[id].sk && ftEdit[id].sk !== sk) delete ftEdit[id];
  if(!ftEdit[id]) ftEdit[id] = {
    sk: sk,`)
    .replace('  const st = ftEdit[id];\n  if(st.date == null) ftFillIdent(st, f);', '  const st = ftEdit[id];\n  if(!st.sk) st.sk = sk;\n  if(st.date == null) ftFillIdent(st, f);')
    // Repeated numbers are read from the live Crewlist, never from row numbers saved with the row.
    .replace('    const ids = st.mateIds || [];\n    const mates = ids.map(id => ftCatalog.find(row => String(row.id) === String(id))).filter(Boolean);',
      '    const mates = ftFindAll(flight.flt);')
    .replace('    const same = !!(old && String(old.id) === String(hit.flight.id));',
      '    const same = !!(old && String(old.id) === String(hit.flight.id) && ftSectorKey(old) === ftSectorKey(hit.flight));')
    .replace('matches.find(row => current && String(row.id) === String(current.id) && !used.has(String(row.id)))',
      'matches.find(row => current && String(row.id) === String(current.id) && ftSectorKey(row) === ftSectorKey(current) && !used.has(String(row.id)))')
    .replace('    const nf = exact.find(c => norm(c.etd) === norm(f.etd)) || (exact.length === 1 ? exact[0] : null);',
      `    let nf = exact.find(c => norm(c.etd) === norm(f.etd)) || (exact.length === 1 ? exact[0] : null);
    // Never move this row onto a row number another row still holds.
    if(nf && String(nf.id) !== String(f.id) && ftRows.some((r, j) => j !== i && r && String(r.id) === String(nf.id))) nf = null;`)
    .replace('    if(ftKeep){ const snap = ftKeep; ftKeep = null; ftRemap(snap); }', '    if(ftKeep){ const snap = ftKeep; ftKeep = null; ftRemap(snap); }\n    ftSectorRemap();')
    .replace('  Object.assign(ftEdit, state.edit); Object.assign(ftBlank, state.blank);', '  Object.assign(ftEdit, state.edit); Object.assign(ftBlank, state.blank);\n  ftSectorRemap();');
}

export const KHB_SECTOR_IDENTITY_MARKERS = [
  'const ftSectorKey = ', 'if(!st.sk) st.sk = sk;', 'const mates = ftFindAll(flight.flt);',
  'ftSectorKey(old) === ftSectorKey(hit.flight)', 'ftSectorKey(row) === ftSectorKey(current)',
  'Never move this row onto a row number another row still holds.', 'ftRemap(snap); }\n    ftSectorRemap();',
  'Object.assign(ftBlank, state.blank);\n  ftSectorRemap();',
];
