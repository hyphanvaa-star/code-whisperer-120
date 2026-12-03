/** Handover dates follow the office's calendar, independent of PC timezone. */
export function handoverToday(now = new Date()): string {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Ho_Chi_Minh', year: 'numeric', month: '2-digit', day: '2-digit',
  }).formatToParts(now);
  const value = (kind: string) => parts.find(part => part.type === kind)?.value || '';
  return `${value('year')}-${value('month')}-${value('day')}`;
}

/** Only the displayed default changes; saved sheets and flight data stay intact. */
export function patchHandoverDatePage(html: string): string {
  return html
    .replace(/function hoToday\(\)\{[\s\S]*?\n\}/, `function hoToday(){ return (${handoverToday.toString()})(); }`)
    .replace('async function hoShow(){\n  hoFillDspList();',
      'async function hoShow(){\n  if($("#hoDate")) $("#hoDate").value = hoToday();\n  hoFillDspList();')
    .replace('$("#hoDate").value = (data && data.date) || hoToday();',
      '$("#hoDate").value = hoToday();');
}