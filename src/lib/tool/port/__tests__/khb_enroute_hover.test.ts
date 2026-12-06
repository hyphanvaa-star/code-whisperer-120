import { describe, expect, it } from 'vitest';
import { enrouteAirportAt, enrouteAirports, patchKhbAirportHoverPage } from '../khb_airport_hover';

describe('ENROUTE ALT pointer token', () => {
  it('selects each individual airport without taking adjacent airports', () => {
    const text = '/PQC/DAD/HKG/TPE/C';
    expect(enrouteAirportAt(text, 2)).toBe('PQC');
    expect(enrouteAirportAt(text, 6)).toBe('DAD');
    expect(enrouteAirportAt(text, 10)).toBe('HKG');
    expect(enrouteAirportAt(text, 14)).toBe('TPE');
  });
  it('does not treat delimiters or single-letter flags as airports', () => {
    expect(enrouteAirportAt('/SGN/BKI/UPG/DRW/A', 0)).toBe('');
    expect(enrouteAirportAt('/SGN/BKI/UPG/DRW/A', 4)).toBe('');
    expect(enrouteAirportAt('/SGN/BKI/UPG/DRW/A', 16)).toBe('');
    expect(enrouteAirportAt('/SGN/BKI', -1)).toBe('');
  });
  it('accepts whole IATA/ICAO codes and rejects partial or mixed tokens', () => {
    expect(enrouteAirportAt('rksi / icn', 2)).toBe('RKSI');
    expect(enrouteAirportAt('rksi / icn', 8)).toBe('ICN');
    expect(enrouteAirportAt('/SGN123/ABCDE', 2)).toBe('');
    expect(enrouteAirportAt('/SGN123/ABCDE', 9)).toBe('');
  });
});
describe('ENROUTE ALT airports sent for TAF', () => {
  it('lists each airport once and skips flags', () => {
    expect(enrouteAirports('/SGN/BKI/UPG/DRW/A')).toEqual(['SGN', 'BKI', 'UPG', 'DRW']);
    expect(enrouteAirports('/pqc/DAD/PQC/C')).toEqual(['PQC', 'DAD']);
    expect(enrouteAirports('')).toEqual([]);
  });
});
