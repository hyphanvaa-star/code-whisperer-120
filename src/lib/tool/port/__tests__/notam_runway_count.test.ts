import { describe, expect, it } from 'vitest';
import rows from '../../data/rwy_thr.json';
import { runwayInventory } from '../notam_runway_count';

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
});