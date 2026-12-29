import test from "node:test";
import assert from "node:assert/strict";
import {stations,filterStations} from "../site/stations.js";
test("station identifiers are unique; all URLs are HTTPS",()=>{
  assert.equal(new Set(stations.map(s=>s.id)).size,stations.length);
  for(const station of stations) assert.equal(new URL(station.url).protocol,"https:");
});
test("search is case insensitive and trims input",()=>{
  assert.equal(filterStations(stations,"  PSALMS  ","all",[])[0].id,"psalms");
  assert.equal(filterStations(stations,"", "all",[]).length,stations.length);
});
test("program filters work",()=>{
  assert.equal(filterStations(stations,"","worship",[]).length,3);
  assert.equal(filterStations(stations,"","prayer",[]).length,3);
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
