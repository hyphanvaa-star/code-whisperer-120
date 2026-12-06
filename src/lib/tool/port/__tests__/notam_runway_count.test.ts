import { describe, expect, it } from 'vitest';
import rows from '../../data/rwy_thr.json';
import { mergeRunwayRows, runwayInventory, runwayLengthMeters, runwayPairClosed } from '../notam_runway_count';

describe('runway inventory for closure summaries', () => {
  it('counts a reciprocal pair as one physical runway', () => {
    expect(runwayInventory([['10R', 0, 0, '28L', 0, 0]])).toHaveLength(1);
  });
  it('deduplicates reversed records without merging parallel runways', () => {
    expect(runwayInventory([
      ['07L', 0, 0, '25R'], ['25R', 0, 0, '07L'], ['07R', 0, 0, '25L'],
    ])).toEqual(['07L/25R', '07R/25L']);
  });
  it('keeps unknown and invalid runway data empty, never inventing a total', () => {
    expect(runwayInventory([null, [], ['00', 0, 0, '37'], ['NORTH', 0, 0, 'SOUTH']])).toEqual([]);
  });
  it('counts the published inventory for VHHH as three runways, not six ends', () => {
    expect(runwayInventory(rows.VHHH)).toHaveLength(3);
  });
  it('counts the published inventory for RCTP as two runways', () => {
    expect(runwayInventory(rows.RCTP)).toHaveLength(2);
  });
  it('reads declared metres from Airport Info runway dimensions', () => {
    expect(runwayLengthMeters('3,800 × 60 m')).toBe(3800);
    expect(runwayLengthMeters('3600 m')).toBe(3600);
  });
  it('converts a declared feet length to metres without using runway width', () => {
    expect(runwayLengthMeters('10,000 ft × 45 m')).toBe(3048);
  });
  it('keeps missing, unitless and invalid lengths unavailable', () => {
    for (const value of ['', 'Unknown', '3800', '0 m', '-100 m']) {
      expect(runwayLengthMeters(value)).toBeNull();
    }
  });
  it('identifies the closed 10R/28L pair without marking the parallel runway', () => {
    expect(runwayPairClosed('10R/28L', '10R/28L A4495/26')).toBe(true);
    expect(runwayPairClosed('10L/28R', '10R/28L A4495/26')).toBe(false);
  });
  it('matches either end of the physical pair including lowercase labels', () => {
    expect(runwayPairClosed('10R/28L', '28l')).toBe(true);
    expect(runwayPairClosed('07R/25L', '07R, 25L')).toBe(true);
  });
  it('does not read NOTAM IDs or SID/STAR notes as additional closures', () => {
    expect(runwayPairClosed('10L/28R', '10R/28L A0010/26 · SID TEST1A của chuyến chỉ dùng RWY 10L đang đóng — cần đổi')).toBe(false);
    expect(runwayPairClosed('08/26', '? A4495/26')).toBe(false);
    expect(runwayPairClosed('10R/28L', '')).toBe(false);
  });
});

describe('one runway row per airport', () => {
  const row = (icao: string, value: string, ident: string) => ({ label: icao, value, ident, icao, hit: true });
  it('folds two runway NOTAMs of one airport into a single row with both closures', () => {
    const out = mergeRunwayRows([row('ZSPD', '16R/34L', 'F5031/26'), row('VHHH', '07R/25L', 'A0001/26'), row('ZSPD', '17L/35R', 'F5024/26')]);
    expect(out.map(r => r.label)).toEqual(['ZSPD', 'VHHH']);
    expect(out[0]?.rwy?.parts).toEqual([
      { ident: 'F5031/26', ends: ['16R', '34L'] },
      { ident: 'F5024/26', ends: ['17L', '35R'] },
    ]);
    expect(out[0]?.ident).toBe('F5031/26 F5024/26');
  });
  it('keeps the SID/STAR warning as a note and never reads its runway as a closure', () => {
    const out = mergeRunwayRows([row('VVTS', '07R/25L · SID TEST1A của chuyến chỉ dùng RWY 07L đang đóng — cần đổi', 'A0010/26')]);
    expect(out[0]?.rwy?.parts).toEqual([{ ident: 'A0010/26', ends: ['07R', '25L'] }]);
    expect(out[0]?.rwy?.notes).toEqual(['SID TEST1A của chuyến chỉ dùng RWY 07L đang đóng — cần đổi']);
  });
  it('keeps a NOTAM whose runway could not be read, without inventing a closure', () => {
    const out = mergeRunwayRows([row('RCTP', '?', 'A4495/26'), row('RCTP', '05L/23R', 'A4500/26')]);
    expect(out[0]?.rwy?.parts).toEqual([{ ident: 'A4495/26', ends: [] }, { ident: 'A4500/26', ends: ['05L', '23R'] }]);
  });
  it('assigns each closure of an already combined row to its own NOTAM', () => {
    const out = mergeRunwayRows([row('VHHH', '07R, 25L · 07C, 25C A0002/26', 'A0001/26 A0002/26')]);
    expect(out[0]?.rwy?.parts).toEqual([{ ident: 'A0001/26', ends: ['07R', '25L'] }, { ident: 'A0002/26', ends: ['07C', '25C'] }]);
  });
  it('does not repeat the same NOTAM and leaves rows without an airport code alone', () => {
    const flight = { label: 'VJ123', value: 'x', ident: 'A0001/26', icao: '' };
    const out = mergeRunwayRows([row('VHHH', '07R/25L', 'A0001/26'), row('VHHH', '07R/25L', 'A0001/26'), flight]);
    expect(out).toHaveLength(2);
    expect(out[0]?.rwy?.parts).toHaveLength(1);
    expect(out[1]).toBe(flight);
  });
});
