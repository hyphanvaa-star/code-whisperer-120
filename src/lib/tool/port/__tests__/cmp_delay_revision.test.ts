import { describe, expect, it } from 'vitest';
import { cmpDelayKind, cmpMsgKind } from '../cmp_sync';
import { rowsForUi, type Change, type Leg } from '../xlsdiff';

function leg(std: string, etd: string): Leg {
  const hm = (v: string) => {
    if (!v) return null;
    const [h, m] = v.split(':').map(Number);
    if (h === undefined || m === undefined) throw new Error('Invalid test time');
    return { h, m };
  };
  return { rowNo: 1, flt: 'VJC363', digits: '363', dep: 'VVTS', arr: 'VVPC', day: new Date('2026-11-29T00:00:00Z'), std: hm(std), etd: hm(etd), reg: 'VN-A669', crewRaw: '', crew: new Set(), dhd: new Set() };
}

function kind(std: string, previous: string | null, current: string, aircraftChanged = false) {
  const change: Change = { flt: 'VJC363', dep: 'VVTS', arr: 'VVPC', old: previous === null ? null : leg(std, previous), new: leg(std, current) };
  const rows = rowsForUi({ oldFile: 'old.xlsx', newFile: 'new.xlsx', changes: [change], oldLegs: previous === null ? 0 : 1, newLegs: 1, oldDays: ['2026-11-29'], newDays: ['2026-11-29'], warn: '' }, true);
  const delay = rows[0]?.['delay'] as { changed?: boolean } | undefined;
  return cmpMsgKind(cmpDelayKind('', delay, std, current), aircraftChanged);
}

describe('DLA requires a real Crewlist revision time change', () => {
  it('previous STD only, new ETD 21:00 after STD 20:25 → DLA', () => {
    expect(kind('20:25', '', '21:00')).toBe('DLA');
  });
  it('previous ETD 21:00, new ETD 21:20 → DLA', () => {
    expect(kind('20:25', '21:00', '21:20')).toBe('DLA');
  });
  it.each([['VJC363', '20:25', '21:00'], ['VJC564', '19:40', '21:10'], ['VJC728', '19:55', '21:15']])('%s unchanged ETD does not need DLA', (_flight, std, etd) => {
    expect(kind(std, etd, etd)).toBe('');
  });
  it('first Crewlist already has an ETD → no historical DLA', () => {
    expect(kind('20:25', null, '21:00')).toBe('');
  });
  it('aircraft change with unchanged ETD → CHG only', () => {
    expect(kind('20:25', '21:00', '21:00', true)).toBe('CHG A/C');
  });
  it('aircraft change plus changed ETD → CHG DLA', () => {
    expect(kind('20:25', '21:00', '21:20', true)).toBe('CHG DLA');
  });
  it('FPL revision delay remains supported', () => {
    expect(cmpDelayKind('DLA', { changed: false }, '20:25', '21:00')).toBe('DLA');
  });
});