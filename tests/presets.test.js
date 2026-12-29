import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {normalizePresets,stationShareUrl} from "../site/presets.js";
test("presets retain six slots, reject unknown IDs and prevent duplicate assignments",()=>{
  assert.deepEqual(normalizePresets(["b", "a", "b", "unknown", null, "c", "d"], ["a","b","c","d"]),["b","a","","","","c"]);
  assert.deepEqual(normalizePresets({"0":"a"},["a"]),["","","","","",""]);
});
test("shared URL points to one station and does not preserve unrelated parameters",()=>{
  assert.equal(stationShareUrl("radio one","https://christ.albinpraveen.com/?old=123#section"),"https://christ.albinpraveen.com/?station=radio+one");
});
test("both supplied logo variants are present and served as PNG images",()=>{
  for(const theme of ["light","dark"]) {
    const data=readFileSync(new URL("../site/brand-"+theme+".png",import.meta.url));
    assert.equal(data.subarray(0,8).toString("hex"),"89504e470d0a1a0a");
  }
});
