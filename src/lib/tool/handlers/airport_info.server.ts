import type { Ctx, Jobs, Routes } from '../types';
import { isAdmin } from '../store.server';
import { icaoFromIata } from '../port/airport_icao';
import { AIRPORT_SECTIONS, airportBrief, airportBriefIcao, airportCanSave, airportChanges, airportEditableKeys, airportEffective, airportMerge, airportSummary, parseAirportPack, type AirportProfile, type AirportRow, type AirportSection } from '../port/airport_info';

const columns = 'icao,iata,airport_name,country,fir,arff,arff_cat,longest_runway_m,has_runways,capture_date,revision,updated_at';
const PAGE = 50;
function sectionsOf(value: unknown): AirportSection[] {
  return Array.isArray(value) ? AIRPORT_SECTIONS.filter(s => value.includes(s)) : [...AIRPORT_SECTIONS];
}
function readPack(body: Record<string, unknown>) {
  if (!body.file || JSON.stringify(body.file).length > 4000000) throw new Error('File thiếu hoặc quá lớn.');
  const pack = parseAirportPack(body.file);
  if (pack.errors.length) throw new Error(pack.errors.join('\n'));
  return pack;
}
async function readExisting(ctx: Ctx, ids: string[]) {
  const { data, error } = await ctx.supabase.from('airport_profiles').select('*').in('icao', ids).limit(500);
  if (error) throw new Error(error.message);
  return new Map((data || []).map(r => [r.icao, r as unknown as AirportRow]));
}
function saveRow(profile: AirportProfile, old: AirportRow | undefined, overrides: Record<string,string>, expected: number) {
  return { ...airportSummary(airportEffective({icao:profile.icao, profile, overrides, revision: old?.revision || 0, capture_date: profile.capture_date})), profile, overrides, expected_revision: expected };
}
async function rpcSave(ctx: Ctx, rows: ReturnType<typeof saveRow>[]) {
  const { data, error } = await ctx.supabase.rpc('save_airport_profiles', { _rows: rows as never });
  if (error) throw new Error(error.message);
  return data;
}
export const routes: Routes = {
  'GET /api/airport-info': async ctx => {
    const page = Math.max(0, Math.min(10000, Number(ctx.params.get('page')) || 0));
    const q = (ctx.params.get('q') || '').replace(/[^\p{L}\p{N}\s-]/gu, '').trim().slice(0,100);
    const byRunway = ctx.params.get('sort') === 'rwy';
    let query = ctx.supabase.from('airport_profiles').select(columns, {count: 'exact'});
    query = byRunway ? query.order('longest_runway_m', {ascending: false, nullsFirst: false}).order('icao') : query.order('icao');
    if (q) query = query.or(`icao.ilike.%${q}%,iata.ilike.%${q}%,airport_name.ilike.%${q}%`);
    const country = ctx.params.get('country'); if (country) query = query.eq('country', country);
    // Minimum RFFS category: sources without a numeric category (US index letters, blank) never pass the filter.
    const arff = Number(ctx.params.get('arff')); if (Number.isInteger(arff) && arff >= 1 && arff <= 10) query = query.gte('arff_cat', arff);
    if (ctx.params.get('missing') === '1') query = query.or('has_runways.eq.false,arff.eq.""');
    const [result, stats, admin] = await Promise.all([query.range(page*PAGE,page*PAGE+PAGE-1), ctx.supabase.rpc('airport_profile_stats'), isAdmin(ctx)]);
    if (result.error || stats.error) throw new Error(result.error?.message || stats.error?.message);
    const summary = (stats.data && typeof stats.data === 'object' && !Array.isArray(stats.data) ? stats.data : {}) as Record<string, unknown>;
    const countries = Array.isArray(summary['countries']) ? summary['countries'] as {country:string;n:number}[] : [];
    return { rows: result.data, total: result.count, page, page_size: PAGE, countries, admin,
      stats: { total: Number(summary['total']) || 0, with_runways: Number(summary['with_runways']) || 0, with_arff: Number(summary['with_arff']) || 0, capture_date: String(summary['capture_date'] || '') } };
  },
  'GET /api/airport-info/detail': async ctx => {
    const icao = (ctx.params.get('icao') || '').toUpperCase();
    if (!/^[A-Z]{4}$/.test(icao)) throw new Error('ICAO không hợp lệ');
    const row = (await readExisting(ctx, [icao])).get(icao);
    if (!row) throw new Error('Chưa có dữ liệu sân này.');
    return {row, effective: airportEffective(row), admin: await isAdmin(ctx)};
  },
  // Hover card in Flight Planning: accepts the ICAO or IATA code typed in the cell; unknown codes answer found:false.
  'GET /api/airport-info/brief': async ctx => {
    const code = (ctx.params.get('code') || '').toUpperCase();
    if (!/^[A-Z]{3,4}$/.test(code)) return { found: false };
    let matches: string[] = [];
    if (code.length === 3) {
      const { data, error } = await ctx.supabase.from('airport_profiles').select('icao').eq('iata', code).order('icao').limit(2);
      if (error) throw new Error(error.message);
      matches = (data || []).map(r => r.icao);
    }
    const icao = airportBriefIcao(code, matches, icaoFromIata);
    const row = icao ? (await readExisting(ctx, [icao])).get(icao) : undefined;
    if (!row) return { found: false };
    const brief = airportBrief(airportEffective(row));
    return { found: true, brief: brief.iata || code.length !== 3 ? brief : { ...brief, iata: code } };
  },
  'POST /api/airport-info/preview': async ctx => {
    if (!await isAdmin(ctx)) throw new Error('Chỉ Admin được nhập Airport Info.');
    const body = await ctx.json(), pack = readPack(body), sections = sectionsOf(body.sections);
    if (!sections.length) throw new Error('Chọn ít nhất một mục.');
    const old = await readExisting(ctx, pack.profiles.map(a => a.icao));
    return { capture_date: pack.capture_date, skipped: pack.skipped, rows: pack.profiles.map(incoming => {
      const current = old.get(incoming.icao), profile = airportMerge(current, incoming, sections), changes = airportChanges(current, profile);
      const older = !!current && incoming.capture_date < current.capture_date;
      return { ...airportSummary(profile), revision: current?.revision || 0,
        status: older ? 'older' : !current ? 'new' : changes.length ? 'changed' : 'same',
        missing: !airportSummary(profile).has_runways || !profile.fields['overview.arff'], changes };
    }) };
  },
  'POST /api/airport-info/import': async ctx => {
    const admin = await isAdmin(ctx);
    if (!admin) throw new Error('Chỉ Admin được nhập Airport Info.');
    const body = await ctx.json(), pack = readPack(body), sections = sectionsOf(body.sections);
    if (!sections.length || !Array.isArray(body.selected) || body.selected.length > 500) throw new Error('Danh sách chọn không hợp lệ.');
    const selected = new Map<string,number>();
    for (const value of body.selected) {
      if (!value || typeof value !== 'object') continue;
      const v = value as Record<string, unknown>;
      if (typeof v.icao === 'string' && Number.isSafeInteger(v.revision) && Number(v.revision) >= 0) selected.set(v.icao, Number(v.revision));
    }
    const old = await readExisting(ctx, pack.profiles.map(a => a.icao));
    const ready: ReturnType<typeof saveRow>[] = [], skipped: {icao:string;status:string}[] = [];
    for (const incoming of pack.profiles) {
      const expected = selected.get(incoming.icao); if (expected === undefined) continue;
      const current = old.get(incoming.icao);
      const status = airportCanSave(admin,current?.revision || 0,expected,current?.capture_date || '',incoming.capture_date);
      if (status !== 'ready') { skipped.push({icao:incoming.icao,status}); continue; }
      const profile = airportMerge(current,incoming,sections);
      if (current && !airportChanges(current,profile).length) { skipped.push({icao:incoming.icao,status:'same'}); continue; }
      ready.push(saveRow(profile,current,current?.overrides || {},expected));
    }
    return { results: [...(ready.length ? await rpcSave(ctx,ready) as unknown as {icao:string;status:string}[] : []), ...skipped] };
  },
  'POST /api/airport-info/edit': async ctx => {
    if (!await isAdmin(ctx)) throw new Error('Chỉ Admin được sửa Airport Info.');
    const body = await ctx.json(), icao = String(body.icao || '');
    const current = (await readExisting(ctx,[icao])).get(icao);
    if (!current) throw new Error('Chưa có dữ liệu sân này.');
    if (airportCanSave(true,current.revision,Number(body.revision),current.capture_date,current.capture_date) !== 'ready') return {results:[{icao,status:'conflict'}]};
    const overrides = { ...current.overrides };
    if (!body.overrides || typeof body.overrides !== 'object' || Array.isArray(body.overrides)) throw new Error('Giá trị sửa không hợp lệ.');
    const allowed = airportEditableKeys(current.profile);
    for (const [key,value] of Object.entries(body.overrides)) {
      if (!allowed.has(key)) throw new Error('Trường sửa không hợp lệ.');
      if (typeof value !== 'string' || value.length > 50000) throw new Error('Giá trị sửa không hợp lệ.');
      overrides[key] = value.trim();
    }
    if (Array.isArray(body.reset)) for (const key of body.reset) if (typeof key === 'string') delete overrides[key];
    return {results: await rpcSave(ctx,[saveRow(current.profile,current,overrides,current.revision)])};
  },
};
export const jobs: Jobs = {};