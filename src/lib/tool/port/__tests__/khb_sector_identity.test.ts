import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { describe, expect, it } from 'vitest';
import { patchKhbDuplicateFlightsPage } from '../khb_duplicate_flights';
import { khbSectorKey, patchKhbSectorIdentityPage, remapKhbSectors } from '../khb_sector_identity';

type Row = Record<string, unknown>;
const f = (id: number, flt: string, dep: string, arr: string, etd: string, reg = ''): Row => ({ id, flt, date: '09/12/26', dep, arr, etd, reg });

describe('sector key', () => {
  it('ignores the Crewlist row number and the callsign prefix', () => {
    expect(khbSectorKey(f(469, '363', 'DLI', 'SGN', '17:45'))).toBe(khbSectorKey(f(468, 'VJ363', 'dli', 'sgn', '17:45')));
    expect(khbSectorKey(f(467, '362', 'SGN', 'DLI', '16:00'))).not.toBe(khbSectorKey(f(467, '363', 'DLI', 'SGN', '17:45')));
  });
});

describe('re-addressing saved rows after AIMS shifts its lines', () => {
  it('6341 follows its sector from line 491 to 497 instead of becoming 805', () => {
    const catalog = [f(491, '805', 'SGN', 'BKK', '17:35', 'VN-A656'), f(497, '6341', 'SGN', 'HAN', '18:10', 'VN-A658')];
    const out = remapKhbSectors([f(491, '6341', 'SGN', 'HAN', '18:10', 'VN-A658')], { '491': { pay: '9000' } }, catalog, khbSectorKey);
    expect(out.rows[0]?.['id']).toBe(497);
    expect(out.rows[0]?.['flt']).toBe('6341');
    expect(out.edit['497']?.['pay']).toBe('9000');
    expect(out.edit['491']).toBeUndefined();
  });
  it('362 and 363 keep their own edits when both lines move by the same step', () => {
    const catalog = [f(468, '362', 'SGN', 'DLI', '16:00'), f(470, '363', 'DLI', 'SGN', '17:45')];
    const rows = [f(466, '362', 'SGN', 'DLI', '16:00'), f(468, '363', 'DLI', 'SGN', '17:45')];
    const out = remapKhbSectors(rows, { '466': { dep: 'SGN', arr: 'DLI' }, '468': { dep: 'DLI', arr: 'SGN' } }, catalog, khbSectorKey);
    expect(out.rows.map(r => r?.['id'])).toEqual([468, 470]);
    expect(out.edit['468']).toMatchObject({ dep: 'SGN', arr: 'DLI' });
    expect(out.edit['470']).toMatchObject({ dep: 'DLI', arr: 'SGN' });
  });
  it('a flight no longer in the Crewlist keeps its data but can never address another flight', () => {
    const out = remapKhbSectors([f(491, '6341', 'SGN', 'HAN', '18:10')], { '491': { rmk: 'x' } }, [f(491, '805', 'SGN', 'BKK', '17:35')], khbSectorKey);
    expect(out.rows[0]?.['id']).toBe(-1);
    expect(out.rows[0]?.['flt']).toBe('6341');
    expect(out.edit['-1']?.['rmk']).toBe('x');
  });
  it('edits saved for another sector are not handed to the row', () => {
    const out = remapKhbSectors([f(469, '363', 'DLI', 'SGN', '17:45')], { '469': { sk: khbSectorKey(f(1, '362', 'SGN', 'DLI', '')), dep: 'SGN' } }, [f(469, '363', 'DLI', 'SGN', '17:45')], khbSectorKey);
    expect(out.edit['469']).toBeUndefined();
  });
});

const html = patchKhbSectorIdentityPage(patchKhbDuplicateFlightsPage(readFileSync('src/tool/page.html', 'utf8')));
const stStart = html.indexOf('const ftSectorKey = ');
const stScript = html.slice(stStart, html.indexOf('function ftFillIdent(', stStart));
const start = html.indexOf('function ftDigits(');
const script = stScript + html.slice(start, html.indexOf('$("#ftApplyExtra")', start));

describe('typing a number over a row left from an older Crewlist', () => {
  it('363 shows DLI-SGN even when the old 362 row carried the same line number', () => {
    const f363 = f(469, '363', 'DLI', 'SGN', '17:45');
    const stale362 = f(469, '362', 'SGN', 'DLI', '16:00');
    const context: Record<string, unknown> = {
      ftRows: [stale362], ftCatalog: [f(467, '362', 'SGN', 'DLI', '16:00'), f363], ftBlank: {},
      ftEdit: { '469': { sk: khbSectorKey(stale362), date: '09/12/26', dep: 'SGN', arr: 'DLI', seq: '4', extra: '0' } },
      ftApplying: false, ftFocusAt: -1,
      ftPasteItems: (raw: string) => raw.trim().split(/\s+/).map(flt => ({ flt, seq: '' })),
      ftBlankSt: () => ({}), ftRender: () => {}, ftCountLine: () => {}, ftRouteNo: () => '1', ftBindTaf: async () => {},
      ftFillIdent: (st: Row, row: Row) => { st['date'] = row['date']; st['dep'] = row['dep']; st['arr'] = row['arr']; },
      $: () => ({ textContent: '' }),
    };
    runInNewContext(script + ';ftApplyFlt("363", 0, false);', context);
    const st = (context['ftEdit'] as Record<string, Row>)['469'];
    expect((context['ftRows'] as Row[])[0]?.['flt']).toBe('363');
    expect([st?.['dep'], st?.['arr']]).toEqual(['DLI', 'SGN']);
    expect(st?.['seq']).toBe('4');
  });
  it('lists repeated numbers from the live Crewlist, not from saved line numbers', () => {
    expect(html).toContain('const mates = ftFindAll(flight.flt);');
    expect(html).not.toContain('const ids = st.mateIds || [];');
  });
});
