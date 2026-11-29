// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { cmpAircraftChange, cmpAviOperation, cmpChgFbReady, cmpDelayKind, cmpMsgKind, cmpMsgSource, cmpRegMemFind, cmpRegMemory, cmpRegOpen, patchCmpSyncPage } from '../cmp_sync';

const patched = patchCmpSyncPage(readFileSync('src/tool/page.html', 'utf8'));
const start = patched.indexOf('function cmpChgReady(r){');
const source = patched.slice(start, patched.indexOf('/* Pop-up action buttons', start));

type Row = { sector_id: number; crew_std: string; crew_etd: string; reg_cmp: { verdict: string; excel: string; flite: string } };

/** One VJC387 row; `flite` is the aircraft FliteBrief carries, the Crewlist is on VN-A668. */
function board() {
  const state = { flite: 'VN-A640', crew: 'VN-A668', delay: { changed: false, from: '', to: '' }, mem: {} as Record<string, unknown>, acks: new Set<string>() };
  const row: Row = { sector_id: 387, crew_std: '17:00', crew_etd: '17:00', reg_cmp: { verdict: 'x', excel: 'VN-A668', flite: 'VN-A640' } };
  document.body.innerHTML = '<table><tbody id="cmpBody"><tr><td data-cmp-msg-sid="387"><select class="cmp-message-select"><option value=""></option><option value="DLA">DLA</option><option value="CHG DLA">CHG DLA</option></select></td></tr></tbody></table>';
  const deps: Record<string, unknown> = { cmpAircraftChange, cmpAviOperation, cmpChgFbReady, cmpDelayKind, cmpMsgKind, cmpMsgSource, cmpRegMemFind, cmpRegMemory, cmpRegOpen,
    cmpActionFlight: () => ({ id: 387, callsign: 'VJC387', std: '2026-11-29T10:00:00Z' }),
    cmpSyncSources: { current: 'a.xlsx', fpl: [], crew: [state] }, xls: { file: 'a.xlsx' }, cmpSourceChange: (rows: unknown[]) => rows.length ? { delay: state.delay } : null,
    cmpLiveChange: () => ({ reg: state.flite === state.crew ? { changed: false } : { changed: true, old: state.flite, new: state.crew } }),
    cmpBind: {}, cmpRegMem: state.mem, cmpSyncEvidence: () => null, cmpSyncChecks: new Map(), cmpSyncKey: () => '',
    cmpRegMemSave: (k: string, v: unknown) => { if (v) state.mem[k] = v; else delete state.mem[k]; },
    cmpAckHas: (k: string) => state.acks.has(k), cmpAckAdd: (k: string) => { state.acks.add(k); } };
  const paint = new Function(...Object.keys(deps), source + '\nreturn cmpMsgPaint;')(...Object.values(deps)) as (r: Row) => void;
  const button = () => document.querySelector<HTMLButtonElement & { _cmpAck: () => void }>('.cmp-msg-quick');
  return { state, row, delay: (etd: string) => { state.delay.from = row.crew_etd; state.delay.to = etd; state.delay.changed = row.crew_etd !== etd; row.crew_etd = etd; }, paint: () => { row.reg_cmp.flite = state.flite; row.reg_cmp.excel = state.crew; paint(row); return button()?.textContent ?? ''; }, ack: () => { const b = button(); if (!b) throw new Error('Missing pending message'); b._cmpAck(); }, button };
}

describe('VJC387: aircraft change acknowledged, then a delay in the next revision', () => {
  beforeEach(() => { document.body.innerHTML = ''; });

  it('Ack on the aircraft CHG → the later delay is DLA, not CHG DLA', () => {
    const b = board();
    expect(b.paint()).toBe('CHG');
    b.state.flite = 'VN-A668';
    expect(b.paint()).toBe('CHG');
    b.ack();
    expect(b.button()).toBeNull();
    b.delay('17:20');
    expect(b.paint()).toBe('DLA');
    expect(b.button()?.dataset['tip']).not.toContain('đổi tàu');
  });

  it('without Ack the delay stays CHG DLA (change not yet dealt with)', () => {
    const b = board();
    b.paint();
    b.state.flite = 'VN-A668';
    b.delay('17:20');
    expect(b.paint()).toBe('CHG DLA');
  });

  it('Ack on CHG DLA hides it; a further delay raises DLA only', () => {
    const b = board();
    b.paint();
    b.state.flite = 'VN-A668';
    b.delay('17:20');
    expect(b.paint()).toBe('CHG DLA');
    b.ack();
    expect(b.button()).toBeNull();
    b.delay('17:50');
    expect(b.paint()).toBe('DLA');
  });

  it('the Crewlist moving to another aircraft after the Ack is a new CHG', () => {
    const b = board();
    b.paint();
    b.ack();
    expect(b.button()).toBeNull();
    b.state.crew = 'VN-A699';
    expect(b.paint()).toBe('CHG');
  });

  it('existing ETD without a revision change never adds DLA to the aircraft CHG', () => {
    const b = board();
    b.row.crew_etd = '17:50';
    expect(b.paint()).toBe('CHG');
    b.state.flite = 'VN-A668';
    expect(b.paint()).toBe('CHG');
    b.ack();
    expect(b.paint()).toBe('');
  });
});
