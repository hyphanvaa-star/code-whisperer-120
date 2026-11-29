import { describe, it, expect, vi } from 'vitest';
import { AVIWEB_PAUSED, AVIWEB_PAUSED_MESSAGE, aviwebPausedReply, isAviwebCall, patchAviwebPausePage } from '../aviweb_pause';

vi.mock('@/lib/tool/aviweb-plan.server', () => ({ createAviPlan: vi.fn(), executeAviPlan: vi.fn(), aviPlanStatus: vi.fn() }));
vi.mock('@/lib/tool/pcagent.server', () => ({ agentInfo: vi.fn(), agentOnline: vi.fn(), enqueue: vi.fn(), waitResult: vi.fn() }));
vi.mock('@/lib/tool/core/gantts.server', () => ({ loadFlights: vi.fn() }));
vi.mock('@/lib/tool/store.server', () => ({ getFile: vi.fn(), listFiles: vi.fn(), putFile: vi.fn(), getJson: vi.fn(), setJson: vi.fn() }));
vi.mock('@/lib/tool/creds.server', () => ({ env: vi.fn() }));
vi.mock('@/lib/tool/handlers/excel.server', () => ({}));

const PAGE = '<html><head></head><body><script>for(const kind of ["", "DLA", "CNL", "DLA AviWeb", "CHG AviWeb"]){ option.value = kind; option.textContent = kind || "Điện văn…"; }</script></body></html>';

describe('AviWeb pause switch', () => {
  it('is currently paused at the user request', () => {
    expect(AVIWEB_PAUSED).toBe(true);
  });

  it('answers with the pause notice only while paused', () => {
    expect(aviwebPausedReply(true)).toEqual({ error: AVIWEB_PAUSED_MESSAGE, paused: true });
    expect(aviwebPausedReply(false)).toBeNull();
  });

  it('blocks check, submit and CHG/DLA AviWeb calls but not ATC file reads', () => {
    for (const p of ['/api/atc/check', '/api/atc/submit', '/api/atc/aviweb/plan', '/api/atc/aviweb/execute']) expect(isAviwebCall(p)).toBe(true);
    for (const p of ['/api/atc/files', '/api/atc/fpl?flt=874', '/api/atc/upload', '/api/atc/reg-context?days=3', '/api/atcezfw/draft', '/api/fpltext/msg']) expect(isAviwebCall(p)).toBe(false);
  });

  it('keeps the AviWeb choices visible but locked while paused', () => {
    const missing: string[] = [];
    const out = patchAviwebPausePage(PAGE, true, missing);
    expect(missing).toEqual([]);
    expect(out).toContain('"DLA AviWeb", "CHG AviWeb"]');
    expect(out).toContain('if(/ AviWeb$/.test(kind)) option.disabled = true;');
    expect(out).not.toContain('display:none');
    expect(out).toContain('id="aviweb-pause"');
    expect(out).toContain('.cmp-two-avi');
  });

  it('leaves the page untouched when switched back on', () => {
    expect(patchAviwebPausePage(PAGE, false)).toBe(PAGE);
  });

  it('page guard refuses AviWeb requests without reaching the server and passes the rest through', async () => {
    const out = patchAviwebPausePage(PAGE, true);
    const js = out.slice(out.indexOf('<script id="aviweb-pause">') + 26, out.lastIndexOf('</script>'));
    const real = vi.fn(async () => new Response('{"ok":1}'));
    const win: Record<string, unknown> = { fetch: real };
    const listen = vi.fn(), warn = vi.fn();
    new Function('window', 'document', 'location', 'alert', 'Response', 'cmpAtcPaint', js)(win, { getElementById: () => null, addEventListener: listen }, { origin: 'https://app.local' }, warn, Response, vi.fn());
    const click = listen.mock.calls[0]![1] as (ev: unknown) => void;
    const ev = { target: { closest: () => ({ disabled: false }) }, preventDefault: vi.fn(), stopImmediatePropagation: vi.fn() };
    click(ev);
    expect(ev.stopImmediatePropagation).toHaveBeenCalled();
    expect(warn).toHaveBeenCalledWith(AVIWEB_PAUSED_MESSAGE);
    const fetchFn = win['fetch'] as (u: string, o?: unknown) => Promise<Response>;
    expect(await (await fetchFn('/api/atc/check', { method: 'POST' })).json()).toEqual({ error: AVIWEB_PAUSED_MESSAGE, paused: true });
    expect(await (await fetchFn('https://app.local/api/atc/aviweb/execute')).json()).toMatchObject({ paused: true });
    expect(real).not.toHaveBeenCalled();
    await fetchFn('/api/atc/files');
    expect(real).toHaveBeenCalledTimes(1);
    await expect((win['__aviwebOpen'] as () => Promise<void>)()).rejects.toThrow(AVIWEB_PAUSED_MESSAGE);
  });

  it('server refuses every AviWeb route and job while paused', async () => {
    const { routes, jobs } = await import('../../handlers/atc.server');
    const ctx = { request: new Request('https://app.local/api', { method: 'POST', body: '{"callsigns":["VJC874"],"path":"atc/a.txt"}' }) } as never;
    for (const key of ['POST /api/atc/check', 'POST /api/atc/submit', 'POST /api/atc/aviweb/plan', 'POST /api/atc/aviweb/execute'])
      expect(await routes[key]!(ctx)).toEqual({ error: AVIWEB_PAUSED_MESSAGE, paused: true });
    const { createAviPlan, executeAviPlan } = await import('@/lib/tool/aviweb-plan.server');
    const pc = await import('@/lib/tool/pcagent.server');
    for (const name of ['atc_check', 'atc_submit']) {
      const seen: Record<string, unknown>[] = [];
      await jobs[name]!({ callsigns: ['VJC874'], path: 'atc/a.txt' }, (m: Record<string, unknown>) => { seen.push(m); }, ctx);
      expect(seen.at(-1)).toMatchObject({ type: 'end', code: 1 });
      expect(String(seen[0]?.['text'])).toContain(AVIWEB_PAUSED_MESSAGE);
    }
    expect(createAviPlan).not.toHaveBeenCalled();
    expect(executeAviPlan).not.toHaveBeenCalled();
    expect(pc.enqueue).not.toHaveBeenCalled();
  });
});
