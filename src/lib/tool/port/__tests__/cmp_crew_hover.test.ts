import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { cmpCrewExcelDisplay, cmpOfpCrewStale, patchCmpCrewHoverPage } from '../cmp_crew_hover';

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

describe('Compare CREW flags an OFP that still prints the previous pilots', () => {
  const crewlist = '-GUPTA RAMAN(CP) 12176; -TRUONG MINH DUC(FO) 17405';
  const oldOfp = [{role:'CAPT',id:'11873',name:'KUNTJAHY'},{role:'FO',id:'15021',name:'CRUZ ALM'}];

  it('reports both OFP pilots when neither is in the current crew', () => {
    expect(cmpOfpCrewStale(oldOfp, crewlist)?.map(p => p.id)).toEqual(['11873','15021']);
  });

  it('reports nothing when the OFP carries the current crew', () => {
    expect(cmpOfpCrewStale([{role:'CAPT',id:'012176',name:'GUPTA RA'},{role:'FO',id:'17405',name:'TRUONG M'}], crewlist)).toEqual([]);
  });

  it('reports an OFP captain who is only DHD on the Crewlist', () => {
    expect(cmpOfpCrewStale([{role:'CAPT',id:'11971',name:'SHAKIB'}], '-A B(CP) 1802; -C D(FO) 17379; -SHAKIB(CP, DHD) 11971')?.map(p => p.id)).toEqual(['11971']);
  });

  it('never warns when the OFP crew or the reference IDs are unknown', () => {
    expect(cmpOfpCrewStale([], crewlist)).toBeNull();
    expect(cmpOfpCrewStale(undefined, crewlist)).toBeNull();
    expect(cmpOfpCrewStale(oldOfp, '')).toBeNull();
    expect(cmpOfpCrewStale(oldOfp, '-GUPTA RAMAN(CP); -TRUONG MINH DUC(FO) 17405')).toBeNull();
  });
});
