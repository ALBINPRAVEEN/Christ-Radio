// Finds Malayalam-only station candidates and replacement streams using directory health metadata and HEAD requests.
// Nothing goes live until the resulting pull request is merged.
import { writeFile } from "node:fs/promises";
import { pathToFileURL } from "node:url";
import { isIP } from "node:net";
import { stations, generatedArtworkPath } from "../site/stations.js";
import { discovered, backups } from "../site/discovered.js";
import { checkStreamHeaders, directoryReportsAvailable } from "./stream-headers.mjs";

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
export const usable = s => isMalayalam(s) && !isVideo(s) && (!CHRISTIAN_ONLY || isChristian(s)) &&
  publicHttps(s.url_resolved) && !(CHRISTIAN_ONLY && /\.m3u8/i.test(s.url_resolved));

export async function planDiscovery(listed, items, priorDiscovered=[], priorBackups={}, check=checkStreamHeaders) {
  listed=listed.filter(s=>usable(s)&&directoryReportsAvailable(s));
  const bare = url => url.split("?")[0];
  const known = new Set(items.flatMap(s => [s.stream, ...(s.backups || [])]).map(bare));
  const byName = new Map(items.map(s => [nameKey(s.name), s]));
  const nextBackups = { ...priorBackups }, added = [], report = [];

  for (const station of items) {
    const status=await check(station.stream);
    if (status === "ready") continue;
    report.push(`- Header check ${status}: ${station.name}`);
    for (const c of listed.filter(c => nameKey(c.name) === nameKey(station.name) && !known.has(bare(c.url_resolved)))) {
      nextBackups[station.id] = [...(priorBackups[station.id] || []), c.url_resolved];
      known.add(bare(c.url_resolved));
      report.push(`  - Directory backup candidate (verify playback): ${c.url_resolved}`);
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
    report.push(`- New: ${name} (${c.url_resolved}) — directory reported available; generated artwork; review language and playback.`);
  }
  const next = { discovered: [...priorDiscovered, ...added], backups: nextBackups };
  return {next,report,added};
}
async function main() {
  const res = await fetch("https://de1.api.radio-browser.info/json/stations/search?language=malayalam&is_https=true&hidebroken=true&limit=500",
    { signal: AbortSignal.timeout(20000), headers: { "User-Agent": "alby-radio/1.0 (https://albinpraveen.com)" } });
  if (!res.ok) throw new Error(`Radio Browser answered ${res.status}`);
  const {next,report,added}=await planDiscovery(await res.json(),stations,discovered,backups);
  if (added.length || JSON.stringify(next.backups) !== JSON.stringify(backups)) {
    await writeFile(new URL("../site/discovered.js", import.meta.url),
      `// Written by scripts/discover-stations.mjs. Review before merging.\nexport const discovered = ${JSON.stringify(next.discovered, null, 2)};\nexport const backups = ${JSON.stringify(next.backups, null, 2)};\n`);
  }
  console.log(report.join("\n") || "No changes.");
}
if (import.meta.url === pathToFileURL(process.argv[1] || "").href) await main();
