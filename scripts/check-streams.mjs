import { readFile, writeFile } from "node:fs/promises";
// Report only HTTP header health; do not fetch stream content.
import { stations } from "../site/stations.js";
import { checkStreamHeaders } from "./stream-headers.mjs";
const results=await Promise.all(stations.map(async station=>({name:station.name,status:await checkStreamHeaders(station.stream)})));
const failed=results.filter(x=>x.status==="unavailable").map(x=>x.name+": HTTP header check unavailable");
const unknown=results.filter(x=>x.status==="unknown").map(x=>x.name);
console.log(`${results.filter(x=>x.status==="ready").length}/${stations.length} streams returned audio-compatible headers; ${unknown.length} inconclusive`);
for(const line of failed)console.log("FAILED "+line);
for(const name of unknown)console.log("UNKNOWN "+name);
const file = "health.json";
let history = [];
try { history = JSON.parse(await readFile(file, "utf8")); } catch {}
history = [...history, { at: new Date().toISOString().slice(0, 10), failed, unknown }].slice(-30);
await writeFile(file, JSON.stringify(history));
const downDays = {};
for (const run of history) for (const line of run.failed) { const name = line.split(":")[0]; downDays[name] = (downDays[name] || 0) + 1; }
for (const [name, days] of Object.entries(downDays)) console.log(`HISTORY ${name}: failed ${days} of the last ${history.length} checks`);
if (failed.length) process.exitCode = 1;
