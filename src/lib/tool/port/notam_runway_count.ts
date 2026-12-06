import runwayRows from '../data/rwy_thr.json';

/** Count physical runways, not reciprocal ends; missing data is not zero. */
export function runwayInventory(rows: readonly unknown[]): string[] {
  const pairs = new Set<string>();
  for (const row of rows) {
    if (!Array.isArray(row)) continue;
    const ends = [row[0], row[3]].map(value => String(value || '').toUpperCase());
    if (!ends.every(end => /^(?:0[1-9]|[12]\d|3[0-6])[LCR]?$/.test(end))) continue;
    pairs.add(ends.sort().join('/'));
  }
  return [...pairs].sort();
}

/** Read only an explicit unit; never estimate declared length from threshold coordinates. */
export function runwayLengthMeters(size: string): number | null {
  const text = String(size || '').trim();
  const match = /^(\d[\d,]*(?:\.\d+)?)\s*(m|metres?|meters?|ft|feet)?(?:\s*[×x]\s*\d[\d,.]*\s*(m|metres?|meters?|ft|feet))?$/i.exec(text);
  if (!match) return null;
  const unit = (match[2] || match[3] || '').toLowerCase();
  const value = Number((match[1] || '').replace(/,/g, ''));
  if (!unit || !Number.isFinite(value) || value <= 0) return null;
  return Math.round(/^(ft|feet)$/.test(unit) ? value * 0.3048 : value);
}

/** Only the closure labels before the procedure note identify closed ends. */
export function runwayPairClosed(pair: string, closureValue: string): boolean {
  const labels = (String(closureValue || '').split('·')[0] || '').replace(/\b[A-Z]{1,2}\d{3,5}\/\d{2}\b/gi, '');
  const closed = new Set(labels.toUpperCase().match(/\b(?:0[1-9]|[12]\d|3[0-6])[LCR]?\b/g) || []);
  return pair.toUpperCase().split('/').some(end => closed.has(end));
}

export interface RunwayPart { ident: string; ends: string[] }
export interface RunwayMerge { parts: RunwayPart[]; notes: string[] }
export interface RunwayRowIn { label?: string; value?: string; ident?: string; icao?: string }

/**
 * One row per airport: every runway NOTAM of that airport is folded into a single row that keeps,
 * per NOTAM, the runway ends it closes. Rows that are not addressed by an ICAO stay untouched.
 * Self-contained: inlined into the page.
 */
export function mergeRunwayRows<T extends RunwayRowIn>(rows: readonly T[]): (T & { rwy?: RunwayMerge })[] {
  const idRe = /\b[A-Z]{1,2}\d{3,5}\/\d{2}\b/g;
  const out: (T & { rwy?: RunwayMerge })[] = [];
  const held = new Map<string, T & { rwy: RunwayMerge }>();
  for (const row of rows || []) {
    const icao = String((row && row.icao) || '').trim().toUpperCase();
    if (!row || !/^[A-Z]{4}$/.test(icao) || String(row.label || '').trim().toUpperCase() !== icao) { if (row) out.push(row); continue; }
    let merged = held.get(icao);
    if (!merged) {
      merged = { ...row, label: icao, icao, rwy: { parts: [], notes: [] } };
      held.set(icao, merged);
      out.push(merged);
    }
    const parts = merged.rwy.parts;
    const partOf = (ident: string) => {
      let part = parts.find(x => x.ident === ident);
      if (!part) { part = { ident, ends: [] }; parts.push(part); }
      return part;
    };
    const rowIds = [...new Set(String(row.ident || '').toUpperCase().match(idRe) || [])];
    const segments = String(row.value || '').split('·').map(x => x.trim()).filter(Boolean);
    const named = new Set(segments.flatMap(seg => seg.toUpperCase().match(idRe) || []));
    const unnamed = rowIds.filter(id => !named.has(id));
    for (const id of [...rowIds, ...named]) partOf(id);
    for (const seg of segments) {
      const segIds = seg.toUpperCase().match(idRe) || [];
      const rest = seg.toUpperCase().replace(idRe, ' ').replace(/\b(?:RWY|RUNWAY)S?\b/g, ' ');
      // Only a bare designator list names closed ends; SID/STAR notes and callsigns stay notes.
      if (!/^[\s0-9LCR/,?&-]*$/.test(rest)) {
        if (!merged.rwy.notes.includes(seg)) merged.rwy.notes.push(seg);
        continue;
      }
      const ends = rest.match(/\b(?:0[1-9]|[12]\d|3[0-6])[LCR]?\b/g) || [];
      const owners = segIds.length ? segIds : unnamed.length ? unnamed : rowIds.length ? rowIds : [''];
      for (const id of owners) {
        const part = partOf(id);
        for (const end of ends) if (!part.ends.includes(end)) part.ends.push(end);
      }
    }
  }
  for (const merged of held.values()) {
    const ends = [...new Set(merged.rwy.parts.flatMap(x => x.ends))];
    const ids = merged.rwy.parts.map(x => x.ident).filter(Boolean);
    merged.ident = ids.join(' ');
    merged.value = [ends.join(', ') || '?', ...ids].join(' ') + merged.rwy.notes.map(n => ' · ' + n).join('');
  }
  return out;
}

const CARD_CSS = `
.nm-verdict .nm-vd-sec > ul > li.nm-rwy-card:not(.nm-vd-g),.nm-verdict .nm-vd-g > ul > li.nm-rwy-card:not(.nm-vd-g){padding:10px 12px;margin:0 0 8px;border:1px solid #e2e8f0;border-radius:12px;background:#fff}
.nm-verdict .nm-vd-sec > ul > li.nm-rwy-card:not(.nm-vd-g)::before,.nm-verdict .nm-vd-g > ul > li.nm-rwy-card:not(.nm-vd-g)::before{content:none}
.nm-rwy-head{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
.nm-rwy-apt{font:800 15px/1.2 ui-monospace,Menlo,Consolas,monospace;letter-spacing:.04em;color:#0f172a}
.nm-rwy-badge{font-size:12px;font-weight:800;padding:2px 9px;border-radius:999px;background:#dc2626;color:#fff}
.nm-rwy-badge.unknown{background:#f59e0b}
.nm-rwy-meta{font-size:12px;font-weight:650;color:#64748b}
.nm-rwy-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(132px,1fr));gap:6px;margin-top:8px}
.nm-rwy-chip{display:flex;flex-direction:column;gap:2px;padding:6px 9px;border:1px solid #e2e8f0;border-left-width:4px;border-radius:9px;background:#f8fafc;color:#334155;min-width:0}
.nm-rwy-chip b{font:800 13.5px/1.2 ui-monospace,Menlo,Consolas,monospace}
.nm-rwy-chip small{font-size:11.5px;color:#64748b}
.nm-rwy-chip.closed{background:#fef2f2;border-color:#fca5a5;border-left-color:#dc2626;color:#b91c1c}
.nm-rwy-chip.closed small{color:#b91c1c}
.nm-rwy-top{display:flex;align-items:center;justify-content:space-between;gap:6px}
.nm-rwy-tag{font-size:10.5px;font-weight:800;letter-spacing:.05em;padding:1px 6px;border-radius:5px;background:#dc2626;color:#fff}
.nm-rwy-ids{display:flex;flex-wrap:wrap;gap:4px}
.nm-rwy-note{margin-top:8px;padding:6px 9px;border-radius:8px;background:#fff7ed;border:1px solid #fed7aa;color:#9a3412;font-size:12.5px;font-weight:650}
`;

const CARD_JS = `
function nmPaintRunwayCard(row, items, flightId){
  const li = document.createElement("li");
  li.className = "nm-rwy-card";
  const code = String(row.icao || "").toUpperCase();
  const parts = row.rwy.parts || [];
  const pairs = nmRunwayInventory[code] || null;
  const endsOf = pair => String(pair).toUpperCase().split("/");
  const closedEnds = [...new Set(parts.flatMap(p => p.ends))];
  // Ends the reference inventory does not know still count as closed, shown as written in the NOTAM.
  const known = new Set((pairs || []).flatMap(endsOf));
  // Both ends of one unknown runway (09 and 27, 07L and 25R) are one physical runway.
  const recip = end => { const n = (Number(end.slice(0, 2)) + 17) % 36 + 1; return (n < 10 ? "0" : "") + n + ({L: "R", R: "L", C: "C"}[end.slice(2)] || ""); };
  const loose0 = closedEnds.filter(end => !known.has(end));
  const extra = loose0.filter(end => !(loose0.includes(recip(end)) && recip(end) < end)).map(end => loose0.includes(recip(end)) ? end + "/" + recip(end) : end);
  const idsFor = ends => parts.filter(p => p.ident && p.ends.some(end => ends.includes(end))).map(p => p.ident);
  const chips = (pairs || []).map(pair => ({label: pair, ends: endsOf(pair), closed: endsOf(pair).some(end => closedEnds.includes(end))}))
    .concat(extra.map(label => ({label, ends: endsOf(label), closed: true})));
  const closedCount = chips.filter(c => c.closed).length;
  const head = document.createElement("div");
  head.className = "nm-rwy-head";
  const apt = document.createElement("span");
  apt.className = "nm-rwy-apt";
  apt.textContent = code;
  head.appendChild(apt);
  const badge = document.createElement("span");
  badge.className = "nm-rwy-badge" + (closedCount ? "" : " unknown");
  badge.textContent = !closedCount ? "Chưa đọc được số RWY đóng" : pairs ? "Đóng " + closedCount + "/" + (pairs.length + extra.length) + " RWY" : "Đóng " + closedCount + " RWY";
  head.appendChild(badge);
  const meta = document.createElement("span");
  meta.className = "nm-rwy-meta";
  const idCount = parts.filter(p => p.ident).length;
  meta.textContent = (idCount ? idCount + " NOTAM" : "") + (pairs ? "" : (idCount ? " · " : "") + "Chưa có tổng số RWY của sân");
  meta.title = pairs ? "Danh mục đường băng tham khảo: " + pairs.join(", ") + ". Không xác nhận các RWY còn lại đang khai thác." : "Chưa có dữ liệu đường băng của sân trong danh mục tham khảo.";
  head.appendChild(meta);
  const loose = parts.filter(p => p.ident && !p.ends.length);
  if(loose.length){
    const ids = document.createElement("span");
    ids.className = "nm-rwy-ids";
    loose.forEach(p => ids.appendChild(nmIdentBtn(p.ident, row, items, true, false, flightId)));
    head.appendChild(ids);
  }
  li.appendChild(head);
  const grid = document.createElement("div");
  grid.className = "nm-rwy-grid";
  li.appendChild(grid);
  const paint = rwys => {
    grid.replaceChildren();
    chips.forEach(c => {
      const chip = document.createElement("div");
      chip.className = "nm-rwy-chip" + (c.closed ? " closed" : "");
      const top = document.createElement("div");
      top.className = "nm-rwy-top";
      const name = document.createElement("b");
      name.textContent = "RWY " + c.label;
      top.appendChild(name);
      if(c.closed){
        const tag = document.createElement("span");
        tag.className = "nm-rwy-tag";
        tag.textContent = "ĐÓNG";
        top.appendChild(tag);
      }
      chip.appendChild(top);
      const matches = rwys.filter(r => String(r.pair || "").toUpperCase().split("/").sort().join("/") === c.label);
      const lengths = [...new Set(matches.map(r => nmRunwayLengthMeters(r.size)).filter(v => v !== null))];
      const len = document.createElement("small");
      len.textContent = lengths.length === 1 ? lengths[0] + " m" : "Chưa có chiều dài";
      chip.appendChild(len);
      if(c.closed){
        const ids = document.createElement("div");
        ids.className = "nm-rwy-ids";
        idsFor(c.ends).forEach(id => ids.appendChild(nmIdentBtn(id, row, items, true, false, flightId)));
        if(ids.childNodes.length) chip.appendChild(ids);
      }
      grid.appendChild(chip);
    });
  };
  paint([]);
  (row.rwy.notes || []).forEach(text => {
    const note = document.createElement("div");
    note.className = "nm-rwy-note";
    note.textContent = text;
    li.appendChild(note);
  });
  if(pairs){
    if(!nmRunwayBriefCache[code]) nmRunwayBriefCache[code] = fetch("/api/airport-info/brief?code=" + encodeURIComponent(code))
      .then(r => { if(!r.ok) throw new Error("Airport Info unavailable"); return r.json(); })
      .then(d => d && d.found && d.brief && Array.isArray(d.brief.runways) ? d.brief.runways : [])
      .catch(() => { delete nmRunwayBriefCache[code]; return []; });
    nmRunwayBriefCache[code].then(rwys => { if(grid.isConnected) paint(rwys); });
  }
  return li;
}
`;

export function patchNotamRunwayCountPage(html: string): string {
  const inventory: Record<string, string[]> = {};
  for (const [icao, rows] of Object.entries(runwayRows)) {
    const pairs = runwayInventory(rows);
    if (pairs.length) inventory[icao] = pairs;
  }
  return html.replace('</style>', CARD_CSS + '</style>')
    .replace('function nmPaintVerdictRow(row, items, secKey, flightId){',
      'const nmRunwayInventory = ' + JSON.stringify(inventory) + ';\nconst nmRunwayLengthMeters = ' + runwayLengthMeters.toString()
      + ';\nconst nmMergeRunwayRows = ' + mergeRunwayRows.toString() + ';\nconst nmRunwayBriefCache = {};' + CARD_JS
      + 'function nmPaintVerdictRow(row, items, secKey, flightId){\n  if(secKey === "rwy" && row && row.rwy) return nmPaintRunwayCard(row, items, flightId || "");')
    .replace('      const grows = uniqRows(g.rows);', '      const grows = sec.key === "rwy" ? nmMergeRunwayRows(uniqRows(g.rows)) : uniqRows(g.rows);')
    .replace('  const rows = uniqRows(sec.rows);', '  const rows = sec.key === "rwy" ? nmMergeRunwayRows(uniqRows(sec.rows)) : uniqRows(sec.rows);');
}
