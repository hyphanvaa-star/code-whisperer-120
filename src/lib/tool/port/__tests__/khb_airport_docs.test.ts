import { describe, expect, it } from "vitest";
import { patchKhbAirportDocsPage } from "../khb_airport_docs";

describe("airport document warnings in the tool page", () => {
  it("adds document hits to the limit list and one Validation item", () => {
    const html = '<head></head>function ftLimHits(st){\n  return hits;\n}\nfunction ftPaintLimInp(inp, list){}\n'
      + '  const items = cmpValidationVerified(raw, item => cmpValVfHas(td, item));\n"CI/TAXI":"⚙"};\n  tip.appendChild(pop);\n  tip.classList.add("show");';
    const out = patchKhbAirportDocsPage(html);
    expect(out).toContain("  ftDocHits(st, hits, places);\n  return hits;\n}");
    expect(out).toContain("cmpDocItem(sid)");
    expect(out).toContain('"AIRPORT DOC":"📄"');
    expect(out).toContain("ft-ap-doc-hint");
    expect(out.indexOf("function ftDocHits")).toBeLessThan(out.indexOf("function ftPaintLimInp"));
  });
});
