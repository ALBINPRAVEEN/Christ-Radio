import { readFile, writeFile } from "node:fs/promises";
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
const file = "health.json";
let history = [];
try { history = JSON.parse(await readFile(file, "utf8")); } catch {}
history = [...history, { at: new Date().toISOString().slice(0, 10), failed }].slice(-30);
await writeFile(file, JSON.stringify(history));
const downDays = {};
for (const run of history) for (const line of run.failed) { const name = line.split(":")[0]; downDays[name] = (downDays[name] || 0) + 1; }
for (const [name, days] of Object.entries(downDays)) console.log(`HISTORY ${name}: failed ${days} of the last ${history.length} checks`);
if (failed.length) process.exitCode = 1;
