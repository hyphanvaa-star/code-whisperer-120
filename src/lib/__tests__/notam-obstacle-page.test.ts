import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { patchNotamObstaclePage } from '../notam-obstacle-page';

const html = patchNotamObstaclePage(readFileSync('src/tool/page.html', 'utf8'));
const hitFn = html.slice(html.indexOf('function nmObstHit('), html.indexOf('function nmPaintFliteText(text'));
const findFn = html.slice(html.indexOf('function nmFindHit('), html.indexOf('function nmFocusMap('));

describe('Obstacle NOTAM page patch', () => {
  it('applies every hook', () => {
    expect(html).toContain('function nmPaintFliteTextBase(text, ident, n, place){');
    expect(html).toContain('const obst = nmObstHit(n, p);');
    expect(html).toContain('const obstNo = hit.obst_n');
  });
  it('opens an obstacle NOTAM as separate numbered points, never a polygon', () => {
    const n = { ident: 'A4868/26', obst: { sites: [[2, 5.2864, 100.2637], [3, 5.2849, 100.2677]], lines: ['Điểm 2: x', 'Điểm 3: y'], height: '105 FT' } };
    const ctx = { nmData: { places: [{ code: 'WMKP', kind: 'APT', notams: [n] }] }, nmTrackData: null, nmNotamToHit: () => ({ shape: 'polygon' }), nmHitsOf: () => [], nmFleetHits: () => [], nmRefreshHitGeom: (h: unknown) => h, out: null as unknown };
    runInNewContext(hitFn + findFn + '\nout = nmFindHit("a4868/26");', ctx);
    const hit = ctx.out as { shape: string; ring: number[][]; obst_n: string[]; radius_nm: number };
    expect(hit.shape).toBe('circles');
    expect(hit.ring).toEqual([[5.2864, 100.2637], [5.2849, 100.2677]]);
    expect(hit.obst_n).toEqual(['2', '3']);
    expect(hit.radius_nm).toBeGreaterThan(0);
  });
});
