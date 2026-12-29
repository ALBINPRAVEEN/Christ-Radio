import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {createHash} from "node:crypto";
import {stations, generatedArtworkPath} from "../site/stations.js";
import {makeArtwork,chooseArtworkVariant} from "../scripts/generate-artwork.mjs";
import {planDiscovery, publicHttps} from "../scripts/discover-stations.mjs";
import {checkStreamHeaders} from "../scripts/stream-headers.mjs";

test("every station has a distinct local image with no letter SVG or generic placeholder",()=>{
  const hashes=new Set();
  for(const s of stations){
    assert.match(s.logo,/^\.\/logos\/(?:generated\/)?[a-z0-9-]+\.(?:png|webp)$/i);
    assert.notEqual(s.logo,"./logos/default.webp");
    const data=readFileSync(new URL("../site/"+s.logo.slice(2),import.meta.url));
    const hash=createHash("sha256").update(data).digest("hex");
    assert(!hashes.has(hash),s.name+" repeats another station's image");hashes.add(hash);
    if(s.logo.endsWith(".png"))assert.equal(data.subarray(0,8).toString("hex"),"89504e470d0a1a0a");
  }
  assert.equal(hashes.size,stations.length);
});
test("artwork is deterministic, distinct, and avoids obvious palette/motif duplication",()=>{
  const a=makeArtwork("fixture-station-one","radio"),b=makeArtwork("fixture-station-two","radio");
  assert.deepEqual(a,makeArtwork("fixture-station-one","radio"));
  assert.notDeepEqual(a,b);
  assert.equal(a.readUInt32BE(16),160);assert.equal(a.readUInt32BE(20),160);
  const used=new Set();for(let i=0;i<40;i++)chooseArtworkVariant("fixture-"+i,"radio",used);
  assert.equal(used.size,40);
  assert.throws(()=>generatedArtworkPath("../secret"),/Invalid/);
});
test("discovery proposes correctly labelled new station with local artwork, backup and duplicate protection",async()=>{
  const existing=[{id:"existing",name:"Example Gospel Radio",stream:"https://existing.example.org/radio",type:"Christian worship"}];
  const base={language:"Malayalam",tags:"gospel",codec:"MP3",lastcheckok:1};
  const result=await planDiscovery([
    {...base,name:"Example Gospel Radio",stationuuid:"9ef0a111-0000-0000-0000-000000000000",url_resolved:"https://backup.example.org/live"},
    {...base,name:"Fixture Jesus Radio",stationuuid:"1ef0a111-0000-0000-0000-000000000000",url_resolved:"https://radio.example.org/a"},
    {...base,name:"Fixture Jesus Radio",stationuuid:"2ef0a111-0000-0000-0000-000000000000",url_resolved:"https://radio.example.org/b"},
    {...base,name:"Other Gospel Radio",stationuuid:"3ef0a111-0000-0000-0000-000000000000",url_resolved:"https://radio.example.org/c",language:"Tamil"},
    {...base,name:"Failed Gospel Radio",stationuuid:"4ef0a111-0000-0000-0000-000000000000",url_resolved:"https://radio.example.org/d",lastcheckok:0}
  ],existing,[],{},async()=>"unavailable");
  assert.equal(result.added.length,1);assert.equal(result.added[0].logo,generatedArtworkPath(result.added[0].id));
  assert.deepEqual(result.next.backups.existing,["https://backup.example.org/live"]);
  assert(!publicHttps("https://localhost/a"));assert(!publicHttps("https://127.0.0.1/a"));assert(!publicHttps("https://user:pass@radio.example.org/a"));
});
test("health checking uses HEAD and never asks for stream bytes",async()=>{
  const result=await checkStreamHeaders("https://radio.example.org/live",async(_url,options)=>{
    assert.equal(options.method,"HEAD");assert.equal(options.redirect,"manual");
    return new Response(null,{status:200,headers:{"content-type":"audio/mpeg"}});
  });
  assert.equal(result,"ready");
  assert.equal(await checkStreamHeaders("https://radio.example.org/live",async()=>new Response(null,{status:405})),"unknown");
});
