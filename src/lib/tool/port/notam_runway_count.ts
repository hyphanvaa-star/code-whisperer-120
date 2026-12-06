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

export function patchNotamRunwayCountPage(html: string): string {
  const inventory: Record<string, string[]> = {};
  for (const [icao, rows] of Object.entries(runwayRows)) {
    const pairs = runwayInventory(rows);
    if (pairs.length) inventory[icao] = pairs;
  }
  return html.replace('function nmPaintVerdictRow(row, items, secKey, flightId){',
    'const nmRunwayInventory = ' + JSON.stringify(inventory) + ';\nfunction nmPaintVerdictRow(row, items, secKey, flightId){')
    .replace('  nmPaintVerdictValue(li, row, items, secKey, flightId || "");', `  nmPaintVerdictValue(li, row, items, secKey, flightId || "");
  if(secKey === "rwy"){
    const code = String(row.icao || row.label || "").trim().toUpperCase();
    const pairs = nmRunwayInventory[code];
    const total = document.createElement("small");
    total.textContent = pairs ? " · Sân có " + pairs.length + " RWY" : " · Chưa có tổng số RWY";
    total.title = pairs ? "Danh mục đường băng tham khảo: " + pairs.join(", ") + ". Không xác nhận các RWY còn lại đang khai thác." : "Chưa có dữ liệu đường băng của sân trong danh mục tham khảo.";
    li.appendChild(total);
  }`);
}