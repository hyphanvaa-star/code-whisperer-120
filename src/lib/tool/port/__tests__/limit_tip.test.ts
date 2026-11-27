import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { patchLimitTipPage } from '../limit_tip';

describe('LIMIT hover cards', () => {
  const page = readFileSync('src/tool/page.html', 'utf8');
  const patched = patchLimitTipPage(page);
  it('applies to the original page and keeps the script valid', () => {
    expect(patched).toContain('return limPopShow(ev, meta, warns);');
    const start = patched.indexOf('\nfunction limPopParts');
    const body = patched.slice(start, patched.indexOf('function showLimitTip', start));
    expect(() => new Function(body)).not.toThrow();
  });
});
