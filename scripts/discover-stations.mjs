// Finds Malayalam-only station candidates and replacement streams using directory health metadata and HEAD requests.
// Automated updates are based on directory metadata; no audio is downloaded.
import { writeFile } from "node:fs/promises";
import { pathToFileURL } from "node:url";
import { isIP } from "node:net";
import { stations, generatedArtworkPath } from "../site/stations.js";
import { discovered, backups, availability } from "../site/discovered.js";
import { checkStreamHeaders, directoryReportsAvailable } from "./stream-headers.mjs";

import { planAvailability } from "./station-availability.mjs";

const CHRISTIAN_ONLY = true;
const clean = text => String(text || "").replace(/[<>\u0000-\u001f]/g, "").trim().slice(0, 60);
export const nameKey = text => clean(text).toLowerCase().replace(/\(.*?(\)|$)/g, "").replace(/radio|fm|malayalam|online|live|[^\p{L}\p{M}\p{N}]/gu, "");
export const isMalayalam = s => {
  const languages = String(s.language || "").toLowerCase().split(/[,;\/]/).map(x => x.trim()).filter(Boolean);
  return languages.length > 0 && languages.every(x => x === "malayalam");
};
export const isChristian = s => /christ|gospel|jesus|church|bible|catholic/i.test(`${s.name} ${s.tags}`);
export const isVideo = s => /h\.?26[45]|vp9|av1/i.test(s.codec || "") || /\.smil|chunklist/i.test(s.url_resolved || "");
export function publicHttps(value){
  try {
    const url=new URL(value), host=url.hostname.toLowerCase().replace(/^\[|\]$/g,"").replace(/\.$/,"");
    return url.protocol==="https:" && !url.username && !url.password && !url.hash && !isIP(host) && host.includes(".") && !/\.(?:local|localhost|internal)$/.test(host);
  }catch{return false;}
}
// Prefer a stable broadcaster URL over a resolved, potentially signed redirect.
export function stableStream(s) {
  for (const raw of [s.url_resolved, s.url]) {
    if (!publicHttps(raw)) continue;
    const u = new URL(raw);
    if ([...u.searchParams.keys()].some(k => /token|auth|signature|expires|expiry|session|^sig$|^hdnea$|^key$/i.test(k))) continue;
    if (/\.pls$|\.m3u$/i.test(u.pathname)) continue;
    if (CHRISTIAN_ONLY && /\.m3u8/i.test(u.pathname)) continue;
    return u.href;
  }
  return "";
}
export const usable = s => isMalayalam(s) && !isVideo(s) && (!CHRISTIAN_ONLY || isChristian(s)) &&
  Boolean(stableStream(s));

export async function planDiscovery(listed, items, priorDiscovered=[], priorBackups={}, check=checkStreamHeaders, priorAvailability={}) {
  listed=listed.filter(s=>usable(s)&&directoryReportsAvailable(s)).map(s=>({...s,url_resolved:stableStream(s)}));
  const bare = url => url.split("?")[0];
  const hasVolatileQuery = url => { try { return [...new URL(url).searchParams.keys()].some(k => /token|auth|signature|expires|expiry|session|^sig$|^hdnea$|^key$/i.test(k)); } catch { return false; } };
  const known = new Set(items.flatMap(s => [s.stream, ...(s.backups || [])]).map(bare));
  const byName = new Map(items.map(s => [nameKey(s.name), s]));
  const nextBackups = { ...priorBackups }, added = [], report = [];

  const statuses=new Map();
  for(let i=0;i<items.length;i+=8) await Promise.all(items.slice(i,i+8).map(async s=>statuses.set(s.id,await check(s.stream))));
  for (const station of items) {
    const status=statuses.get(station.id);
    if (status === "ready" && !hasVolatileQuery(station.stream) && !priorAvailability[station.id]?.hidden) continue;
    report.push(`- Header check ${status}: ${station.name}`);
    for (const c of listed.filter(c => nameKey(c.name) === nameKey(station.name) && (!known.has(bare(c.url_resolved)) || (hasVolatileQuery(station.stream) && bare(station.stream) === bare(c.url_resolved) && !(station.backups || []).includes(c.url_resolved))))) {
      if ((nextBackups[station.id] || []).length >= 5) break;
      nextBackups[station.id] = [...(nextBackups[station.id] || []), c.url_resolved];
      known.add(bare(c.url_resolved));
      report.push(`  - Directory-reported backup candidate: ${c.url_resolved}`);
      break;
    }
  }
  for (const c of listed) {
    if (added.length >= 10) break;
    const name = clean(c.name), key = nameKey(name);
    if (!key || byName.has(key) || known.has(bare(c.url_resolved))) continue;
    const id = "rb-" + String(c.stationuuid || "").replace(/[^a-z0-9]/gi, "").slice(0, 12).toLowerCase();
    if (id === "rb-" || items.some(s => s.id === id) || added.some(s => s.id === id)) continue;
    byName.set(key, c); known.add(bare(c.url_resolved));
    added.push({ id, name, stream: c.url_resolved, logo: generatedArtworkPath(id),
      ...(publicHttps(c.homepage) ? { url: c.homepage } : {}), location: clean(c.state) || "Online" });
    report.push(`- New: ${name} (${c.url_resolved}) — directory reported available; generated artwork; directory language and availability metadata.`);
  }
  const next = { discovered: [...priorDiscovered, ...added], backups: nextBackups };
  return {next,report,added};
}
async function main() {
  const res = await fetch("https://de1.api.radio-browser.info/json/stations/search?language=malayalam&is_https=true&hidebroken=false&limit=500",
    { signal: AbortSignal.timeout(20000), headers: { "User-Agent": "alby-radio/1.0 (https://albinpraveen.com)" } });
  if (!res.ok) throw new Error(`Radio Browser answered ${res.status}`);
  const listed=await res.json();
  if (!Array.isArray(listed) || !listed.length) throw new Error("Empty station directory response");
  const memo=new Map();
  const check=url=>{if(!memo.has(url)) memo.set(url,checkStreamHeaders(url)); return memo.get(url);};
  const {next,report,added}=await planDiscovery(listed,stations,discovered,backups,check,availability);
  const all=[...stations,...added].map(s=>({...s,backups:[...new Set([...(s.backups||[]),...(next.backups[s.id]||[])])]}));
  const nextAvailability=await planAvailability(all,availability,check,listed);
  console.log("Temporarily hidden: "+Object.keys(nextAvailability).filter(id=>nextAvailability[id].hidden).join(", "));
  if (added.length || JSON.stringify(next.backups) !== JSON.stringify(backups) || JSON.stringify(nextAvailability) !== JSON.stringify(availability)) {
    await writeFile(new URL("../site/discovered.js", import.meta.url),
      `// Written by scripts/discover-stations.mjs. Automatically maintained from directory metadata.\nexport const discovered = ${JSON.stringify(next.discovered, null, 2)};\nexport const backups = ${JSON.stringify(next.backups, null, 2)};\nexport const availability = ${JSON.stringify(nextAvailability, null, 2)};\n`);
  }
  console.log(report.join("\n") || "No changes.");
}
if (import.meta.url === pathToFileURL(process.argv[1] || "").href) await main();
