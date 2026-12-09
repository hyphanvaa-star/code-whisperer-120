import { describe, expect, it } from 'vitest';
import { crewChangeMatches, patchKhbCrewSyncPage } from '../khb_crew_sync';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';

describe('VJ642 current FliteBrief crew', () => {
  const crew = [{username: 'VJC15399', job: {name: 'Captain'}}, {username: 'VJC7390', job: {name: 'First Officer'}}];
  it('already updated CPT 15399 is green without another write', () => {
    expect(crewChangeMatches(crew, 'Captain', '0859 SARNO SEMEN SOLINAP', '15399 ACHMAD PRAHERDI')).toBe(true);
  });
  it('already updated FO 7390 is green separately', () => {
    expect(crewChangeMatches(crew, 'First Officer', '1234 OLD PILOT', '7390 PHAN TIEN DAT')).toBe(true);
  });
  it('old pilot still present does not invalidate the matching new ID', () => {
    expect(crewChangeMatches([...crew, {username: 'VJC0859', job: {name: 'Captain'}}], 'Captain', '0859 OLD', '15399 NEW')).toBe(true);
  });
  it('ignores the role label but does not acknowledge deadheading CPT', () => {
    expect(crewChangeMatches(crew, 'First Officer', '0859 OLD', '15399 NEW')).toBe(true);
    expect(crewChangeMatches([{...crew[0], deadheading: true}], 'Captain', '0859 OLD', '15399 NEW')).toBe(false);
  });
});

describe('VJC628 FliteBrief Pilot role', () => {
  const captain = {username: 'VJC14906', job: {name: 'Captain'}};
  const fo = {username: 'VJC16113', job: {name: 'Pilot'}};
  it.each(['Pilot', 'First Officer', 'Co-Pilot', 'FO'])('confirms FO 16113 with job %s', name => {
    expect(crewChangeMatches([captain, {...fo, job: {name}}], 'First Officer', '1234 OLD PILOT', '16113 HUYNH TRONG HIEU')).toBe(true);
  });
  it('accepts string roles with harmless case and whitespace differences', () => {
    expect(crewChangeMatches([{...fo, job: '  first   officer  '}], 'First Officer', '', '16113 HUYNH TRONG HIEU')).toBe(true);
  });
  it('confirms either cell by ID regardless of Pilot or Captain labels', () => {
    expect(crewChangeMatches([fo], 'Captain', '', '16113 HUYNH TRONG HIEU')).toBe(true);
    expect(crewChangeMatches([captain], 'First Officer', '', '14906 BENJAMIN STUART SMITH')).toBe(true);
  });
  it('rejects wrong staff ID, deleted crew and deadheading Pilot', () => {
    expect(crewChangeMatches([fo], 'First Officer', '', '16114 OTHER PILOT')).toBe(false);
    expect(crewChangeMatches([{...fo, deleted_on: '2026-12-07'}], 'First Officer', '', '16113 HUYNH TRONG HIEU')).toBe(false);
    expect(crewChangeMatches([{...fo, deadheading: true}], 'First Officer', '', '16113 HUYNH TRONG HIEU')).toBe(false);
  });
  it('accepts the correct ID when the old pilot is also present', () => {
    expect(crewChangeMatches([fo, {username: 'VJC1234', job: {name: 'Pilot'}}], 'First Officer', '1234 OLD PILOT', '16113 HUYNH TRONG HIEU')).toBe(true);
  });
  it('confirms ID even when job metadata is incorrect or missing', () => {
    expect(crewChangeMatches([{...fo, job: 'Cabin Crew'}], 'First Officer', '', '16113 HUYNH TRONG HIEU')).toBe(true);
    expect(crewChangeMatches([{username: 'VJC16113'}], 'First Officer', '', '16113 HUYNH TRONG HIEU')).toBe(true);
  });
});

describe('VJC761 ID-only read-back', () => {
  const crew = [{username: 'VJC17610', job: {name: 'First Officer'}}, {username: 'VJC9515', job: {name: 'First Officer'}}];
  it('confirms CPT 9515 despite First Officer metadata and no PIC flag', () => {
    expect(crewChangeMatches(crew, 'Captain', '17610 PHAM NGUYEN DANG KHOA', '9515 TRINH TRUNG CHUNG')).toBe(true);
  });
  it('confirms FO 17610 independently', () => {
    expect(crewChangeMatches(crew, 'First Officer', '', '17610 PHAM NGUYEN DANG KHOA')).toBe(true);
  });
  it('rejects a different or missing target ID', () => {
    expect(crewChangeMatches(crew, 'Captain', '', '9516 OTHER PILOT')).toBe(false);
    expect(crewChangeMatches(crew, 'Captain', '', 'TRINH TRUNG CHUNG')).toBe(false);
  });
});

describe('KHB lightning actions', () => {
  const html = patchKhbCrewSyncPage(readFileSync('src/tool/page.html', 'utf8'));
  const start = html.indexOf('async function ftBoltClick(');
  const script = html.slice(start, html.indexOf('function ftMarkChg(', start));
  async function click(already: boolean){
    const urls: string[] = [];
    const c = {from: '0859 OLD', to: '15399 ACHMAD PRAHERDI', bolt: {textContent: ''}, done: false};
    const context = {ftChgOk: () => false, ftBoltPaint: () => {}, ftFbSync: () => {}, alert: () => {}, confirm: () => false,
      URLSearchParams, fetch: async (url: string) => {
        urls.push(url);
        return {json: async () => url === '/api/version/fbreg'
          ? {items: [{found: true, sector_id: 6422707, crew_checked: true, crew_changes: [{ok: already}]}]}
          : {remove: [{username: 'VJC0859'}], add: [{username: 'VJC15399'}]}};
      }};
    await runInNewContext(script + ';ftBoltClick({id:300,flt:"642",dep:"SGN",arr:"DAD"},{date:"27/10/26"},"cptText",change)', {...context, change: c});
    return {urls, c};
  }
  it('resolves spreadsheet row 300 to the true FliteBrief sector before preview', async () => {
    const {urls} = await click(false);
    expect(new URL(urls[1] ?? '', 'https://test.local').searchParams.get('sector_id')).toBe('6422707');
  });
  it('crew already updated turns green without preview or writing', async () => {
    const {urls, c} = await click(true);
    expect(urls).toEqual(['/api/version/fbreg']);
    expect(c.done).toBe(true);
  });
});