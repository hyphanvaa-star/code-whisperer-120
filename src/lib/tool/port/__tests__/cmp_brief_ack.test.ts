// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { patchCmpValidationPage } from '../cmp_validation';

const patched = patchCmpValidationPage(readFileSync('src/tool/page.html', 'utf8'));
const from = patched.indexOf('const briefButton = document.createElement("button");');
const source = patched.slice(from, patched.indexOf('briefCell.appendChild(briefButton);', from));

function build(acks: Set<string>, done: Set<string>, replace = () => {}) {
  const actionRow = { sector_id: 387, reg: { old: 'VN-A640', new: 'VN-A668', changed: true } };
  const key = 'brief|387|VN-A640>VN-A668';
  const deps: Record<string, unknown> = { actionRow, actionFlight: { callsign: 'VJC387', reg: 'VN-A668' }, bsOpen: replace,
    vDoneKey: () => key,
    vPaintDone: (_k: string, _r: unknown, b: HTMLButtonElement) => { if (done.has(key)) { b.classList.add('done'); b.disabled = true; } },
    vMarkDone: (_k: string, _r: unknown, b: HTMLButtonElement) => { done.add(key); b.classList.add('done'); b.disabled = true; },
    cmpAckHas: (k: string) => acks.has(k), cmpAckAdd: (k: string) => { acks.add(k); } };
  return new Function(...Object.keys(deps), source + '\nreturn briefButton;')(...Object.values(deps)) as HTMLButtonElement & { _cmpAck: () => void; _cmpAcked: () => boolean };
}

describe('Đổi BF: Ack returns the button to its normal look', () => {
  it('Ack disables the button without the green "done" style, and stays so after a redraw', () => {
    const acks = new Set<string>(), done = new Set<string>();
    const b = build(acks, done);
    b.disabled = false;
    b._cmpAck();
    expect(b.disabled).toBe(true);
    expect(b.classList.contains('done')).toBe(false);
    const again = build(acks, done);
    expect(again.classList.contains('done')).toBe(false);
    expect(again._cmpAcked()).toBe(true);
    expect(done.size).toBe(0);
  });
  it('a completed briefing stays clickable until Ack, which survives a redraw without rerunning replacement', () => {
    const acks = new Set<string>(), done = new Set(['brief|387|VN-A640>VN-A668']);
    let replacements = 0;
    const b = build(acks, done, () => { replacements++; });
    expect(b.classList.contains('done')).toBe(true);
    expect(b.disabled).toBe(false);
    b.click();
    expect(b._cmpAcked()).toBe(true);
    expect(b.disabled).toBe(true);
    expect(b.classList.contains('done')).toBe(false);
    expect(replacements).toBe(0);
    const again = build(acks, done);
    expect(again.disabled).toBe(true);
    expect(again.classList.contains('done')).toBe(false);
  });
  it('successful completion immediately unlocks the Compare briefing button, but not other actions', () => {
    const start = patched.indexOf('function vMarkDone(kind, row, btn){');
    const fn = patched.slice(start, patched.indexOf('function vPaintDone(', start));
    const mark = new Function('vDone', 'vDoneAt', 'vDoneKey', fn + ';return vMarkDone;')(new Set(), new Map(), () => 'brief|387') as (kind: string, row: object, btn: HTMLButtonElement) => void;
    const b = build(new Set(), new Set());
    mark('brief', {}, b);
    expect(b.disabled).toBe(false);
    expect(b.classList.contains('done')).toBe(true);
    const other = document.createElement('button');
    mark('reg', {}, other);
    expect(other.disabled).toBe(true);
  });
  it('background repaint keeps completed BF clickable even when sources no longer differ, then respects Ack', () => {
    const start = patched.indexOf('  if(action){\n    action.row.reg.changed = state.changed;');
    const block = patched.slice(start, patched.indexOf('\n}\nfunction cmpRegRepaint', start));
    const repaint = new Function('action', 'state', 'f', block);
    const b = build(new Set(), new Set(['brief|387|VN-A640>VN-A668']));
    const action = { row: { reg: { changed: true } }, button: b };
    repaint(action, { changed: false }, { reg: 'VN-A668' });
    expect(b.disabled).toBe(false);
    b._cmpAck();
    repaint(action, { changed: true }, { reg: 'VN-A668' });
    expect(b.disabled).toBe(true);
    expect(b.classList.contains('done')).toBe(false);
  });
});
