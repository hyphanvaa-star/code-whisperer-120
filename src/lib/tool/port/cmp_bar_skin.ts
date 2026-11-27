// V 8.12 — hàng nút tab Flight Supervisor (so PLD/EST · EST · Omni · Reload · Giao ca · ATC check · nhãn Crewlist/FPL VER):
// cùng kiểu với hàng nút tab công cụ — dải trắng phẳng, nút cùng cỡ có biểu tượng nét, mỗi nút phụ một màu (--tc),
// nhãn trạng thái dạng viên tròn. Chỉ đổi hình thức; id/onclick giữ nguyên. Áp sau cùng trong chuỗi patch /tool-page.

const svg = (d: string) =>
  "%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='black' stroke-width='2.2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='" + d + "'/%3E%3C/svg%3E";

/** id nút → [màu, nét biểu tượng]; nút không có màu là nút chính (đỏ). */
const BUTTONS: Array<[string, string | null, string]> = [
  ['estRefresh', '#1d4ed8', 'M23 4v6h-6 M1 20v-6h6 M3.5 9a9 9 0 0 1 14.9-3.4L23 10 M1 14l4.6 4.4A9 9 0 0 0 20.5 15'],
  ['estUpload', '#b45309', 'M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z'],
  ['cmpRun', null, 'M17 1l4 4-4 4 M3 11V9a4 4 0 0 1 4-4h14 M7 23l-4-4 4-4 M21 13v2a4 4 0 0 1-4 4H3'],
  ['cmpHoBtn', '#4338ca', 'M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2 M9 3a4 4 0 1 0 0 8 4 4 0 0 0 0-8z M23 21v-2a4 4 0 0 0-3-3.9 M16 3.1a4 4 0 0 1 0 7.8'],
  ['cmpAtcBtn', '#0f766e', 'M12 10a2 2 0 1 0 0 4 2 2 0 0 0 0-4z M16.2 7.8a6 6 0 0 1 0 8.4 M7.8 16.2a6 6 0 0 1 0-8.4 M19.1 4.9a10 10 0 0 1 0 14.2 M4.9 19.1a10 10 0 0 1 0-14.2'],
];

const R = '#wrapCompare:not(#_):not(#_):not(#_) > #estBar';
const N = `${R} > .btn:not(#cmpRun)`;

export const CMP_BAR_SKIN = `<style id="cmp-bar-v2">
${R}{flex-wrap:wrap!important;gap:8px!important;padding:9px 16px!important;background:#fff!important;border-bottom:1px solid #e5e9f0!important;
  box-shadow:0 8px 16px -14px rgba(15,23,42,.3)!important;overflow:visible!important}
${R} > label.chk{height:34px;padding:0 12px 0 2px!important;margin-right:4px;border:0!important;border-right:1px solid #e2e8f0!important;border-radius:0!important;
  background:transparent!important;font-size:12.5px;font-weight:700;color:#1e293b}
${R} > label.chk input{width:16px;height:16px;accent-color:#E31937}
${R} > .btn{display:inline-flex;align-items:center;justify-content:center;gap:7px;height:34px!important;min-width:0!important;padding:0 13px!important;
  border-radius:9px!important;font-size:12.5px!important;font-weight:700!important;line-height:1!important;letter-spacing:.01em;white-space:nowrap;
  background-image:none!important;filter:none!important;text-shadow:none!important;transition:background-color .12s,border-color .12s,box-shadow .12s}
${R} > .btn:active:not(:disabled){transform:translateY(1px)!important}
${R} > .btn:focus-visible{outline:2px solid #0f172a;outline-offset:2px}
${R} > .btn:disabled{opacity:.55!important}
${R} > #cmpRun{--tf:#fff;background:#E31937!important;border:1px solid #E31937!important;color:#fff!important;-webkit-text-fill-color:#fff!important;
  box-shadow:0 1px 2px rgba(176,16,40,.35)!important}
${R} > #cmpRun:hover:not(:disabled){background:#B01028!important;border-color:#B01028!important}
${N}{--tc:#0e7490;--tf:var(--tc);background:color-mix(in srgb,var(--tc) 8%,#fff)!important;border:1px solid color-mix(in srgb,var(--tc) 32%,#fff)!important;
  color:var(--tc)!important;-webkit-text-fill-color:var(--tc)!important;box-shadow:0 1px 1px rgba(15,23,42,.04)!important}
${N}:hover:not(:disabled){background:color-mix(in srgb,var(--tc) 16%,#fff)!important;border-color:color-mix(in srgb,var(--tc) 60%,#fff)!important}
${BUTTONS.filter(b => b[1]).map(([id, c]) => `${R}:not(#_) > #${id}{--tc:${c}}`).join('\n')}
${BUTTONS.map(([id, , d]) => `${R} > #${id}::before{content:""!important;flex:none;display:block!important;width:14px!important;height:14px!important;margin:0!important;padding:0!important;border:0!important;border-radius:0!important;box-shadow:none!important;transform:none!important;background:var(--tf,#1e293b)!important;mask:url("data:image/svg+xml,${svg(d)}") center/contain no-repeat}`).join('\n')}
/* Trạng thái EST */
${R} #estStat{height:28px!important;padding:0 11px 0 4px!important;border-radius:999px!important;background:#f1f5f9!important;border:1px solid #e2e8f0!important;
  font:600 11.5px/1 'JetBrains Mono',monospace!important;color:#334155!important;min-width:0!important;max-width:280px}
${R} #estStat::before{padding:4px 7px!important;border-radius:999px!important;background:#1d4ed8!important}
/* Nhãn Crewlist / FPL VER / CREW */
${R} :is(#cmpFileBar,#cmpVerBar){height:28px;box-sizing:border-box;padding:0 12px 0 10px!important;font-size:12px!important;font-weight:700!important;max-width:340px!important;box-shadow:none}
${R} #cmpFileBar{margin-left:auto!important;background:#f0fdf4;border-color:#bbf7d0;color:#166534!important}
${R} #cmpFileBar::before{width:7px;height:7px;background:#16a34a;box-shadow:none}
${R} #cmpVerBar{margin-left:0!important}
${R} #cmpHoBtn{margin-left:4px}
${R} #estCrew{gap:6px!important;margin-left:2px}
${R} #estCrew .vd{display:inline-flex;align-items:center;height:26px;padding:0 10px!important;border-radius:999px!important;font:700 11.5px/1 system-ui,sans-serif!important;white-space:nowrap}
/* Giao diện đêm */
html.night ${R}{background:#151922!important;border-bottom-color:#2a3140!important}
html.night ${R} > label.chk{color:#e2e8f0;border-right-color:#2f3747!important}
html.night ${N}{--tn:color-mix(in srgb,var(--tc) 45%,#fff);--tf:var(--tn);background:color-mix(in srgb,var(--tc) 24%,#1e2430)!important;
  border-color:color-mix(in srgb,var(--tc) 55%,#1e2430)!important;color:var(--tn)!important;-webkit-text-fill-color:var(--tn)!important}
html.night ${N}:hover:not(:disabled){background:color-mix(in srgb,var(--tc) 38%,#1e2430)!important;border-color:color-mix(in srgb,var(--tc) 80%,#fff)!important}
html.night ${R} #estStat{background:#1e2430!important;border-color:#3a4050!important;color:#cbd5e1!important}
html.night ${R} #cmpFileBar{background:#12261a;border-color:#1f5a34;color:#86efac!important}
</style>`;

/** Emoji trước chữ nút thay bằng biểu tượng nét (CSS); cả chỗ JS trả chữ nút về sau khi chạy xong. */
const LABEL_SWAPS: Array<[string, string]> = [
  ['>🔄 EST</button>', '>EST</button>'],
  ['btn.textContent = "🔄 EST";', 'btn.textContent = "EST";'],
  ['>📂 Omni</button>', '>Omni</button>'],
  ['btn.textContent = "📂 Omni";', 'btn.textContent = "Omni";'],
];

export function patchCmpBarSkinPage(html: string): string {
  let out = html;
  for (const [from, to] of LABEL_SWAPS) out = out.replaceAll(from, to);
  return out.replace('</head>', () => CMP_BAR_SKIN + '</head>');
}
