// Reconnect the original whole-tool colour picker/night mode to the newer PRO skin.
// Presentation only: the original applyTint/localStorage mechanism remains authoritative.
const THEME_RESTORE_CSS = `<style id="theme-restore">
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
  background:var(--theme-header) !important;background-image:none !important;border-color:var(--theme-line) !important;
}
html:is(.tint,.night) header#mdRoom :is(.md-denpyo,.filt-actions,.ops-header-live,#opsAcctMenu){
  background:var(--theme-paper) !important;border-color:var(--theme-line) !important;color:var(--theme-ink) !important;
}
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
html:is(.tint,.night) :is(.aside-head .mode.on,.modes .mode.on){background:var(--theme-accent) !important;color:var(--theme-accent-ink) !important}
html:is(.tint,.night) :is(.ops-brand-title strong,.ops-brand-title span,.ops-brand-sub,.ops-brand-meta,.ops-brand-contact a){color:var(--theme-accent-ink) !important;-webkit-text-fill-color:var(--theme-accent-ink) !important}
html:is(.tint,.night) :is(.ops-brand-credit em,.ops-brand-contact svg){color:var(--theme-accent-ink) !important}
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
</style>`;

const OLD_BOOT = `_tintPick = "default";\n  applyTint("default");`;
const NEW_BOOT = `const themeNight = readSavedTheme();\n  _tintPick = readSavedTint() || "default";\n  applyTint(_tintPick);\n  if(_tintPick === "default") applyTheme(themeNight);`;

export function patchThemeRestorePage(html: string): string {
  return html
    .replace(`function commitTint(id){\n  _tintPick = id || "default";\n  applyTint(_tintPick);\n}`,
      `function commitTint(id){\n  _tintPick = id || "default";\n  try{\n    if(_tintPick === "default") localStorage.removeItem("db-color-pick");\n    else localStorage.setItem("db-color-pick", _tintPick);\n  }catch(e){}\n  applyTint(_tintPick);\n}`)
    .replaceAll(OLD_BOOT, NEW_BOOT)
    .replace('</head>', THEME_RESTORE_CSS + '</head>');
}
