import worldTz from '../data/world_tz.json';

/** Presentation only. Never writes source fields or feeds operational time conversion. */
export function formatAirportTimezone(value: unknown, fallback = ''): string {
  const raw = String(value ?? '').trim().toUpperCase().replace(/−/g, '-');
  if (!raw || /^(UNKNOWN|NOT APPLICABLE|N\/A|—)$/.test(raw)) return '—';
  const offsets: Record<string, string> = {
    UTC: '0', GMT: '0', Z: '0', ICT: '+7', KST: '+9', JST: '+9',
    SGT: '+8', MYT: '+8', HKT: '+8', WIB: '+7', WITA: '+8', WIT: '+9',
    AEST: '+10', AEDT: '+11', ACST: '+9:30', ACDT: '+10:30', AWST: '+8',
    NZST: '+12', NZDT: '+13', NST: '-3:30', NDT: '-2:30',
    EST: '-5', EDT: '-4', PST: '-8', PDT: '-7', MST: '-7', MDT: '-6', CDT: '-5',
    CET: '+1', CEST: '+2', EET: '+2', EEST: '+3', MSK: '+3',
  };
  const numeric = (s: string) => /^(?:UTC|GMT)?\s*([+-]?)\s*(\d{1,2})(?::?(\d{2}))?$/.exec(s);
  // Ambiguous names such as CST/IST require the airport's known offset, not a global guess.
  const m = numeric(raw) || numeric(offsets[raw] || (/^[A-Z]{2,5}$/.test(raw) ? fallback : ''));
  if (!m) return '—';
  const h = Number(m[2]), min = Number(m[3] || '0');
  const total = (m[1] === '-' ? -1 : 1) * (h * 60 + min);
  if (![0, 15, 30, 45].includes(min) || total < -720 || total > 840) return '—';
  return 'UTC' + (total < 0 ? '-' : '+') + h + (min ? ':' + String(min).padStart(2, '0') : '');
}

/** One shared formatter for the existing hover and Airport Info read-only surfaces. */
export function patchAirportTimezoneDisplayPage(html: string): string {
  const script = `<script>(function(){
    var offsets = ${JSON.stringify(worldTz)};
    var format = ${formatAirportTimezone.toString()};
    window.airportTimezoneDisplay = function(value, code){return format(value, offsets[String(code || '').toUpperCase()] || '');};
  })();</script>`;
  return html
    .replace('</head>', () => script + '</head>')
    .replace('pop.appendChild(ftAirportInfoNode(brief))', 'pop.appendChild(ftAirportInfoNode({...brief, timezone: window.airportTimezoneDisplay(brief.timezone, brief.icao || brief.iata)}))')
    .replace("['Time Zone',fields['overview.timezone']]", "['Time Zone',window.airportTimezoneDisplay(fields['overview.timezone'],p.icao)]")
    // Leave the editor and its equality checks on the untouched source value.
    .replace("    return (value?esc(value):'<span class=\"ap-muted\">Chưa có dữ liệu</span>')", "    if(key==='overview.timezone')value=window.airportTimezoneDisplay(value,detail.effective.icao);\n    return (value?esc(value):'<span class=\"ap-muted\">Chưa có dữ liệu</span>')");
}