import { describe, expect, it } from "vitest";
import { attachSkipEvent, patchPibwxAttachStatePage, pibwxHaveKinds, PIBWX_HAVE_LABEL } from "../pibwx_attach_state";
import page from "../../../../tool/page.html?raw";

describe("PIB/WX file already on FliteBrief", () => {
  it("the skip line confirms the cell as attached (not new) so it turns green", () => {
    const m = attachSkipEvent("VJC740-VVBM-VVVH.pdf", "VJC740", "wx");
    expect(m.attached).toBe(true);
    expect(m.new).toBe(false);
    expect(m.found).toBe("VJC740");
    expect(m.doc_kind).toBe("wx");
    expect(m.text).toContain("chuyến đã có file này");
  });

  it("rows loaded from the board mark the kinds FliteBrief already has", () => {
    expect(pibwxHaveKinds({ has_pib: true, has_wx: false })).toEqual(["pib"]);
    expect(pibwxHaveKinds({ has_pib: false, has_wx: true })).toEqual(["wx"]);
    expect(pibwxHaveKinds({ has_pib: true, has_wx: true })).toEqual(["pib", "wx"]);
    expect(pibwxHaveKinds({ has_pib: false, has_wx: false })).toEqual([]);
  });

  it("patches the page: label 'đã có file' and marks on load", () => {
    const out = patchPibwxAttachStatePage(page);
    expect(out).not.toContain('"đã có trên FliteBrief"');
    expect(out).toContain(`m.new ? "đã add mới lên FliteBrief" : "${PIBWX_HAVE_LABEL}"`);
    expect(out).toContain("function tlMarkHave(tr, f)");
    expect(out).toContain("tlMarkHave(tr, f);\n      ei++;");
    expect(out).toContain('tlMarkHave(tlAdd("", f.callsign), f);');
    expect(out).toContain("for(const f of src) tlMarkHave(tlAdd(f.callsign, f.callsign), f);");
  });

  it("the injected marker sets an ok result per present kind", () => {
    const out = patchPibwxAttachStatePage(page);
    const start = out.indexOf("const tlHaveKinds = ");
    const end = out.indexOf("function tlSetResult(tr, text, cls, kind){");
    const calls: unknown[][] = [];
    const run = new Function("tlSetResult", out.slice(start, end) + "\nreturn tlMarkHave;");
    const tlMarkHave = run((...a: unknown[]) => calls.push(a)) as (tr: unknown, f: unknown) => unknown;
    const tr = {};
    expect(tlMarkHave(tr, { has_pib: true, has_wx: false })).toBe(tr);
    expect(calls).toEqual([[tr, PIBWX_HAVE_LABEL, "ok", "pib"]]);
  });
});
