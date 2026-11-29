/** PIB/WX table: a file that FliteBrief already holds is a finished cell.
 *  Browser-safe — shared by the attach job (server) and the tool-page shim. */

export const PIBWX_HAVE_LABEL = "đã có file";

export type PibwxKind = "pib" | "wx";

/** Stream line for a file the sector already carries: confirms the cell as attached. */
export function attachSkipEvent(name: string, callsign: string, kind: PibwxKind) {
  return {
    type: "line" as const,
    text: `⊘ ${name}: chuyến đã có file này — bỏ qua`,
    found: callsign,
    doc_kind: kind,
    attached: true,
    new: false,
  };
}

/** Which cells of a freshly added row are already covered on FliteBrief. */
export function pibwxHaveKinds(f: { has_pib?: unknown; has_wx?: unknown } | null | undefined): PibwxKind[] {
  if (!f) return [];
  const out: PibwxKind[] = [];
  if (f.has_pib) out.push("pib");
  if (f.has_wx) out.push("wx");
  return out;
}

const ATTACH_LABEL = 'm.new ? "đã add mới lên FliteBrief" : "đã có trên FliteBrief"';
const DSP_LOOP = '      tlResetRow(tr);\n      tlPaintStd(tr);\n      ei++;\n    } else {\n      tlAdd("", f.callsign);\n    }\n    added++;';
const FILL_LOOP = "  for(const f of src) tlAdd(f.callsign, f.callsign);";

/** Patch the original page: skipped-but-present files turn green, and rows loaded
 *  from the board show cells FliteBrief already has instead of "—". */
export function patchPibwxAttachStatePage(html: string): string {
  const helper = `const tlHaveKinds = ${pibwxHaveKinds.toString()};\n`
    + `function tlMarkHave(tr, f){ if(tr) for(const k of tlHaveKinds(f)) tlSetResult(tr, ${JSON.stringify(PIBWX_HAVE_LABEL)}, "ok", k); return tr; }\n`;
  return html
    .replace("function tlSetResult(tr, text, cls, kind){", () => helper + "function tlSetResult(tr, text, cls, kind){")
    .replace(ATTACH_LABEL, () => `m.new ? "đã add mới lên FliteBrief" : ${JSON.stringify(PIBWX_HAVE_LABEL)}`)
    .replace(DSP_LOOP, () => '      tlResetRow(tr);\n      tlPaintStd(tr);\n      tlMarkHave(tr, f);\n      ei++;\n    } else {\n      tlMarkHave(tlAdd("", f.callsign), f);\n    }\n    added++;')
    .replace(FILL_LOOP, () => "  for(const f of src) tlMarkHave(tlAdd(f.callsign, f.callsign), f);");
}
