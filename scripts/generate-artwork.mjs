// Original, deterministic station illustrations. No fonts, network, third-party
// logos or image dependencies. Generate only station-ID-scoped PNG files.
import { createHash } from "node:crypto";
import { deflateSync } from "node:zlib";
import { mkdir, writeFile } from "node:fs/promises";
import { pathToFileURL } from "node:url";
import { stations } from "../site/stations.js";

const N = 160;
const crcTable = Uint32Array.from({length:256}, (_,i)=>{
  let c=i; for(let j=0;j<8;j++)c=(c&1)?(0xedb88320^(c>>>1)):(c>>>1); return c>>>0;
});
function chunk(type,bytes){
  const t=Buffer.from(type); const len=Buffer.alloc(4);len.writeUInt32BE(bytes.length);
  let crc=0xffffffff;for(const b of Buffer.concat([t,bytes]))crc=crcTable[(crc^b)&255]^(crc>>>8);
  const end=Buffer.alloc(4);end.writeUInt32BE((crc^0xffffffff)>>>0);
  return Buffer.concat([len,t,bytes,end]);
}
function png(rgb){
  const header=Buffer.alloc(13);header.writeUInt32BE(N,0);header.writeUInt32BE(N,4);header[8]=8;header[9]=2;
  const raw=Buffer.alloc((N*3+1)*N);for(let y=0;y<N;y++)rgb.copy(raw,y*(N*3+1)+1,y*N*3,(y+1)*N*3);
  return Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),chunk("IHDR",header),chunk("IDAT",deflateSync(raw,{level:9})),chunk("IEND",Buffer.alloc(0))]);
}
const palettes=[
 ["#183d38","#397b68","#e3f3c6"],["#2c2248","#80548f","#ffe3b0"],
 ["#183c68","#518db0","#e1f4ff"],["#62283b","#b65b7d","#fff0d8"],
 ["#59400f","#b88326","#fff4c2"],["#173e56","#427a86","#d2f8ea"],
 ["#32245a","#6d64bc","#eee1ff"],["#4c3423","#a66b43","#ffeccb"],
 ["#214929","#71974b","#fcf5b0"],["#1a394a","#3b738f","#fbe4a7"],
 ["#533054","#a65c94","#fae1ee"],["#32425b","#7890ac","#ffefc7"]
];
const color = hex => [1,3,5].map(i=>parseInt(hex.slice(i,i+2),16));
const clamp=x=>Math.max(0,Math.min(1,x));
function choices(type){
  const faith=/christ|prayer|gospel|worship|devotional/i.test(type);
  return (faith?[5,6,7,13]:[0,1,2,3,4,8,9,10,11,12]).flatMap(motif=>palettes.map((_,palette)=>({motif,palette})));
}
export function chooseArtworkVariant(id,type,used=new Set()){
  const options=choices(type), hash=createHash("sha256").update(id).digest(), start=hash.readUInt16BE(0)%options.length;
  for(let i=0;i<options.length;i++){
    const variant=options[(start+i)%options.length],key=variant.motif+":"+variant.palette;
    if(!used.has(key)){used.add(key);return variant;}
  }
  return options[start];
}
export function makeArtwork(id, type="", variant=chooseArtworkVariant(id,type)){
  const h=createHash("sha256").update(id).digest(), [base,light,ink]=palettes[variant.palette].map(color);
  const white=[255,255,255], dark=base.map(x=>Math.round(x*.58));
  const data=Buffer.alloc(N*N*3);
  const cx=32+h[1]%97,cy=20+h[2]%108;
  for(let y=0;y<N;y++)for(let x=0;x<N;x++){
    const t=clamp(.10+.76*(1-Math.hypot(x-cx,y-cy)/155)+.14*y/N);
    const p=(y*N+x)*3;for(let c=0;c<3;c++)data[p+c]=Math.round(base[c]*(1-t)+light[c]*t);
  }
  function draw(distance,c,opacity=1){
    for(let y=0;y<N;y++)for(let x=0;x<N;x++){
      const a=clamp(.7-distance(x+.5,y+.5))*opacity;if(a===0)continue;
      const p=(y*N+x)*3;for(let i=0;i<3;i++)data[p+i]=Math.round(data[p+i]*(1-a)+c[i]*a);
    }
  }
  const circle=(x,y,r,c,o=1)=>draw((px,py)=>Math.hypot(px-x,py-y)-r,c,o);
  const ring=(x,y,r,w,c,o=1)=>draw((px,py)=>Math.abs(Math.hypot(px-x,py-y)-r)-w/2,c,o);
  const line=(x1,y1,x2,y2,w,c,o=1)=>draw((px,py)=>{
    const dx=x2-x1,dy=y2-y1,t=clamp(((px-x1)*dx+(py-y1)*dy)/(dx*dx+dy*dy||1));
    return Math.hypot(px-x1-t*dx,py-y1-t*dy)-w/2;
  },c,o);
  const rect=(x,y,w,h,r,c,o=1)=>draw((px,py)=>{
    const a=Math.abs(px-x-w/2)-w/2+r,b=Math.abs(py-y-h/2)-h/2+r;
    return Math.hypot(Math.max(a,0),Math.max(b,0))+Math.min(Math.max(a,b),0)-r;
  },c,o);
  const arc=(x,y,r,a,b,w,c,o=1)=>{
    const steps=24;let prev=null;
    for(let i=0;i<=steps;i++){let t=a+(b-a)*i/steps,p=[x+r*Math.cos(t),y+r*Math.sin(t)];if(prev)line(...prev,...p,w,c,o);prev=p;}
  };
  // A station-specific pattern, then a high-contrast main illustration.
  for(let i=0;i<4;i++)ring(cx,cy,35+i*(13+h[3]%7),1,white,.12);
  for(let i=0;i<5;i++){let x=14+(h[4+i]*17)%132,y=14+(h[9+i]*19)%132;circle(x,y,2+h[14+i]%3,ink,.33);}
  rect(20,20,120,120,27,dark,.35);
  const motif=variant.motif;
  if(motif===0){ // portable receiver
    line(46,50,112,31,5,ink);rect(33,56,94,62,13,ink);rect(41,65,49,23,5,dark);
    for(let k=0;k<4;k++)line(50+10*k,70,50+10*k,82,2,light);circle(106,82,10,dark);circle(106,82,4,ink);
    for(let k=0;k<5;k++)line(48+15*k,101,48+15*k,107,3,dark);
  }else if(motif===1){ // studio microphone
    rect(64,37,32,57,16,ink);for(let k=0;k<5;k++)line(70,47+k*9,90,47+k*9,2.5,dark);
    arc(80,75,26,0,Math.PI,5,ink);line(80,103,80,120,5,ink);line(61,120,99,120,5,ink);
  }else if(motif===2){ // headphones
    arc(80,80,40,Math.PI,2*Math.PI,8,ink);rect(34,76,22,40,10,ink);rect(104,76,22,40,10,ink);
    for(let k=0;k<5;k++){let hh=[10,25,40,25,10][k];line(60+k*10,81-hh/2,60+k*10,81+hh/2,4,ink);}
  }else if(motif===3){ // broadcast tower
    circle(80,58,7,ink);line(80,64,51,121,5,ink);line(80,64,109,121,5,ink);line(63,96,97,96,4,ink);
    line(56,111,104,111,4,ink);
    for(let r of [21,34]){arc(80,58,r,Math.PI*.75,Math.PI*1.25,4,ink);arc(80,58,r,-Math.PI*.25,Math.PI*.25,4,ink);}
  }else if(motif===4){ // record and sound waves
    circle(79,80,42,ink);circle(79,80,34,dark);for(let r of [13,21,29])ring(79,80,r,1,light,.85);
    circle(79,80,10,ink);circle(79,80,3,dark);line(111,39,120,53,5,ink);line(120,53,111,87,4,ink);
  }else if(motif===5){ // open book
    rect(36,50,44,67,7,ink);rect(80,50,44,67,7,ink);line(80,54,80,117,3,dark);
    for(let k=0;k<4;k++){line(45,66+k*11,70,66+k*11,3,dark,.73);line(90,66+k*11,115,66+k*11,3,dark,.73);}
    line(80,35,80,49,4,ink);line(73,41,87,41,4,ink);
  }else if(motif===6){ // chapel
    rect(47,77,66,43,7,ink);line(43,77,80,47,7,ink);line(80,47,117,77,7,ink);
    rect(71,94,18,26,6,dark);circle(57,88,4,dark);circle(103,88,4,dark);line(80,30,80,47,4,ink);line(72,36,88,36,4,ink);
  }else if(motif===7){ // light and cross
    ring(80,78,38,2,ink,.6);for(let k=0;k<12;k++){let t=k*Math.PI/6;line(80+42*Math.cos(t),78+42*Math.sin(t),80+52*Math.cos(t),78+52*Math.sin(t),3,ink,.8);}
    line(80,46,80,111,9,ink);line(57,69,103,69,9,ink);
  }else if(motif===8){ // cassette
    rect(35,47,90,66,12,ink);rect(44,58,72,32,8,dark);ring(61,74,10,4,ink);ring(99,74,10,4,ink);line(71,74,89,74,3,ink);rect(58,97,44,8,3,dark);
  }else if(motif===9){ // rolling hills and sunrise
    circle(100,59,19,ink);line(29,100,54,73,7,ink);line(54,73,83,104,7,ink);line(80,103,108,83,7,ink);line(108,83,131,103,7,ink);line(31,117,128,117,5,ink);
  }else if(motif===10){ // music note illustration
    circle(53,107,15,ink);circle(103,95,15,ink);line(65,104,65,47,7,ink);line(115,92,115,35,7,ink);line(65,47,115,35,8,ink);
  }else if(motif===11){ // speaker
    rect(46,32,68,96,12,ink);circle(80,57,11,dark);circle(80,98,23,dark);ring(80,98,17,3,light);circle(80,98,6,ink);
  }else if(motif===12){ // satellite dish
    arc(62,63,42,-Math.PI*.02,Math.PI*.72,8,ink);line(62,104,62,124,5,ink);line(42,124,86,124,5,ink);line(64,88,105,48,5,ink);circle(105,48,6,ink);arc(106,48,19,-Math.PI*.5,0,4,ink);arc(106,48,32,-Math.PI*.5,0,4,ink);
  }else{ // peaceful sunrise
    circle(80,72,23,ink);for(let i=0;i<7;i++){const t=Math.PI+i*Math.PI/6;line(80+29*Math.cos(t),72+29*Math.sin(t),80+43*Math.cos(t),72+43*Math.sin(t),3,ink);}
    for(let i=0;i<3;i++)line(38+i*10,98+i*12,122-i*10,98+i*12,4,ink);
  }
  return png(data);
}
export async function generateArtwork(items=stations){
  const used=new Set();
  for(const station of items){
    if(!station.logo?.startsWith("./logos/generated/"))continue;
    if(!/^[a-z0-9-]{1,96}$/.test(station.id)||station.logo!==`./logos/generated/${station.id}.png`)throw Error("Invalid station artwork path");
    const file=new URL("../site/"+station.logo.slice(2),import.meta.url);
    await mkdir(new URL("./",file),{recursive:true});
    await writeFile(file,makeArtwork(station.id,station.type,chooseArtworkVariant(station.id,station.type,used)));
  }
}
if(import.meta.url===pathToFileURL(process.argv[1]||"").href)await generateArtwork();
