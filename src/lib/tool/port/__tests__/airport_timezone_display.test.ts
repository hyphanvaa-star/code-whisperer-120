import { describe, expect, it } from 'vitest';
import { formatAirportTimezone, patchAirportTimezoneDisplayPage } from '../airport_timezone_display';
import { runInNewContext } from 'node:vm';

describe('numeric airport time-zone presentation', () => {
  it('converts ICT to UTC+7', () => {
    expect(formatAirportTimezone('ICT')).toBe('UTC+7');
  });
  it('keeps explicit numeric offsets including fractional and negative hours', () => {
    expect(formatAirportTimezone('GMT + 7')).toBe('UTC+7');
    expect(formatAirportTimezone('UTC+05:30')).toBe('UTC+5:30');
    expect(formatAirportTimezone('-0330')).toBe('UTC-3:30');
    expect(formatAirportTimezone('GMT')).toBe('UTC+0');
  });
  it('respects the source standard/daylight designation', () => {
    expect(formatAirportTimezone('JST')).toBe('UTC+9');
    expect(formatAirportTimezone('AEDT', '10:00')).toBe('UTC+11');
    expect(formatAirportTimezone('ACST')).toBe('UTC+9:30');
  });
  it('resolves ambiguous names by airport and never guesses unknown offsets', () => {
    expect(formatAirportTimezone('IST', '05:30')).toBe('UTC+5:30');
    expect(formatAirportTimezone('CST', '08:00')).toBe('UTC+8');
    expect(formatAirportTimezone('CST', '-06:00')).toBe('UTC-6');
    expect(formatAirportTimezone('CST')).toBe('—');
    expect(formatAirportTimezone('', '07:00')).toBe('—');
    expect(formatAirportTimezone('UTC+15')).toBe('—');
  });
  it('the injected formatter resolves IATA and ICAO offsets without importing browser modules', () => {
    const html = patchAirportTimezoneDisplayPage('<head></head>');
    const script = html.match(/<script>([\s\S]*?)<\/script>/)?.[1];
    if (!script) throw new Error('Formatter script missing');
    const window: { airportTimezoneDisplay?: (value: string, code: string) => string } = {};
    runInNewContext(script, { window });
    expect(window.airportTimezoneDisplay?.('ICT', 'VVTS')).toBe('UTC+7');
    expect(window.airportTimezoneDisplay?.('IST', 'DEL')).toBe('UTC+5:30');
    expect(window.airportTimezoneDisplay?.('CST', 'ZBAA')).toBe('UTC+8');
  });
});