/** Keep repeated flight numbers as separate, real Crewlist sectors. */
export function patchKhbDuplicateFlightsPage(html: string): string {
  return html
    .replace('      const found = matches[0];', `      const current = ftRows[index + founds.length];
      const used = new Set(ftRows.filter((row, at) => row && at !== index + founds.length).map(row => String(row.id)));
      founds.forEach(hit => used.add(String(hit.flight.id)));
      const found = matches.find(row => current && String(row.id) === String(current.id) && !used.has(String(row.id)))
        || matches.find(row => !used.has(String(row.id)));`)
    .replace(`    for(let j = 0; j < ftRows.length; j++){
      if(j !== at && ftRows[j] && String(ftRows[j].id) === String(hit.flight.id)) ftRows[j] = null;
    }`, '')
    .replace(`  for(let j = 0; j < ftRows.length; j++){
    if(j !== index && ftRows[j] && String(ftRows[j].id) === String(chosen.id)) ftRows[j] = null;
  }`, `  const other = ftRows.findIndex((row, at) => at !== index && row && String(row.id) === String(chosen.id));
  if(other >= 0){
    // Swap existing sectors intact: payload, manual edits and receipts stay with their sector.
    ftRows[other] = cur;
    ftRows[index] = chosen;
    ftApplying = true;
    ftRender();
    ftApplying = false;
    ftBindTaf(false).catch(function(){});
    return;
  }`);
}