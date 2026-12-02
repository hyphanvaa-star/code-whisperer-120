import { describe, expect, it } from 'vitest';
import type { Ctx } from '../../types';
import { expireNotamPins } from '../../notam-retention.server';

const now = Date.parse('2026-12-02T02:28:00Z');
const H = 3600_000;
function fixture(last: number | null, saved = now - 48 * H, fail = false) {
  const rows = [
    { key: 'notam.pins:hyphan', updated_at: new Date(saved).toISOString(), at: null },
    ...(last === null ? [] : [{ key: 'files.alive@u:hyphan', updated_at: new Date(last).toISOString(), at: last }]),
  ];
  const writes: Array<{ value: unknown; filters: Array<[string, unknown]> }> = [];
  const client = {
    from: () => ({
      select: () => ({ in: async (_field: string, keys: string[]) => ({ data: rows.filter(r => keys.includes(r.key)), error: fail ? { message: 'read failed' } : null }) }),
      update: (value: unknown) => {
        const record = { value, filters: [] as Array<[string, unknown]> };
        writes.push(record);
        const query = {
          eq: (field: string, target: unknown) => { record.filters.push([field, target]); return query; },
          select: async () => ({ data: [{ key: 'notam.pins:hyphan' }], error: null }),
        };
        return query;
      },
    }),
  } as unknown as Ctx['supabase'];
  return { client, writes };
}

describe('server NOTAM library retention', () => {
  it('clears the library after two days offline before returning it', async () => {
    const f = fixture(now - 48 * H);
    expect(await expireNotamPins(f.client, 'hyphan', now)).toBe(true);
    expect(f.writes[0]?.value).toEqual({ value: { cloud: [], flights: {} }, updated_at: new Date(now).toISOString() });
  });
  it('keeps exactly two hours of inactivity; clears only beyond two hours', async () => {
    const f = fixture(now - 2 * H);
    expect(await expireNotamPins(f.client, 'hyphan', now)).toBe(false);
    const expired = fixture(now - 2 * H - 1);
    expect(await expireNotamPins(expired.client, 'hyphan', now)).toBe(true);
  });
  it('keeps old pins throughout an active night shift or reload', async () => {
    const f = fixture(now - 5 * 60_000);
    expect(await expireNotamPins(f.client, 'hyphan', now)).toBe(false);
    expect(f.writes).toEqual([]);
  });
  it('uses server save time for a legacy library without any heartbeat', async () => {
    expect(await expireNotamPins(fixture(null).client, 'hyphan', now)).toBe(true);
    expect(await expireNotamPins(fixture(null, now - 60_000).client, 'hyphan', now)).toBe(false);
  });
  it('targets only this user and only the unchanged library revision', async () => {
    const f = fixture(now - 48 * H);
    await expireNotamPins(f.client, 'hyphan', now);
    expect(f.writes[0]?.filters).toEqual([['key', 'notam.pins:hyphan'], ['updated_at', new Date(now - 48 * H).toISOString()]]);
  });
  it('never deletes on a failed presence read', async () => {
    const f = fixture(null, now - 48 * H, true);
    await expect(expireNotamPins(f.client, 'hyphan', now)).rejects.toThrow('read failed');
    expect(f.writes).toEqual([]);
  });
});