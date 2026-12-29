import test from "node:test";
import assert from "node:assert/strict";
import {planAvailability} from "../scripts/station-availability.mjs";
import {playableStations,stations} from "../site/stations.js";
const s={id:"test",stream:"https://example.org/live"};
test("three consecutive confirmed failures hide a station; recovery restores it",async()=>{
  let state={};
  for(let i=1;i<=3;i++){state=await planAvailability([s],state,async()=>"unavailable");assert.equal(Boolean(state.test.hidden),i===3);}
  assert.deepEqual(await planAvailability([s],state,async()=>"ready"),{});
});
test("unknown response does not disable a station",async()=>{
  assert.deepEqual(await planAvailability([s],{},async()=>"unknown"),{});
});
test("user-reported failure stays hidden until a different source is available",async()=>{
  const old={test:{hidden:true,blocked:[s.stream]}};
  assert.deepEqual(await planAvailability([s],old,async()=>"ready"),old);
  const backup="https://example.net/live";
  assert.deepEqual(await planAvailability([{...s,backups:[backup]}],old,async()=>"ready"),{test:{blocked:[s.stream],preferred:backup}});
});
test("healthy alternate prevents hiding",async()=>{
  const backup="https://example.net/live";
  assert.deepEqual(await planAvailability([{...s,backups:[backup]}],{},async u=>u===backup?"ready":"unavailable"),{test:{preferred:backup}});
});
test("playable catalogue is a subset of retained station IDs",()=>{
  assert.ok(playableStations.every(s=>stations.some(x=>x.id===s.id)));
});
