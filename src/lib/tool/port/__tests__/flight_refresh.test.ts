import { readFileSync } from "node:fs";
import { runInNewContext, Script } from "node:vm";
import { describe, expect, it } from "vitest";
import { flightBoardChanged, patchFlightRefreshPage } from "../flight_refresh";

const page = patchFlightRefreshPage(readFileSync("src/tool/page.html", "utf8"));
const code = page.slice(page.indexOf("let toolFlightRevision = 0;"), page.indexOf("// Đổi bộ lọc", page.indexOf("let toolFlightRevision = 0;")));
function harness(fetch: (url: string) => Promise<unknown>) {
  const context = { fetch, URLSearchParams, console, allFlights: [{ id: 394 }], flights: [{ id: 1 }], OPS_BACK_H: 6, BOARD_BACK_H: 6, OPS_AHEAD_H: 24, BOARD_AHEAD_H: 24, NM_FLT_AHEAD_H: 24 };
  return { context, api: runInNewContext(code + "\n({syncToolFlights, keepFlightSelection})", context) };
}
const response = (flights: unknown[]) => ({ ok: true, json: async () => ({ flights }) });

describe("flight catalogue refresh", () => {
  it("keeps every embedded script valid after applying the shim", () => {
    const scripts = [...page.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/g)];
    expect(scripts.length).toBeGreaterThan(0);
    for (const script of scripts) expect(() => new Script(script[1] ?? "")).not.toThrow();
  });
  it("always requests fresh unfiltered flights in −6/+24 hours", async () => {
    let query = "";
    const { api, context } = harness(async url => { query = url; return response([{ id: 394 }]); });
    await api.syncToolFlights(false);
    const p = new URL(query, "https://example.test").searchParams;
    expect(p.get("refresh")).toBe("1");
    expect(p.get("back")).toBe("6");
    expect(p.get("ahead")).toBe("24");
    expect(p.has("dispatcher")).toBe(false);
    expect(context.allFlights).toEqual([{ id: 394 }]);
  });
  it("a failed request never substitutes the filtered board", async () => {
    const { api, context } = harness(async () => ({ ok: false }));
    await api.syncToolFlights(true);
    expect(context.allFlights).toEqual([{ id: 394 }]);
  });
  it("ignores an older response that arrives after the latest refresh", async () => {
    let release: (value: unknown) => void = () => {};
    let n = 0;
    const { api, context } = harness(async () => ++n === 1 ? new Promise(r => { release = r; }) : response([{ id: 852 }]));
    const older = api.syncToolFlights(false);
    await api.syncToolFlights(true);
    release(response([{ id: 394 }]));
    await older;
    expect(context.allFlights).toEqual([{ id: 852 }]);
  });
  it("keeps a temporarily missing DSP selected, without making it an active option", () => {
    const { api } = harness(async () => response([]));
    const sel = document.createElement("select");
    sel.add(new Option("Tất cả", ""));
    const previous = new Option("PHAN THANH HY", "PHAN THANH HY");
    api.keepFlightSelection(sel, previous.value, previous);
    expect(sel.value).toBe("PHAN THANH HY");
    expect(sel.selectedOptions[0]?.disabled).toBe(true);
  });
  it("allows an authoritative empty catalogue to clear rows", async () => {
    const { api, context } = harness(async () => response([]));
    await api.syncToolFlights(true);
    expect(context.allFlights).toEqual([]);
  });
});
describe("header DSP list background refresh", () => {
  const src = page.slice(page.indexOf("async function loadDispatchers(lanThu, quiet){"), page.indexOf("/* Nạp tập chuyến"));
  const keepSrc = code.slice(code.indexOf("function keepFlightSelection"));
  function setup(lists: { name: string; flights: number }[][]) {
    const sel = document.createElement("select");
    sel.add(new Option("— Tất cả —", ""));
    document.body.replaceChildren(sel);
    const log: string[] = [];
    let n = 0;
    const context = {
      document, JSON, setTimeout, $: () => sel, qs: () => "refresh=1", markDsp: () => {}, markDspSelect: () => {},
      write: (m: string) => log.push(m),
      fetch: async () => {
        const list = lists[Math.min(n++, lists.length - 1)];
        return list ? { ok: true, json: async () => ({ dispatchers: list }) } : { ok: false, status: 500 };
      },
    };
    return { sel, log, calls: () => n, load: runInNewContext(src + keepSrc + "\nloadDispatchers", context) as (n?: number, quiet?: boolean) => Promise<void> };
  }
  const labels = (sel: HTMLSelectElement) => [...sel.options].map(o => o.textContent);

  it("is called by the 20-second cycle on both the unchanged and changed board paths", () => {
    expect(page.match(/await loadDispatchers\(0, true\)/g)?.length).toBe(2);
  });
  it("shows a new flight count and keeps the chosen DSP", async () => {
    const t = setup([[{ name: "HY", flights: 3 }], [{ name: "HY", flights: 4 }, { name: "HUY", flights: 1 }]]);
    await t.load();
    t.sel.value = "HY";
    await t.load(0, true);
    expect(labels(t.sel)).toEqual(["— Tất cả —", "HY (4 Flts)", "HUY (1 Flts)"]);
    expect(t.sel.value).toBe("HY");
  });
  it("keeps the chosen DSP selected but disabled when it has no flights left", async () => {
    const t = setup([[{ name: "HY", flights: 3 }], [{ name: "HUY", flights: 1 }]]);
    await t.load();
    t.sel.value = "HY";
    await t.load(0, true);
    expect(t.sel.value).toBe("HY");
    expect(t.sel.selectedOptions[0]?.disabled).toBe(true);
  });
  it("leaves the list untouched while it is open or unchanged", async () => {
    const t = setup([[{ name: "HY", flights: 3 }], [{ name: "HY", flights: 3 }], [{ name: "HY", flights: 9 }]]);
    await t.load();
    const first = t.sel.options[1];
    await t.load(0, true);
    expect(t.sel.options[1]).toBe(first);
    t.sel.focus();
    await t.load(0, true);
    expect(labels(t.sel)).toEqual(["— Tất cả —", "HY (3 Flts)"]);
  });
  it("a failed background read stays silent and does not retry", async () => {
    const t = setup([]);
    await t.load(0, true);
    expect(t.calls()).toBe(1);
    expect(t.log).toEqual([]);
  });
});

describe("new-flight watch on an empty board", () => {
  it("polls FliteBrief and loads a newly released flight without a manual refresh", async () => {
    const src = page.slice(page.indexOf("async function nfTick(){"), page.indexOf("function nfToast(", page.indexOf("async function nfTick(){")));
    const reloads: unknown[][] = [];
    const notices: string[] = [];
    let reads = 0;
    const context = {
      flights: [] as { id: number }[], nfBusy: false, nfLastAt: 0,
      document: { hidden: false, querySelector: () => null },
      Date, Set, setTimeout: (fn: () => void) => { fn(); return 0; },
      qs: () => "refresh=1",
      fetch: async () => { reads++; return response([{ id: 852, callsign: "VJC852" }]); },
      loadFlights: async (...args: unknown[]) => { reloads.push(args); },
      loadDispatchers: async () => {}, nfRefreshDropdowns: async () => {},
      nfToast: (message: string) => notices.push(message),
    };
    const tick = runInNewContext(src + "\nnfTick", context) as () => Promise<void>;
    await tick();
    expect(reads).toBe(1);
    expect(reloads).toEqual([[true, true]]);
    expect(notices[0]).toContain("VJC852");
  });
});

describe("board reload when FliteBrief recomputes a flight that keeps its id", () => {
  const base = { id: 394, callsign: "VJC394", std: "2026-11-29T03:00:00Z", reg: "VN-A528", plan_no: "51", ops_phase: "ground", ofp_ack: true };
  it("the 20-second cycle uses the change check", () => {
    expect(page).toContain("added.length || flightBoardChanged(flights, d.flights, nfSeenSig).length;");
  });
  it.each([["new CFP", { plan_no: "52" }], ["new aircraft", { reg: "VN-A668" }], ["new time", { std: "2026-11-29T03:45:00Z" }]])("%s on the same flight is a change", (_n, patch) => {
    expect(flightBoardChanged([base], [{ ...base, ...patch }], new Map()).map(f => f["id"])).toEqual([394]);
  });
  it("identical data, OOOI status and browser-side acknowledgements are not a change", () => {
    expect(flightBoardChanged([base], [{ ...base }], new Map())).toEqual([]);
    expect(flightBoardChanged([base], [{ ...base, ops_phase: "airborne", ofp_ack: false }], new Map())).toEqual([]);
  });
  it("a flight not yet on the board is left to the new-flight path", () => {
    expect(flightBoardChanged([base], [{ ...base, id: 852 }], new Map())).toEqual([]);
  });
  it("one upstream change asks for one reload even if the board stays behind", () => {
    const seen = new Map<string, string>(), fresh = [{ ...base, plan_no: "52" }];
    expect(flightBoardChanged([base], fresh, seen)).toHaveLength(1);
    expect(flightBoardChanged([base], fresh, seen)).toEqual([]);
    expect(flightBoardChanged([base], [{ ...base, plan_no: "53" }], seen)).toHaveLength(1);
  });
});
