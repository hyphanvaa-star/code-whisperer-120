/**
 * KHB (Flight Planning) table: spreadsheet-style cell navigation.
 * Enter / Shift+Enter and the arrow keys move between cells without a table
 * redraw, a cell's text is selected on entry, and a redraw that happens while
 * a cell is being edited puts the caret, the typed text and the scroll
 * position back.
 */

/**
 * Next cell that holds an input when moving by (dr, dc) from (r, c); cells
 * without an input (dashes, hidden columns) are stepped over. null = stay.
 * Self-contained: injected into the tool page via toString().
 */
export function gridStep(
  has: (r: number, c: number) => boolean,
  rows: number,
  cols: number,
  r: number,
  c: number,
  dr: number,
  dc: number,
): [number, number] | null {
  if (!dr && !dc) return null;
  let y = r + dr;
  let x = c + dc;
  while (y >= 0 && y < rows && x >= 0 && x < cols) {
    if (has(y, x)) return [y, x];
    y += dr;
    x += dc;
  }
  return null;
}

const CSS = `<style>
#wrapFplText .fttbl td input[type=text]:focus{outline:2px solid #107C41 !important;outline-offset:-2px}
</style>`;

const GRID_JS = `
const ftGridStep = ${gridStep.toString()};
let ftGridQuiet = false;
let ftGridMouse = null;
// Set while a cell is being left (click / Tab to somewhere else): a redraw
// started by that cell's own commit must follow the user, not steal focus.
let ftGridLeaving = false;
let ftGridNext = null;
function ftGridInputs(td){
  if(!td) return [];
  return Array.prototype.filter.call(td.querySelectorAll("input"), function(i){
    return i.type === "text" && !i.disabled && !i.readOnly && i.offsetParent !== null;
  });
}
function ftGridCell(t){
  if(!t || t.tagName !== "INPUT" || t.type !== "text" || !t.closest) return null;
  const td = t.closest("td");
  const tr = td && td.parentElement;
  const tb = tr && tr.parentElement;
  return tb && tb.id === "ftBody" ? {td: td, tr: tr, tb: tb} : null;
}
function ftGridMove(inp, dr, dc){
  const at = ftGridCell(inp);
  if(!at) return false;
  const tb = at.tb;
  const hit = ftGridStep(function(r, c){
    const row = tb.children[r];
    return !!(row && ftGridInputs(row.cells[c]).length);
  }, tb.children.length, at.tr.cells.length, at.tr.sectionRowIndex, at.td.cellIndex, dr, dc);
  if(!hit) return false;
  const find = function(){
    const row = tb.children[hit[0]];
    return row ? ftGridInputs(row.cells[hit[1]])[0] : null;
  };
  let next = find();
  if(!next) return false;
  next.focus();
  // Leaving the old cell may commit it and redraw the table: re-find the cell.
  if(!next.isConnected || document.activeElement !== next){
    next = find();
    if(next) next.focus();
  }
  if(next) next.select();
  return true;
}
function ftGridKeep(){
  const tb = document.getElementById("ftBody");
  const wrap = tb && tb.closest(".tbl-wrap");
  const keep = {wrap: wrap, top: wrap ? wrap.scrollTop : 0, left: wrap ? wrap.scrollLeft : 0, forced: ftFocusAt >= 0, r: -1};
  if(ftGridLeaving){
    if(ftGridNext){ keep.r = ftGridNext.r; keep.c = ftGridNext.c; keep.i = ftGridNext.i; keep.next = true; }
    return keep;
  }
  const a = document.activeElement;
  const at = ftGridCell(a);
  if(at){
    keep.r = at.tr.sectionRowIndex; keep.c = at.td.cellIndex;
    keep.i = Math.max(0, ftGridInputs(at.td).indexOf(a));
    keep.v = a.value; keep.v0 = a.__ftV0;
    keep.s = a.selectionStart; keep.e = a.selectionEnd; keep.d = a.selectionDirection;
  }
  return keep;
}
function ftGridBack(keep){
  if(keep.forced) return;
  if(keep.wrap){ keep.wrap.scrollTop = keep.top; keep.wrap.scrollLeft = keep.left; }
  if(keep.r < 0) return;
  const tb = document.getElementById("ftBody");
  const row = tb && tb.children[keep.r];
  const el = row ? ftGridInputs(row.cells[keep.c])[keep.i] : null;
  if(!el) return;
  // The cell the user clicked / tabbed into was rebuilt: enter it normally.
  if(keep.next){ el.focus({preventScroll: true}); return; }
  ftGridQuiet = true;
  try{
    // Put back text still being typed only when the cell underneath is the one
    // the user started in (same starting value); never onto remapped data.
    const dirty = typeof keep.v0 === "string" && keep.v !== keep.v0;
    const same = el.value === keep.v || el.value === keep.v0;
    if(dirty && same && el.value !== keep.v) el.value = keep.v;
    el.focus({preventScroll: true});
    el.__ftV0 = dirty && same ? keep.v0 : el.value;
    if(same){ try{ el.setSelectionRange(keep.s, keep.e, keep.d || "none"); }catch(_e){} }
  }finally{ ftGridQuiet = false; }
}
document.addEventListener("focusin", function(ev){
  const t = ev.target;
  if(ftGridQuiet || !ftGridCell(t)) return;
  t.__ftV0 = t.value;
  if(ftGridMouse !== t) t.select();
}, true);
document.addEventListener("blur", function(ev){
  if(!ftGridCell(ev.target)) return;
  ftGridLeaving = true;
  const to = ev.relatedTarget;
  const at = ftGridCell(to);
  ftGridNext = at ? {r: at.tr.sectionRowIndex, c: at.td.cellIndex, i: Math.max(0, ftGridInputs(at.td).indexOf(to))} : null;
  setTimeout(function(){ ftGridLeaving = false; ftGridNext = null; }, 0);
}, true);
document.addEventListener("focusout", function(){ ftGridLeaving = false; ftGridNext = null; }, true);
document.addEventListener("pointerdown", function(ev){
  const t = ev.target;
  ftGridMouse = ftGridCell(t) && document.activeElement !== t ? t : null;
}, true);
document.addEventListener("pointerup", function(ev){
  const t = ftGridMouse;
  ftGridMouse = null;
  // First click on a cell selects its text (a dragged selection is kept).
  if(t && ev.target === t && document.activeElement === t && t.selectionStart === t.selectionEnd) t.select();
}, true);
document.addEventListener("keydown", function(ev){
  const t = ev.target;
  const at = ftGridCell(t);
  if(!at || ev.isComposing || ev.ctrlKey || ev.metaKey || ev.altKey) return;
  let dr = 0, dc = 0;
  if(ev.key === "Enter"){
    // Flight-number column: a new or changed number still goes to the lookup.
    if(!t.dataset.ft && at.td.cellIndex === 1){
      const v = t.value.trim();
      const loaded = !!at.tr.querySelector("input[data-ft=date]");
      if(v && (!loaded || v !== String(t.__ftV0 == null ? "" : t.__ftV0).trim())) return;
    }
    dr = ev.shiftKey ? -1 : 1;
  }else if(ev.shiftKey){ return; }
  else if(ev.key === "ArrowDown") dr = 1;
  else if(ev.key === "ArrowUp") dr = -1;
  else if(ev.key === "ArrowLeft" || ev.key === "ArrowRight"){
    // Like a spreadsheet: move cell while the whole value is selected; once
    // the caret is placed inside the text the arrows move the caret.
    if(!(t.selectionStart === 0 && t.selectionEnd === t.value.length)) return;
    dc = ev.key === "ArrowLeft" ? -1 : 1;
  }else return;
  if(!ftGridMove(t, dr, dc)) return;
  ev.preventDefault();
  ev.stopPropagation();
}, true);
function ftRender(){
  if(ftGridLeaving) ftFocusAt = -1;
  const keep = ftGridKeep();
  try{ return ftRenderCore(); }
  finally{ try{ ftGridBack(keep); }catch(_e){} }
}
function ftRenderCore(){`;

// Background TAF matching used to force the caret to the row's first box
// (the flight number) on its redraw; the redraw wrapper keeps the real cell.
const TAF_FOCUS_STEAL =
  '  if(tr && tr.parentElement) ftFocusAt = Array.prototype.indexOf.call(tr.parentElement.children, tr);\n';

/** Must run after every other patch that rewrites the head of ftRender. */
export function patchKhbGridNavPage(html: string): string {
  return html
    .replace(TAF_FOCUS_STEAL, '')
    .replace('function ftRender(){', () => GRID_JS)
    .replace('</head>', () => CSS + '</head>');
}
