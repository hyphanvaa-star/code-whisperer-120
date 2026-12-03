import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { nmStoreKeep, patchNotamTrackStorePage } from '../notam_track_store';
import { patchNotamSectorStatePage } from '../notam_sector_state';
import { patchNotamProcedureHighlightPage } from '../notam_procedure_highlight';

const H = 3600 * 1000;
const now = Date.UTC(2026, 11, 3, 6, 0);

describe('NOTAM tracking store', () => {
  it('keeps results checked within 24 hours and drops older ones', () => {
    const v = nmStoreKeep([
      { key: 'u1:1', uid: 'u1', at: now - 1 * H },
      { key: 'u1:2', uid: 'u1', at: now - 24 * H },
      { key: 'u1:3', uid: 'u1', at: now - 24 * H - 1 },
      { key: 'u2:1', uid: 'u2', at: now - 30 * H },
    ], now);
    expect(v.keep.sort()).toEqual(['u1:1', 'u1:2']);
    expect(v.drop.sort()).toEqual(['u1:3', 'u2:1']);
  });

  it('keeps only the newest 60 results per user', () => {
    const rows = Array.from({ length: 65 }, (_, i) => ({ key: 'u1:' + i, uid: 'u1', at: now - i * 1000 }));
    rows.push({ key: 'u2:0', uid: 'u2', at: now - 5 * H });
    const v = nmStoreKeep(rows, now);
    expect(v.keep).toHaveLength(61);
    expect(v.drop.sort()).toEqual(['u1:60', 'u1:61', 'u1:62', 'u1:63', 'u1:64']);
    expect(v.keep).toContain('u2:0');
  });

  it('hooks save, restore and the waiting screen into the tool page', () => {
    const base = patchNotamSectorStatePage(patchNotamProcedureHighlightPage(readFileSync('src/tool/page.html', 'utf8'))
      .replace('if(nmTrackData) nmTrackCache[id] = nmTrackData;', 'if(nmTrackData){ nmTrackCache[id] = nmTrackData; try{ window.bpSaveBase && window.bpSaveBase(id, nmTrackData); }catch(_e){} }'));
    const html = patchNotamTrackStorePage(base);
    expect(html).toContain('nmStorePut(id, snapshot);');
    expect(html).toContain('function nmStoreRestore(){');
    expect(html).toContain('if(nmSectorWaiting() && !nmStoreTryShow()){');
    expect(html.split('function nmStoreKeep(').length).toBe(2);
  });
});
