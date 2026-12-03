// Presentation-only patch: a Compare re-read for the filter already on screen
// keeps the table visible while the data loads, waits for the dispatcher to
// finish a note or an open Ack/action choice, then redraws with the first
// visible flight held at the same place. A different filter still shows the
// loading bar, so rows of another DSP are never left on screen.
const LOADING = `  tblLoading($("#cmpBody"), "Đang đối chiếu dữ liệu…");\n`;
const DRAW = `    lastCmp = d;
    paintCompare(d);
    renderCompareTable(d, {refreshWeights: !!(opts && opts.freshOfp)});
`;
const RUN = 'async function runCompare(opts){';

const HELPERS = `let cmpQuietSeq = 0;
const CMP_QUIET_WAIT_MS = 30000;
function cmpViewKeep(){
  const tb = document.getElementById("cmpBody");
  if(!tb || !tb.querySelector("td[data-cmp-callsign-sid]")) return null;
  if(typeof cmpQs === "undefined" || cmpQs !== qs()) return null;
  const wrap = tb.closest(".tbl-wrap");
  if(!wrap) return null;
  const keep = {wrap: wrap, top: wrap.scrollTop, left: wrap.scrollLeft, sid: "", off: 0};
  if(wrap.offsetParent === null) return keep;
  const head = document.getElementById("cmpHead");
  const edge = wrap.getBoundingClientRect().top + (head ? head.getBoundingClientRect().height : 0);
  for(const tr of tb.rows){
    if(tr.offsetParent === null) continue;
    const box = tr.getBoundingClientRect();
    if(box.bottom <= edge) continue;
    const cell = tr.querySelector("td[data-cmp-callsign-sid]");
    if(!cell) continue;
    keep.sid = String(cell.dataset.cmpCallsignSid);
    keep.off = box.top - edge;
    break;
  }
  return keep;
}
function cmpViewBusy(){
  const tb = document.getElementById("cmpBody");
  if(!tb || tb.offsetParent === null) return false;
  if(tb.querySelector(".cmp-two")) return true;
  const a = document.activeElement;
  return !!(a && tb.contains(a) && (a.tagName === "TEXTAREA" || a.tagName === "INPUT" || a.isContentEditable));
}
async function cmpViewIdle(keep){
  if(!keep) return;
  const until = Date.now() + CMP_QUIET_WAIT_MS;
  while(cmpViewBusy() && Date.now() < until) await new Promise(done => setTimeout(done, 400));
}
function cmpViewRestore(keep){
  if(!keep || !keep.wrap.isConnected || keep.wrap.offsetParent === null) return;
  const put = () => {
    let top = keep.top;
    if(keep.sid){
      const tb = document.getElementById("cmpBody");
      let row = null;
      for(const td of tb.querySelectorAll("td[data-cmp-callsign-sid]")){
        if(String(td.dataset.cmpCallsignSid) === keep.sid){ row = td.closest("tr"); break; }
      }
      if(row && row.offsetParent !== null){
        const head = document.getElementById("cmpHead");
        const edge = keep.wrap.getBoundingClientRect().top + (head ? head.getBoundingClientRect().height : 0);
        top = keep.wrap.scrollTop + (row.getBoundingClientRect().top - edge) - keep.off;
      }
    }
    keep.wrap.scrollTop = top;
    keep.wrap.scrollLeft = keep.left;
  };
  put();
  requestAnimationFrame(put);
}
`;

export function patchCmpQuietRefreshPage(html: string | null): string {
  if(html === null) return '';
  if(!html.includes(LOADING) || !html.includes(DRAW) || !html.includes(RUN)) return html;
  return html
    .replace(RUN, () => HELPERS + RUN)
    .replace(LOADING, () => `  const cmpKeep = cmpViewKeep();
  const cmpSeq = ++cmpQuietSeq;
  if(!cmpKeep) tblLoading($("#cmpBody"), "Đang đối chiếu dữ liệu…");
`)
    .replace(DRAW, () => `    await cmpViewIdle(cmpKeep);
    if(cmpSeq !== cmpQuietSeq) return;
${DRAW}    cmpViewRestore(cmpKeep);
`);
}
