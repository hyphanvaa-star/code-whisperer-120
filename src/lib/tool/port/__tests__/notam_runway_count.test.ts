import { describe, expect, it } from 'vitest';
import rows from '../../data/rwy_thr.json';
import { runwayInventory, runwayLengthMeters, runwayPairClosed } from '../notam_runway_count';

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