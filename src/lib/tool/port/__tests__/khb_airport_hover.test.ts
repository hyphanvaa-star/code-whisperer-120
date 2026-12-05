import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { patchKhbAirportHoverPage, tafHtml } from '../khb_airport_hover';
import { airportBriefIcao } from '../airport_info';
import { icaoFromIata } from '../airport_icao';

describe('KHB combined airport hover', () => {
  const source = readFileSync('src/routes/tool-page.ts', 'utf8');
  const start = source.indexOf('function ftWatchTaf(el, source){');
  const end = source.indexOf('\nfunction ftWatchTaf', start + 1);
  const patched = patchKhbAirportHoverPage(source.slice(start, end > start ? end : undefined));
  const helperStart = patched.indexOf('function ftAirportCode');
  const helper = patched.slice(helperStart, patched.indexOf('function ftWatchTaf',helperStart));
  it.each(['dep','arr','talt','alt1','alt2'])('retains current %s limits with weather', (role) => {
    const tip = document.createElement('div');
    let current = [{sev:'critical',why:role + ' HUI restriction'}];
    const el = {_ftAirportLimits:() => current};
    const context = {document, tafTipEl:() => tip, moveTafTip:() => {},
      showLimitTip:(_:unknown,meta:string,limits:{text:string}[]) => {tip.textContent=meta + limits.map(x=>x.text).join('');}};
    runInNewContext(helper + ';ftShowAirportTip({},el,{raw:"TAF VVPC"},"missing")',{...context,el});
    expect(tip.textContent).toBe('Giới hạn sân bay' + role + ' HUI restrictionTAFTAF VVPC');
    current=[];
    runInNewContext(helper + ';ftShowAirportTip({},el,null,"missing")',{...context,el});
    expect(tip.textContent).toBe('TAFmissing');
  });
  it('puts the Airport Info card above limits and weather once the code is known, and nothing for an unknown code', () => {
    const tip = document.createElement('div');
    const brief = {icao:'VVTS',iata:'SGN',name:'Tan Son Nhat',country:'Vietnam',elevation:'33 ft',ta:'',arff:'9',timezone:'',runways:[{pair:'07L/25R',size:'3048 × 45 m',surface:'Concrete'}]};
    const cell = (value:string) => ({_ftAirportLimits:() => [], querySelector:() => ({value}), isConnected:true, matches:() => false});
    const context = {document, window:{__ftApBrief:{SGN:brief,XXX:{none:true}}}, tafTipEl:() => tip, moveTafTip:() => {},
      showLimitTip:() => {}};
    runInNewContext(helper + ';ftShowAirportTip({},el,{},"missing")',{...context,el:cell('sgn')});
    const pop = tip.firstElementChild;
    expect(pop?.firstElementChild?.className).toBe('ft-airport-info');
    expect(pop?.firstElementChild?.textContent).toBe('VVTSSGNTan Son NhatVietnamELEV33 ftRFFS907L/25R3048 × 45 mConcrete');
    expect(pop?.lastElementChild?.className).toBe('ft-airport-weather');
    expect(pop?.lastElementChild?.textContent).toBe('TAFmissing');
    runInNewContext(helper + ';ftShowAirportTip({},el,{},"missing")',{...context,el:cell('XXX')});
    expect(tip.querySelector('.ft-airport-info')).toBeNull();
  });
  it('colours a TAF without changing its words, starting each change group on a new line', () => {
    const html = tafHtml([{text:'TAF VVTS 041100Z 0412/0518'},{text:' 17008KT 9999 SCT020',hit:true},{text:' TEMPO 0507/0511 5000 TSRA FEW017CB PROB30 TEMPO 0600/0603 <b>='}], '');
    const box = document.createElement('div'); box.innerHTML = html;
    expect(box.textContent).toBe('TAF VVTS 041100Z 0412/0518 17008KT 9999 SCT020 \nTEMPO 0507/0511 5000 TSRA FEW017CB \nPROB30 TEMPO 0600/0603 <b>=');
    expect(box.querySelector('.hit')?.textContent).toBe(' 17008KT 9999 SCT020');
    expect([...box.querySelectorAll('.tf-bad')].map(x => x.textContent)).toEqual(['TSRA','FEW017CB']);
    expect([...box.querySelectorAll('.tf-hd')].map(x => x.textContent)).toEqual(['TAF','VVTS']);
    expect(box.querySelector('.tf-wd')?.textContent).toBe('17008KT');
    expect(tafHtml([], 'Không tải được; bấm lại')).toBe('Không tải được; bấm lại');
  });
  it('resolves an IATA code to its catalogue ICAO even when the catalogue row has no IATA', () => {
    expect(airportBriefIcao('ICN', [], icaoFromIata)).toBe('RKSI');
    expect(airportBriefIcao('BLR', [], icaoFromIata)).toBe('VOBL');
    expect(airportBriefIcao('SGN', ['VVTS'], () => '')).toBe('VVTS');
    expect(airportBriefIcao('RKSI', [], () => '')).toBe('RKSI');
    expect(airportBriefIcao('QQQ', [], icaoFromIata)).toBe('');
    expect(airportBriefIcao('ABC', ['AAAA','BBBB'], () => '')).toBe('');
  });
});
