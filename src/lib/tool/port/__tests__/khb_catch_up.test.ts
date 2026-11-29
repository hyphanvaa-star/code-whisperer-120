import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { describe, expect, it } from 'vitest';
import { patchKhbCrewSyncPage } from '../khb_crew_sync';

const html = patchKhbCrewSyncPage(readFileSync('src/tool/page.html', 'utf8'));
const start = html.indexOf('let ftCrewChanges = null');
const script = html.slice(start, html.indexOf('function ftChgClass(', start));

const days = ['2026-11-29', '2026-11-30'];
const files = [{ name: '12h31.xlsx', operating_days: days }, { name: '11h45.xlsx', operating_days: days }, { name: '11h40.xlsx', operating_days: days }];
const change = { flt: '306', route: 'SGN-HUI', day_new: '29/11', reg: { changed: true, old: 'VN-A675', new: 'VN-A669' } };

async function load(lastSource: string, oldChg: Record<string, unknown> = {}) {
  const flight = { id: 306, flt: '306', date: '29/11/26', dep: 'SGN', arr: 'HUI', reg: 'VN-A669', etd: '14:05' };
  const state = { ...flight, src: lastSource, chg: oldChg, chgSector: '306|29/11/26|SGN|HUI' };
  const calls: string[] = [];
  const context = { ftRows: [flight], ftCatalog: [flight], ftSt: () => state, URLSearchParams,
    ftFillIdent: (st: object, f: object) => Object.assign(st, f), FT_CHG_KEYS: [['reg', 'reg']],
    fetch: async (url: string) => {
      calls.push(url);
      if (url === '/api/version/files') return { ok: true, json: async () => ({ files }) };
      const old = new URLSearchParams(url.split('?')[1]).get('old');
      return { ok: true, json: async () => ({ rows: old === '11h40.xlsx' ? [change] : [] }) };
    } };
  const count = await runInNewContext(script + ';ftReadCrewChanges("12h31.xlsx").then(() => ftApplyCrewDiff("12h31.xlsx"))', context);
  return { count, state, calls };
}

describe('KHB keeps an aircraft change from a skipped Crewlist pair', () => {
  it('VJ306 changed in 11h40→11h45 while KHB still held 11h40: marked on 12h31 load', async () => {
    const { count, state } = await load('11h40.xlsx');
    expect(count).toBe(1);
    expect(state.chg).toMatchObject({ reg: { from: 'VN-A675', to: 'VN-A669', src: 'crew' } });
  });
  it('already processed 11h45: only the latest pair is read, no extra diff', async () => {
    const { calls } = await load('11h45.xlsx');
    expect(calls.filter(c => c.startsWith('/api/version/diff?'))).toHaveLength(1);
  });
  it('an Ack receipt for the same change is not revived by the catch-up diff', async () => {
    const { count, state } = await load('11h40.xlsx', { reg: { from: 'VN-A675', to: 'VN-A669', src: 'crew', fbOk: true, acked: true } });
    expect(count).toBe(0);
    expect(state.chg).toMatchObject({ reg: { acked: true } });
  });
});
