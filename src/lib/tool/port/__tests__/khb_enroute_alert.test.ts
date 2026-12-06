import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { enrouteWxPack, enrouteHitsFor, spanMeets, patchKhbEnrouteAlertPage } from '../khb_enroute_alert';
import { patchKhbAirportHoverPage } from '../khb_airport_hover';
import { patchKhbAirportWxPage } from '../khb_airport_wx';
import { srEvaluate } from '../../../special-rules.js';

describe('ENROUTE ALT weather highlight', () => {
  it('one airport with bad weather turns the cell red and names it', () => {
    const p = enrouteWxPack([{ code: 'DAD', pack: { status: 'ok' } }, { code: 'HKG', pack: { status: 'bad', why: 'TEMPO TSRA' } }]);
    expect(p?.status).toBe('bad');
    expect(p?.why).toContain('HKG');
    expect(p?.why).not.toContain('DAD');
  });
  it('good weather everywhere leaves the cell unmarked', () => {
    expect(enrouteWxPack([{ code: 'DAD', pack: { status: 'ok' } }, { code: 'BKI', pack: null }])).toBeNull();
  });
  it('NIL TAF is reported only when no airport is bad', () => {
    expect(enrouteWxPack([{ code: 'BKI', pack: { status: 'nil' } }])?.status).toBe('nil');
    expect(enrouteWxPack([{ code: 'BKI', pack: { status: 'nil' } }, { code: 'UPG', pack: { status: 'bad' } }])?.status).toBe('bad');
  });
});

describe('ENROUTE ALT limits', () => {
  it('hover card lists only the hovered airport', () => {
    const list = [{ sev: 'critical', why: 'ENR HUI: CLOSED' }, { sev: 'warning', why: 'ENR DAD có curfew' }];
    expect(enrouteHitsFor(list, 'HUI')).toEqual([list[0]]);
    expect(enrouteHitsFor(list, 'HU')).toEqual([]);
    expect(enrouteHitsFor(list, '')).toEqual([]);
  });
  it('curfew is compared with the whole ETD→ETA span', () => {
    const night = (hm: number) => hm >= 17 * 60; // 1700→2359
    expect(spanMeets(10 * 60, 16 * 60, night)).toBe(false);
    expect(spanMeets(15 * 60, 18 * 60, night)).toBe(true);
    expect(spanMeets(23 * 60, 2 * 60, night)).toBe(true);
    expect(spanMeets(null, 16 * 60, night)).toBeNull();
  });
  it('an airport banned in any role is critical as en-route alternate; alternate-only bans are not', () => {
    const f = { reg: 'VN-A123', ac: 'A321', dep: 'SGN', dest: 'ICN', ralts: ['HUI'] };
    const any = srEvaluate({ rule: 'NO_ANY_ROLE', acs: ['REG:VN-A123'], apts: ['HUI'] }, f, []);
    expect(any).toHaveLength(1);
    expect(any[0]).toMatchObject({ role: 'RALT', sev: 'critical' });
    expect(srEvaluate({ rule: 'NO_DEST_ALT', acs: ['REG:VN-A123'], apts: ['HUI'] }, f, [])).toEqual([]);
  });
});

describe('ENROUTE ALT page patch', () => {
  it('every replacement lands on the patched tool page', () => {
    const base = patchKhbAirportWxPage(patchKhbAirportHoverPage(readFileSync('src/tool/page.html', 'utf8')
      .replace('function ftWatchTaf(el, pack){', 'function ftWatchTaf(el, source){\n  const pack = typeof source === "function" ? source() : source;')));
    const html = patchKhbEnrouteAlertPage(base);
    for (const s of ['alt2: [], route: []', 'places.push(["route", c, "ENR"])', 'ftSpanMeets(ftHm(st.utc)', 'RALT:"route"', 'ralts: ftRalts, etops', '|| key === "route"))',
      'td._ftWxSrc = () => ftEnrouteWxPack', 'td._ftAirportLimits = () => ftEnrouteHitsFor', '[data-ft-airport-hover],#wrapFplText [data-ft-enroute-hover]', '[data-ft-airport-hover],[data-ft-enroute-hover]")){ inp.removeAttribute'])
      expect(html, s).toContain(s);
  });
});
