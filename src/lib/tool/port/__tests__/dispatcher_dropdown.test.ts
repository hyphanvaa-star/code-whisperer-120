import { readFileSync } from "node:fs";
import { beforeEach, describe, expect, it } from "vitest";

const route = readFileSync("src/routes/tool-page.ts", "utf8");
const start = route.indexOf("const ddScript = `") + "const ddScript = `".length;
const end = route.indexOf("`;\n\nlet cached", start);
const ddScript = Function("return `" + route.slice(start, end) + "`")() as string;

function openDropdown(sel: HTMLSelectElement) {
  sel.getBoundingClientRect = () => ({
    x: 20, y: 20, top: 20, left: 20, right: 220, bottom: 50,
    width: 200, height: 30, toJSON: () => ({}),
  }) as DOMRect;
  sel.dispatchEvent(new MouseEvent("mousedown", { bubbles: true }));
  return document.querySelector("#ddPop") as HTMLDivElement;
}

describe("custom dispatcher dropdown", () => {
  beforeEach(() => {
    document.body.replaceChildren();
    document.querySelector("#ddPop")?.remove();
    window.eval(ddScript);
  });

  it("keeps the selected dispatcher visible while its held option is disabled", () => {
    const sel = document.createElement("select");
    sel.add(new Option("— Tất cả —", ""));
    const held = new Option("PHAN THANH HY", "PHAN THANH HY");
    held.disabled = true;
    held.selected = true;
    sel.add(held);
    sel.add(new Option("PHAM DUY DUC", "PHAM DUY DUC"));
    sel.value = "PHAN THANH HY";
    document.body.appendChild(sel);

    const pop = openDropdown(sel);
    const labels = [...pop.querySelectorAll(".dd-row .dd-tx")].map(el => el.textContent);
    expect(pop.hidden).toBe(false);
    expect(labels).toContain("PHAN THANH HY");
    expect(pop.querySelector(".dd-row.on .dd-tx")?.textContent).toBe("PHAN THANH HY");
  });

  it("does not expose unrelated disabled options", () => {
    const sel = document.createElement("select");
    sel.add(new Option("— Tất cả —", ""));
    const disabled = new Option("KHONG DUOC CHON", "KHONG DUOC CHON");
    disabled.disabled = true;
    sel.add(disabled);
    document.body.appendChild(sel);

    const pop = openDropdown(sel);
    const labels = [...pop.querySelectorAll(".dd-row .dd-tx")].map(el => el.textContent);
    expect(labels).not.toContain("KHONG DUOC CHON");
  });
});
