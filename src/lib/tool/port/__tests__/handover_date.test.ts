import { afterEach, describe, expect, it, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { handoverToday, patchHandoverDatePage } from '../handover_date';

afterEach(() => vi.useRealTimers());

describe('handover date default', () => {
  it('uses 3 December 2026 at noon Hanoi time', () => {
    expect(handoverToday(new Date('2026-12-03T05:00:00Z'))).toBe('2026-12-03');
  });

  it('changes day at Hanoi midnight, not UTC midnight', () => {
    expect(handoverToday(new Date('2026-12-03T16:59:59Z'))).toBe('2026-12-03');
    expect(handoverToday(new Date('2026-12-03T17:00:00Z'))).toBe('2026-12-04');
  });

  it('opens with today instead of the saved October date, and resets next day', async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-03T05:00:00Z'));
    const html = patchHandoverDatePage(readFileSync('src/tool/page.html', 'utf8'));
    const document = globalThis.document.implementation.createHTMLDocument();
    document.body.innerHTML = '<input type="date" id="hoDate"><div id="hoMeta"></div>';
    const context = vm.createContext({
      document, Date, Intl, $: (selector: string) => document.querySelector(selector),
      hoReady: false, hoSaved: {}, HO_KEY: 'handover',
      hoFillDspList() {}, hoSetShift() {}, hoDefaultShift: () => 'NIGHT SHIFT',
      hoPaintMeta() {}, hoBlankSheet() {}, localStorage: { setItem() {} },
      fetch: async () => ({ ok: true, json: async () => ({ date: '2026-10-22' }) }),
    });
    for (const [start, end] of [
      ['function hoToday(){', 'function hoNormShift'],
      ['function hoFillHead(data){', 'function hoAddRow'],
      ['async function hoShow(){', 'async function hoLoadDsp'],
    ]) {
      if (!start || !end) throw new Error('Missing function boundaries');
      const from = html.indexOf(start);
      const to = html.indexOf(end, from);
      if (from < 0 || to <= from) throw new Error(`Missing ${start}`);
      vm.runInContext(html.slice(from, to), context);
    }
    const input = document.querySelector<HTMLInputElement>('#hoDate');
    if (!input) throw new Error('Missing date input');
    await vm.runInContext('hoShow()', context);
    expect(input.value).toBe('2026-12-03');
    input.value = '2026-12-02';
    vm.runInContext('hoFillHead(hoSaved)', context);
    expect(input.value).toBe('2026-12-02');
    vi.setSystemTime(new Date('2026-12-04T05:00:00Z'));
    await vm.runInContext('hoShow()', context);
    expect(input.value).toBe('2026-12-04');
  });
});