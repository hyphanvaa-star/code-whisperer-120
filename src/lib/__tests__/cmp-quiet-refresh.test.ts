import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { patchCmpQuietRefreshPage } from '../cmp-quiet-refresh';

const html = patchCmpQuietRefreshPage(readFileSync('src/tool/page.html', 'utf8'));
const helpers = html.slice(html.indexOf('let cmpQuietSeq = 0;'), html.indexOf('async function runCompare(opts){'));
const run = html.slice(html.indexOf('async function runCompare(opts){'), html.indexOf('function paintCompare(d){'));

type Row = { sid: string; top: number };
function page(rows: Row[], scrollTop: number) {
  const wrap = { scrollTop, scrollLeft: 7, isConnected: true, offsetParent: {}, getBoundingClientRect: () => ({ top: 100 }) };
  const mk = (r: Row) => {
    const tr: Record<string, unknown> = { offsetParent: {}, getBoundingClientRect: () => ({ top: r.top - wrap.scrollTop, bottom: r.top - wrap.scrollTop + 40 }) };
    const td = { dataset: { cmpCallsignSid: r.sid }, closest: () => tr };
    tr['querySelector'] = () => td;
    tr['td'] = td;
    return tr;
  };
  const body = {
    rows: rows.map(mk), offsetParent: {}, loading: false,
    querySelector(sel: string) { return sel === '.cmp-two' ? null : (this.rows[0] ? this.rows[0]['td'] : null); },
    querySelectorAll() { return this.rows.map(r => r['td']); },
    closest: () => wrap, contains: () => false,
  };
  const head = { getBoundingClientRect: () => ({ height: 30 }) };
  const ctx: Record<string, unknown> = {
    document: { getElementById: (id: string) => (id === 'cmpBody' ? body : id === 'cmpHead' ? head : null), activeElement: null },
    requestAnimationFrame: (f: () => void) => f(), setTimeout, Date,
    cmpQs: 'dsp=A', qs: () => 'dsp=A',
  };
  return { wrap, body, mk, ctx };
}

describe('Compare quiet refresh', () => {
  it('patches runCompare', () => {
    expect(run).toContain('if(!cmpKeep) tblLoading($("#cmpBody")');
    expect(run).toContain('await cmpViewIdle(cmpKeep);');
    expect(run).toContain('cmpViewRestore(cmpKeep);');
  });
  it('keeps the flight being read in place when a new flight is added above it', () => {
    // rows are 40px tall starting at y=130 (below the 30px header); scrolled 100px
    const p = page([{ sid: '1', top: 130 }, { sid: '2', top: 170 }, { sid: '3', top: 210 }, { sid: '4', top: 250 }], 100);
    p.ctx['redraw'] = () => {
      p.body.rows = [{ sid: '9', top: 130 }, { sid: '1', top: 170 }, { sid: '2', top: 210 }, { sid: '3', top: 250 }, { sid: '4', top: 290 }].map(p.mk);
      p.wrap.scrollTop = 0;
    };
    runInNewContext(helpers + '\nkeep = cmpViewKeep(); sid = keep.sid; off = keep.off; redraw(); cmpViewRestore(keep);', p.ctx);
    expect(p.ctx['sid']).toBe('3');
    expect(p.ctx['off']).toBe(-20);
    expect(p.wrap.scrollTop).toBe(140);
    expect(p.wrap.scrollLeft).toBe(7);
  });
  it('shows the loading bar when the filter changed or the table is empty', () => {
    const p = page([{ sid: '1', top: 130 }], 0);
    p.ctx['qs'] = () => 'dsp=B';
    runInNewContext(helpers + '\nkeep = cmpViewKeep();', p.ctx);
    expect(p.ctx['keep']).toBeNull();
    const e = page([], 0);
    runInNewContext(helpers + '\nkeep = cmpViewKeep();', e.ctx);
    expect(e.ctx['keep']).toBeNull();
  });
});
