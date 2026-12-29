// Metadata-only availability policy. Unknown/redirected HEAD responses are not proof of failure.
export async function planAvailability(items, prior={}, check, listed=[], now=Date.now()) {
  const next={};
  const normalized=value=>{try{return new URL(value).href;}catch{return ""; }};
  const bad = new Set(listed.filter(x=>{
    const when=Date.parse(x.lastchecktime_iso8601 || "");
    return Number(x.lastcheckok)===0 && Number.isFinite(when) && when<=now && now-when<24*3600000;
  }).flatMap(x=>[normalized(x.url),normalized(x.url_resolved)]).filter(Boolean));
  for(let i=0;i<items.length;i+=8) await Promise.all(items.slice(i,i+8).map(async station=>{
    const old=prior[station.id] || {};
    const blocked=Array.isArray(old.blocked)?old.blocked:[];
    const all=[...new Set([station.stream,...(station.backups||[])])];
    const sources=all.filter(s=>!blocked.includes(s));
    const results=await Promise.all(sources.map(async url=>({url,status:await check(url)})));
    const ready=results.find(r=>r.status==="ready" && !bad.has(normalized(r.url)));
    if(ready){
      if(blocked.length || ready.url!==station.stream) next[station.id]={...(blocked.length?{blocked}:{}),...(ready.url!==station.stream?{preferred:ready.url}:{})};
      return;
    }
    if(blocked.length){next[station.id]={hidden:true,blocked};return;}
    const failed=results.length>0 && results.every(r=>r.status==="unavailable" || bad.has(normalized(r.url)));
    const failures=failed?Math.min(3,(old.failures||0)+1):0;
    if(old.hidden || failures) next[station.id]={failures,...(old.hidden||failures===3?{hidden:true}:{})};
  }));
  // Stable ordering avoids unnecessary commits and builds.
  return Object.fromEntries(Object.entries(next).sort(([a],[b])=>a.localeCompare(b)));
}
