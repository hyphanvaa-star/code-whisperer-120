// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { cmpAircraftChange, cmpAviOperation, cmpChgFbReady, cmpDelayKind, cmpMsgKind, cmpMsgSource, cmpRegMemFind, cmpRegMemory, cmpRegOpen, patchCmpSyncPage } from '../cmp_sync';

const patched = patchCmpSyncPage(readFileSync('src/tool/page.html', 'utf8'));
const start = patched.indexOf('function cmpChgReady(r){');
const source = patched.slice(start, patched.indexOf('/* Pop-up action buttons', start));

type Diff = { delay: { changed: boolean; from: string; to: string }; reg: { changed: boolean; old: string; new: string }; atc: { kind: string } };
const noDiff = (): Diff => ({ delay: { changed: false, from: '', to: '' }, reg: { changed: false, old: '', new: '' }, atc: { kind: '' } });

/** One VJC363 row on VN-A640 (FliteBrief = Crewlist aircraft unless a test moves it). */
function board() {
  const state = { crew: null as Diff | null, fpl: null as Diff | null, acks: new Set<string>(), mem: {} as Record<string, unknown> };
  const row = { sector_id: 363, crew_std: '20:25', crew_etd: '20:25', reg_cmp: { verdict: 'x', excel: 'VN-A640', flite: 'VN-A640' } };
  document.body.innerHTML = '<table><tbody id="cmpBody"><tr><td data-cmp-msg-sid="363"><select class="cmp-message-select"><option value=""></option><option value="DLA">DLA</option></select></td></tr></tbody></table>';
  const sources = { current: 'a.xlsx', fpl: [] as Diff[], crew: [] as Diff[] };
  const deps: Record<string, unknown> = { cmpAircraftChange, cmpAviOperation, cmpChgFbReady, cmpDelayKind, cmpMsgKind, cmpMsgSource, cmpRegMemFind, cmpRegMemory, cmpRegOpen,
    cmpActionFlight: () => ({ id: 363, callsign: 'VJC363', std: '2026-11-29T13:25:00Z' }),
    cmpSyncSources: sources, xls: { file: 'a.xlsx' }, cmpSourceChange: (rows: Diff[]) => rows[0] ?? null,
    cmpLiveChange: () => ({ reg: { changed: false } }),
    cmpBind: {}, cmpRegMem: state.mem, cmpSyncEvidence: () => null, cmpSyncChecks: new Map(), cmpSyncKey: () => '',
    cmpRegMemSave: (k: string, v: unknown) => { if (v) state.mem[k] = v; else delete state.mem[k]; },
    cmpAckHas: (k: string) => state.acks.has(k), cmpAckAdd: (k: string) => { state.acks.add(k); } };
  const paint = new Function(...Object.keys(deps), source + '\nreturn cmpMsgPaint;')(...Object.values(deps)) as (r: typeof row) => void;
  const button = () => document.querySelector<HTMLButtonElement & { _cmpAck: () => void }>('.cmp-msg-quick');
  const render = () => { sources.crew = state.crew ? [state.crew] : []; sources.fpl = state.fpl ? [state.fpl] : []; paint(row); const b = button(); return b ? b.textContent + ' ' + (b.dataset['msgSource'] ?? '') : ''; };
  const delay = (to: string, kind = 'DLA'): Diff => ({ ...noDiff(), delay: { changed: true, from: '20:25', to }, atc: { kind } });
  return { state, row, render, delay, button, ack: () => { const b = button(); if (!b) throw new Error('Missing pending message'); b._cmpAck(); } };
}

describe('ATC message colour follows which version reported the change', () => {
  beforeEach(() => { document.body.innerHTML = ''; });

  it('Crewlist delay only → orange DLA', () => {
    const b = board();
    b.state.crew = b.delay('21:00');
    expect(b.render()).toBe('DLA crew');
    expect(b.button()?.classList.contains('cmp-msg-src-crew')).toBe(true);
  });

  it('FPL VER then carries the same delay → red DLA', () => {
    const b = board();
    b.state.crew = b.delay('21:00');
    b.state.fpl = b.delay('21:00');
    expect(b.render()).toBe('DLA both');
    expect(b.button()?.classList.contains('cmp-msg-src-both')).toBe(true);
  });

  it('FPL VER delay without a Crewlist change → yellow DLA', () => {
    const b = board();
    b.state.fpl = b.delay('21:00');
    expect(b.render()).toBe('DLA fpl');
    expect(b.button()?.classList.contains('cmp-msg-src-fpl')).toBe(true);
  });

  it('VJC253: FPL ETD 22:55 matches current Crewlist after unchanged revisions → both sources', () => {
    const b = board();
    b.row.crew_std = '21:55';
    b.row.crew_etd = '22:55';
    b.state.crew = noDiff();
    b.state.fpl = b.delay('22:55');
    expect(b.render()).toBe('DLA both');
  });

  it('current Crewlist aircraft matches a new FPL aircraft without a latest Crewlist diff → both sources', () => {
    const b = board();
    b.state.crew = noDiff();
    b.state.fpl = { ...noDiff(), reg: { changed: true, old: 'VN-A668', new: 'VN-A640' }, atc: { kind: 'CHG' } };
    expect(b.render()).toBe('CHG both');
  });

  it('Ack survives intervening unchanged Crewlist revisions before FPL confirms the same ETD', () => {
    const b = board();
    b.row.crew_etd = '22:55';
    b.state.crew = b.delay('22:55');
    b.render();
    b.ack();
    b.state.crew = noDiff();
    b.state.fpl = b.delay('22:55');
    expect(b.render()).toBe('');
    b.state.fpl = b.delay('23:15');
    expect(b.render()).toBe('DLA fpl');
  });

  it('FPL VER with a different ETD than the Crewlist is not a confirmation → stays orange', () => {
    const b = board();
    b.state.crew = b.delay('21:00');
    b.state.fpl = b.delay('21:30');
    expect(b.render()).toBe('DLA crew');
  });

  it('Crewlist aircraft change only → orange CHG; FPL VER on the same aircraft → red', () => {
    const b = board();
    b.state.crew = { ...noDiff(), reg: { changed: true, old: 'VN-A640', new: 'VN-A668' } };
    expect(b.render()).toBe('CHG crew');
    b.state.fpl = { ...noDiff(), reg: { changed: true, old: 'VN-A640', new: 'VN-A668' }, atc: { kind: 'CHG' } };
    expect(b.render()).toBe('CHG both');
  });

  it('Ack on the Crewlist DLA holds when FPL VER later brings the same ETD', () => {
    const b = board();
    b.state.crew = b.delay('21:00');
    expect(b.render()).toBe('DLA crew');
    b.ack();
    b.state.fpl = b.delay('21:00');
    expect(b.render()).toBe('');
  });

  it('after an Ack, a new ETD in FPL VER raises DLA again', () => {
    const b = board();
    b.state.crew = b.delay('21:00');
    b.render();
    b.ack();
    b.state.fpl = b.delay('21:40');
    expect(b.render()).toBe('DLA crew');
  });
});

describe('cmpMsgSource', () => {
  it('missing current Crewlist or missing FPL target cannot confirm agreement', () => {
    expect(cmpMsgSource({ delay: { crew: false, fpl: true, crewCurrentValue: '', fplValue: '22:55' } })).toBe('fpl');
    expect(cmpMsgSource({ delay: { crew: false, fpl: true, crewCurrentValue: '22:55', fplValue: '' } })).toBe('fpl');
  });
  it('a delay confirmed by both sources but an aircraft change only in the Crewlist stays orange', () => {
    expect(cmpMsgSource({ delay: { crew: true, fpl: true, crewValue: '21:00', fplValue: '21:00' }, aircraft: { crew: true, fpl: false } })).toBe('crew');
  });
  it('nothing reported → no colour', () => {
    expect(cmpMsgSource({ delay: null, aircraft: null })).toBe('');
  });
});
