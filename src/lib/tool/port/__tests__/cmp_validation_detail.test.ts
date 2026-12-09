import { describe, expect, it } from 'vitest';
import { cmpValidationDetailOpens, cmpValidationVerdict, cmpValidationVerified } from '../cmp_validation';

describe('Validation detail activation', () => {
  it('opens Good only on click', () => {
    expect(cmpValidationDetailOpens('good', 'hover')).toBe(false);
    expect(cmpValidationDetailOpens('good', 'click')).toBe(true);
  });
  it('retains hover details for Margin', () => {
    expect(cmpValidationDetailOpens('warn', 'hover')).toBe(true);
  });
  it('retains hover details for Violation', () => {
    expect(cmpValidationDetailOpens('bad', 'hover')).toBe(true);
  });
  it('does not open pending data on hover', () => {
    expect(cmpValidationDetailOpens('pending', 'hover')).toBe(false);
  });
  it('uses click for Good with a verified finding too', () => {
    const items = cmpValidationVerified([{ label: 'TOW', level: 'bad' as const }], () => true);
    const verdict = cmpValidationVerdict(items);
    expect(verdict).toBe('good');
    expect(cmpValidationDetailOpens(verdict, 'hover')).toBe(false);
    expect(cmpValidationDetailOpens(verdict, 'click')).toBe(true);
  });
});