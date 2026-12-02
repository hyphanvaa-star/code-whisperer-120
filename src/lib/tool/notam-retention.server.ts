import type { Ctx } from './types';
import { offlineLongEnough } from './port/file_retention';
import { emptyStore } from './port/notam_pin';

/** Check presence before any read or heartbeat can revive an expired library. */
export async function expireNotamPins(supabase: Ctx['supabase'], userId: string, now = Date.now()): Promise<boolean> {
  const key = `notam.pins:${userId}`;
  const { data, error } = await supabase.from('app_settings')
    .select('key, updated_at, value->at').in('key', [key, `files.alive@u:${userId}`]);
  if (error) throw new Error(error.message);
  const pins = data?.find((row) => row.key === key);
  if (!pins) return false;
  const presence = data?.find((row) => row.key === `files.alive@u:${userId}`);
  const at = Number((presence as unknown as { at?: unknown } | undefined)?.at);
  // Legacy libraries without a heartbeat use their last server-side save, never browser storage.
  const last = Number.isFinite(at) && at > 0 ? at : Date.parse(pins.updated_at);
  if (!offlineLongEnough(last, now)) return false;
  const { data: cleared, error: writeError } = await supabase.from('app_settings')
    .update({ value: emptyStore(), updated_at: new Date(now).toISOString() })
    .eq('key', key).eq('updated_at', pins.updated_at).select('key');
  if (writeError) throw new Error(writeError.message);
  return Boolean(cleared?.length);
}

/** Existing authenticated hourly job also cleans libraries while all browsers are closed. */
export async function expireAllNotamPins(supabase: Ctx['supabase'], now = Date.now()): Promise<number> {
  let removed = 0;
  for (let offset = 0; ; offset += 100) {
    const { data, error } = await supabase.from('app_settings').select('key')
      .like('key', 'notam.pins:%').order('key').range(offset, offset + 99);
    if (error) throw new Error(error.message);
    for (const row of data ?? []) {
      if (await expireNotamPins(supabase, row.key.slice('notam.pins:'.length), now)) removed++;
    }
    if (!data || data.length < 100) break;
  }
  return removed;
}