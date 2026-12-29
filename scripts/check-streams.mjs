// Reports streams that do not answer. Reads headers and the first bytes only.
import { stations } from "../site/stations.js";
async function check(station) {
  const abort = new AbortController();
  const timer = setTimeout(() => abort.abort(), 15000);
  try {
    const res = await fetch(station.stream, { signal: abort.signal, headers: { "User-Agent": "radio-stream-check" } });
    if (!res.ok) return `${station.name}: HTTP ${res.status}`;
    const { value } = await res.body.getReader().read();
    return value?.length ? "" : `${station.name}: no data`;
  } catch (error) { return `${station.name}: ${error.cause?.code || error.name}`; }
  finally { clearTimeout(timer); abort.abort(); }
}
const failed = (await Promise.all(stations.map(check))).filter(Boolean);
console.log(`${stations.length - failed.length}/${stations.length} streams answered`);
for (const line of failed) console.log("FAILED " + line);
if (failed.length) process.exitCode = 1;
