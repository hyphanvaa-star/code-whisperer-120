import { describe, expect, it } from 'vitest';
import { penaltyVerdict } from '../fuel_penalty';
import { checkFlightLimits } from '../limits_check';
import { Flight } from '../../core/models';

const BRAKE = 'THE RUNWAY WIDTH AT DEPARTURE AND ARRIVAL AIRPORTS IS AT LEAST 45 M FLIGHT MANUAL PERFORMANCE PENALTIES ARE APPLIED MAXIMUM LANDING CAPABILITY IS CAT 3 SINGLE AUTO/BRK FUNCTION CONSIDER INOP';

function flight(extra: number | null): Flight {
  const f = new Flight();
  f.reg = 'VN-A530';
  f.dep_icao = 'VVPB';
  f.dest_icao = 'VVTS';
  f.planned_extra_fuel = extra;
  f.fuel_units = 'KG';
  return f;
}
const defect = (limit: string) => ({ aircraft: [{ reg: 'VNA530', defect: 'CHECK FOUND BRAKE #4 WORN TO LIMIT', limit }] });

describe('defect penalty wording', () => {
  it('fuel-burn defect is red only while the plan has no EXTRA', () => {
    const limit = 'FUEL CONSUMPTION IS INCREASED BY 2 PERCENT';
    expect(checkFlightLimits(flight(null), defect(limit))[0]?.severity).toBe('critical');
    expect(checkFlightLimits(flight(0), defect(limit))[0]?.severity).toBe('critical');
    const ok = checkFlightLimits(flight(2048), defect(limit))[0];
    expect(ok?.severity).toBe('warning');
    expect(ok?.evidence).toContain('EXTRA 2 048 KG');
  });

  it('take-off/landing performance penalty never asks for EXTRA fuel', () => {
    for (const extra of [null, 2048]) {
      const w = checkFlightLimits(flight(extra), defect(BRAKE))[0];
      expect(w?.severity).toBe('warning');
      expect(w?.check).toBe('performance_penalty');
    }
    expect(penaltyVerdict(BRAKE, null, 'KG')?.critical).toBe(false);
  });

  it('wording without a penalty adds nothing', () => {
    expect(penaltyVerdict('REF PFR MSG ADF1(2RP1) NAVIGATION AND APPROACH PROCEDURES ARE NOT BASED ON THE USE OF THE ADF', 0, 'KG')).toBeNull();
  });
});
