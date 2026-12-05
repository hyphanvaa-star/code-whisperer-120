// Reconnect the original whole-tool colour picker/night mode to the newer PRO skin.
// Presentation only: the original applyTint/localStorage mechanism remains authoritative.
const THEME_RESTORE_CSS = `<style id="theme-restore">
:root{--ops-brand-red:#e31937;--ops-brand-gold:#ffcf00;--ops-brand-white:#fff;--ops-brand-badge:#850f24}
html.tint{
  --theme-bg:var(--tint-bg);--theme-paper:var(--tint-paper);--theme-header:var(--tint-header);
  --theme-header-ink:var(--tint-header-ink);--theme-ink:var(--ink);--theme-muted:var(--ink-soft);
  --theme-line:var(--tint-line);--theme-row:var(--tint-row);--theme-row-alt:var(--tint-row-alt);
  --theme-sel:var(--tint-sel);--theme-chip:var(--tint-chip);--theme-accent:var(--tint-btn);
  --theme-accent-ink:var(--tint-accent-ink);--theme-on-paper:var(--tint-on-paper);
}
html.night:not(.tint){
  --theme-bg:#08080a;--theme-paper:#121214;--theme-header:#0a0a0c;--theme-header-ink:#ffe9c4;
  --theme-ink:#eeeae4;--theme-muted:#c8c4bc;--theme-line:#2e2e34;--theme-row:#18181c;
  --theme-row-alt:#141416;--theme-sel:#2a2228;--theme-chip:#1a1a1e;--theme-accent:#c45a7c;
  --theme-accent-ink:#fff;--theme-on-paper:#ffcc77;
}
html:is(.tint,.night){
  --x-bg:var(--theme-bg);--x-card:var(--theme-paper);--x-ink:var(--theme-ink);
  --x-ink2:var(--theme-muted);--x-mute:var(--theme-muted);--x-line:var(--theme-line);
  --x-line2:var(--theme-line);--x-red:var(--theme-accent);--x-red-d:var(--theme-accent);
  --x-red-50:var(--theme-sel);--x-red-100:var(--theme-sel);--x-yel:var(--theme-on-paper);
  --x-khb-ink:var(--theme-ink);--ops-panel:var(--theme-paper);--ops-panel-ink:var(--theme-ink);
  --ops-panel-muted:var(--theme-muted);--ops-panel-line:var(--theme-line);
  --ops-panel-accent:var(--theme-accent);--ops-panel-on-accent:var(--theme-accent-ink);
  --atc-paper:var(--theme-paper);--atc-stripe:var(--theme-row-alt);--atc-hover:var(--theme-sel);
  --atc-ink:var(--theme-ink);--atc-line:var(--theme-line);--atc-missing:var(--theme-muted);
}
html:is(.tint,.night),html:is(.tint,.night) body,html:is(.tint,.night) .app{
  background:var(--theme-bg) !important;background-image:none !important;color:var(--theme-ink);
}
html:is(.tint,.night) :is(aside,main,.pane,main.split2,.sheet,.lim-pane,.accard,.fpl-card,.tbl-wrap,.toolbar,.toolbars,.modes,.aside-head){
  background:var(--theme-paper) !important;background-image:none !important;border-color:var(--theme-line) !important;color:var(--theme-ink);
}
html:is(.tint,.night) :is(#wrapGeneral,#wrapTool,#wrapCompare,#wrapXls,#wrapVer,#wrapFpl,#wrapFplText,#wrapAtcCheck,#wrapLimits,#wrapNotam,#wrapNoticeRules,#wrapHandover){
  background:var(--theme-paper) !important;color:var(--theme-ink);
}
html:is(.tint,.night) :is(header,header:not(.md),header#mdRoom){
  background-color:var(--theme-header) !important;border-color:var(--theme-line) !important;
}
html:is(.tint,.night) header#mdRoom :is(.md-denpyo,.filt-actions,.ops-header-live,#opsAcctMenu){
  background:var(--theme-paper) !important;border-color:var(--theme-line) !important;color:var(--theme-ink) !important;
}
html:is(.tint,.night) header#mdRoom{--x-red:var(--theme-ink)}
html:is(.tint,.night) header#mdRoom :is(.md-denpyo input,.md-denpyo select,.filt-actions .btn,#aiFab,.hdr-switch,.theme-switch){
  background:var(--theme-paper) !important;border-color:var(--theme-line) !important;color:var(--theme-ink) !important;-webkit-text-fill-color:var(--theme-ink) !important;
}
html:is(.tint,.night) header#mdRoom :is(.md-field label,.filt-actions #btnAcc .who,.hdr-switch-lab.r,.theme-switch-lab.r,#aiFab .n){
  color:var(--theme-ink) !important;-webkit-text-fill-color:var(--theme-ink) !important;
}
html:is(.tint,.night) :is(input[type=text],input[type=search],input[type=number],input[type=password],input[type=date],input[type=time],input:not([type]),select,textarea){
  background:var(--theme-paper) !important;border-color:var(--theme-line) !important;color:var(--theme-ink) !important;-webkit-text-fill-color:var(--theme-ink) !important;
}
html:is(.tint,.night) :is(.btn.ghost,.btn.sec,.btn.secondary,.btn.light,.toolbar .btn,.toolbars .btn,.subtabs .btn,.sheet .btn,.lim-pane .btn,.toolbar2 .ft-tool-group .btn.small){
  background:var(--theme-chip) !important;color:var(--theme-on-paper) !important;-webkit-text-fill-color:var(--theme-on-paper) !important;border-color:var(--theme-line) !important;
}
html:is(.tint,.night) :is(.btn.primary,.btn.t-go,.btn.act,.btn[aria-pressed=true],#ftExport){
  background:var(--theme-accent) !important;color:var(--theme-accent-ink) !important;-webkit-text-fill-color:var(--theme-accent-ink) !important;border-color:var(--theme-accent) !important;
}
html:is(.tint,.night) :is(table thead th,table > tr:first-child > th,.tooltbl th),
html:is(.tint,.night) #wrapFplText .fttbl thead th,
html:is(.tint,.night) :is(#wrapGeneral table.gtable,#wrapTool table.tooltbl) thead th,
html:is(.tint,.night) :is(#wrapGeneral .gtable,.xlstbl,#wrapCompare .cmptbl,#wrapVer .tooltbl,#wrapAtcCheck #acTbl,#wrapTool .tooltbl,#wrapLimits .limtbl) thead th{
  background:var(--theme-header) !important;background-image:none !important;color:var(--theme-header-ink) !important;-webkit-text-fill-color:var(--theme-header-ink) !important;border-color:var(--theme-line) !important;
}
html:is(.tint,.night) table thead th *{color:var(--theme-header-ink) !important;-webkit-text-fill-color:var(--theme-header-ink) !important}
html:is(.tint,.night) table thead th :is(input,select,textarea){background:var(--theme-paper) !important;color:var(--theme-ink) !important;-webkit-text-fill-color:var(--theme-ink) !important}
html:is(.tint,.night) table tbody td{color:var(--theme-ink);border-bottom-color:var(--theme-line) !important;background:var(--theme-row)}
html:is(.tint,.night) table tbody tr:nth-child(even) > td{background:var(--theme-row-alt)}
html:is(.tint,.night) table tbody tr:hover > td{background:var(--theme-sel) !important}
html:is(.tint,.night) table tbody tr:is(.sel,.on,.active,.selected) > td{background:var(--theme-sel) !important}
html:is(.tint,.night) :is(.detail-tabs,.sheet-head,.lim-title,.ftconv-h,.fpl-lead,.theme-menu,#ddPop,.nm-flt-menu){
  background:var(--theme-paper) !important;color:var(--theme-ink) !important;border-color:var(--theme-line) !important;
}
html:is(.tint,.night) :is(.aside-head .mode,.modes .mode){background:var(--theme-chip) !important;color:var(--theme-on-paper) !important}
html:is(.tint,.night) :is(.aside-head .mode.on,.modes .mode.on){background:var(--theme-accent) !important;color:var(--theme-accent-ink) !important;-webkit-text-fill-color:var(--theme-accent-ink) !important}
html:is(.tint,.night) :is(.aside-head .mode.on,.modes .mode.on) *:not(.mode-bang):not(.mode-bang *){color:var(--theme-accent-ink) !important;-webkit-text-fill-color:var(--theme-accent-ink) !important}
html:is(.tint,.night) :is(.aside-head .mode.on,.modes .mode.on)::before{background:var(--theme-accent-ink) !important}
html:is(.tint,.night) :is(.aside-head .mode.on,.modes .mode.on) :is(svg,svg *){stroke:var(--theme-accent-ink) !important}
header#mdRoom .ops-header-brand{--x-red:var(--ops-brand-red);--x-yel:var(--ops-brand-gold)}
header#mdRoom .ops-hud{background:var(--ops-brand-gold) !important}
header#mdRoom .ops-hud::before{background:var(--ops-brand-red) !important}
header#mdRoom :is(.ops-brand-title strong,.ops-brand-title span,.ops-brand-sub,.ops-brand-meta,.ops-brand-contact a,.ops-brand-ver){color:var(--ops-brand-white) !important;-webkit-text-fill-color:var(--ops-brand-white) !important}
header#mdRoom .ops-brand-ver{background:var(--ops-brand-badge) !important}
header#mdRoom :is(.ops-brand-credit em,.ops-brand-contact svg){color:var(--ops-brand-gold) !important;-webkit-text-fill-color:var(--ops-brand-gold) !important}
html:is(.tint,.night) #wrapFplText:not(#_) > .toolbar2,
html:is(.tint,.night) #wrapFplText:not(#_) #ftCountLine{background:var(--theme-chip) !important;color:var(--theme-ink) !important;border-color:var(--theme-line) !important}
html:is(.tint,.night) #wrapFplText > .toolbar2 :is(.ft-tool-group,.ftdsp){background:var(--theme-paper) !important;border-color:var(--theme-line) !important;color:var(--theme-ink) !important}
html:is(.tint,.night) #wrapFplText > .tbl-wrap{background:var(--theme-paper) !important;border-color:var(--theme-line) !important}
html:is(.tint,.night) #wrapFplText .fttbl tbody td{background:var(--theme-row);border-bottom-color:var(--theme-line) !important;border-right-color:var(--theme-line) !important}
html:is(.tint,.night) #wrapFplText .fttbl tbody tr:nth-child(even) td{background:var(--theme-row-alt)}
html:is(.tint,.night) #wrapFplText .fttbl tbody tr:hover td{background:var(--theme-sel) !important}
html:is(.tint,.night) #wrapFplText .fttbl tbody tr:has(td:first-child input:checked) td{background:var(--theme-sel) !important}
html:is(.tint,.night) #wrapFplText .fttbl tbody input[type=text]:not([class*="ft-"]){color:var(--theme-ink) !important;-webkit-text-fill-color:var(--theme-ink) !important}
html:is(.tint,.night) #wrapFplText .fttbl :where(tbody input[type=text]):hover,
html:is(.tint,.night) #wrapFplText .fttbl tbody input[type=text]:focus{background-color:var(--theme-paper) !important;border-color:var(--theme-line) !important}
html:is(.tint,.night) footer{background:var(--theme-header) !important;color:var(--theme-header-ink) !important;border-color:var(--theme-line) !important}
/* The aircraft and brand are independent of the selected workspace palette. */
header#mdRoom{background-image:var(--airport-clean) !important}
header#mdRoom .md-stage{top:104px !important;left:24px !important;width:clamp(600px,48%,760px) !important;height:60px !important}
header#mdRoom .md-denpyo{box-sizing:border-box !important;border-radius:8px !important;padding:5px 4px !important;grid-template-columns:1.6fr 1fr .8fr .8fr 1fr 1.5fr !important}
header#mdRoom .md-denpyo :is(.md-row,.filt-rail > *,.md-field){box-sizing:border-box !important}
header#mdRoom .md-field{grid-template-rows:16px 28px !important;gap:2px !important;align-content:center !important}
header#mdRoom .md-field label{font-size:9px !important}
header#mdRoom :is(input,select){box-sizing:border-box !important;height:28px !important;min-height:0 !important;max-width:100% !important;min-width:0 !important}
header#mdRoom .filt-actions{box-sizing:border-box !important;width:300px !important;right:12px !important;top:122px !important;height:44px !important}
header#mdRoom .filt-actions .btn{box-sizing:border-box !important;min-height:0 !important;border-radius:6px !important;font-size:10px !important;white-space:nowrap !important}
header#mdRoom :is(#btnOfpCheck,#aiFab,.hdr-switch,.theme-switch){box-sizing:border-box !important;left:auto !important;top:78px !important;width:60px !important;height:36px !important;min-height:0 !important;border-radius:6px !important}
header#mdRoom #btnOfpCheck{right:216px !important;background:var(--ops-brand-red) !important;border-color:var(--ops-brand-red) !important;color:var(--ops-brand-white) !important;-webkit-text-fill-color:var(--ops-brand-white) !important}
header#mdRoom #btnOfpCheck *{color:var(--ops-brand-white) !important;-webkit-text-fill-color:var(--ops-brand-white) !important}
header#mdRoom .hdr-switch{right:148px !important}
header#mdRoom .theme-switch{right:80px !important}
header#mdRoom #aiFab{right:12px !important}
html:is(.tint,.night) header#mdRoom :is(.filt-actions .btn,.hdr-switch,.theme-switch,#aiFab) *{color:var(--theme-ink) !important;-webkit-text-fill-color:var(--theme-ink) !important}
html:is(.tint,.night) header#mdRoom :is(.md-field label .ops-field-icon,.filt-actions .ops-field-icon,.ops-clock-icon){color:var(--theme-ink) !important}
html:is(.tint,.night) header#mdRoom input::placeholder{color:var(--theme-muted) !important;-webkit-text-fill-color:var(--theme-muted) !important}
html:is(.tint,.night) header#mdRoom .md-denpyo :is(input,select){color:var(--theme-ink) !important;-webkit-text-fill-color:var(--theme-ink) !important}
html:is(.tint,.night) header#mdRoom :is(input,select):focus{background:var(--theme-paper) !important;border-color:var(--theme-on-paper) !important}
html:is(.tint,.night) header#mdRoom :is(.filt-actions .btn,.hdr-switch,.theme-switch,#aiFab):hover{background:var(--theme-sel) !important;border-color:var(--theme-on-paper) !important;transform:none !important}
html:is(.tint,.night) header#mdRoom :is(.filt-actions #btnAcc:hover .who,.hdr-switch:hover .hdr-switch-lab.r,.theme-switch:hover .theme-switch-lab.r,#aiFab:hover .n){color:var(--theme-ink) !important;-webkit-text-fill-color:var(--theme-ink) !important}
@media(max-width:1100px){
  .aside-head{top:252px !important}
  header#mdRoom{height:244px !important;min-height:244px !important}
  header#mdRoom .ops-header-brand{width:660px !important;height:100px !important}
  header#mdRoom .ops-header-live{top:104px !important;right:12px !important;height:62px !important}
  header#mdRoom .md-stage{top:176px !important;left:12px !important;width:calc(100% - 336px) !important}
  header#mdRoom .filt-actions{top:192px !important}
  header#mdRoom :is(#btnOfpCheck,#aiFab,.hdr-switch,.theme-switch){top:146px !important}
  header#mdRoom .ops-header-live{top:8px !important;max-width:calc(100% - 680px) !important}
  header#mdRoom .ops-weather{display:none !important}
}
@media(max-width:760px){
  .aside-head{top:390px !important}
  header#mdRoom{height:382px !important;min-height:382px !important;background-size:auto 100% !important;background-position:center !important}
  header#mdRoom .ops-header-brand{width:100% !important;height:104px !important;padding:12px !important}
  header#mdRoom .ops-brand-top{gap:10px !important}
  header#mdRoom .ops-vj-mark{padding-right:10px !important}
  header#mdRoom .ops-vj-logo{width:62px !important;height:24px !important}
  header#mdRoom .ops-brand-title{gap:6px !important;flex-wrap:wrap !important}
  header#mdRoom .ops-brand-title strong{font-size:22px !important}
  header#mdRoom .ops-brand-title span{font-size:13px !important}
  header#mdRoom .ops-brand-ver{font-size:10px !important;padding:3px 5px !important}
  header#mdRoom .ops-brand-sub{font-size:12px !important}
  header#mdRoom .ops-brand-meta{width:100% !important;gap:5px !important;font-size:10px !important;flex-wrap:wrap !important;white-space:normal !important;margin-top:6px !important;padding-top:6px !important}
  header#mdRoom .ops-brand-contact{flex-wrap:wrap !important;gap:3px !important}
  header#mdRoom .ops-header-live{top:112px !important;left:12px !important;right:12px !important;max-width:none !important;height:54px !important;justify-content:space-between !important}
  header#mdRoom .ops-weather{display:grid !important;padding-right:8px !important;gap:5px !important}
  header#mdRoom .ops-clock-wrap{padding:0 8px !important}
  header#mdRoom .ops-clock-icon{display:none !important}
  header#mdRoom .ops-account{padding-left:6px !important}
  header#mdRoom .md-stage{top:176px !important;left:12px !important;width:calc(100% - 24px) !important;height:108px !important}
  header#mdRoom .md-denpyo{grid-template-columns:1.4fr 1fr 1fr !important;grid-template-rows:1fr 1fr !important;row-gap:4px !important}
  header#mdRoom :is(#btnOfpCheck,#aiFab,.hdr-switch,.theme-switch){top:294px !important}
  header#mdRoom .filt-actions{top:336px !important;width:calc(100% - 24px) !important}
}
</style>`;

const OLD_BOOT = `_tintPick = "default";\n  applyTint("default");`;
const NEW_BOOT = `const themeNight = readSavedTheme();\n  _tintPick = readSavedTint() || "default";\n  applyTint(_tintPick);\n  if(_tintPick === "default") applyTheme(themeNight);\n  syncAccountTint();`;
// The account's saved colour wins over this browser's copy (shared office PCs); a pick made while it loads is kept.
const ACCOUNT_SYNC = `function saveTintLocal(id){\n  try{\n    if(id === "default") localStorage.removeItem("db-color-pick");\n    else localStorage.setItem("db-color-pick", id);\n  }catch(e){}\n}\nfunction syncAccountTint(){\n  if(window.__tintSync) return;\n  window.__tintSync = fetch("/api/ui/theme").then(r => r.json()).then(d => {\n    if(!d || !d.ok){ window.__tintSync = null; return; }\n    const id = d.tint;\n    if(window.__tintPicked || typeof id !== "string" || id === _tintPick) return;\n    if(id !== "default" && !THEMES.some(x => x.id === id)) return;\n    _tintPick = id;\n    saveTintLocal(id);\n    applyTint(id);\n  }).catch(() => { window.__tintSync = null; });\n}\nfunction commitTint(id){`;

export function patchThemeRestorePage(html: string): string {
  return html
    .replace(`function commitTint(id){\n  _tintPick = id || "default";\n  applyTint(_tintPick);\n}`,
      `function commitTint(id){\n  _tintPick = id || "default";\n  window.__tintPicked = true;\n  saveTintLocal(_tintPick);\n  fetch("/api/ui/theme", {method:"POST", headers:{"Content-Type":"application/json"}, body:JSON.stringify({tint:_tintPick})}).catch(() => {});\n  applyTint(_tintPick);\n}`)
    .replace('function commitTint(id){', ACCOUNT_SYNC)
    // Previewing the default swatch must not forget the saved pick: only commitTint writes storage.
    .replace(`    try{\n      localStorage.removeItem("db-color-pick");\n      localStorage.removeItem("db-color");\n    }catch(e){}\n    markTintSwatch("default");`, `    markTintSwatch("default");`)
    .replaceAll(OLD_BOOT, NEW_BOOT)
    .replace('</head>', THEME_RESTORE_CSS + '</head>');
}
