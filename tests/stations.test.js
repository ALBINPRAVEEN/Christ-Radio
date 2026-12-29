import {existsSync} from "node:fs";
import test from "node:test";
import assert from "node:assert/strict";
import {stations,filterStations} from "../site/stations.js";
test("station identifiers are unique; all URLs are HTTPS",()=>{
  assert.equal(new Set(stations.map(s=>s.id)).size,stations.length);
  for(const station of stations) { if(station.url) assert.equal(new URL(station.url).protocol,"https:"); assert.ok(existsSync(new URL("../site/"+station.logo.replace("./",""),import.meta.url)),station.name); }
  assert.equal(new Set(stations.map(s=>s.stream)).size,stations.length);
});
test("search is case insensitive and trims input",()=>{
  assert.equal(filterStations(stations,"  PSALMS  ","all",[])[0].id,"psalms");
  assert.equal(filterStations(stations,"", "all",[]).length,stations.length);
});
test("program filters work",()=>{
  assert(filterStations(stations,"","worship",[]).every(s=>s.category==="worship"));
  assert(filterStations(stations,"","prayer",[]).every(s=>s.category==="prayer"));
  assert(filterStations(stations,"","all",[],[],"Malayalam").every(s=>s.language==="Malayalam"));
});
test("favorites and search compose",()=>{
  assert.deepEqual(filterStations(stations,"","favorites",["psalms"]).map(s=>s.id),["psalms"]);
  assert.equal(filterStations(stations,"angelos","favorites",["psalms"]).length,0);
});

import { secureStream, isHls } from "../site/radio-player.js";
test("all selected stations have a secure direct source, not an iframe or public CORS bypass", () => {
  for (const station of stations) {
    assert.ok(secureStream(station.stream), station.name);
    assert.equal(station.player, undefined);
    assert.ok(!station.stream.includes("cors.bitwize.com.lb"));
    assert.ok(!station.stream.includes("radio.garden/api"));
  }
});
test("source validation rejects mixed content, credentials and script URLs", () => {
  for (const invalid of ["http://example.com/live","javascript:alert(1)", "https://user:pass@example.org/live","https://example.org/#test","not a URL"]) assert.equal(secureStream(invalid), "");
  assert.equal(secureStream("https://example.org/live"), "https://example.org/live");
  assert.equal(isHls("https://example.org/live.m3u8?token=abc"), true);
  assert.equal(isHls("https://example.org/live.mp3"), false);
});

test("recent stations and alphabetic sorting",()=>{const ids=[stations[1].id,stations[0].id];assert.deepEqual(filterStations(stations,"","recent",[],ids).map(x=>x.id),ids);const sorted=filterStations(stations,"","all",[],[],"all","name").map(x=>x.name);assert.deepEqual(sorted,[...sorted].sort((a,b)=>a.localeCompare(b)));});

test("Christ Radio includes Malayalam stations only",()=>assert.ok(stations.every(s=>s.language==="Malayalam")));

test("favorite and recently listened sorting preserves the full matching catalog", () => {
  const ids = [stations[2].id, stations[0].id];
  const saved = filterStations(stations, "", "all", ids, [], "all", "saved");
  assert.equal(saved.length, stations.length);
  assert(saved.slice(0,2).every(s => ids.includes(s.id)));
  const recent = filterStations(stations, "", "all", [], ids, "all", "recently");
  assert.deepEqual(recent.slice(0,2).map(s => s.id), ids);
  assert.equal(recent.length, stations.length);
});

import { onNow } from "../site/schedule.js";
test("Malayalam names are searchable", () => {
  for (const s of stations) assert.ok(filterStations(stations, s.nameMl, "all", []).some(x => x.id === s.id), s.name);
});
test("schedule uses India time and handles midnight", () => {
  const items = [{ start: "23:30", end: "00:30" }];
  assert.equal(onNow(items, new Date("2026-12-29T18:30:00Z")).length, 1);
  assert.equal(onNow(items, new Date("2026-12-29T19:30:00Z")).length, 0);
});

import { pickOfDay, topStations, parseFavorites, buildIcs } from "../site/library.js";
test("library helpers", () => {
  assert.ok(pickOfDay(stations, new Date()).id);
  assert.deepEqual(topStations(stations, { [stations[1].id]: 2 }, 3), [stations[1]]);
  assert.deepEqual(parseFavorites(JSON.stringify([stations[0].id, "nope"]), stations), [stations[0].id]);
  assert.deepEqual(parseFavorites("{bad", stations), []);
  const ics = buildIcs("Radio", "07:30", "https://example.org/", new Date("2026-12-29T12:00:00Z"));
  assert.match(ics, /DTSTART:20261229T073000\r\n/);
  assert.match(ics, /DTSTAMP:20261229T120000Z/);
});

import { isMalayalam, usable } from "../scripts/discover-stations.mjs";
import { districtOf } from "../site/library.js";
test("discovery accepts Malayalam-only stations", () => {
  assert.ok(isMalayalam({ language: "Malayalam" }));
  for (const language of ["malayalam,tamil", "hindi", "", undefined]) assert.equal(isMalayalam({ language }), false);
  const base = { name: "Jesus Radio", tags: "", url_resolved: "https://example.org/a" };
  assert.ok(usable({ ...base, language: "malayalam" }));
  assert.equal(usable({ ...base, language: "tamil" }), false);
  assert.equal(usable({ ...base, language: "malayalam", url_resolved: "http://example.org/a" }), false);
});
test("district is read from station name or place", () => {
  assert.equal(districtOf({ name: "Radio", location: "Kochi, Kerala" }), "Ernakulam");
  assert.equal(districtOf({ name: "Online", location: "World" }), "");
});

import { nameKey, isVideo } from "../scripts/discover-stations.mjs";
test("discovery spots renamed duplicates and TV streams", () => {
  assert.equal(nameKey("986 FM Malayalam ( Added By Someone)"), nameKey("986 Malayalam Radio"));
  assert.ok(isVideo({ url_resolved: "https://example.org/x.smil/chunklist.m3u8" }));
  assert.ok(isVideo({ codec: "AAC,H.264", url_resolved: "https://example.org/a" }));
});
