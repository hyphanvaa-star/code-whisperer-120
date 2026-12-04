import { beforeEach, describe, it, expect, vi } from 'vitest';
import { JSDOM } from 'jsdom';
import { AVIWEB_PAUSED, AVIWEB_ADMIN_ONLY, aviwebAccessDenied, AVIWEB_PAUSED_MESSAGE, AVIWEB_ADMIN_MESSAGE, aviwebPausedReply, isAviwebCall, patchAviwebPausePage } from '../aviweb_pause';
import type { Ctx } from '../../types';

vi.mock('@/lib/tool/aviweb-plan.server', () => ({ createAviPlan: vi.fn(async () => ({ plan: 'ready' })), executeAviPlan: vi.fn(async () => ({ id: 'sent' })), aviPlanStatus: vi.fn(async () => ({ status: 'done' })) }));
vi.mock('@/lib/tool/pcagent.server', () => ({ agentInfo: vi.fn(), agentOnline: vi.fn(), enqueue: vi.fn(), waitResult: vi.fn() }));
vi.mock('@/lib/tool/core/gantts.server', () => ({ loadFlights: vi.fn() }));
vi.mock('@/lib/tool/store.server', () => ({ isAdmin: vi.fn(), getFile: vi.fn(), listFiles: vi.fn(), putFile: vi.fn(), getJson: vi.fn(), setJson: vi.fn() }));
vi.mock('@/lib/tool/creds.server', () => ({ env: vi.fn() }));
vi.mock('@/lib/tool/handlers/excel.server', () => ({}));

const PAGE = '<html><head></head><body><button id="cmpAtcBtn">ATC check</button><button class="cmp-two-avi">AviWeb</button><button id="amhs">AMHS</button><select><option>DLA</option><option>DLA AviWeb</option><option>CHG AviWeb</option></select><script>for(const kind of []){ option.value = kind; option.textContent = kind || "Điện văn…"; }</script></body></html>';
const ctx = () => ({ userId: 'operator', request: new Request('https://app.local/api', { method: 'POST', body: '{}' }) }) as Ctx;

beforeEach(() => vi.clearAllMocks());

async function browserGate(admin: boolean, paused = false, fails = false) {
  const dom = new JSDOM(patchAviwebPausePage(PAGE, paused), { url: 'https://app.local', runScripts: 'outside-only' });
  const win = dom.window;
  const observers: MutationObserver[] = [];
  const NativeObserver = win.MutationObserver;
  win.MutationObserver = class extends NativeObserver {
    constructor(callback: MutationCallback) {
      super(callback);
      observers.push(this);
    }
  };
  const close = win.close.bind(win);
  win.close = () => { observers.forEach(observer => observer.disconnect()); close(); };
  const original = vi.fn(async () => 'opened');
  const real = vi.fn(async (url: unknown) => {
    if (url === '/api/atc/aviweb/access') {
      if (fails) throw new Error('offline');
      return new Response(JSON.stringify({ ok: true, allowed: admin }));
    }
    return new Response('{"ok":true}');
  });
  Object.assign(win, { fetch: real, Response, __aviwebOpen: original, atRun: original, cmpReadAtc: original, cmpAtcPaint: vi.fn(), alert: vi.fn() });
  const js = win.document.getElementById('aviweb-pause')?.textContent;
  if (!js) throw new Error('Missing guard');
  win.eval(js);
  await new Promise(resolve => setTimeout(resolve, 0));
  return { dom, win, real, original };
}

describe('AviWeb Admin-only access', () => {
  it('enables AviWeb globally while retaining an emergency pause', () => {
    expect(AVIWEB_PAUSED).toBe(false);
    expect(aviwebPausedReply(true)).toEqual({ error: AVIWEB_PAUSED_MESSAGE, paused: true });
    expect(aviwebPausedReply(false)).toBeNull();
  });

  it('identifies all AviWeb calls without affecting AMHS and offline files', () => {
    for (const p of ['/api/atc/check', '/api/atc/submit', '/api/atc/aviweb/plan', '/api/atc/aviweb/execute', '/api/atc/aviweb/status?id=1']) expect(isAviwebCall(p)).toBe(true);
    for (const p of ['/api/atc/files', '/api/atc/fpl?flt=874', '/api/atc/upload', '/api/atc/reg-context?days=3', '/api/atcezfw/draft', '/api/fpltext/msg', '/api/atc/aviweb/access']) expect(isAviwebCall(p)).toBe(false);
  });

  it('ordinary users cannot run AviWeb; AMHS passes through and dynamic buttons stay locked', async () => {
    const { win, dom, real, original } = await browserGate(false);
    expect(win.document.querySelector<HTMLButtonElement>('#cmpAtcBtn')?.disabled).toBe(true);
    expect(win.document.querySelector<HTMLButtonElement>('#amhs')?.disabled).toBe(false);
    const response = await win.fetch('/api/atc/check');
    expect(response.status).toBe(403);
    expect(await response.json()).toMatchObject({ error: AVIWEB_ADMIN_MESSAGE, forbidden: true });
    expect(real).toHaveBeenCalledTimes(1);
    await expect(win['__aviwebOpen']()).rejects.toThrow(AVIWEB_ADMIN_MESSAGE);
    expect(original).not.toHaveBeenCalled();
    await win.fetch('/api/fpltext/msg');
    expect(real).toHaveBeenCalledTimes(2);
    const button = win.document.createElement('button');
    button.className = 'cmp-two-avi';
    win.document.body.appendChild(button);
    await new Promise(resolve => setTimeout(resolve, 0));
    expect(button.disabled).toBe(true);
    dom.window.close();
  });

  it('Admin gets original AviWeb actions back without unlocking other safety holds', async () => {
    const { win, dom, real, original } = await browserGate(true);
    expect(win.document.querySelector<HTMLButtonElement>('#cmpAtcBtn')?.disabled).toBe(false);
    expect(win.document.querySelector<HTMLOptionElement>('option:last-child')?.disabled).toBe(false);
    expect(await win['__aviwebOpen']()).toBe('opened');
    expect(original).toHaveBeenCalledTimes(1);
    expect((await win.fetch('/api/atc/check')).ok).toBe(true);
    expect(real).toHaveBeenCalledTimes(2);
    const safety = win.document.createElement('button');
    safety.className = 'cmp-two-avi'; safety.disabled = true;
    win.document.body.appendChild(safety);
    await new Promise(resolve => setTimeout(resolve, 0));
    expect(safety.disabled).toBe(true);
    dom.window.close();
  });

  it.each([[true, true, false], [true, false, true]])('fails closed for pause or unread access (%s/%s/%s)', async (admin, paused, fails) => {
    const { win, dom, original } = await browserGate(admin, paused, fails);
    expect(win.document.querySelector<HTMLButtonElement>('#cmpAtcBtn')?.disabled).toBe(true);
    expect((await win.fetch('/api/atc/submit')).status).toBe(403);
    expect(original).not.toHaveBeenCalled();
    dom.window.close();
  });

  it('opens AviWeb to every dispatcher while the Admin-only switch and pause still deny when set', () => {
    expect(AVIWEB_ADMIN_ONLY).toBe(false);
    expect(aviwebAccessDenied(false)).toBeNull();
    expect(aviwebAccessDenied(false, true, false)).toEqual({ error: AVIWEB_ADMIN_MESSAGE, forbidden: true });
    expect(aviwebAccessDenied(true, true, false)).toBeNull();
    expect(aviwebAccessDenied(true, false, true)).toEqual({ error: AVIWEB_PAUSED_MESSAGE, paused: true });
  });

  it('server lets ordinary users run every AviWeb route', async () => {
    const { isAdmin } = await import('../../store.server');
    vi.mocked(isAdmin).mockResolvedValue(false);
    const { routes } = await import('../../handlers/atc.server');
    const access = routes['GET /api/atc/aviweb/access']; if (!access) throw new Error('Missing access');
    expect(await access(ctx())).toEqual({ ok: true, allowed: true });
    for (const [key, expected] of [['POST /api/atc/aviweb/plan', { plan: 'ready' }], ['POST /api/atc/aviweb/execute', { id: 'sent' }], ['GET /api/atc/aviweb/status', { status: 'done' }], ['POST /api/atc/check', { error: 'chưa có chuyến nào' }], ['POST /api/atc/submit', { error: 'Chưa chọn file ATC.' }]] as const) {
      const handler = routes[key]; if (!handler) throw new Error(key);
      expect(await handler(ctx())).toEqual(expected);
    }
  });

  it('server permits Admin plan, execution and status handlers and preserves input validation', async () => {
    const { isAdmin } = await import('../../store.server');
    vi.mocked(isAdmin).mockResolvedValue(true);
    const { routes, jobs } = await import('../../handlers/atc.server');
    for (const [key, expected] of [['POST /api/atc/aviweb/plan', { plan: 'ready' }], ['POST /api/atc/aviweb/execute', { id: 'sent' }], ['GET /api/atc/aviweb/status', { status: 'done' }]] as const) {
      const handler = routes[key]; if (!handler) throw new Error(key);
      expect(await handler(ctx())).toEqual(expected);
    }
    const check = routes['POST /api/atc/check'], submit = routes['POST /api/atc/submit'];
    if (!check || !submit) throw new Error('Missing routes');
    expect(await check(ctx())).toEqual({ error: 'chưa có chuyến nào' });
    expect(await submit(ctx())).toEqual({ error: 'Chưa chọn file ATC.' });
    const job = jobs['atc_check']; if (!job) throw new Error('Missing job');
    const seen: Record<string, unknown>[] = [];
    await job({}, m => { seen.push(m); }, ctx());
    expect(String(seen[0]?.['text'])).toContain('Không có chuyến nào');
  });
});
