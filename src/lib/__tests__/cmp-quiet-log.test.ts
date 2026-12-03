import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { patchCmpQuietLogPage } from '../cmp-quiet-log';

describe('patchCmpQuietLogPage', () => {
  const html = readFileSync('src/tool/page.html', 'utf8');
  const out = patchCmpQuietLogPage(html);

  it('removes the repeated crew and OFP background messages from the log', () => {
    expect(html).toContain('đã lấy đủ tổ bay cho');
    expect(html).toContain('chuyến chưa đọc được PDF');
    expect(out).not.toContain('đã lấy đủ tổ bay cho');
    expect(out).not.toContain('chuyến chưa đọc được PDF');
  });

  it('keeps the crew chip and the weight repaint', () => {
    expect(out).toContain('crewStat("done", want.length, want.length, n);\n}');
    expect(out).toContain('  if(seq === wSeq){\n    paintEstBang();\n  }');
  });
});
