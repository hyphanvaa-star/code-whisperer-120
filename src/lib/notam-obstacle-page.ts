// Presentation-only patch: obstacle NOTAMs show where each listed point sits relative to the
// runway (server-computed `n.obst`) and draw the points one by one when the NOTAM is opened.
const CSS = `<style>
.nm-obst{margin:6px 0 2px;padding:7px 10px;border:1px solid #f1d38a;border-left:4px solid #d97706;border-radius:8px;background:#fffaf0;color:#3a2a05;font:600 12.5px/1.5 system-ui,sans-serif;white-space:normal}
.nm-obst b{display:block;margin-bottom:2px;color:#92400e}
.nm-obst div{padding-left:2px}
.nm-obst .bad{color:#b91c1c}
.nm-obst small{display:block;margin-top:3px;font-weight:500;color:#7c6a3c}
html.night .nm-obst{background:#2a2412;border-color:#6b5a1c;border-left-color:#f59e0b;color:#f3e7c4}
html.night .nm-obst b{color:#fbbf24}
html.night .nm-obst .bad{color:#fca5a5}
html.night .nm-obst small{color:#bfae7a}
</style>`;

export function patchNotamObstaclePage(html: string | null): string {
  if (html === null) return '';
  return html
    .replace('</head>', () => CSS + '</head>')
    .replace('function nmPaintFliteText(text, ident, n, place){', () => `function nmObstBox(n){
  const ob = n && n.obst;
  if(!ob || !(ob.lines || []).length) return null;
  const box = document.createElement("div");
  box.className = "nm-obst";
  const head = document.createElement("b");
  head.textContent = "📍 Vị trí chướng ngại vật so với đường băng" + (ob.icao ? " " + ob.icao : "")
    + (ob.height ? " · cao " + ob.height : "");
  box.appendChild(head);
  for(const line of ob.lines){
    const row = document.createElement("div");
    if(/nghi gõ nhầm/.test(line)) row.className = "bad";
    row.textContent = "• " + line;
    box.appendChild(row);
  }
  const note = document.createElement("small");
  note.textContent = "Số đo gần đúng (sai số có thể tới ~100 m) theo toạ độ đầu đường băng công khai — bấm NOTAM để xem từng điểm trên bản đồ.";
  box.appendChild(note);
  return box;
}
function nmObstHit(n, place){
  const ob = n && n.obst;
  const sites = ((ob && ob.sites) || []).filter(s => Number.isFinite(Number(s[1])) && Number.isFinite(Number(s[2])));
  if(!sites.length) return null;
  return {
    ident: n.ident || "",
    icao: (place && place.code) || n.icao || "",
    kind: (place && place.kind) || "",
    area: "", shape: "circles",
    ring: sites.map(s => [Number(s[1]), Number(s[2])]),
    obst_n: sites.map(s => sites.length > 1 ? String(s[0]) : ""),
    lat: Number(sites[0][1]), lon: Number(sites[0][2]),
    radius_nm: 0.03,
    reasons: ob.lines || [],
    summary: "Chướng ngại vật" + (ob.height ? " cao " + ob.height : ""),
    impact: "hot"
  };
}
function nmPaintFliteText(text, ident, n, place){
  const frag = nmPaintFliteTextBase(text, ident, n, place);
  const box = nmObstBox(n);
  if(box) frag.appendChild(box);
  return frag;
}
function nmPaintFliteTextBase(text, ident, n, place){`)
    .replace('        const hit = nmNotamToHit(n, p);\n        if(hit) return hit;', () => '        const obst = nmObstHit(n, p);\n        if(obst) return obst;\n        const hit = nmNotamToHit(n, p);\n        if(hit) return hit;')
    .replace('        layer.addTo(nmDrawGroup);\n        if(bounds) bounds.push(layer.getBounds());\n        if(hit.ident){', () => `        layer.addTo(nmDrawGroup);
        const obstNo = hit.obst_n && hit.obst_n[sites.indexOf(p)];
        if(obstNo){
          L.marker(p, {interactive: false, keyboard: false,
            icon: L.divIcon({className: "nm-area-lab", html: esc(obstNo), iconSize: [0, 0], iconAnchor: [-6, 8]})
          }).addTo(nmDrawGroup);
        }
        if(bounds) bounds.push(layer.getBounds());
        if(hit.ident){`);
}
