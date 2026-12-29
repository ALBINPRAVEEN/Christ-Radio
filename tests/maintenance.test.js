import test from "node:test";
import assert from "node:assert/strict";
import { stableStream, planDiscovery } from "../scripts/discover-stations.mjs";
const entry = {stationuuid:"abc123",name:"Jesus Radio",tags:"christian",language:"malayalam",lastcheckok:1};
test("discovery keeps a stable HTTPS source instead of a signed redirect",()=>{
  assert.equal(stableStream({...entry,url:"https://example.org/live",url_resolved:"https://cdn.example.org/live?token=abc"}),"https://example.org/live");
  assert.equal(stableStream({...entry,url_resolved:"https://cdn.example.org/live?expires=123"}),"");
  assert.equal(stableStream({...entry,url_resolved:"https://127.0.0.1/live"}),"");
});
test("unavailable stations gain a directory-reported backup without removing existing stations",async()=>{
  const item={id:"jesus",name:"Jesus Radio",stream:"https://old.example.org/live"};
  const candidate={...entry,url:"https://new.example.org/live",url_resolved:"https://new.example.org/live"};
  const result=await planDiscovery([candidate],[item],[],{},async()=>"unavailable");
  assert.deepEqual(result.next.backups.jesus,["https://new.example.org/live"]);
  assert.equal(result.added.length,0);
});
test("discovery does not admit unavailable or mixed-language directory candidates",async()=>{
  const entries=[{...entry,lastcheckok:0,url_resolved:"https://example.org/a"},{...entry,language:"malayalam,tamil",url_resolved:"https://example.org/b"}];
  assert.deepEqual((await planDiscovery(entries,[],[],{},async()=>"ready")).added,[]);
});
