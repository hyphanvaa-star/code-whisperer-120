import { describe, expect, it } from 'vitest';
import { cmpColDistinct, cmpColNorm, cmpColPass, patchCmpColFilterPage } from '../cmp_col_filter';

describe('Compare column filter', () => {
  it('typed text matches anywhere in the cell, ignoring case', () => {
    expect(cmpColPass('VVCI-VVTS', 'vvts', null)).toBe(true);
    expect(cmpColPass('VVPK-VVNB', 'vvts', null)).toBe(false);
  });
  it('ticked values keep only rows carrying exactly one of them', () => {
    expect(cmpColPass('VN-A551', '', ['VN-A551', 'VN-A674'])).toBe(true);
    expect(cmpColPass('VN-A542', '', ['VN-A551', 'VN-A674'])).toBe(false);
    expect(cmpColPass('VN-A551', '', [])).toBe(false);
  });
  it('text and ticked values must both hold; no filter keeps every row', () => {
    expect(cmpColPass('VVNB', 'vvn', ['VVNB'])).toBe(true);
    expect(cmpColPass('VVNB', 'vvt', ['VVNB'])).toBe(false);
    expect(cmpColPass('', '', null)).toBe(true);
  });
  it('lists each value once with its row count, in natural order', () => {
    expect(cmpColDistinct(['VJC422', 'VJC73', 'VJC422'])).toEqual([
      { value: 'VJC73', count: 1 }, { value: 'VJC422', count: 2 },
    ]);
  });
  it('joins a multi-line cell into one value', () => {
    expect(cmpColNorm(' NGUYEN\n NHAT   LINH ')).toBe('NGUYEN NHAT LINH');
  });
  it('is injected once', () => {
    const once = patchCmpColFilterPage('<body></body>');
    expect(once).toContain('id="cmpColFilterScript"');
    expect(patchCmpColFilterPage(once)).toBe(once);
  });
});
