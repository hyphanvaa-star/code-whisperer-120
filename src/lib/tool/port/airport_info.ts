/** Airport reference data only: never feeds flight/performance/NOTAM logic. */
export const AIRPORT_SECTIONS = ['overview', 'runways', 'operational', 'procedures'] as const;
export type AirportSection = typeof AIRPORT_SECTIONS[number];
export type AirportProfile = {
  icao: string; iata: string; airport_name: string; country: string;
  capture_date: string; source_url: string;
  fields: Record<string, string>; raw_sections: Record<string, string>;
};
export type AirportRow = {
  icao: string; profile: AirportProfile; overrides: Record<string, string>;
  revision: number; capture_date: string; updated_at?: string;
};
export type AirportPack = { profiles: AirportProfile[]; errors: string[]; skipped: string[]; capture_date: string };
/** Rows per parsed/saved batch; bigger files are sent batch by batch so one request never holds the whole catalogue. */
export const AIRPORT_BATCH = 500;
/** Runway designator: number 01-36 plus source suffix (L/R/C, G grass, H heli, W water…). */
export const RUNWAY_END = /^(?:0[1-9]|[12]\d|3[0-6])[A-Z]{0,2}$/;
/** Seaplane lanes named by compass direction are not runway ends and are left out. */
const WATER_LANE = /^(?:[NSEW]{1,3}|ALL|WAY)$/;
const END_FIELDS = ['Glideslope Indicator', 'Heading', 'Appr. Lighting', 'Edge Lighting', 'Touchdown Elevation', 'Displaced Threshold', 'PCN', 'PCR', 'TORA', 'TODA', 'LDA', 'ASDA', 'TORA Day/Night', 'TODA Day/Night', 'ASDA Day/Night'];
/** Leading RFFS category of a free-text ARFF value ("7, CAT 8 O/R" → 7, "Fire 6 …" → 6, "YES, CAT 9" → 9); US index letters and unknown text give null. */
export function airportArffCat(v: string): number | null {
  const m = v.match(/^(?:Fire\s+|YES,\s*(?:ICAO\s+)?CAT\s*:?\s*)?(\d{1,2})(?!\d)/i), n = m ? Number(m[1]) : 0;
  return n >= 1 && n <= 10 ? n : null;
}
const obj = (v: unknown): Record<string, unknown> => v && typeof v === 'object' && !Array.isArray(v) ? v as Record<string, unknown> : {};
const text = (v: unknown) => typeof v === 'string' ? v.trim().slice(0, 50000) : '';
export const airportKnown = (v: string) => v && !/^(unknown|not applicable)$/i.test(v);
const OVERVIEW: Record<string, string> = {
  fir: 'FIR', coordinates: 'Coordinates', elevation: 'Airport Elevation (MSL)',
  transition_altitude: 'Transition Altitude (MSL)', arff: 'ARFF', timezone: 'Time Zone',
  magnetic_variation: 'Magnetic Variation', pattern_altitude: 'Pattern Altitude (MSL)',
  airport_type: 'Airport Type', airport_of_entry: 'Airport Of Entry', slots: 'Slots', fuel: 'Fuel',
};
function labelValue(raw: string, label: string): string {
  const escaped = label.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return raw.match(new RegExp('(?:^|\\n)' + escaped + '[ \\t]*(?:\\n[ \\t]*\\n?)*[ \\t]*([^\\n]+)', 'i'))?.[1]?.trim() || '';
}
export function parseAirportPack(input: unknown): AirportPack {
  const root = obj(input), date = text(root.capture_date);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || new Date(date + 'T00:00:00Z').toISOString().slice(0, 10) !== date) throw new Error('Ngày capture_date không hợp lệ.');
  if (!Array.isArray(root.airports) || !root.airports.length || root.airports.length > AIRPORT_BATCH) throw new Error('File cần có từ 1 đến ' + AIRPORT_BATCH + ' sân trong airports.');
  const seen = new Set<string>(), profiles: AirportProfile[] = [], errors: string[] = [], skipped: string[] = [];
  for (const value of root.airports) {
    const a = obj(value), icao = text(a.icao).toUpperCase();
    // Local (non-ICAO) identifiers such as FAA "5KE" cannot key the catalogue: reported, never guessed.
    if (icao && !/^[A-Z]{4}$/.test(icao) && /^[A-Z0-9]{3,4}$/.test(icao) && !seen.has(icao)) { seen.add(icao); skipped.push(icao); continue; }
    if (!/^[A-Z]{4}$/.test(icao) || seen.has(icao)) { errors.push(`ICAO không hợp lệ hoặc trùng: ${icao || '(trống)'}`); continue; }
    seen.add(icao);
    const sections = obj(a.sections), fields: Record<string, string> = {}, raw_sections: Record<string, string> = {};
    for (const key of ['OVERVIEW', 'RUNWAYS', 'CUSTOMS', 'FBOS', 'OPERATIONAL INFORMATION', 'CONTACTS', 'REMARKS', 'PROCEDURES']) {
      const raw = text(sections[key]); if (raw) raw_sections[key] = raw;
    }
    const overview = raw_sections.OVERVIEW || '';
    for (const [key, label] of Object.entries(OVERVIEW)) {
      const v = labelValue(overview, label); if (airportKnown(v)) fields['overview.' + key] = v;
    }
    for (const key of ['city', 'state_province']) { const v = text(a[key]); if (airportKnown(v)) fields['overview.' + key] = v; }
    const runwayText = raw_sections.RUNWAYS || '';
    const blocks = runwayText.split(/Length\s*&\s*Width/i).slice(1);
    for (const block of blocks) {
      const dimensions = block.match(/([\d,.]+)\s*m\s*[×x]\s*([\d,.]+)\s*m/i);
      const surface = labelValue(block, 'Surface');
      const ends = [...block.matchAll(/^\s*(\d{2}[A-Z]{0,2})\s*$/gm)].map(m => m[1]).filter(e => !!e && RUNWAY_END.test(e));
      for (const end of ends) {
        if (!end) continue;
        if (dimensions) { fields[`runway.${end}.length`] = dimensions[1] + ' m'; fields[`runway.${end}.width`] = dimensions[2] + ' m'; }
        if (airportKnown(surface)) fields[`runway.${end}.surface`] = surface;
        fields[`runway.${end}.pair`] = ends.join('/');
      }
    }
    const ends = Array.isArray(a.runway_ends) ? a.runway_ends : [];
    for (const value of ends) {
      const end = obj(value), name = text(end.runway_end);
      if (WATER_LANE.test(name)) continue;
      if (!RUNWAY_END.test(name)) { errors.push(`${icao}: đầu đường băng không hợp lệ ${name}`); continue; }
      for (const [key, value] of Object.entries(obj(end.fields))) {
        const v = text(value);
        if (!END_FIELDS.includes(key) || !airportKnown(v)) continue;
        // Compare only the same runway block/end, never a reciprocal end.
        const block = blocks.find(b => new RegExp('^\\s*' + name + '\\s*$', 'm').test(b));
        const part = block?.split(new RegExp('^\\s*' + name + '\\s*$', 'm'))[1]?.split(/^\s*\d{2}[A-Z]{0,2}\s*$/m)[0] || '';
        const raw = labelValue(part, key);
        if (airportKnown(raw) && raw !== v) { errors.push(`${icao} ${name}: ${key} khác giữa hai phần nguồn`); continue; }
        fields[`runway.${name}.${key}`] = v;
      }
    }
    for (const [key, section] of Object.entries({ customs: 'CUSTOMS', fbos: 'FBOS', information: 'OPERATIONAL INFORMATION', contacts: 'CONTACTS', remarks: 'REMARKS' })) {
      if (raw_sections[section]) fields['operational.' + key] = raw_sections[section];
    }
    if (raw_sections.PROCEDURES) fields['procedures.list'] = raw_sections.PROCEDURES;
    const url = text(a.source_url);
    profiles.push({ icao, iata: text(a.iata).toUpperCase(), airport_name: text(a.airport_name), country: text(a.country), capture_date: date,
      source_url: /^https:\/\/dispatch\.foreflight\.com\/airport\/[\w-]+$/.test(url) ? url : '', fields, raw_sections });
  }
  return { profiles, errors, skipped, capture_date: date };
}
export function airportEffective(row: AirportRow): AirportProfile {
  return { ...row.profile, fields: { ...row.profile.fields, ...row.overrides } };
}
export function airportEditableKeys(profile: AirportProfile): Set<string> {
  const keys = new Set(Object.keys(profile.fields));
  for (const key of Object.keys(OVERVIEW)) keys.add('overview.' + key);
  for (const key of ['city','state_province']) keys.add('overview.' + key);
  for (const key of ['customs','fbos','information','contacts','remarks']) keys.add('operational.' + key);
  keys.add('procedures.list');
  const ends = new Set(Object.keys(profile.fields).filter(k => k.startsWith('runway.')).map(k => k.split('.')[1]));
  for (const end of ends) for (const key of ['length','width','surface','Heading','TORA','TODA','LDA','ASDA','PCR','PCN','Displaced Threshold','Glideslope Indicator','Appr. Lighting','Edge Lighting','Touchdown Elevation']) keys.add(`runway.${end}.${key}`);
  return keys;
}
export function airportMerge(old: AirportRow | undefined, incoming: AirportProfile, sections: readonly AirportSection[]): AirportProfile {
  if (old && incoming.capture_date < old.capture_date) return old.profile;
  const fields = { ...(old?.profile.fields || {}) };
  for (const [k, v] of Object.entries(incoming.fields)) if (sections.includes((k.startsWith('runway.') ? 'runways' : k.split('.')[0]) as AirportSection) && airportKnown(v)) fields[k] = v;
  const raw = { ...(old?.profile.raw_sections || {}) };
  const groups: Record<string, AirportSection> = { OVERVIEW: 'overview', RUNWAYS: 'runways', CUSTOMS: 'operational', FBOS: 'operational', 'OPERATIONAL INFORMATION': 'operational', CONTACTS: 'operational', REMARKS: 'operational', PROCEDURES: 'procedures' };
  for (const [k, v] of Object.entries(incoming.raw_sections)) if (sections.includes(groups[k]) && v) raw[k] = v;
  return { ...(old?.profile || incoming), ...(sections.includes('overview') ? { iata: incoming.iata || old?.profile.iata || '', airport_name: incoming.airport_name || old?.profile.airport_name || '', country: incoming.country || old?.profile.country || '' } : {}),
    capture_date: incoming.capture_date, source_url: incoming.source_url || old?.profile.source_url || '', fields, raw_sections: raw };
}
export function airportSummary(profile: AirportProfile) {
  const lengths = Object.entries(profile.fields).filter(([k]) => /^runway\.[^.]+\.length$/.test(k)).map(([,v]) => Number(v.replace(/[^\d.]/g, ''))).filter(n => n > 0);
  return { icao: profile.icao, iata: profile.iata, airport_name: profile.airport_name, country: profile.country, fir: profile.fields['overview.fir'] || '', arff: profile.fields['overview.arff'] || '',
    longest_runway_m: lengths.length ? Math.max(...lengths) : null, has_runways: Object.keys(profile.fields).some(k => k.startsWith('runway.')), capture_date: profile.capture_date };
}
export function airportChanges(old: AirportRow | undefined, profile: AirportProfile) {
  const before = old?.profile.fields || {};
  const changes = Object.entries(profile.fields).filter(([k,v]) => v !== before[k]).map(([key, value]) => ({ key, before: before[key] || '', after: value, manual: Object.hasOwn(old?.overrides || {}, key) }));
  for (const key of ['iata', 'airport_name', 'country'] as const) if (old && old.profile[key] !== profile[key]) changes.push({key, before:old.profile[key], after:profile[key], manual:false});
  return changes;
}
export function airportCanSave(admin: boolean, currentRevision: number, expectedRevision: number, currentDate: string, incomingDate: string): string {
  if (!admin) return 'forbidden';
  if (currentRevision !== expectedRevision) return 'conflict';
  if (currentDate && incomingDate < currentDate) return 'older';
  return 'ready';
}
/** Which catalogue row a typed airport code means: an ICAO as is; an IATA by the one row carrying it, else the bundled
 *  IATA→ICAO dictionary (many catalogue rows have no IATA). Two rows sharing an IATA without a dictionary answer stay unresolved. */
export function airportBriefIcao(code: string, iataMatches: string[], dictionary: (iata: string) => string): string {
  if (/^[A-Z]{4}$/.test(code)) return code;
  if (!/^[A-Z]{3}$/.test(code)) return '';
  return iataMatches.length === 1 ? iataMatches[0] ?? '' : dictionary(code);
}
export type AirportBrief = { icao: string; iata: string; name: string; country: string; elevation: string; ta: string; arff: string; timezone: string; capture_date: string; runways: { pair: string; size: string; surface: string }[] };
/** Compact reference line set for hovers: one entry per physical runway, values exactly as stored. */
export function airportBrief(p: AirportProfile): AirportBrief {
  const f = p.fields, seen = new Set<string>(), runways: AirportBrief['runways'] = [];
  for (const end of [...new Set(Object.keys(f).filter(k => k.startsWith('runway.')).map(k => k.split('.')[1] ?? ''))].sort()) {
    const pair = f[`runway.${end}.pair`] || end;
    if (!end || seen.has(pair)) continue;
    seen.add(pair);
    const length = f[`runway.${end}.length`] || '', width = f[`runway.${end}.width`] || '';
    runways.push({ pair, size: length && width ? `${length.replace(/\s*m$/, '')} × ${width}` : length, surface: f[`runway.${end}.surface`] || '' });
  }
  return { icao: p.icao, iata: p.iata, name: p.airport_name, country: p.country, elevation: f['overview.elevation'] || '', ta: f['overview.transition_altitude'] || '',
    arff: f['overview.arff'] || '', timezone: f['overview.timezone'] || '', capture_date: p.capture_date, runways };
}
