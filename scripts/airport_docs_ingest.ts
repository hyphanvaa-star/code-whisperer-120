// One-off / repeatable bulk load of airport chart packs: `bun scripts/airport_docs_ingest.ts <zip|pdf|dir>...`
// Reads SUPABASE_URL + SUPABASE_SERVICE_ROLE_KEY from the environment; re-running skips files whose bytes are unchanged.
import { createClient } from "@supabase/supabase-js";
import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import { mkdirSync, readdirSync, readFileSync, rmSync, statSync } from "node:fs";
import { basename, join } from "node:path";
import { classifyDocPage, DOC_BODY_MAX, docIcaoOfFile, docPageHash, rulesNeedingReview } from "../src/lib/tool/port/airport_docs";

const url = process.env["SUPABASE_URL"], key = process.env["SUPABASE_SERVICE_ROLE_KEY"];
if (!url || !key) throw new Error("SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY missing");
const db = createClient(url, key, { auth: { persistSession: false } });
const BUCKET = "airport-docs", SOURCE = "jeppesen";

async function retry<T>(what: string, fn: () => Promise<T>): Promise<T> {
  let last: unknown;
  for (let i = 0; i < 4; i++) {
    try { return await fn(); } catch (e) { last = e; await new Promise(r => setTimeout(r, 1500 * (i + 1))); }
  }
  throw new Error(what + ": " + (last instanceof Error ? last.message : String(last)));
}

async function one(file: string): Promise<string> {
  const icao = docIcaoOfFile(basename(file));
  if (!icao) return "skip-name";
  const bytes = readFileSync(file), sha = createHash("sha256").update(bytes).digest("hex");
  const { data: old } = await db.from("airport_docs").select("id,sha256").eq("icao", icao).eq("source", SOURCE).maybeSingle();
  const rehash = !!old && old.sha256 === sha && process.env["REHASH"] === "1";
  if (old && old.sha256 === sha && !rehash) return "same";
  const text = execFileSync("pdftotext", ["-enc", "UTF-8", file, "-"], { maxBuffer: 1 << 30 }).toString("utf8");
  const pages = text.split("\f");
  if (pages.length > 1 && !(pages[pages.length - 1] ?? "").trim()) pages.pop();
  if (!pages.length) return "empty";
  const path = `${SOURCE}/${icao}.pdf`;
  if (!rehash) await retry("upload " + icao, async () => {
    const { error } = await db.storage.from(BUCKET).upload(path, bytes, { contentType: "application/pdf", upsert: true });
    if (error) throw new Error(error.message);
  });
  const rows = pages.map((raw, i) => {
    const body = raw.replace(/\u0000/g, "").trim(), info = classifyDocPage(body);
    return { page: i + 1, icao, kind: info.kind, chart_id: info.chart_id, title: info.title, eff: info.eff, body: body.slice(0, DOC_BODY_MAX), hash: body ? docPageHash(body) : "" };
  });
  const doc = await retry("doc " + icao, async () => {
    const { data, error } = await db.from("airport_docs").upsert({ icao, source: SOURCE, path, pages: rows.length, bytes: bytes.length, sha256: "", uploaded_at: new Date().toISOString() }, { onConflict: "icao,source" }).select("id").single();
    if (error) throw new Error(error.message);
    return data;
  });
  await retry("clear " + icao, async () => { const { error } = await db.from("airport_doc_pages").delete().eq("doc_id", doc.id); if (error) throw new Error(error.message); });
  for (let i = 0; i < rows.length; i += 100) {
    const part = rows.slice(i, i + 100).map(r => ({ ...r, doc_id: doc.id }));
    await retry("pages " + icao, async () => { const { error } = await db.from("airport_doc_pages").insert(part); if (error) throw new Error(error.message); });
  }
  if (old) {
    const { data: rules } = await db.from("airport_doc_rules").select("id,status,page_hash").eq("icao", icao);
    const stale = rulesNeedingReview(rules || [], rows.map(r => r.hash));
    if (stale.length) await db.from("airport_doc_rules").update({ status: "review", updated_at: new Date().toISOString() }).in("id", stale);
  }
  // The checksum is written last, so an interrupted load is redone on the next run.
  await retry("seal " + icao, async () => { const { error } = await db.from("airport_docs").update({ sha256: sha }).eq("id", doc.id); if (error) throw new Error(error.message); });
  return rehash ? "rehashed" : old ? "replaced" : "new";
}

function pdfsOf(arg: string): { files: string[]; tmp: string } {
  if (/\.zip$/i.test(arg)) {
    const tmp = join("/tmp/airport-docs-ingest", basename(arg).replace(/\W+/g, "_"));
    rmSync(tmp, { recursive: true, force: true }); mkdirSync(tmp, { recursive: true });
    execFileSync("unzip", ["-q", "-o", arg, "-d", tmp]);
    return { files: walk(tmp), tmp };
  }
  return { files: statSync(arg).isDirectory() ? walk(arg) : [arg], tmp: "" };
}
function walk(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap(e => e.isDirectory() ? walk(join(dir, e.name)) : /\.pdf$/i.test(e.name) ? [join(dir, e.name)] : []).sort();
}

for (const arg of process.argv.slice(2)) {
  const { files, tmp } = pdfsOf(arg);
  const tally: Record<string, number> = {}, failed: string[] = [];
  for (const f of files) {
    let res: string;
    try { res = await one(f); } catch (e) { res = "error"; failed.push(basename(f) + ": " + (e instanceof Error ? e.message : String(e))); }
    tally[res] = (tally[res] || 0) + 1;
  }
  console.log(basename(arg), files.length, "files", JSON.stringify(tally));
  failed.forEach(f => console.log("  FAILED", f));
  if (tmp) rmSync(tmp, { recursive: true, force: true });
}
