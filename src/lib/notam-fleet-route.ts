// Presentation-only patch: keep the original NOTAM assessment and geometry.
export function patchNotamFleetRoutePage(html: string | null): string {
  if(html === null) return '';
  return html
    .replace('function nmShowNotam(icao, ident, flightId){', `function nmSelectFleetRoute(flightId){
  if(!nmData || !nmData.fleet || nmMapIsTrack()) return false;
  const id = nmResolveFleetId(flightId);
  const tracks = nmData.tracks || {};
  if(!id || !tracks[id]) return false;
  Object.keys(tracks).forEach(function(key){ nmFleetOn[key] = key === id; });
  nmDrawFleetRoutes._sig = "";
  return true;
}
function nmShowNotam(icao, ident, flightId){`)
    .replace('  nmDrawFleetRoutes._skipFit = true;\n  nmDrawTrack._skipFit = true;\n  nmRender();', '  nmSelectFleetRoute(flightId);\n  nmDrawFleetRoutes._skipFit = true;\n  nmDrawTrack._skipFit = true;\n  nmRender();')
    .replace('      const fid = g.id || nmFleetIdOf(g.title);', `      const fid = g.id || nmFleetIdOf(g.title);
      if(fid){
        gh.setAttribute("role", "button");
        gh.tabIndex = 0;
        gh.title = "Xem đường bay " + (g.title || "");
        gh.style.cursor = "pointer";
        const showRoute = () => {
          if(nmSelectFleetRoute(fid)){
            nmDrawFleetRoutes._skipFit = false;
            nmDrawFleetRoutes._holdFit = 0;
            nmDrawFleetRoutes();
          }
        };
        gh.onclick = showRoute;
        gh.onkeydown = ev => {
          if(ev.key === "Enter" || ev.key === " "){ ev.preventDefault(); showRoute(); }
        };
      }`);
}