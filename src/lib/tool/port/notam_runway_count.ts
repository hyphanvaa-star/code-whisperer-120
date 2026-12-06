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

export function patchNotamRunwayCountPage(html: string): string {
  const inventory: Record<string, string[]> = {};
  for (const [icao, rows] of Object.entries(runwayRows)) {
    const pairs = runwayInventory(rows);
    if (pairs.length) inventory[icao] = pairs;
  }
  return html.replace('</style>', '.nm-rwy-closed{color:var(--red);font-weight:800;}\n</style>')
    .replace('function nmPaintVerdictRow(row, items, secKey, flightId){',
    'const nmRunwayInventory = ' + JSON.stringify(inventory) + ';\n' + runwayLengthMeters.toString() + '\n' + runwayPairClosed.toString() + '\nconst nmRunwayBriefCache = {};\nfunction nmPaintVerdictRow(row, items, secKey, flightId){')
    .replace('  nmPaintVerdictValue(li, row, items, secKey, flightId || "");', `  nmPaintVerdictValue(li, row, items, secKey, flightId || "");
  if(secKey === "rwy"){
    const code = String(row.icao || row.label || "").trim().toUpperCase();
    const pairs = nmRunwayInventory[code];
    const total = document.createElement("small");
    total.textContent = pairs ? " · Sân có " + pairs.length + " RWY" : " · Chưa có tổng số RWY";
    total.title = pairs ? "Danh mục đường băng tham khảo: " + pairs.join(", ") + ". Không xác nhận các RWY còn lại đang khai thác." : "Chưa có dữ liệu đường băng của sân trong danh mục tham khảo.";
    li.appendChild(total);
    if(pairs){
      const details = document.createElement("small");
      li.appendChild(document.createElement("br"));
      li.appendChild(details);
      const paint = (rwys) => {
        details.replaceChildren();
        pairs.forEach((pair, index) => {
          if(index) details.appendChild(document.createElement("br"));
          const matches = rwys.filter(r => String(r.pair || "").toUpperCase().split("/").sort().join("/") === pair);
          const lengths = [...new Set(matches.map(r => runwayLengthMeters(r.size)).filter(v => v !== null))];
          const line = document.createElement("span");
          const closed = runwayPairClosed(pair, row.value);
          if(closed) line.className = "nm-rwy-closed";
          line.textContent = "RWY " + pair + " — " + (lengths.length === 1 ? lengths[0] + " m" : "Chưa có chiều dài") + (closed ? " · ĐÓNG" : "");
          details.appendChild(line);
        });
      };
      paint([]);
      if(!nmRunwayBriefCache[code]) nmRunwayBriefCache[code] = fetch("/api/airport-info/brief?code=" + encodeURIComponent(code))
        .then(r => { if(!r.ok) throw new Error("Airport Info unavailable"); return r.json(); })
        .then(d => d && d.found && d.brief && Array.isArray(d.brief.runways) ? d.brief.runways : [])
        .catch(() => { delete nmRunwayBriefCache[code]; return []; });
      nmRunwayBriefCache[code].then(rwys => { if(details.isConnected) paint(rwys); });
    }
  }`);
}