/** FliteBrief-side fields of one board row. OOOI/CTOT (own 30 s poll), weather, limits and
 *  ofp_ack (changed in the browser) are left out so they never force a board reload. */
export function flightBoardSig(f: Record<string, unknown> | null | undefined): string {
  const x = f || {};
  return JSON.stringify(["callsign", "route", "std", "sta", "reg", "ac_type", "plan_no", "plan_released_on", "gantt_tow", "gantt_lwt",
    "dispatcher", "crew_count", "attachment_count", "pdf_count", "reg_atch", "reg_atch_file", "status", "ofp_status", "has_ofp",
    "verified_on", "extra_fuel", "has_pib", "has_wx"].map(k => x[k] ?? null));
}

/** Flights already on the board whose FliteBrief data differs in the fresh read. `seen` remembers the
 *  state a reload was already asked for, so one upstream change reloads the board once, never in a loop. */
export function flightBoardChanged(board: Record<string, unknown>[], fresh: Record<string, unknown>[], seen: Map<string, string>): Record<string, unknown>[] {
  const old = new Map(board.map(f => [String(f["id"]), flightBoardSig(f)]));
  return fresh.filter(f => {
    const id = String(f["id"]), sig = flightBoardSig(f);
    if (!old.has(id) || old.get(id) === sig || seen.get(id) === sig) return false;
    seen.set(id, sig);
    return true;
  });
}

/** Applied only by the HTML shim; preserve the original operational page. */
export function patchFlightRefreshPage(html: string): string {
  // Limit option retention to flight/DSP catalogues; unrelated editors keep their rules.
  for (const name of ["nmRefreshDspList", "nmRefreshFltList", "acRefreshDspList", "tlRefreshDspList", "tlRefreshDspPibList", "tlRefreshDspBriefList"]) {
    const block = new RegExp(`function ${name}\\(\\)\\{[\\s\\S]*?(?=\\n(?:async )?function |\\n/\\*)`);
    html = html.replace(block, source => source
      .replace('  const keep = sel.value;', '  const keep = sel.value;\n  const previous = [...sel.options].find(o => o.value === keep);')
      .replace(/(  const sel = [^\n]+, keep = sel.value;)/, '$1\n  const previous = [...sel.options].find(o => o.value === keep);')
      .replace('  if(keep && [...sel.options].some(o => o.value === keep)) sel.value = keep;', '  keepFlightSelection(sel, keep, previous);')
      .replace('  sel.value = keep;', '  keepFlightSelection(sel, keep, previous);'));
  }
  return html
    .replace(/async function syncToolFlights\(refresh\)\{[\s\S]*?(?=\n\/\/ Đổi bộ lọc)/, `const flightBoardSig = ${flightBoardSig.toString()};
const flightBoardChanged = ${flightBoardChanged.toString()};
const nfSeenSig = new Map();
let toolFlightRevision = 0;
async function syncToolFlights(refresh){
  const revision = ++toolFlightRevision;
  try{
    const p = new URLSearchParams();
    p.set("days", "2");
    p.set("back", String(Math.max(OPS_BACK_H, BOARD_BACK_H)));
    p.set("ahead", String(Math.max(OPS_AHEAD_H, BOARD_AHEAD_H, NM_FLT_AHEAD_H)));
    // Isolate caches can disagree: every catalogue read must be authoritative.
    p.set("refresh", "1");
    const r = await fetch("/api/flights?" + p.toString(), {cache:"no-store"});
    if(!r.ok) return;
    const d = await r.json();
    if(revision !== toolFlightRevision || !d || d.error || !Array.isArray(d.flights)) return;
    allFlights = d.flights;
  }catch(err){
    // Never replace the all-DSP catalogue with the filtered board on failure.
    console.warn("Không làm mới được danh sách chuyến; giữ lần tải thành công.");
  }
}
function keepFlightSelection(sel, value, previous){
  if(!value) return;
  if(![...sel.options].some(o => o.value === value) && previous){
    const held = previous.cloneNode(true);
    held.disabled = true;
    sel.appendChild(held);
  }
  sel.value = value;
}
`)
    // An empty board is exactly when the watch must keep polling: newly released flights
    // otherwise remain invisible until the dispatcher manually refreshes the page.
    .replace('  if(nfBusy || !flights.length || Date.now() - nfLastAt < gap) return;', '  if(nfBusy || Date.now() - nfLastAt < gap) return;')
    // A recomputed OFP / new aircraft / new time keeps the sector id: reload the board for those too.
    .replace('    const gone = d.flights.length !== flights.length || added.length;', '    const gone = d.flights.length !== flights.length || added.length || flightBoardChanged(flights, d.flights, nfSeenSig).length;')
    // A detected change must not be re-read from a different worker's stale cache.
    .replace('    await loadFlights(false, true);', '    await loadFlights(true, true);\n    try{ await loadDispatchers(0, true); }catch(_){}')
    // Header DSP list follows the same background cycle as the crew-file list: quiet reads never
    // retry, never report, skip an open/unchanged list and keep the chosen DSP (disabled if absent).
    .replace('async function loadDispatchers(lanThu){', 'async function loadDispatchers(lanThu, quiet){')
    .replace('    const sel = $("#fDispatcher"), keep = sel.value;\n    sel.innerHTML =', `    const sel = $("#fDispatcher"), keep = sel.value;
    const previous = [...sel.options].find(o => o.value === keep);
    const sig = JSON.stringify(d.dispatchers.map(e => [e.name, e.flights]));
    if(quiet && (document.activeElement === sel || sel.dataset.sig === sig)) return;
    sel.dataset.sig = sig;
    sel.innerHTML =`)
    .replace('    sel.value = keep;\n    markDspSelect();', '    keepFlightSelection(sel, keep, previous);\n    markDspSelect();')
    .replace('  }catch(err){\n    const n = (lanThu || 0) + 1;', '  }catch(err){\n    if(quiet) return;\n    const n = (lanThu || 0) + 1;')
    .replace('  try{ tlRefreshStdAll(); }catch(_){}\n  try{ tlRefreshDspList(); }catch(_){}', '  try{ await loadDispatchers(0, true); }catch(_){}\n  try{ tlRefreshStdAll(); }catch(_){}\n  try{ tlRefreshDspList(); }catch(_){}')
    .replace('    nmDrawTrack(d);\n    setMode("notam");', '    nmDrawTrack(d);\n    if(mode !== "notam") setMode("notam");')
    .replace(/(<span id="appVersion"[^>]*>)V 2\.60(<\/span>)/, '$1V 2.61$2');
}