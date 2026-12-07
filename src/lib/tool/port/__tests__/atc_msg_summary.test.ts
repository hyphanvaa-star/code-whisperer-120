import { describe, expect, it } from 'vitest';
import { atcSummaryText, patchAtcMsgSummaryPage } from '../atc_msg_summary';

describe('CHG/DLA summary', () => {
  it('puts every flight message in order, one blank line apart', () => {
    expect(atcSummaryText(['(DLA-VJC630-VVTS1505-VVDN)\n', '(CHG-VJC136-VVTS1430-VVNB\n-13/VVTS1505)  ']))
      .toBe('(DLA-VJC630-VVTS1505-VVDN)\n\n(CHG-VJC136-VVTS1430-VVNB\n-13/VVTS1505)\n');
  });
  it('leaves out flights without a message', () => {
    expect(atcSummaryText(['(DLA-A)', '', undefined, '  ', '(DLA-B)'])).toBe('(DLA-A)\n\n(DLA-B)\n');
    expect(atcSummaryText([])).toBe('');
  });
  it('writes Notepad line ends on every line when asked', () => {
    expect(atcSummaryText(['(CHG-A\r\n-13/X)', '(DLA-B)'], '\r\n')).toBe('(CHG-A\r\n-13/X)\r\n\r\n(DLA-B)\r\n');
  });
  it('is injected once', () => {
    const once = patchAtcMsgSummaryPage('<body></body>');
    expect(once).toContain('id="atcMsgSummaryScript"');
    expect(patchAtcMsgSummaryPage(once)).toBe(once);
  });
});
