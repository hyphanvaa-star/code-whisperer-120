// V 8.09 — hàng nút tab công cụ (Nạp / PIB-WX / FliteBrief / Khác): một bảng trắng phẳng, hàng cách nhau bằng
// đường kẻ mảnh, nút cùng cỡ có biểu tượng nét, bỏ emoji trong chữ nút. Chỉ đổi hình thức; id/onclick giữ nguyên.
// Áp sau cùng trong chuỗi patch của /tool-page để thắng các skin cũ.

const svg = (d: string) =>
  "%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='black' stroke-width='2.2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='" + d + "'/%3E%3C/svg%3E";

const ICONS: Array<[string, string]> = [
  ['#tlFillDsp,#tlFillMissing,#tlFillBrief', 'M12 3v12 M7 10l5 5 5-5 M5 21h14'],
  ['#owaLogin', 'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20z M2 12h20 M12 2a15 15 0 0 1 0 20 15 15 0 0 1 0-20z'],
  ['#tlRunBoth', 'M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4 M7 10l5 5 5-5 M12 15V3'],
  ['#ntRun', 'M21.4 11.1l-9.2 9.2a6 6 0 0 1-8.5-8.5l9.2-9.2a4 4 0 0 1 5.7 5.7l-9.2 9.2a2 2 0 0 1-2.8-2.8l8.5-8.5'],
  ['#cwRun', 'M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2 M9 3a4 4 0 1 0 0 8 4 4 0 0 0 0-8z M19 8v6 M22 11h-6'],
  ['#vfRun', 'M22 11.1V12a10 10 0 1 1-5.9-9.1 M22 4L12 14l-3-3'],
  ['#bgRun', 'M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z M14 2v6h6 M12 18v-6 M9 15l3-3 3 3'],
  ['.tl-quick[onclick*="gdPrint"]', 'M6 9V2h12v7 M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2 M6 14h12v8H6z'],
  ['.tl-quick[onclick*="aeDraft"]', 'M4 4h16a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z M22 6l-10 7L2 6'],
  ['#atPick', 'M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z'],
  ['#tlEditBrief', 'M12 20h9 M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z'],
  ['#tlExportBrief', 'M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z M14 2v6h6 M12 18v-6 M9 15h6'],
  ['#bfAlarmArm', 'M12 5a8 8 0 1 0 0 16 8 8 0 0 0 0-16z M12 9v4l2 2 M5 3L2 6 M22 6l-3-3'],
  ['#splitPdfPick', 'M6 3a3 3 0 1 0 0 6 3 3 0 0 0 0-6z M6 15a3 3 0 1 0 0 6 3 3 0 0 0 0-6z M20 4L8.1 15.9 M14.5 14.5L20 20 M8.1 8.1L12 12'],
];

/** V 8.10 — nút phụ mỗi loại một màu (chữ, viền, nền nhạt cùng tông) thay cho xám đen; nút chính vẫn đỏ. */
const TINTS: Array<[string, string]> = [
  ['#tlFillDsp,#tlFillMissing,#tlFillBrief', '#1d4ed8'],
  ['#owaLogin', '#0369a1'],
  ['.tl-quick[onclick*="gdPrint"]', '#6d28d9'],
  ['.tl-quick[onclick*="aeDraft"]', '#b45309'],
  ['#atPick', '#0f766e'],
  ['#tlEditBrief', '#4338ca'],
  ['#splitPdfPick', '#be185d'],
];
const TINT_DEFAULT = '#0e7490';

const B = '#wrapTool:not(#_):not(#_):not(#_) .tool-row .btn';
const RED = ':is(.t-go,.t-ok)';
const NEUTRAL = ':not(.t-go,.t-ok)';

export const TOOL_ROWS_SKIN = `<style id="tool-rows-v2">
#wrapTool:not(#_) .toolbars{gap:0!important;padding:4px 16px!important;background:#fff!important;border-bottom:1px solid #e5e9f0;
  box-shadow:0 8px 16px -14px rgba(15,23,42,.3)}
#wrapTool:not(#_):not(#_) .tool-row{display:flex!important;flex-wrap:wrap!important;align-items:center;gap:8px 12px!important;min-height:0!important;
  position:relative;margin:0!important;padding:9px 0 9px 104px!important;border:0!important;border-bottom:1px solid #eef1f5!important;border-radius:0!important;
  background:transparent!important;box-shadow:none!important;overflow:visible!important;color:#1e293b;text-shadow:none}
#wrapTool:not(#_):not(#_) .tool-row:last-child{border-bottom:0!important}
#wrapTool:not(#_):not(#_) .tool-row:hover{border-color:#eef1f5!important}
#wrapTool:not(#_):not(#_) .tool-row > .tlbl{position:absolute!important;left:0;top:9px;width:96px;flex:none!important;display:inline-flex;align-items:center;gap:8px;height:34px!important;
  padding:0!important;border:0!important;border-radius:0!important;background:transparent!important;color:#0f172a!important;
  font:800 11px/1 system-ui,sans-serif!important;letter-spacing:.12em!important;text-transform:uppercase}
#wrapTool:not(#_):not(#_) .tool-row > .tlbl::before{content:"";flex:none;width:3px!important;height:16px!important;border-radius:2px!important;
  background:#E31937!important;box-shadow:none!important}
#wrapTool:not(#_):not(#_) .tool-row .tg{gap:6px!important;flex-wrap:wrap!important;flex:0 1 auto!important;min-width:0;max-width:100%}
#wrapTool:not(#_):not(#_) .tool-row .tg:not(:has(> :not([style*="display:none"]):not(input[type=file]))){display:none!important}
#wrapTool:not(#_):not(#_) .tool-row .tg + .tg{padding-left:12px!important;border-left:1px solid #e2e8f0!important}
/* Nút */
${B}{display:inline-flex;align-items:center;justify-content:center;gap:7px;height:34px!important;padding:0 13px!important;border-radius:9px!important;
  font-size:12.5px!important;font-weight:700!important;line-height:1!important;letter-spacing:.01em;white-space:nowrap;
  filter:none!important;transform:none;transition:background-color .12s,border-color .12s,box-shadow .12s}
${B}:active:not(:disabled){transform:translateY(1px)!important}
${B}:focus-visible{outline:2px solid #0f172a;outline-offset:2px}
${B}${RED}{--tr-fg:#fff;background:#E31937!important;background-image:none!important;border:1px solid #E31937!important;
  color:#fff!important;-webkit-text-fill-color:#fff!important;box-shadow:0 1px 2px rgba(176,16,40,.35)!important}
${B}${RED}:hover:not(:disabled){background:#B01028!important;border-color:#B01028!important}
${B}${NEUTRAL}{--tc:${TINT_DEFAULT};--tr-fg:var(--tc);background:color-mix(in srgb,var(--tc) 8%,#fff)!important;background-image:none!important;
  border:1px solid color-mix(in srgb,var(--tc) 32%,#fff)!important;color:var(--tc)!important;-webkit-text-fill-color:var(--tc)!important;box-shadow:0 1px 1px rgba(15,23,42,.04)!important}
${TINTS.map(([sel, c]) => `${B}:is(${sel}){--tc:${c}}`).join('\n')}
${B}${NEUTRAL}:not(#_) *{color:var(--tc)!important;-webkit-text-fill-color:var(--tc)!important}
${B}${NEUTRAL}:hover:not(:disabled){background:color-mix(in srgb,var(--tc) 16%,#fff)!important;border-color:color-mix(in srgb,var(--tc) 60%,#fff)!important}
${B}${NEUTRAL}:is(.on,[aria-pressed="true"]){--tr-fg:#fff;background:var(--tc)!important;border-color:var(--tc)!important;color:#fff!important;-webkit-text-fill-color:#fff!important}
${B}:disabled{opacity:.5!important;box-shadow:none!important}
${B} .bf-attn-badge:not(#_){color:#fff!important;-webkit-text-fill-color:#fff!important}
${ICONS.map(([sel, d]) => `#wrapTool:not(#_):not(#_):not(#_) .tool-row .btn:is(${sel})::before{content:"";flex:none;width:14px;height:14px;background:var(--tr-fg,#1e293b);mask:url("data:image/svg+xml,${svg(d)}") center/contain no-repeat}`).join('\n')}
/* Ô chọn, ô số, ô tick */
#wrapTool:not(#_):not(#_) .tool-row select{height:34px!important;min-width:190px;padding:0 10px!important;border-radius:9px!important;background-color:#fff!important;
  border:1px solid #d5dbe5!important;color:#1e293b!important;font-size:12.5px!important;font-weight:600}
#wrapTool:not(#_):not(#_) .tool-row select:hover{border-color:#94a3b8!important}
#wrapTool:not(#_):not(#_) .tool-row select:focus,#wrapTool:not(#_):not(#_) .tool-row input:focus{outline:none;border-color:#0f172a!important;box-shadow:0 0 0 3px rgba(15,23,42,.08)}
#wrapTool:not(#_):not(#_) .tool-row label.chk{display:inline-flex;align-items:center;gap:6px;height:34px;padding:0 4px!important;border:0!important;border-radius:0;
  background:transparent!important;font-size:12.5px;font-weight:600;color:#334155}
#wrapTool:not(#_):not(#_) .tool-row label.chk input[type=number]{height:28px;border-radius:7px;border:1px solid #d5dbe5;background:#fff;text-align:center;font-weight:700;color:#0f172a}
#wrapTool:not(#_):not(#_) .tool-row label.chk input[type=checkbox]{width:16px;height:16px;accent-color:#E31937}
/* Nhãn trạng thái */
#wrapTool:not(#_):not(#_) .tool-row .gstat:not(:empty){display:inline-flex;align-items:center;gap:7px;height:28px;padding:0 11px;border-radius:999px;
  border:1px solid #e2e8f0;background:#f1f5f9;color:#475569;font:700 11.5px/1 system-ui,sans-serif}
#wrapTool:not(#_):not(#_) .tool-row .gstat:not(:empty)::before{content:"";width:7px;height:7px;border-radius:50%;background:#94a3b8}
#wrapTool:not(#_):not(#_) .tool-row .gstat.on{background:#f0fdf4;border-color:#bbf7d0;color:#166534}
#wrapTool:not(#_):not(#_) .tool-row .gstat.on::before{background:#16a34a}
#wrapTool:not(#_) #melWarn{margin-left:2px!important;padding:0 11px!important;height:28px;line-height:28px!important;border-radius:999px!important;font:700 11.5px/28px system-ui,sans-serif!important}
/* Hẹn giờ briefing */
#wrapTool:not(#_):not(#_) .bf-alarm{gap:8px;padding:0 0 0 12px!important;border-radius:9px!important;background:#f8fafc!important;border:1px solid #e2e8f0!important;box-shadow:none!important}
#wrapTool:not(#_):not(#_) .bf-alarm.armed{background:#fff7ed!important;border-color:#fb923c!important}
#wrapTool:not(#_):not(#_) .bf-alarm-clock{color:#0f172a}
#wrapTool:not(#_):not(#_) .bf-alarm.armed .bf-alarm-clock{color:#c2410c}
#wrapTool:not(#_):not(#_) .bf-alarm-mins{height:26px;border-radius:7px;background:#fff;border:1px solid #d5dbe5}
#wrapTool:not(#_):not(#_) .bf-alarm-mins span{color:#64748b}
#wrapTool:not(#_):not(#_) #bfAlarmAt{color:#0f172a}
#wrapTool:not(#_):not(#_) .bf-alarm-hit{padding-top:0;margin-top:0}
#wrapTool:not(#_):not(#_) .bf-alarm-hit .btn{border-radius:0 8px 8px 0!important}
/* Giao diện đêm */
html.night #wrapTool:not(#_) .toolbars{background:#151922!important;border-bottom-color:#2a3140}
html.night #wrapTool:not(#_):not(#_) .tool-row{border-bottom-color:#232a36!important;color:#e2e8f0}
html.night #wrapTool:not(#_):not(#_) .tool-row > .tlbl{color:#e2e8f0!important;background:transparent!important;text-shadow:none!important}
html.night #wrapTool:not(#_):not(#_) .tool-row .tg + .tg{border-left-color:#2f3747!important}
html.night ${B}${NEUTRAL}{--tn:color-mix(in srgb,var(--tc) 45%,#fff);--tr-fg:var(--tn);background:color-mix(in srgb,var(--tc) 24%,#1e2430)!important;
  border-color:color-mix(in srgb,var(--tc) 55%,#1e2430)!important;color:var(--tn)!important;-webkit-text-fill-color:var(--tn)!important}
html.night ${B}${NEUTRAL}:not(#_) *{color:var(--tn)!important;-webkit-text-fill-color:var(--tn)!important}
html.night ${B}${NEUTRAL}:hover:not(:disabled){background:color-mix(in srgb,var(--tc) 38%,#1e2430)!important;border-color:color-mix(in srgb,var(--tc) 80%,#fff)!important}
html.night ${B}${NEUTRAL}:is(.on,[aria-pressed="true"]){--tr-fg:#fff;background:var(--tc)!important;border-color:var(--tc)!important;color:#fff!important;-webkit-text-fill-color:#fff!important}
html.night #wrapTool:not(#_):not(#_) .tool-row select{background-color:#1e2430!important;border-color:#3a4050!important;color:#e2e8f0!important}
html.night #wrapTool:not(#_):not(#_) .tool-row label.chk{color:#cbd5e1;background:transparent!important}
html.night #wrapTool:not(#_):not(#_) .tool-row label.chk input[type=number],html.night #wrapTool:not(#_):not(#_) .bf-alarm-mins{background:#1e2430!important;border-color:#3a4050!important;color:#e2e8f0!important}
html.night #wrapTool:not(#_):not(#_) #bfAlarmAt{background:transparent!important;color:#e2e8f0!important;-webkit-text-fill-color:#e2e8f0!important}
html.night #wrapTool:not(#_):not(#_) .tool-row .gstat:not(:empty){background:#1e2430;border-color:#3a4050;color:#cbd5e1}
html.night #wrapTool:not(#_):not(#_) .tool-row .gstat.on{background:#12261a;border-color:#1f5a34;color:#86efac}
html.night #wrapTool:not(#_):not(#_) .bf-alarm{background:#1a202b!important;border-color:#3a4050!important}
html.night #wrapTool:not(#_):not(#_) .bf-alarm.armed{background:#33200f!important;border-color:#c2410c!important}
html.night #wrapTool:not(#_):not(#_) .bf-alarm-clock,html.night #wrapTool:not(#_):not(#_) #bfAlarmAt{color:#e2e8f0}
html.night #wrapTool:not(#_):not(#_) .bf-alarm.armed .bf-alarm-clock{color:#fdba74}
html.night #wrapTool:not(#_):not(#_) .bf-alarm-mins span{color:#94a3b8}
</style>`;

/** Emoji đứng trước chữ nút được thay bằng biểu tượng nét (CSS); chữ trong nhật ký giữ nguyên. */
const LABEL_SWAPS: Array<[string, string]> = [
  ['⬆ Add file</button>', 'Add file</button>'],
  ['⬆ Add crew</button>', 'Add crew</button>'],
  ['✅ Verify</button>', 'Verify</button>'],
  ['⬆ Add briefing</button>', 'Add briefing</button>'],
  ['>🖨 In GD</button>', '>In GD</button>'],
  ['>✉ Tạo EZFW</button>', '>Tạo EZFW</button>'],
  ['>📂 File ATC Aviweb</button>', '>File ATC Aviweb</button>'],
  ['✂ Tách MEL</button>', 'Tách MEL</button>'],
  ['btn.textContent = "✂ Tách MEL";', 'btn.textContent = "Tách MEL";'],
  ['🌐 Đăng nhập Outlook Web</button>', 'Đăng nhập Outlook Web</button>'],
  ['checking: "🌐 Outlook Web', 'checking: "Outlook Web'],
  ['refreshing: "🌐 Outlook Web', 'refreshing: "Outlook Web'],
  ['interactive_required: "🌐 Outlook Web', 'interactive_required: "Outlook Web'],
  ['healthy: "🌐 Outlook Web', 'healthy: "Outlook Web'],
  ['stale: "🌐 Đăng nhập', 'stale: "Đăng nhập'],
  ['error: "🌐 Outlook Web', 'error: "Outlook Web'],
  ['|| text || "🌐 Đăng nhập Outlook Web"', '|| text || "Đăng nhập Outlook Web"'],
];

export function patchToolRowsSkinPage(html: string): string {
  let out = html;
  for (const [from, to] of LABEL_SWAPS) out = out.replaceAll(from, to);
  return out.replace('</head>', () => TOOL_ROWS_SKIN + '</head>');
}
