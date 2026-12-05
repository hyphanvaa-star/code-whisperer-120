import { describe, expect, it } from 'vitest';
import source from './fixtures/airport_profiles_source.json';
import { airportBrief, AIRPORT_BATCH, AIRPORT_SECTIONS, airportArffCat, airportCanSave, airportChanges, airportEditableKeys, airportEffective, airportMerge, airportSummary, parseAirportPack, type AirportRow } from '../airport_info';
const pack = parseAirportPack(source);
const vvts = pack.profiles.find(a => a.icao === 'VVTS');
if (!vvts) throw new Error('VVTS fixture missing');
const row: AirportRow = {icao:'VVTS',profile:vvts,overrides:{},revision:1,capture_date:vvts.capture_date};
describe('Airport Info reference import', () => {
  it('imports all 136 unique airports', () => {
    expect(pack.errors).toEqual([]);
    expect(pack.profiles).toHaveLength(136);
    expect(new Set(pack.profiles.map(a => a.icao)).size).toBe(136);
  });
  it('keeps 331 source runway ends without inventing missing ends', () => {
    const ends=pack.profiles.reduce((n,a)=>n+new Set(Object.keys(a.fields).filter(k=>k.startsWith('runway.')).map(k=>k.split('.')[1])).size,0);
    expect(ends).toBe(331);
  });
  it('retains 22 airports with no runway section', () => {
    expect(pack.profiles.filter(a=>!airportSummary(a).has_runways)).toHaveLength(22);
    expect(pack.profiles.find(a=>a.icao==='VVVT')?.icao).toBe('VVVT');
  });
  it('keeps VVTS 07R TORA 3828 m independently',()=>expect(vvts.fields['runway.07R.TORA']).toBe('3,828 m'));
  it('keeps VVTS 07R LDA 3059 m, not the reciprocal 25L',()=>{
    expect(vvts.fields['runway.07R.LDA']).toBe('3,059 m');
    expect(vvts.fields['runway.25L.LDA']).toBe('3,828 m');
  });
  it('keeps VVTS 07R displaced threshold 769 m',()=>expect(vvts.fields['runway.07R.Displaced Threshold']).toBe('769 m'));
  it('keeps VVTS 07R PCR exactly',()=>expect(vvts.fields['runway.07R.PCR']).toBe('790/R/B/X/U'));
  it('preserves source length and runway grouping',()=>{
    expect(vvts.fields['runway.07R.length']).toBe('3,828 m');
    expect(vvts.fields['runway.07R.pair']).toBe('07R/25L');
    expect(vvts.fields['overview.arff']).toBe('9');
  });
  it('never retains stale NOTAM snapshots',()=>expect(pack.profiles.some(p=>Object.hasOwn(p.raw_sections,'NOTAMS'))).toBe(false));
  it('leaves unknown empty rather than making zero',()=>expect(vvts.fields['runway.07R.PCN']).toBeUndefined());
  it('preserves fuel None for verification',()=>expect(vvts.fields['overview.fuel']).toBe('None'));
  it('preserves old values for missing and Unknown imports',()=>{
    const merged=airportMerge(row,{...vvts,fields:{'overview.arff':'Unknown'}},AIRPORT_SECTIONS);
    expect(merged.fields['overview.arff']).toBe('9');
    expect(merged.fields['runway.07R.LDA']).toBe('3,059 m');
  });
  it('does not overwrite unselected sections',()=>{
    const merged=airportMerge(row,{...vvts,fields:{'overview.arff':'10','runway.07R.LDA':'1 m'}},['overview']);
    expect(merged.fields['overview.arff']).toBe('10');expect(merged.fields['runway.07R.LDA']).toBe('3,059 m');
  });
  it('does import selected runway updates',()=>{
    expect(airportMerge(row,{...vvts,fields:{'runway.07R.LDA':'3,060 m'}},['runways']).fields['runway.07R.LDA']).toBe('3,060 m');
  });
  it('keeps manual overrides after a new source import',()=>{
    const manual={...row,overrides:{'overview.arff':'8'}};
    const merged=airportMerge(manual,{...vvts,fields:{...vvts.fields,'overview.arff':'10'}},AIRPORT_SECTIONS);
    expect(airportEffective({...manual,profile:merged}).fields['overview.arff']).toBe('8');
    expect(merged.fields['overview.arff']).toBe('10');
  });
  it('repeated imports have no value changes',()=>expect(airportChanges(row,airportMerge(row,vvts,AIRPORT_SECTIONS))).toEqual([]));
  it('rejects an older capture date',()=>{
    expect(airportCanSave(true,1,1,'2026-12-04','2026-12-03')).toBe('older');
    expect(airportMerge(row,{...vvts,capture_date:'2026-12-03'},AIRPORT_SECTIONS)).toEqual(vvts);
  });
  it('rejects a revision conflict',()=>expect(airportCanSave(true,2,1,'2026-12-04','2026-12-04')).toBe('conflict'));
  it('forbids dispatcher writes',()=>expect(airportCanSave(false,1,1,'2026-12-04','2026-12-04')).toBe('forbidden'));
  it('permits admin saves with current revision',()=>expect(airportCanSave(true,1,1,'2026-12-04','2026-12-04')).toBe('ready'));
  it('allows explicitly filling missing runway PCN',()=>expect(airportEditableKeys(vvts).has('runway.07R.PCN')).toBe(true));
  it('does not create manual fields for nonexistent runways',()=>expect(airportEditableKeys(vvts).has('runway.36R.PCN')).toBe(false));
  it('rejects invalid source dates',()=>expect(()=>parseAirportPack({...source,capture_date:'2026-02-30'})).toThrow());
  it('reports conflicting runway source values',()=>{
    const sample=source.airports.find(a=>a.icao==='VVTS');if(!sample)throw new Error('missing source');
    const changed=structuredClone(sample);const end=changed.runway_ends.find(a=>a.runway_end==='07R');if(!end)throw new Error('missing runway');
    end.fields.LDA='1 m';expect(parseAirportPack({capture_date:source.capture_date,airports:[changed]}).errors.some(e=>e.includes('LDA'))).toBe(true);
  });
  it('reads the leading RFFS category from free-text ARFF',()=>{
    expect(airportArffCat('9')).toBe(9);
    expect(airportArffCat('7, CAT 8 O/R.')).toBe(7);
    expect(airportArffCat('Fire 6 Mon-Sun 2015-1115Z.')).toBe(6);
    expect(airportArffCat('YES, CAT 10')).toBe(10);
  });
  it('gives no RFFS category for US index letters or unknown text',()=>{
    expect(airportArffCat('E')).toBeNull();
    expect(airportArffCat('YES, To be issued later')).toBeNull();
    expect(airportArffCat('')).toBeNull();
  });
  it('skips local non-ICAO identifiers instead of failing the batch',()=>{
    const p=parseAirportPack({capture_date:'2026-12-04',airports:[{icao:'5KE',airport_name:'Ketchikan Harbor'},{icao:'VVTS',airport_name:'Tan Son Nhat'}]});
    expect(p.skipped).toEqual(['5KE']);expect(p.errors).toEqual([]);expect(p.profiles.map(a=>a.icao)).toEqual(['VVTS']);
  });
  it('keeps runway ends with a source suffix and drops seaplane lanes',()=>{
    const end=(runway_end:string)=>({runway_end,fields:{TORA:'800 m'}});
    const p=parseAirportPack({capture_date:'2026-12-04',airports:[{icao:'EBAW',runway_ends:[end('11G'),end('29G'),end('NE'),end('SW')]}]});
    expect(p.errors).toEqual([]);
    expect(p.profiles[0]?.fields['runway.11G.TORA']).toBe('800 m');
    expect(Object.keys(p.profiles[0]?.fields||{}).some(k=>k.startsWith('runway.NE'))).toBe(false);
  });
  it('still rejects an impossible runway number',()=>{
    expect(parseAirportPack({capture_date:'2026-12-04',airports:[{icao:'EBAW',runway_ends:[{runway_end:'40L',fields:{}}]}]}).errors).toHaveLength(1);
  });
  it('rejects a batch above the per-request limit',()=>{
    expect(()=>parseAirportPack({capture_date:'2026-12-04',airports:Array.from({length:AIRPORT_BATCH+1},()=>({icao:'VVTS'}))})).toThrow();
  });
});

describe('airport hover card', () => {
  it('lists each physical runway once with the stored values', () => {
    const b = airportBrief({ icao: 'VVTS', iata: 'SGN', airport_name: 'Tan Son Nhat', country: 'Vietnam', capture_date: '2026-12-04', source_url: '', raw_sections: {},
      fields: { 'overview.elevation': '33 ft', 'overview.arff': '9', 'runway.07L.pair': '07L/25R', 'runway.25R.pair': '07L/25R', 'runway.07L.length': '3048 m', 'runway.07L.width': '45 m', 'runway.07L.surface': 'Concrete',
        'runway.07R.pair': '07R/25L', 'runway.25L.pair': '07R/25L', 'runway.07R.length': '3800 m' } });
    expect(b.runways).toEqual([{ pair: '07L/25R', size: '3048 × 45 m', surface: 'Concrete' }, { pair: '07R/25L', size: '3800 m', surface: '' }]);
    expect([b.elevation, b.arff, b.ta]).toEqual(['33 ft', '9', '']);
  });
});
