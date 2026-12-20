// 人物判斷測試：遮罩和姿勢點都由程式產生，不使用真人照片。執行：node tests/person.mjs
import assert from 'node:assert/strict';
import { describePerson, mainPerson, personCrop } from '../js/figure/person.js';
const W=200,H=400,C={bg:[90,160,90],hair:[45,32,26],skin:[236,190,160],shade:[150,100,80],top:[40,90,190],pants:[60,60,70],shoe:[225,225,225]};
function scene({hair='short',sleeve='short',lower='pants',apart=false}={}) {
  const mask={width:W,height:H,data:new Uint8Array(W*H)},data={width:W,height:H,data:new Uint8ClampedArray(W*H*4)};
  const box=(x0,y0,x1,y1,cls,color)=>{for(let y=y0;y<y1;y++)for(let x=x0;x<x1;x++){mask.data[y*W+x]=cls;data.data.set([...color,255],(y*W+x)*4);}};
  box(0,0,W,H,0,C.bg);
  box(75,20,125,45,1,C.hair);
  box(80,45,120,85,3,C.skin);box(80,45,90,85,3,C.shade);        // 左側有陰影
  box(92,85,108,95,2,C.skin);
  box(70,95,130,200,4,C.top);
  for(const x of [54,130]){box(x,97,x+16,sleeve==='long'?195:125,4,C.top);box(x,sleeve==='long'?195:125,x+16,210,2,C.skin);}
  if(hair==='long'){box(68,40,80,150,1,C.hair);box(120,40,132,150,1,C.hair);}   // 長髮披在衣服前面
  const gap=apart?14:0,l=[100-gap/2-22,100-gap/2],r=[100+gap/2,100+gap/2+22];
  for(const [a,b]of [l,r])box(a,200,b,360,2,C.skin);
  if(lower==='pants')for(const [a,b]of [l,r])box(a,200,b,360,4,C.pants);
  if(lower==='shorts')for(const [a,b]of [l,r])box(a,200,b,255,4,C.pants);
  if(lower==='shortSkirt')for(let y=200;y<262;y++){const e=24+Math.round((y-200)*.35);box(100-e,y,100+e,y+1,4,C.pants);}
  if(lower==='skirt')for(let y=200;y<350;y++){const e=24+Math.round((y-200)*.2);box(100-e,y,100+e,y+1,4,C.pants);}
  for(const [a,b]of [l,r])box(a-2,362,b+2,380,5,C.shoe);
  const lm=Array.from({length:33},()=>({x:.5,y:.5,visibility:0}));
  const put=(i,x,y)=>{lm[i]={x:x/W,y:y/H,visibility:.99};};
  put(11,130,102);put(12,70,102);put(13,138,150);put(14,62,150);put(15,138,200);put(16,62,200);
  put(23,114,205);put(24,86,205);const cx=[(l[0]+l[1])/2,(r[0]+r[1])/2];
  put(25,cx[1],280);put(26,cx[0],280);put(27,cx[1],358);put(28,cx[0],358);
  return {data,mask,lm};
}
const run=o=>{const s=scene(o);return describePerson(s.data,s.mask,s.lm,true);};
const near=(hex,rgb,t)=>{const v=[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16));return Math.max(...v.map((c,i)=>Math.abs(c-rgb[i])))<=t;};
let n=0;const ok=(v,m)=>{assert(v,m);n++;};
for(const apart of [false,true])for(const lower of ['pants','shorts','shortSkirt','skirt']){const r=run({lower,apart});ok(r.bottom===lower,`${lower}／${apart?'站開':'併腿'} → ${r.bottom}`);ok(near(r.pants,C.pants,14),`下半身顏色 ${lower} ${r.pants}`);ok(near(r.shoe,C.shoe,14),`鞋子 ${lower} ${r.shoe}`);}
for(const sleeve of ['short','long'])ok(run({sleeve}).shirt===sleeve,`袖子 ${sleeve}`);
for(const hair of ['short','long'])ok(run({hair}).hairstyle===hair,`頭髮 ${hair}`);
const one=run();ok(near(one.skin,C.skin,10),'膚色避開陰影 '+one.skin);ok(near(one.top,C.top,10),'上衣 '+one.top);ok(near(one.hair,C.hair,10),'髮色 '+one.hair);
{ // 大頭照：頭佔滿畫面、沒有姿勢點，短髮不能變長髮，下半身用預設
  const mask={width:100,height:100,data:new Uint8Array(1e4)},data={width:100,height:100,data:new Uint8ClampedArray(4e4).fill(255)};
  for(let y=5;y<95;y++)for(let x=20;x<80;x++){const c=y<30||((x<26||x>73)&&y<55)?1:y<85?3:4;mask.data[y*100+x]=c;data.data.set([...(c===1?C.hair:c===3?C.skin:C.top),255],(y*100+x)*4);}
  const r=describePerson(data,mask,undefined,false);ok(r.hairstyle==='short','大頭照短髮');ok(r.pants==='#161616'&&r.bottom==='pants','大頭照下半身預設');
}
const d=(name,score,w,h,x=0)=>({categories:[{categoryName:name,score}],boundingBox:{originX:x,originY:0,width:w,height:h}});
ok(mainPerson([d('person',.95,40,80),d('person',.8,200,400),d('dog',.99,500,500)]).boundingBox.width===200,'選最大的人');
ok(mainPerson([d('dog',.9,9,9)])===undefined,'沒有人');
const c=personCrop({originX:0,originY:10,width:100,height:390},300,400);ok(c.x===0&&c.y===0&&c.w===110&&c.h===400,'裁切不超出照片');
console.log(`人物判斷 ${n} 項通過`);
