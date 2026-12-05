import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { patchThemeRestorePage } from '../theme_restore';

describe('interface colour is remembered', () => {
  const html = patchThemeRestorePage(readFileSync('src/tool/page.html', 'utf8'));
  const start = html.indexOf('function saveTintLocal(id){');
  const code = html.slice(start, html.indexOf('function applyTint(id){', start));
  const run = async (account: unknown, local: string, pickFirst = '') => {
    const store = new Map<string, string>(local ? [['db-color-pick', local]] : []);
    const posts: string[] = [], applied: string[] = [];
    const ctx = { window: {} as Record<string, unknown>, THEMES: [{ id: 'sakura' }, { id: 'den' }], applied,
      localStorage: { setItem: (k: string, v: string) => store.set(k, v), removeItem: (k: string) => store.delete(k) },
      applyTint: (id: string) => applied.push(id),
      fetch: (_: string, init?: { body: string }) => { if (init) posts.push(init.body); return Promise.resolve({ json: () => Promise.resolve(account) }); } };
    runInNewContext(code + `;var _tintPick=${JSON.stringify(local || 'default')};syncAccountTint();${pickFirst ? `commitTint(${JSON.stringify(pickFirst)});` : ''}`, ctx);
    await new Promise(r => setTimeout(r, 0));
    return { saved: store.get('db-color-pick') ?? 'default', posts, applied };
  };
  it('a pick is saved in the browser and on the account', async () => {
    const r = await run({ ok: true, tint: null }, '', 'sakura');
    expect(r.saved).toBe('sakura');
    expect(r.posts).toEqual(['{"tint":"sakura"}']);
  });
  it('opening the web on another PC shows the colour saved on the account', async () => {
    const r = await run({ ok: true, tint: 'den' }, '');
    expect(r.saved).toBe('den');
    expect(r.applied).toEqual(['den']);
  });
  it('an account that never picked keeps what this browser shows, and unknown colours are ignored', async () => {
    expect((await run({ ok: true, tint: null }, 'sakura')).saved).toBe('sakura');
    expect((await run({ ok: true, tint: 'gone' }, 'sakura')).applied).toEqual([]);
  });
  it('a pick made while the account colour loads is kept', async () => {
    const r = await run({ ok: true, tint: 'den' }, '', 'sakura');
    expect(r.saved).toBe('sakura');
  });
  it('previewing the default swatch no longer forgets the saved colour', () => {
    const body = html.slice(html.indexOf('function applyTint(id){'), html.indexOf('function readSavedTheme(){'));
    expect(body).not.toContain('localStorage.removeItem');
    expect(html).toContain('syncAccountTint();');
  });
});
