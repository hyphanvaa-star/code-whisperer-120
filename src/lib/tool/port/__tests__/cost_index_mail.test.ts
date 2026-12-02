import { describe, expect, it } from "vitest";
import { applyCostIndexMail, effectiveDate, htmlRows, isCostIndexSubject, parseCostIndexMail, pickCostIndexMail } from "../cost_index_mail";

const td = (v: string, attrs = "") => `<td ${attrs} style="border:solid 1pt"><p class=MsoNormal><b><span>${v || "&nbsp;"}</span></b></p></td>`;
const line = (cells: string[]) => `<tr>${cells.map(c => td(c)).join("")}</tr>`;
const table = (body: string[][], dom = ["12", "16", "21", "29"]) => `<table class=MsoNormalTable>
<tr>${td("COST INDEX", "colspan=2")}${td("A320")}${td("A321CEO")}${td("A321NEO")}${td("A330")}</tr>
<tr>${td("For Domestic Flight", "colspan=2")}${dom.map(v => td(v)).join("")}</tr>
<tr>${td("For<br>International flight Departure from", `rowspan=${body.length}`)}${body[0]!.map(c => td(c)).join("")}</tr>
${body.slice(1).map(line).join("\n")}</table>`;
const oct = [
  ["Viet Nam", "11", "14", "18", "25"], ["South East Asia", "10", "13", "17", "23"], ["Taiwan/HongKong/Macau", "11", "15", "19", "25"],
  ["Japan", "11", "14", "18", "24"], ["Korea", "11", "14", "18", "25"], ["China", "10", "13", "17", "22"],
  ["Kazakhstan", "", "", "", "18"], ["India", "11", "14", "18", "25"], ["Australia", "", "", "18", "24"],
  ["Russia", "", "", "15", "20"], ["Czechia", "", "", "14", "18"],
];
const mail = (body: string[][], when: string, dom?: string[]) => `<html><head><style>td{color:red}</style></head><body><div><table><tr><td>
<p>Dear Capt Lorenzo and Mr Gilbert</p><p>As approval from DFO, FOE would like to inform OMC and FCD summary of Cost Index value effective from ${when} as below:</p>
${table(body, dom)}<p>TKS/BRDGS</p></td></tr></table></div></body></html>`;
const saved = [
  { id: "domestic", region: "For Domestic Flight", a320: "13", a321ceo: "17", a321neo: "22", a330: "30" },
  { id: "vietnam", region: "Viet Nam", a320: "11", a321ceo: "15", a321neo: "19", a330: "26" },
  { id: "sea", region: "South East Asia", a320: "10", a321ceo: "13", a321neo: "17", a330: "23" },
  { id: "twhk", region: "Taiwan/HongKong/Macau", a320: "12", a321ceo: "15", a321neo: "20", a330: "27" },
  { id: "japan", region: "Japan", a320: "11", a321ceo: "14", a321neo: "19", a330: "25" },
  { id: "korea", region: "Korea", a320: "12", a321ceo: "15", a321neo: "20", a330: "27" },
  { id: "china", region: "China", a320: "11", a321ceo: "14", a321neo: "18", a330: "24" },
  { id: "kz", region: "Kazakhstan", a320: "", a321ceo: "", a321neo: "", a330: "18" },
  { id: "india", region: "India", a320: "11", a321ceo: "15", a321neo: "19", a330: "26" },
  { id: "aus", region: "Australia", a320: "", a321ceo: "", a321neo: "18", a330: "25" },
  { id: "russia", region: "Russia", a320: "", a321ceo: "", a321neo: "14", a330: "19" },
  { id: "extra1", region: "", a320: "", a321ceo: "", a321neo: "", a330: "" },
  { id: "extra2", region: "Mongolia", a320: "", a321ceo: "", a321neo: "", a330: "21" },
];

describe("Cost Index mail", () => {
  it("accepts the subject variants FOE may use and rejects unrelated mail", () => {
    for (const s of ["UPDATE COST INDEX OCT2026", "Cost Index", "RE: update cost index", "FW: COSTINDEX Q1", "New CI value from 01JAN2027", "Cập nhật Cost-Index tháng 1"]) {
      expect(isCostIndexSubject(s), s).toBe(true);
    }
    for (const s of ["AIRCRAFT TECHNICAL SUMMARY 02 DEC 2026", "CI", "Taxi-out Fuel Q4-2026", "INCIDENT UPDATE"]) {
      expect(isCostIndexSubject(s), s).toBe(false);
    }
  });
  it("reads the effective date in the forms seen in mail", () => {
    expect(effectiveDate("Cost Index value effective from 29OCT2026 as below")).toBe("2026-10-29");
    expect(effectiveDate("Effective date: 01-Jan-27")).toBe("2027-01-01");
    expect(effectiveDate("effective from 5 January 2027")).toBe("2027-01-05");
    expect(effectiveDate("effective from 29/10/2026")).toBe("2026-10-29");
    expect(effectiveDate("effective from 31FEB2026")).toBe("");
    expect(effectiveDate("no date here")).toBe("");
  });
  it("reads every region row of the body table, blanks included", () => {
    const got = parseCostIndexMail(mail(oct, "29OCT2026"));
    expect(got?.effective).toBe("2026-10-29");
    expect(got?.rows).toHaveLength(12);
    expect(got?.rows[0]).toEqual({ region: "For Domestic Flight", a320: "12", a321ceo: "16", a321neo: "21", a330: "29" });
    expect(got?.rows[1]).toEqual({ region: "Viet Nam", a320: "11", a321ceo: "14", a321neo: "18", a330: "25" });
    expect(got?.rows[7]).toEqual({ region: "Kazakhstan", a320: "", a321ceo: "", a321neo: "", a330: "18" });
    expect(got?.rows[11]).toEqual({ region: "Czechia", a320: "", a321ceo: "", a321neo: "14", a330: "18" });
  });
  it("finds no table in a mail that only mentions cost index", () => {
    expect(parseCostIndexMail("<p>Please see the cost index for A320 and A330 in the attachment</p>")).toBeNull();
    expect(htmlRows("<table><tr><td>a<td>b</table>")).toEqual([["a", "b"]]);
  });
  it("prefers the latest effective date over a newer reply quoting an older table", () => {
    const got = pickCostIndexMail([
      { subject: "RE: UPDATE COST INDEX SEP2026", received: "2026-12-01T02:00:00Z", html: mail(oct, "01SEP2026", ["13", "17", "22", "30"]) },
      { subject: "UPDATE COST INDEX OCT2026", received: "2026-10-27T03:00:00Z", html: mail(oct, "29OCT2026") },
      { subject: "COST INDEX question", received: "2026-12-02T00:00:00Z", html: "<p>which cost index?</p>" },
    ]);
    expect(got?.mail.subject).toBe("UPDATE COST INDEX OCT2026");
    expect(got?.rows[0]?.a320).toBe("12");
  });
  it("lays mail values over the saved table, keeping unmentioned rows and seating new regions in a spare row", () => {
    const read = parseCostIndexMail(mail(oct, "29OCT2026"))!;
    const got = applyCostIndexMail(saved, read.rows);
    expect(got.rows.map(r => r.id)).toEqual(saved.map(r => r.id));
    expect(got.rows[0]).toEqual({ id: "domestic", region: "For Domestic Flight", a320: "12", a321ceo: "16", a321neo: "21", a330: "29" });
    expect(got.rows.find(r => r.id === "extra1")).toEqual({ id: "extra1", region: "Czechia", a320: "", a321ceo: "", a321neo: "14", a330: "18" });
    expect(got.rows.find(r => r.id === "extra2")?.a330).toBe("21");
    expect(got.added).toEqual(["Czechia"]);
    expect(got.kept).toEqual(["Mongolia"]);
    expect(got.changes).toContainEqual({ id: "domestic", region: "For Domestic Flight", key: "a320", from: "13", to: "12" });
    expect(got.changes.some(c => c.id === "sea")).toBe(false);
    const again = applyCostIndexMail(got.rows, read.rows);
    expect(again.changes).toEqual([]);
    expect(again.added).toEqual([]);
  });
  it("adds a row when no spare row is left", () => {
    const got = applyCostIndexMail(saved.filter(r => r.id !== "extra1"), [{ region: "Czechia", a320: "", a321ceo: "", a321neo: "14", a330: "18" }]);
    expect(got.rows.at(-1)).toEqual({ id: "extra1", region: "Czechia", a320: "", a321ceo: "", a321neo: "14", a330: "18" });
  });
});
