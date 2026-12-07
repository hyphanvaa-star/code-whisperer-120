/**
 * Company-PC destination folders when the helper reports no D: drive.
 * D:\x → C:\x, but never the bare C:\ root: Windows lets a normal user create
 * folders there, not files, so root saves fail with "Permission denied".
 * Kinds in ROOT_FOLDER never use a bare drive root at all: they get their named folder.
 */
const ROOT_FOLDER: Record<string, string> = { briefing: "Briefing" };

export function pcDest(path: string, hasD: boolean | undefined, kind = ""): string {
  let out = path;
  if (/^d:/i.test(out) && hasD === false) out = "C:" + out.slice(2);
  const root = /^([a-z]):[\\/]*$/i.exec(out);
  const drive = root?.[1]?.toUpperCase();
  const folder = ROOT_FOLDER[kind];
  // Briefing never lands loose in a drive root (user rule): it gets its own folder on any drive.
  if (drive && folder) out = `${drive}:\\${folder}`;
  else if (drive === "C") out = "C:\\OMC";
  return out;
}

/** A helper timeout means the job is still queued; anything else is a real write failure. */
export function isPcWaitTimeout(err: unknown): boolean {
  return /hết thời gian chờ/i.test(err instanceof Error ? err.message : String(err ?? ""));
}
