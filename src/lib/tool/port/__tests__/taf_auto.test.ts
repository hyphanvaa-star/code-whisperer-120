import { readFileSync } from "node:fs";
import { expect, test } from "vitest";
import { patchTafAutoPage, tafAutoDue, tafReusable, TAF_AUTO_MS } from "../taf_auto";

const NOW = Date.parse("2026-11-29T01:30:00Z");
const ago = (min: number) => new Date(NOW - min * 60_000).toISOString();

test("TAF tự nạp mỗi 30 phút", () => {
  expect(TAF_AUTO_MS).toBe(30 * 60_000);
  expect(tafAutoDue(NOW - 29 * 60_000, NOW)).toBe(false);
  expect(tafAutoDue(NOW - 30 * 60_000, NOW)).toBe(true);
});

test("lượt tự nạp dùng lại bộ TAF vừa tải, bấm tay thì tải mới", () => {
  expect(tafReusable(ago(10), NOW, true)).toBe(true);
  expect(tafReusable(ago(10), NOW, false)).toBe(false);
  expect(tafReusable(ago(1), NOW, false)).toBe(true);
  expect(tafReusable(ago(31), NOW, true)).toBe(false);
  expect(tafReusable(null, NOW, true)).toBe(false);
  expect(tafReusable("x", NOW, true)).toBe(false);
});

test("trang công cụ nhận đủ các chỗ vá TAF", () => {
  const missing: string[] = [];
  const out = patchTafAutoPage(readFileSync("src/tool/page.html", "utf8"), missing);
  expect(missing).toEqual([]);
  expect(out).not.toContain('fetch("/api/taf/refresh")).json()');
  expect(out.match(/tafFetchRefresh\(/g)?.length).toBe(5);
});
