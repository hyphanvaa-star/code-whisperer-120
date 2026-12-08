import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { describe, expect, it } from 'vitest';
import { patchKhbDuplicateFlightsPage } from '../khb_duplicate_flights';

const html = patchKhbDuplicateFlightsPage(readFileSync('src/tool/page.html', 'utf8'));
const start = html.indexOf('function ftDigits(');
const script = html.slice(start, html.indexOf('$("ftApplyExtra")', start) < 0 ? html.indexOf('$("#ftApplyExtra")', start) : html.indexOf('$("ftApplyExtra")', start));
const ala = { id: 1, flt: '32', date: '09/12/26', dep: 'ALA', arr: 'HAN', etd: '07:00' };
const prg = { id: 2, flt: '32', date: '08/12/26', dep: 'PRG', arr: 'ALA', etd: '18:25' };

function setup() {
  const edits: Record<string, Record<string, unknown>> = {};
  const blanks: Record<number, { flt?: string }> = {};
  const context = {
    ftRows: [] as Array<typeof ala | null>, ftCatalog: [ala, prg], ftBlank: blanks,
    ftApplying: false, ftFocusAt: -1,
    ftPasteItems: (raw: string) => raw.trim().split(/\s+/).map(flt => ({ flt })),
    ftSt: (row: typeof ala) => edits[String(row.id)] ?? (edits[String(row.id)] = {}),
    ftBlankSt: (at: number) => blanks[at] ?? (blanks[at] = {}),
    ftRender: () => {}, ftCountLine: () => {}, ftFillIdent: () => {},
    ftRouteNo: () => '1', ftBindTaf: async () => {}, $: () => ({ textContent: '' }),
  };
  const apply = (raw: string, at: number) => runInNewContext(script + `;ftApplyFlt(${JSON.stringify(raw)}, ${at}, true);`, context);
  const pick = (at: number, id: number) => runInNewContext(script + `;ftPickMate(${at}, ${id});`, context);
  return { context, edits, apply, pick };
}

describe('repeated VJ32 numbers in Flight Planning', () => {
  it('accepts 32 then 32 without deleting the first sector', () => {
    const h = setup(); h.apply('32', 0); h.apply('32', 1);
    expect(h.context.ftRows.map(row => row?.dep + '-' + row?.arr)).toEqual(['ALA-HAN', 'PRG-ALA']);
  });
  it('keeps both occurrences when pasting 32 32 together', () => {
    const h = setup(); h.apply('32 32', 0);
    expect(h.context.ftRows.map(row => row?.id)).toEqual([1, 2]);
  });
  it('changing the first row to PRG-ALA swaps sectors without losing either row or its edits', () => {
    const h = setup(); h.apply('32 32', 0);
    h.context.ftSt(ala)['pay'] = '24378'; h.context.ftSt(prg)['pay'] = '21660';
    h.pick(0, 2);
    expect(h.context.ftRows.map(row => row?.id)).toEqual([2, 1]);
    expect(h.edits['1']?.['pay']).toBe('24378');
    expect(h.edits['2']?.['pay']).toBe('21660');
  });
  it('keeps excess typed numbers pending instead of removing existing sectors', () => {
    const h = setup(); h.apply('32 32 32', 0);
    expect(h.context.ftRows.map(row => row?.id)).toEqual([1, 2]);
    expect(h.context.ftBlank[2]?.flt).toBe('32');
  });
});