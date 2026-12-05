import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { patchKhbAirportHoverPage } from '../khb_airport_hover';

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
      showTafTip:() => {tip.textContent='TAF VVPC';},
      showLimitTip:(_:unknown,meta:string,limits:{text:string}[]) => {tip.textContent=meta + limits.map(x=>x.text).join('');}};
    runInNewContext(helper + ';ftShowAirportTip({},el,{},"missing")',{...context,el});
    expect(tip.textContent).toBe('Giới hạn sân bay' + role + ' HUI restrictionTAF VVPC');
    current=[];
    runInNewContext(helper + ';ftShowAirportTip({},el,null,"missing")',{...context,el});
    expect(tip.textContent).toBe('TAF VVPC');
  });
  it('puts the Airport Info card above limits and weather once the code is known, and nothing for an unknown code', () => {
    const tip = document.createElement('div');
    const brief = {icao:'VVTS',iata:'SGN',name:'Tan Son Nhat',country:'Vietnam',elevation:'33 ft',ta:'',arff:'9',timezone:'',runways:[{pair:'07L/25R',size:'3048 × 45 m',surface:'Concrete'}]};
    const cell = (value:string) => ({_ftAirportLimits:() => [], querySelector:() => ({value}), isConnected:true, matches:() => false});
    const context = {document, window:{__ftApBrief:{SGN:brief,XXX:{none:true}}}, tafTipEl:() => tip, moveTafTip:() => {},
      showTafTip:() => {tip.textContent='TAF VVTS';}, showLimitTip:() => {}};
    runInNewContext(helper + ';ftShowAirportTip({},el,{},"missing")',{...context,el:cell('sgn')});
    expect(tip.firstElementChild?.className).toBe('ft-airport-info');
    expect(tip.firstElementChild?.textContent).toBe('VVTS / SGN · Tan Son Nhat · VietnamElev 33 ft  ·  RFFS 9RWY 07L/25R  3048 × 45 m  Concrete');
    expect(tip.lastElementChild?.textContent).toBe('TAF VVTS');
    runInNewContext(helper + ';ftShowAirportTip({},el,{},"missing")',{...context,el:cell('XXX')});
    expect(tip.querySelector('.ft-airport-info')).toBeNull();
  });
});
