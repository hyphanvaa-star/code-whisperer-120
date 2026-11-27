import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { icaoDof, icaoField, icaoRouteMatches, parseAddressees, utcDof } from "../jetplan_addressees";

// Cut from the real View ICAO page of CFP 7490 (VJC423 VVNB-VVPK, 27NOV26).
const page = `
<span class="marker">&lt;=FF</span><INPUT maxlength="71" class="longtext" type="text" name="depAddr1" value="VVNBZPZX VVHMZQZX VVVVZPZX VVPKZPZX VVPKZTZX VVHNZQZX VVNBZTZX">
<INPUT maxlength="71" class="longtext" type="text" name="depAddr2" value="">
<INPUT maxlength="62" class="longtext" type="text" name="depAddr3" value="">
<INPUT maxlength="7" class="inptext" type="text" name="filingTime" value="27NOV26"><INPUT maxlength="20" class="inptext" type="text" name="originator">
<INPUT maxlength="12" class="inptext" type="text" name="callsign" value="VJC423">
<INPUT class="inptext" type="text" name="pod" value="VVNB"><INPUT class="inptext" type="text" name="etd" value="0915">
<INPUT class="longtext" type="text" name="route1" value="NAH3A NAH Q1 DAN DAN1Q">
<INPUT class="inptext" type="text" name="poa" value="VVPK"><INPUT class="inptext" type="text" name="alternate1" value="VVDN">
<INPUT class="longtext" type="text" name="otherInfo1" value="PBN/A1B2C1D1L1O2S1S2 NAV/RNP2 DOF/261127 REG/VNA646 EET/VVHM0038">
<INPUT class="longtext" type="text" name="otherInfo2" value=" SEL/DGKL CODE/888143 OPR/VIETJET AIR PER/C TALT/VVCI">`;

describe("JetPlan View ICAO addressees", () => {
  it("VJ423 CFP 7490 gives the seven addressees in page order", () => {
    expect(parseAddressees(page)).toEqual(["VVNBZPZX", "VVHMZQZX", "VVVVZPZX", "VVPKZPZX", "VVPKZTZX", "VVHNZQZX", "VVNBZTZX"]);
  });

  it("joins the continuation lines and drops duplicates", () => {
    const p = page.replace('name="depAddr2" value=""', 'name="depAddr2" value="ZGGGZQZX VVNBZPZX"').replace('name="depAddr3" value=""', 'name="depAddr3" value="ZJSAZQZX"');
    expect(parseAddressees(p).slice(7)).toEqual(["ZGGGZQZX", "ZJSAZQZX"]);
  });

  it("only accepts 8-letter codes and never reads route or Field 18", () => {
    const p = page.replace(/name="depAddr1" value="[^"]*"/, 'name="depAddr1" value="VVNBZPZ VVNBZPZXX VVNB1PZX VVHMZQZX"');
    expect(parseAddressees(p)).toEqual(["VVHMZQZX"]);
    expect(parseAddressees(page.replace(/name="depAddr1" value="[^"]*"/, 'name="depAddr1" value=""'))).toEqual([]);
    expect(parseAddressees("<p>ADDRESSEE(S) VVNBZPZX</p>")).toEqual([]);
  });

  it("matches only the flight's own route", () => {
    expect(icaoRouteMatches(page, "VVNB", "VVPK")).toBe(true);
    expect(icaoRouteMatches(page, "VVNB", "VVTS")).toBe(false);
    expect(icaoRouteMatches(page, "VVPK", "VVNB")).toBe(false);
    expect(icaoRouteMatches(page, "", "")).toBe(false);
    expect(icaoRouteMatches("<html></html>", "VVNB", "VVPK")).toBe(false);
  });

  it("reads DOF and the UTC day of the departure", () => {
    expect(icaoDof(page)).toBe("261127");
    expect(utcDof(Date.UTC(2026, 10, 27, 9, 15))).toBe("261127");
    expect(utcDof(0)).toBe("");
    expect(icaoField(page, "originator")).toBe("");
  });
});

describe("EXPORT TPL ATC shim anchors", () => {
  it("still finds the popup code it patches", () => {
    const src = readFileSync("src/tool/page.html", "utf8");
    for (const a of [
      "function khbTplInit(){",
      `+'<div class="ft-tpl-warn" style="color:#dc2626;font-weight:700;font-size:12px"></div>';`,
      `m.querySelector("#ftTplMsg").textContent="";m.classList.add("open");};`,
      `<div class="note">Mỗi chuyến một ô. Kèm DEFAULT ADDRESS;`,
    ]) expect(src.split(a).length, a).toBe(2);
  });
});
