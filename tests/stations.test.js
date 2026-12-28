import test from "node:test";
import assert from "node:assert/strict";
import {stations,filterStations} from "../site/stations.js";
test("station identifiers are unique; all URLs are HTTPS",()=>{
  assert.equal(new Set(stations.map(s=>s.id)).size,stations.length);
  for(const station of stations) assert.equal(new URL(station.url).protocol,"https:");
});
test("search is case insensitive and trims input",()=>{
  assert.equal(filterStations(stations,"  MARIA  ","all",[])[0].id,"maria");
  assert.equal(filterStations(stations,"", "all",[]).length,stations.length);
});
test("program filters work",()=>{
  assert.equal(filterStations(stations,"","worship",[]).length,3);
  assert.equal(filterStations(stations,"","prayer",[]).length,3);
});
test("favorites and search compose",()=>{
  assert.deepEqual(filterStations(stations,"","favorites",["wind"]).map(s=>s.id),["wind"]);
  assert.equal(filterStations(stations,"maria","favorites",["wind"]).length,0);
});
