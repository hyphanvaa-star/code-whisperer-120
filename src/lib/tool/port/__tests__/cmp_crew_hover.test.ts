import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { cmpCrewExcelDisplay, patchCmpCrewHoverPage } from '../cmp_crew_hover';

const dhdCaptain = '-NGUYEN DAI QUANG MINH(FO) 17379; -SHAKIB M SH BESISO(CP, DHD) 11971';

describe('Compare Crew hover DHD presentation', () => {
  it('keeps a CP marked DHD out of the operating crew', () => {
    const view = cmpCrewExcelDisplay(dhdCaptain);
    expect(view.working.map(person => person.id)).toEqual(['17379']);
    expect(view.dhd.map(person => person.id)).toEqual(['11971']);
  });

  it('reports CAPT empty when the only Excel captain is DHD', () => {
    expect(cmpCrewExcelDisplay(dhdCaptain).missingCaptain).toBe(true);
  });

  it('explains why Crew cannot be sent to FliteBrief without a working captain', () => {
    expect(cmpCrewExcelDisplay(dhdCaptain).lockReason).toBe(
      'Excel thiếu Cơ trưởng làm việc — nút Crew bị khóa, không thể gửi FliteBrief.',
    );
  });

  it('keeps a working CP+ as captain while separating another DHD pilot', () => {
    const view = cmpCrewExcelDisplay('-BUI ANH KHOA(CP+) 11332; -YIN KOK JING(FO, DHD) 9727');
    expect(view.missingCaptain).toBe(false);
    expect(view.working.map(person => person.id)).toEqual(['11332']);
    expect(view.dhd.map(person => person.id)).toEqual(['9727']);
  });

  it('does not invent a missing-captain warning for an empty source', () => {
    const view = cmpCrewExcelDisplay('');
    expect(view.missingCaptain).toBe(false);
    expect(view.lockReason).toBe('');
  });

  it('patches the real Compare page with the CAPT-empty and lock explanations', () => {
    const patched = patchCmpCrewHoverPage(readFileSync('src/tool/page.html', 'utf8'));
    expect(patched).toContain('CAPT: — (Trống)');
    expect(patched).toContain('DHD — không tính vào tổ bay làm việc');
    expect(patched).toContain('Excel thiếu Cơ trưởng làm việc — nút Crew bị khóa');
  });
});
