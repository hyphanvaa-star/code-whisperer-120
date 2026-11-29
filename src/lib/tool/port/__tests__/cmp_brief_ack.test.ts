// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { patchCmpValidationPage } from '../cmp_validation';

const patched = patchCmpValidationPage(readFileSync('src/tool/page.html', 'utf8'));
const from = patched.indexOf('const briefButton = document.createElement("button");');
const source = patched.slice(from, patched.indexOf('briefCell.appendChild(briefButton);', from));

function build(acks: Set<string>, done: Set<string>) {
  const actionRow = { sector_id: 387, reg: { old: 'VN-A640', new: 'VN-A668', changed: true } };
  const key = 'brief|387|VN-A640>VN-A668';
  const deps: Record<string, unknown> = { actionRow, actionFlight: { callsign: 'VJC387', reg: 'VN-A668' }, bsOpen: () => {},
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
  it('a briefing that was really replaced keeps the green "done" style', () => {
    const b = build(new Set(), new Set(['brief|387|VN-A640>VN-A668']));
    expect(b.classList.contains('done')).toBe(true);
  });
  it('the row repaint keeps an acknowledged button disabled', () => {
    expect(patched).toContain('action.button.disabled = !state.changed || acked || action.button.classList.contains("done");');
  });
});
