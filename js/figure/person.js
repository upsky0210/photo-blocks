import { rgbToLab, labToRgb, rgbToHex, kmeans } from '../color.js';

// 人物照片的判斷（純計算，不碰模型）：輸入照片像素、分割遮罩、姿勢點，輸出人偶造型。
// 遮罩類別：0 背景、1 頭髮、2 身體皮膚、3 臉部皮膚、4 衣服、5 其他（鞋子、配件）。
const HAIR=1, SKIN=2, FACE=3, CLOTH=4;
const dist=(a,b)=>Math.hypot(...a.map((v,i)=>v-b[i]));
const hexOf=lab=>rgbToHex(labToRgb(...lab));
const mid=(a,b)=>({x:(a.x+b.x)/2,y:(a.y+b.y)/2});
const along=(a,b,t)=>({x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t});

// 合照或抱著玩偶時，選畫面裡最大的人，不是第一個被偵測到的人。
export function mainPerson(detections) {
  const size=d=>d.boundingBox.width*d.boundingBox.height*d.categories[0].score;
  return detections.filter(d=>d.categories[0]?.categoryName==='person').sort((a,b)=>size(b)-size(a))[0];
}
// 人物框往外留一點邊；分割和姿勢模型只看這塊，遠處的小朋友也夠大，也不會混到旁邊的人。
export function personCrop(box,width,height) {
  const px=box.width*.1,py=box.height*.06;
  const x=Math.max(0,Math.floor(box.originX-px)),y=Math.max(0,Math.floor(box.originY-py));
  return {x,y,w:Math.min(width,Math.ceil(box.originX+box.width+px))-x,h:Math.min(height,Math.ceil(box.originY+box.height+py))-y};
}

function analyse(data,mask,landmarks) {
  const cls=(x,y)=>x<0||y<0||x>=1||y>=1?-1:mask.data[Math.floor(y*mask.height)*mask.width+Math.floor(x*mask.width)];
  const lab=(x,y)=>{const i=(Math.floor(y*data.height)*data.width+Math.floor(x*data.width))*4;return rgbToLab(data.data[i],data.data[i+1],data.data[i+2]);};
  const step=Math.max(2,Math.round(Math.max(data.width,data.height)/260));
  const collect=test=>{
    const out=[];
    for(let py=0;py<data.height;py+=step)for(let px=0;px<data.width;px+=step){const x=px/data.width,y=py/data.height;if(test(cls(x,y),x,y))out.push(lab(x,y));}
    return out;
  };
  const inFrame=p=>!!p&&p.x>.015&&p.x<.985&&p.y>.015&&p.y<.985;
  const seen=i=>inFrame(landmarks?.[i])&&landmarks[i].visibility>.5;
  return {cls,lab,collect,inFrame,seen,step};
}
// 取亮度在 from～to 之間的平均色：避開陰影、反光、五官。
function between(samples,from,to) {
  if(samples.length<12)return null;
  const s=[...samples].sort((a,b)=>a[0]-b[0]).slice(Math.floor(samples.length*from),Math.ceil(samples.length*to));
  return s[0].map((_,k)=>s.reduce((n,v)=>n+v[k],0)/s.length);
}
// 衣服可能有圖案，分成幾群後取最多的一群。
function mainColor(samples) {
  if(samples.length<12)return null;
  const s=[...samples].sort((a,b)=>a[0]-b[0]).slice(Math.floor(samples.length*.08),Math.ceil(samples.length*.95));
  const centers=kmeans(new Float32Array(s.flat()),Math.min(3,s.length)),n=centers.map(()=>0);
  for(const v of s){let best=0;centers.forEach((c,i)=>{if(dist(c,v)<dist(centers[best],v))best=i;});n[best]++;}
  return centers[n.indexOf(Math.max(...n))];
}

function hairStyle(a,mask) {
  // 以下巴為準：頭髮明顯垂到下巴以下才是長髮。大頭照、全身照都適用。
  const rows=new Array(mask.height).fill(0);let total=0;
  for(let y=0;y<mask.height;y++)for(let x=0;x<mask.width;x++)if(mask.data[y*mask.width+x]===FACE){rows[y]++;total++;}
  if(!total)return null;
  let top=-1,chin=0,n=0;
  for(let y=0;y<mask.height;y++){n+=rows[y];if(top<0&&n>total*.02)top=y;if(n<=total*.98)chin=y;}
  const line=chin+(chin-top)*.12;let hair=0,low=0;
  for(let y=0;y<mask.height;y++)for(let x=0;x<mask.width;x++)if(mask.data[y*mask.width+x]===HAIR){hair++;if(y>line)low++;}
  return hair&&low/hair>.07?'long':'short';
}
function sleeves(a,lm) {
  // 先看前臂；前臂沒入鏡時看接近手肘的上臂（短袖到不了那裡）。
  const votes={fore:[0,0],upper:[0,0]};
  for(const [s,e,w]of [[11,13,15],[12,14,16]]) {
    if(!lm?.[s]||!lm[e])continue;
    const add=(key,p)=>{if(!a.inFrame(p))return;const c=a.cls(p.x,p.y);if(c===CLOTH)votes[key][0]++;else if(c===SKIN)votes[key][1]++;};
    if(a.seen(e)&&a.seen(w))for(const t of [.2,.35,.5,.65])add('fore',along(lm[e],lm[w],t));
    for(const t of [.78,.86,.94])add('upper',along(lm[s],lm[e],t));
  }
  const pick=votes.fore[0]+votes.fore[1]>=2?votes.fore:votes.upper;
  return pick[0]+pick[1]>=2&&pick[0]>pick[1]?'long':'short';
}
function lowerBody(a,lm) {
  const is=(p,c)=>a.cls(p.x,p.y)===c;
  const count=(points,c)=>points.filter(p=>is(p,c)).length;
  const legs=[[23,25,27],[24,26,28]].map(ids=>ids.map(i=>lm[i]));
  const shins=legs.flatMap(([,k,n])=>[.3,.45,.6].map(t=>along(k,n,t)));
  // 一列上衣服的寬度（從兩腿中間往外連續數），裙襬會比髖部寬。
  const width=y=>{const c=mid(legs[0][1],legs[1][1]).x;let l=c,r=c;const d=.004;if(a.cls(c,y)!==CLOTH)return 0;while(a.cls(l-d,y)===CLOTH)l-=d;while(a.cls(r+d,y)===CLOTH)r+=d;return r-l;};
  const hip=mid(lm[23],lm[24]),knee=mid(lm[25],lm[26]),ankle=mid(lm[27],lm[28]);
  const hipWidth=width(hip.y+(knee.y-hip.y)*.1);
  if(count(shins,CLOTH)>count(shins,SKIN)) {
    // 長褲和長裙：站開時褲管中間看得到背景；併腿分不出來就當長褲（比較常見）。
    const apart=Math.abs(lm[27].x-lm[28].x)>hipWidth*.75;
    const closed=[.3,.5,.7].every(t=>is(along(knee,ankle,t),CLOTH));
    return closed&&(apart||width(along(knee,ankle,.6).y)>hipWidth*1.3)?'skirt':'pants';
  }
  let hem=0;for(let t=.3;t<=1.15;t+=.05){const w=width(hip.y+(knee.y-hip.y)*t);if(!w)break;hem=w;}
  return hipWidth&&hem>hipWidth*1.22?'shortSkirt':'shorts';
}

export function describePerson(data,mask,landmarks,fullBody) {
  const a=analyse(data,mask,landmarks),lm=landmarks,out={};
  const faceLab=between(a.collect(c=>c===FACE),.45,.9);
  if(faceLab)out.skin=hexOf(faceLab);
  let hairLab=between(a.collect(c=>c===HAIR),.1,.6);
  if(hairLab) {
    // 頭髮和膚色太接近時，方塊臉上會看不出瀏海；調深一點。
    if(faceLab&&dist(hairLab,faceLab)<26)hairLab=[Math.max(12,Math.min(hairLab[0],faceLab[0]-26)),hairLab[1],hairLab[2]];
    out.hair=hexOf(hairLab);
  }
  const style=hairStyle(a,mask);if(style)out.hairstyle=style;
  const hips=a.seen(23)&&a.seen(24),shoulders=a.seen(11)&&a.seen(12);
  const hipY=hips?(lm[23].y+lm[24].y)/2:fullBody?.55:1.01;
  // 上衣只看軀幹，不看袖子、外套旁邊的東西；軀幹太少才用全部衣服。
  const left=shoulders?Math.min(lm[11].x,lm[12].x):0,right=shoulders?Math.max(lm[11].x,lm[12].x):1;
  let top=a.collect((c,x,y)=>c===CLOTH&&y<hipY-.02&&x>left&&x<right);
  if(top.length<40)top=a.collect((c,x,y)=>c===CLOTH&&y<hipY);
  const topLab=mainColor(top);if(topLab)out.top=hexOf(topLab);
  out.shirt=sleeves(a,lm);
  out.bottom='pants';out.pants='#161616';
  if(fullBody) {
    out.bottom=lowerBody(a,lm);
    const knee=(lm[25].y+lm[26].y)/2,end=['shorts','shortSkirt'].includes(out.bottom)?knee:(lm[27].y+lm[28].y)/2;
    const pants=mainColor(a.collect((c,x,y)=>c===CLOTH&&y>hipY+(knee-hipY)*.15&&y<end-.01));if(pants)out.pants=hexOf(pants);
    // 鞋子：只看腳踝以下、腳附近，不能取到小腿或褲子。
    const leg=Math.max(.04,(lm[27].y+lm[28].y)/2-knee);
    const shoe=mainColor(a.collect((c,x,y)=>c>FACE&&[27,28].some(i=>y>lm[i].y+leg*.06&&y<lm[i].y+leg*.5&&Math.abs(x-lm[i].x)<leg*.45)));
    if(shoe)out.shoe=hexOf(shoe);
  }
  return out;
}
