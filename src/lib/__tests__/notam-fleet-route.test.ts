import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { patchNotamFleetRoutePage } from '../notam-fleet-route';

const html = patchNotamFleetRoutePage(readFileSync('src/tool/page.html', 'utf8'));
const functions = html.slice(html.indexOf('function nmSelectFleetRoute('), html.indexOf('function nmJumpNotam('));

function click(flightId: string, polygon: boolean, tracking = false) {
  const state = {
    nmData: { fleet: true, tracks: { '761': {}, '762': {}, '1311': {} }, places: [{ code: 'VDPP', notams: [{ ident: 'A0146/26' }] }] },
    nmTrackData: null,
    nmGroup: tracking ? 'track' : 'fleet', NM_GROUP_TRACK: 'track',
    nmFleetOn: { '761': false, '762': false, '1311': true },
    nmPick: 'VDPP', nmFocusIdent: '', nmShowDropped: false,
    nmDrawFleetRoutes: () => {}, nmDrawTrack: () => {},
    nmHitLayers: polygon ? { 'A0146/26': [{}] } : {},
    window: {}, $: () => null,
    nmResolveFleetId: (id: string) => id,
    nmMapIsTrack: () => tracking,
    nmRender: () => { rendered.push({ ...state.nmFleetOn }); },
    nmFocusLayers: () => { focused++; }, nmBlinkLayers: () => {},
    nmFlashFleetNotam: () => true, nmFlashTrackNotam: () => true,
    nmFocusMap: () => {}, setTimeout: () => {},
  };
  const rendered: typeof state.nmFleetOn[] = [];
  let focused = 0;
  runInNewContext(functions + `\nnmShowNotam("VDPP", "A0146/26", ${JSON.stringify(flightId)});`, state);
  return { state, rendered, focused };
}

describe('Fleet NOTAM route selection', () => {
  it('selects VJC761 before rendering even when ATS NOTAM polygon already exists', () => {
    const result = click('761', true);
    expect(result.rendered[0]).toEqual({ '761': true, '762': false, '1311': false });
    expect(result.focused).toBe(1);
  });
  it('selects VJC762 independently for the same NOTAM', () => {
    expect(click('762', true).state.nmFleetOn).toEqual({ '761': false, '762': true, '1311': false });
  });
  it('continues to select the correct route without a polygon', () => {
    expect(click('761', false).state.nmFleetOn).toEqual({ '761': true, '762': false, '1311': false });
  });
  it('does not replace fleet selection in single-flight tracking', () => {
    expect(click('761', true, true).state.nmFleetOn).toEqual({ '761': false, '762': false, '1311': true });
  });
  it('does not select another flight when the requested route is missing', () => {
    expect(click('unknown', true).state.nmFleetOn).toEqual({ '761': false, '762': false, '1311': true });
  });
});