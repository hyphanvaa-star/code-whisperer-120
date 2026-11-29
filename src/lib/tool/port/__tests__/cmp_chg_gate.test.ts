import { describe, expect, it } from 'vitest';
import vm from 'node:vm';
import { readFileSync } from 'node:fs';
import { cmpAircraftChange, cmpAviOperation, cmpChgFbReady, cmpRegMemFind, cmpRegMemory, patchCmpSyncPage } from '../cmp_sync';
import { cmpBatchHold, cmpBatchPick } from '../cmp_batch';

const patched = patchCmpSyncPage(readFileSync('src/tool/page.html', 'utf8'));
const start = patched.indexOf('function cmpChgReady(r){');
const source = patched.slice(start, patched.indexOf('function cmpMsgPaint', start));

/** Crewlist aircraft vs the aircraft FliteBrief carries for the sector. */
function gate(excel: string, flite: string, known = true) {
  const live = excel && flite && excel !== flite ? { reg: { changed: true, old: flite, new: excel } } : null;
  const context = vm.createContext({ cmpAviOperation, cmpChgFbReady, cmpRegMemFind, cmpRegMemory, cmpAircraftChange,
    cmpActionFlight: () => known ? { id: 849, callsign: 'VJC849', std: '2026-11-29T03:00:00Z' } : null,
    cmpSyncSources: { current: 'a.xlsx', fpl: [], crew: [] }, xls: { file: 'a.xlsx' }, cmpSourceChange: () => null,
    cmpLiveChange: () => live, cmpBind: {}, cmpRegMem: {}, cmpSyncEvidence: () => null, cmpSyncChecks: new Map(), cmpSyncKey: () => '',
    r: { sector_id: 849, reg_cmp: { verdict: 'x', excel, flite, same: excel === flite } } });
  vm.runInContext(source, context);
  return (kind: string) => vm.runInContext('cmpChgBlocked(r,' + JSON.stringify(kind) + ')', context) as string;
}

describe('aircraft CHG is held until FliteBrief carries the Crewlist aircraft', () => {
  it.each(['CHG', 'CHG A/C', 'CHG DLA', 'CHG AviWeb'])('%s is held while FliteBrief still has the old aircraft', kind => {
    expect(gate('VN-A668', 'VN-A528')(kind)).toContain('FliteBrief chưa lên đúng tàu Crewlist');
  });
  it.each(['CHG', 'CHG A/C', 'CHG DLA', 'CHG AviWeb'])('%s is allowed once FliteBrief matches the Crewlist aircraft', kind => {
    expect(gate('VN-A668', 'VN-A668')(kind)).toBe('');
  });
  it.each(['DLA', 'DLA AviWeb', 'CHG ALT', 'CHG ROUTE', 'CNL'])('%s is never held by the aircraft rule', kind => {
    expect(gate('VN-A668', 'VN-A528')(kind)).toBe('');
  });
  it('an unknown aircraft or an unidentified sector never counts as matched', () => {
    expect(gate('', '')('CHG')).not.toBe('');
    expect(gate('VN-A668', 'VN-A668', false)('CHG')).not.toBe('');
  });
});

describe('batch message table skips held CHG rows', () => {
  it('a held row is never ticked, even after "select all"', () => {
    const items = [{ sid: '1', label: 'VJC1', detail: '', kind: 'DLA', on: true }, { sid: '2', label: 'VJC2', detail: '', kind: 'CHG', on: true, blocked: true }];
    expect(cmpBatchPick(cmpBatchHold(items)).map(i => i.sid)).toEqual(['1']);
    items.forEach(i => { i.on = true; });
    expect(cmpBatchPick(cmpBatchHold(items)).map(i => i.sid)).toEqual(['1']);
  });
});
