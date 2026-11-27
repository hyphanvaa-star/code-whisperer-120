// V 8.13 — hàng nút tab NOTAM (thanh trái: DSP · Check NOTAM · Get NOTAM · chọn chuyến · tracking · Filter · library · ô lọc;
// thanh bản đồ: Waypoint OFP · Radar · Bão · SIGMET · Tro bụi · Chú thích bộ lọc): bỏ nền ảnh tối, về cùng kiểu các hàng nút khác —
// dải trắng phẳng, nút cùng cỡ có biểu tượng nét, mỗi nút phụ một màu (--tc), nút đang bật tô đặc. Chỉ đổi hình thức; id/onclick giữ nguyên.

const svg = (d: string) =>
  "%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='black' stroke-width='2.2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='" + d + "'/%3E%3C/svg%3E";

/** id → [màu (null = nút chính đỏ), nét biểu tượng] */
const LEFT: Array<[string, string | null, string]> = [
  ['nmCheck', '#1d4ed8', 'M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z M14 2v6h6 M9 15l2 2 4-4'],
  ['nmGet', '#0f766e', 'M12 3v12 M7 10l5 5 5-5 M5 21h14'],
  ['nmTrack', null, 'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20z M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8z M12 2v3 M12 19v3 M2 12h3 M19 12h3'],
  ['nmTuneTrk', '#6d28d9', 'M22 3H2l8 9.5V19l4 2v-8.5z'],
  ['nmAssessCfg', '#4338ca', 'M4 21v-7 M4 10V3 M12 21v-9 M12 8V3 M20 21v-5 M20 12V3 M1 14h6 M9 8h6 M17 16h6'],
  ['nmPinClear', '#b45309', 'M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z'],
  ['nmTuneUndo', '#be185d', 'M1 4v6h6 M3.5 15a9 9 0 1 0 2.1-9.4L1 10'],
];
const MAP: Array<[string, string, string]> = [
  ['nmWpt', '#4338ca', 'M12 2l8 10-8 10L4 12z'],
  ['nmSky', '#0369a1', 'M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6 M15 3h6v6 M10 14L21 3'],
  ['nmRadar', '#0f766e', 'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20z M12 6a6 6 0 1 0 0 12 6 6 0 0 0 0-12z M12 12l6-6'],
  ['nmStorm', '#6d28d9', 'M21 4H3 M18 8H6 M19 12H9 M16 16h-6 M11 20H9'],
  ['nmSigmet', '#b45309', 'M10.3 3.9L1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z M12 9v4 M12 17h.01'],
  ['nmVa', '#9a3412', 'M8 21l4-9 4 9 M3 21h18 M12 12V9 M9 6a3 3 0 0 1 6 0 M7 4a5 5 0 0 1 10 0'],
  ['nmTuneHelp', '#475569', 'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20z M12 16v-4 M12 8h.01'],
];

const L = '#wrapNotam:not(#_):not(#_):not(#_) > .toolbar2';
const LN = `${L} .btn:not(#nmTrack)`;
const H = '#wrapNmTrack:not(#_):not(#_) .nm-track-head';
const S = `${H} .nm-sky`;
const ON = ':is(.on,[aria-pressed="true"])';
const ico = (sel: string, d: string) =>
  `${sel}::before{content:""!important;flex:none;display:block!important;width:14px!important;height:14px!important;background:var(--tf,currentColor)!important;mask:url("data:image/svg+xml,${svg(d)}") center/contain no-repeat!important}`;

export const NOTAM_BAR_SKIN = `<style id="notam-bar-v2">
/* Thanh trái */
${L}{flex-wrap:wrap!important;overflow:visible!important;gap:8px!important;padding:9px 14px!important;background:#fff!important;background-image:none!important;border:0!important;border-bottom:1px solid #e5e9f0!important;
  border-radius:12px 12px 0 0!important;color:#1e293b!important;box-shadow:0 8px 16px -14px rgba(15,23,42,.3)!important}
${L} .btn{display:inline-flex!important;align-items:center;justify-content:center;gap:7px;flex:0 0 auto;height:34px!important;padding:0 13px!important;border-radius:9px!important;
  font-size:12.5px!important;font-weight:700!important;line-height:1!important;letter-spacing:.01em;white-space:nowrap;text-shadow:none!important;
  transition:background-color .12s,border-color .12s,box-shadow .12s}
${L} .btn[hidden],${L} #nmTuneDom{display:none!important}
${L} .btn:active:not(:disabled){transform:translateY(1px)}
${L} .btn:focus-visible{outline:2px solid #0f172a;outline-offset:2px}
${L} #nmTrack{--tf:#fff;background:#E31937!important;border:1px solid #E31937!important;color:#fff!important;-webkit-text-fill-color:#fff!important;
  box-shadow:0 1px 2px rgba(176,16,40,.35)!important}
${L} #nmTrack:hover:not(:disabled){background:#B01028!important;border-color:#B01028!important}
${L} #nmTrack:is(.nm-busy,.nm-busy:disabled){opacity:1!important;background:#B01028!important;border-color:#B01028!important}
${LN}{--tc:#0e7490;--tf:var(--tc);background:color-mix(in srgb,var(--tc) 8%,#fff)!important;border:1px solid color-mix(in srgb,var(--tc) 32%,#fff)!important;
  color:var(--tc)!important;-webkit-text-fill-color:var(--tc)!important;box-shadow:0 1px 1px rgba(15,23,42,.04)!important}
${LN}:hover:not(:disabled){background:color-mix(in srgb,var(--tc) 16%,#fff)!important;border-color:color-mix(in srgb,var(--tc) 60%,#fff)!important}
${LEFT.filter(b => b[1]).map(([id, c]) => `${L}:not(#_) #${id}{--tc:${c}}`).join('\n')}
${LEFT.map(([id, , d]) => ico(`${L} #${id}`, d)).join('\n')}
${L} #nmDsp{height:34px!important;min-width:170px!important;max-width:220px!important;padding:0 28px 0 36px!important;border-radius:9px!important;border:1px solid #d5dbe5!important;
  background-color:#fff!important;color:#1e293b!important;font-size:12.5px!important;font-weight:700!important}
${L} #nmFltBtn{height:34px!important;padding:0 28px 0 12px!important;border-radius:9px!important;border:1px solid #d5dbe5!important;color:#1e293b!important;
  font-size:12.5px!important;font-weight:700!important;line-height:1!important}
${L} :is(#nmDsp,#nmFltBtn):hover{border-color:#94a3b8!important}
${L} .spacer{display:none!important}
${L} #nmSearch{margin-left:auto!important;height:34px!important;padding:0 12px 0 32px!important;border-radius:9px!important;background-color:#f8fafc!important;border:1px solid #d5dbe5!important;
  color:#0f172a!important;-webkit-text-fill-color:#0f172a!important;font-size:12.5px!important}
${L} #nmSearch::placeholder{color:#94a3b8;-webkit-text-fill-color:#94a3b8}
${L} #nmSearch:focus{outline:none;background-color:#fff!important;border-color:#0f172a!important;box-shadow:0 0 0 3px rgba(15,23,42,.08)}
${L} #nmHint{color:#64748b!important;font-size:12px;font-weight:600}
/* Thanh bản đồ */
${H}{padding:8px 12px 8px 16px!important;min-height:50px!important;background:#fff!important;border:1px solid #e5e9f0!important;border-radius:12px!important;
  color:#1e293b!important;box-shadow:0 1px 2px rgba(15,23,42,.06)!important}
${H}::before{width:3px!important;top:12px!important;bottom:12px!important;left:6px!important;border-radius:2px!important;background:#E31937!important}
${H} .nm-th-plane{background:#fef2f2!important}
${H} .nm-th-plane::before{background:#E31937!important}
${H} .nm-th-id b{color:#0f172a!important}
${H} .nm-th-id small{color:#64748b!important}
${H} .nm-th-meta{border-left-color:#e2e8f0!important;color:#334155!important}
${H} .nm-th-meta span:last-child{color:#64748b!important}
${H} .nm-th-split{background:#e2e8f0!important}
${S}{--tc:#0e7490;--tf:var(--tc);gap:7px!important;height:32px!important;box-sizing:border-box;padding:0 12px!important;border-radius:9px!important;
  background:color-mix(in srgb,var(--tc) 8%,#fff)!important;border:1px solid color-mix(in srgb,var(--tc) 32%,#fff)!important;color:var(--tc)!important;
  font-size:12.5px!important;font-weight:700!important;line-height:1!important;white-space:nowrap;transition:background-color .12s,border-color .12s}
${S}:hover{background:color-mix(in srgb,var(--tc) 16%,#fff)!important;border-color:color-mix(in srgb,var(--tc) 60%,#fff)!important}
${S}${ON}{--tf:#fff;background:var(--tc)!important;border-color:var(--tc)!important;color:#fff!important}
${S} small{color:inherit!important;opacity:.85}
${MAP.map(([id, c]) => `${H}:not(#_) #${id}{--tc:${c}}`).join('\n')}
${MAP.map(([id, , d]) => ico(`${H} #${id}`, d)).join('\n')}
${H} .nm-alt-chip::before{display:none!important}
${H} .nm-radar-age{padding:0 9px!important;height:22px;display:inline-flex;align-items:center;font:700 11px/1 system-ui,sans-serif!important}
${H} .nm-radar-age[hidden]{display:none!important}
/* Giao diện đêm */
html.night ${L}{background:#151922!important;border-bottom-color:#2a3140!important;color:#e2e8f0!important}
html.night ${LN},html.night ${S}{--tn:color-mix(in srgb,var(--tc) 45%,#fff);--tf:var(--tn);background:color-mix(in srgb,var(--tc) 24%,#1e2430)!important;
  border-color:color-mix(in srgb,var(--tc) 55%,#1e2430)!important;color:var(--tn)!important;-webkit-text-fill-color:var(--tn)!important}
html.night ${LN}:hover:not(:disabled),html.night ${S}:hover{background:color-mix(in srgb,var(--tc) 38%,#1e2430)!important;border-color:color-mix(in srgb,var(--tc) 80%,#fff)!important}
html.night ${S}${ON}{--tf:#fff;background:var(--tc)!important;border-color:color-mix(in srgb,var(--tc) 70%,#fff)!important;color:#fff!important;-webkit-text-fill-color:#fff!important}
html.night ${L} #nmSearch{background-color:#1e2430!important;border-color:#3a4050!important;color:#e2e8f0!important;-webkit-text-fill-color:#e2e8f0!important}
html.night ${L} #nmHint{color:#94a3b8!important}
html.night ${H}{background:#151922!important;border-color:#2a3140!important;color:#e2e8f0!important}
html.night ${H} .nm-th-plane{background:#3b1418!important}
html.night ${H} .nm-th-id b{color:#f1f5f9!important}
html.night ${H} .nm-th-id small,html.night ${H} .nm-th-meta span:last-child{color:#94a3b8!important}
html.night ${H} .nm-th-meta{border-left-color:#2f3747!important;color:#cbd5e1!important}
html.night ${H} .nm-th-split{background:#2f3747!important}
</style>`;

const LABEL_SWAPS: Array<[string, string]> = [
  ['            ⚙ Filter setting</button>', '            Filter setting</button>'],
];

export function patchNotamBarSkinPage(html: string): string {
  let out = html;
  for (const [from, to] of LABEL_SWAPS) out = out.replace(from, () => to);
  return out.replace('</head>', () => NOTAM_BAR_SKIN + '</head>');
}
