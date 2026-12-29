// Finds Malayalam-only stations and replacement streams, tests them, and writes site/discovered.js.
// Nothing goes live until the resulting pull request is merged.
import { writeFile } from "node:fs/promises";
import { pathToFileURL } from "node:url";
import { stations } from "../site/stations.js";
import { discovered, backups } from "../site/discovered.js";

const CHRISTIAN_ONLY = true;
const clean = text => String(text || "").replace(/[<>\u0000-\u001f]/g, "").trim().slice(0, 60);
export const nameKey = text => clean(text).toLowerCase().replace(/\(.*?(\)|$)/g, "").replace(/radio|fm|malayalam|online|live|[^\p{L}\p{M}\p{N}]/gu, "");
export const isMalayalam = s => {
  const languages = String(s.language || "").toLowerCase().split(/[,;\/]/).map(x => x.trim()).filter(Boolean);
  return languages.length > 0 && languages.every(x => x === "malayalam");
};
export const isChristian = s => /christ|gospel|jesus|church|bible|catholic/i.test(`${s.name} ${s.tags}`);
export const isVideo = s => /h\.?26[45]|vp9|av1/i.test(s.codec || "") || /\.smil|chunklist/i.test(s.url_resolved || "");
export const usable = s => isMalayalam(s) && !isVideo(s) && (!CHRISTIAN_ONLY || isChristian(s)) &&
  String(s.url_resolved || "").startsWith("https://") && !(CHRISTIAN_ONLY && /\.m3u8/i.test(s.url_resolved));

async function answers(url) {
  const abort = new AbortController();
  const timer = setTimeout(() => abort.abort(), 15000);
  try {
    const res = await fetch(url, { signal: abort.signal, headers: { "User-Agent": "radio-stream-check" } });
    if (!res.ok || !/^(audio\/|application\/(ogg|vnd\.apple\.mpegurl|x-mpegurl))/i.test(res.headers.get("content-type") || "")) return false;
    const { value } = await res.body.getReader().read();
    return Boolean(value?.length);
  } catch { return false; }
  finally { clearTimeout(timer); abort.abort(); }
}

async function main() {
  const res = await fetch("https://de1.api.radio-browser.info/json/stations/search?language=malayalam&is_https=true&hidebroken=true&limit=500",
    { headers: { "User-Agent": "alby-radio/1.0 (https://albinpraveen.com)" } });
  if (!res.ok) throw new Error(`Radio Browser answered ${res.status}`);
  const listed = (await res.json()).filter(usable);
  const bare = url => url.split("?")[0];
  const known = new Set(stations.flatMap(s => [s.stream, ...(s.backups || [])]).map(bare));
  const byName = new Map(stations.map(s => [nameKey(s.name), s]));
  const nextBackups = { ...backups }, added = [], report = [];

  for (const station of stations) {
    if (await answers(station.stream)) continue;
    report.push(`- Not answering: ${station.name}`);
    for (const c of listed.filter(c => nameKey(c.name) === nameKey(station.name) && !known.has(bare(c.url_resolved)))) {
      if (!(await answers(c.url_resolved))) continue;
      nextBackups[station.id] = [c.url_resolved];
      report.push(`  - Backup found: ${c.url_resolved}`);
      break;
    }
  }
  for (const c of listed) {
    if (added.length >= 10) break;
    const name = clean(c.name), key = nameKey(name);
    if (!key || byName.has(key) || known.has(bare(c.url_resolved)) || !(await answers(c.url_resolved))) continue;
    byName.set(key, c); known.add(bare(c.url_resolved));
    added.push({ id: "rb-" + String(c.stationuuid).replace(/[^a-z0-9]/gi, "").slice(0, 12), name, stream: c.url_resolved,
      ...(String(c.homepage || "").startsWith("https://") ? { url: c.homepage } : {}), location: clean(c.state) || "Online" });
    report.push(`- New: ${name} (${c.url_resolved})`);
  }
  const next = { discovered: [...discovered, ...added], backups: nextBackups };
  if (added.length || JSON.stringify(nextBackups) !== JSON.stringify(backups)) {
    await writeFile(new URL("../site/discovered.js", import.meta.url),
      `// Written by scripts/discover-stations.mjs. Review before merging.\nexport const discovered = ${JSON.stringify(next.discovered, null, 2)};\nexport const backups = ${JSON.stringify(next.backups, null, 2)};\n`);
  }
  console.log(report.join("\n") || "No changes.");
}
if (import.meta.url === pathToFileURL(process.argv[1] || "").href) await main();
