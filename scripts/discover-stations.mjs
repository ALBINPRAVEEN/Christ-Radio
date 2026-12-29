// Lists stations in the public Radio Browser directory that are not in the catalog. Adds nothing by itself.
import { stations } from "../site/stations.js";
const known = new Set(stations.map(s => s.stream.split("?")[0]));
const res = await fetch("https://de1.api.radio-browser.info/json/stations/search?language=malayalam&is_https=true&hidebroken=true&limit=500",
  { headers: { "User-Agent": "alby-radio/1.0 (https://albinpraveen.com)" } });
if (!res.ok) throw new Error(`Radio Browser answered ${res.status}`);
const found = (await res.json()).filter(s => s.url_resolved?.startsWith("https://") && !known.has(s.url_resolved.split("?")[0]) && /christ|gospel|jesus|church|bible|catholic|gospel/i.test(`${s.name} ${s.tags}`));
console.log(`## ${found.length} candidate stations (review before adding)`);
for (const s of found) console.log(`- ${s.name.trim().replace(/[<>\[\]|`]/g, "")}: \`${s.url_resolved.replace(/`/g, "")}\``);
