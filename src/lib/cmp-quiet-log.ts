// Presentation-only patch: the background Compare scans (crew fill, OFP
// weight fill) repeat every polling cycle, so they must not write to the
// black log panel. Their state stays visible in the crew chip and the cells.
const CREW_LOG = `  write("✓ đã lấy đủ tổ bay cho " + want.length + " chuyến trong Excel — "
    + (n ? n + " chuyến lệch" : "khớp hết"), n ? "fail" : "ok");
`;
const OFP_LOG = `    if(failN) write("OFP: " + failN + " chuyến chưa đọc được PDF"
      + (lastErr ? " (" + lastErr + ")" : "")
      + ". Bấm Cmp để thử lại.", "fail");
`;

export function patchCmpQuietLogPage(html: string | null): string {
  if(html === null) return '';
  return html.replace(CREW_LOG, '').replace(OFP_LOG, '');
}
