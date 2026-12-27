/* 시흥도원초등학교 3D — 학교 모형
   좌표: 단위 1 = 약 1m. x는 본관 앞면을 바라볼 때 오른쪽, z는 본관에서 운동장 쪽, y는 위.
   건물·운동장 위치는 항공사진에서, 층수·색·창문 배열은 현장 사진에서 땄다. */
'use strict';

/* ── 고치기 쉬운 자료 ── */
const PLAZA = 1.5;            // 본관 앞마당은 운동장보다 1.5m쯤 높다
const FH = 3.4, FLOORS = 5;   // 한 층 높이, 층수
const ROOF = PLAZA + FH * FLOORS;

// 장소 이름표: 이름, 설명, 표시 위치, 걸어보기로 내려설 자리[x, z, 바라보는 방향], pri가 작을수록 먼저 보인다
const PLACES = [
  { id:'main',  name:'본관',       desc:'벽돌 벽에 빨간 아치창, 뾰족 지붕 두 개가 있는 5층 건물이에요.', at:[-20,24,-26], go:[-14,-17,0], pri:1 },
  { id:'stage', name:'조회대',     desc:'하얀 지붕 아래에서 조회도 하고 공연도 하는 무대예요.', at:[11,8.5,-10], go:[11,3,0], pri:2 },
  { id:'field', name:'운동장',     desc:'축구, 티볼, 운동회까지 다 하는 넓은 흙 운동장이에요.', at:[14,2,32], go:[11,34,0], pri:1 },
  { id:'gym',   name:'별관',       desc:'2층은 식당, 3층은 체육관이에요. 본관 2·3층에서 구름다리로 건너와요.', at:[-54,20,30], go:[-17,27,1.45], pri:1 },
  { id:'bridge',name:'구름다리',   desc:'본관 2층과 3층에서 별관으로 건너가는 다리예요.', at:[-47.2,12.5,4.2], go:[-55.6,3.2,-1.5], yaw:-1.62, pitch:.2, dist:40, pri:2 },
  { id:'standL',name:'왼쪽 스탠드', desc:'초록 지붕 아래 주황·하늘색 계단에 앉아 쉬는 곳이에요.', at:[-17,6.5,-9], go:[-17,-3,0], pri:4 },
  { id:'standR',name:'오른쪽 스탠드',desc:'운동장 전체가 한눈에 보이는 응원석이에요.', at:[36,6.5,-9], go:[36,-3,0], pri:4 },
  { id:'yard',  name:'안뜰',       desc:'건물이 ㄷ자로 감싸 안은 나무 그늘이에요.', at:[18,12,-42], go:[19,-24,0], pri:3 },
  { id:'play',  name:'놀이터',     desc:'모래밭 위 알록달록한 놀이기구가 있어요.', at:[51,7,-60], go:[49,-44,0], pri:3 },
  { id:'bars',  name:'미끄럼틀과 철봉', desc:'운동장 끝 나무 그늘에 있는 놀이 공간이에요.', at:[22,6,69], go:[22,60,3.14], pri:4 },
  { id:'park',  name:'뒤편 주차장', desc:'본관 뒤에 숨어 있는 주차장이에요. 차를 조심해요!', at:[-19,7,-50], go:[-20,-49,3.6], pri:5 },
];

// 본관 덩어리 [x0, z0, x1, z1] — 서로 겹치지 않게
const BLOCKS = [
  [-49,-26.6,-35.5,2], [-54,-50,-27,-26.6], [-35.5,-26.6,-27,-24.3], [-27,-39,4.8,-24.3],
  [-13,-58.5,4.8,-39], [-8,-71,45,-58.5], [33,-58.5,45,-29],
];
const TOWER = [27,-58.5,33,-49];
const GYM = [-66,12.5,-41.5,47], LINK = [-56,6.4,-38,12.5];
// 학교 울타리 (걸어다닐 수 있는 범위)
const SITE = [[-69,50],[-69,3],[-58,0],[-58,-54],[-32,-80],[56,-80],[56,88],[-39,53]];

const C = {
  brick:'#9a674e', brickLt:'#e0a67c', cream:'#f3ead6', red:'#d8432f', yellow:'#efc33c', blueF:'#3f7da8', redF:'#a8443a',
  roof:'#5b7d6b', white:'#f6f4ee', stone:'#b9b9b5', stoneD:'#94958f', deck:'#7a4a40', teal:'#35b59a', steel:'#b8bfc2',
  orange:'#f0a03c', sky:'#8fc4d8', metal:'#a9adac', fence:'#4fb04b', dark:'#2c3238', wood:'#6b4a35',
};

/* ── 계절: 눈 쌓임과 풀빛을 모든 바깥 재료가 함께 쓴다 ── */
const SEASON = { snow:{value:0}, grass:{value:new THREE.Color('#8fb06a')}, mix:{value:0} };
const snowy = (m, grass=false, extra='') => { m.onBeforeCompile = q => { Object.assign(q.uniforms,{uSnow:SEASON.snow,uGrass:SEASON.grass,uMix:SEASON.mix}); q.fragmentShader='uniform float uSnow,uMix; uniform vec3 uGrass;\n'+q.fragmentShader
  .replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\n'+(grass?'float gr=smoothstep(.02,.10,diffuseColor.g-diffuseColor.r); diffuseColor.rgb=mix(diffuseColor.rgb,uGrass*(diffuseColor.g*2.35),gr*uMix);\n':'')+'float upw=dot(normalize(normal),normalize((viewMatrix*vec4(0.,1.,0.,0.)).xyz)); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.88,.91,.95)*(.8+.2*diffuseColor.g),uSnow*smoothstep(.45,.8,upw)'+(grass?'*(.35+.65*gr)':'')+');'); if(extra) q.fragmentShader=q.fragmentShader.replace('#include <map_fragment>',extra); }; m.customProgramCacheKey=()=>'snow'+grass+extra; return m; };

/* ── 도형을 재료별로 모아 한 번에 그리기 ── */
const buckets = {};
let LAYER = '';   // 따로 켜고 끌 묶음 이름
const _col = new THREE.Color(), _v = new THREE.Vector3(), _n3 = new THREE.Matrix3();
function bake(name, geo, m, color) {
  const b = buckets[name+'@'+LAYER] ??= { p:[], n:[], c:[], u:[], i:[] };
  const g = geo.attributes, base = b.p.length / 3;
  _col.set(color); _n3.getNormalMatrix(m);
  for (let k = 0; k < g.position.count; k++) {
    _v.fromBufferAttribute(g.position, k).applyMatrix4(m); b.p.push(_v.x, _v.y, _v.z);
    _v.fromBufferAttribute(g.normal, k).applyMatrix3(_n3).normalize(); b.n.push(_v.x, _v.y, _v.z);
    b.c.push(_col.r, _col.g, _col.b);
    if (g.uv) b.u.push(g.uv.getX(k), g.uv.getY(k)); else b.u.push(0, 0);
  }
  if (geo.index) for (const q of geo.index.array) b.i.push(base + q);
  else for (let k = 0; k < g.position.count; k++) b.i.push(base + k);
}
const M = (x=0,y=0,z=0,ry=0,rx=0,rz=0,sx=1,sy=1,sz=1) => new THREE.Matrix4().compose(
  new THREE.Vector3(x,y,z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx,ry,rz,'YXZ')), new THREE.Vector3(sx,sy,sz));
// 가운데와 크기로 놓는 상자. 벽돌 무늬가 늘어나지 않게 UV를 실제 길이로 맞춘다.
function box(name, cx,cy,cz, sx,sy,sz, color, ry=0, rx=0, rz=0) {
  const g = new THREE.BoxGeometry(sx,sy,sz), u = g.attributes.uv;
  const dim = [[sz,sy],[sz,sy],[sx,sz],[sx,sz],[sx,sy],[sx,sy]];
  for (let f=0; f<6; f++) for (let k=0; k<4; k++) u.setXY(f*4+k, u.getX(f*4+k)*dim[f][0], u.getY(f*4+k)*dim[f][1]);
  bake(name, g, M(cx,cy,cz,ry,rx,rz), color);
}
const span = (name,x0,y0,z0,x1,y1,z1,color) => box(name,(x0+x1)/2,(y0+y1)/2,(z0+z1)/2,Math.abs(x1-x0),Math.abs(y1-y0),Math.abs(z1-z0),color);
function rod(name, a, b, r, color, seg=6) {
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A), L = d.length();
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0), d.normalize());
  bake(name, new THREE.CylinderGeometry(r,r,L,seg), new THREE.Matrix4().compose(A.add(B).multiplyScalar(.5), q, new THREE.Vector3(1,1,1)), color);
}
function tube(name, pts, r, color, seg=16, rs=6) {
  bake(name, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p=>new THREE.Vector3(...p))), seg, r, rs), M(), color);
}
let _s = 7; const rnd = () => (_s = (_s * 16807) % 2147483647) / 2147483647;

/* ── 무늬 (모두 코드로 그림) ── */
function canvas(w, h, fn) { const c = document.createElement('canvas'); c.width=w; c.height=h; fn(c.getContext('2d'), w, h); return c; }
function tex(c, rep) { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; if (rep) { t.wrapS=t.wrapT=THREE.RepeatWrapping; t.repeat.set(rep,rep); } return t; }
const brickTex = tex(canvas(256,256,(g,w,h)=>{
  g.fillStyle='#d9cfc4'; g.fillRect(0,0,w,h);
  const rows=16, rh=h/rows, bw=w/8;
  for (let r=0;r<rows;r++) for (let c=-1;c<9;c++) { const v=214+((r*37+((c+8)%8)*61)%42); g.fillStyle=`rgb(${v},${v-6},${v-10})`; g.fillRect(c*bw+(r%2)*bw/2+1, r*rh+1, bw-2, rh-2); }
}), .62);
const noise = canvas(256,256,(g,w,h)=>{ const d=g.createImageData(w,h); for(let i=0;i<d.data.length;i+=4){const v=108+rnd()*76; d.data[i]=d.data[i+1]=d.data[i+2]=v; d.data[i+3]=255;} g.putImageData(d,0,0);
  for(let k=0;k<90;k++){ g.fillStyle=rnd()>.5?'rgba(255,255,255,.10)':'rgba(0,0,0,.09)'; g.beginPath(); g.arc(rnd()*w,rnd()*h,4+rnd()*13,0,7); g.fill(); } });

/* ── 땅 높이: 그리기와 걷기가 같은 함수를 쓴다 ── */
const smooth = (a,b,x) => { const t=Math.min(1,Math.max(0,(x-a)/(b-a))); return t*t*(3-2*t); };
// 길가 쪽은 교문에서 멀어질수록 낮아진다 (담장 위가 운동장)
const roadY = z => z<-14 ? 1.3*smooth(-92,-60,z) : (1.3-2.9*smooth(-14,72,z))*(1-smooth(86,100,z));
function baseH(x,z) {
  if (x > 56.3) return roadY(z)*(1-smooth(93,104,x));
  if (z < -82) return PLAZA*(1-smooth(-82,-92,z)*1);
  let h;
  if (x < -28.5) h = PLAZA - 1.2*smooth(1,14,z) - .3*smooth(46,54,z);
  else if (x > 47) h = PLAZA*(1-smooth(-14,-2,z));
  else h = z < -11.5 ? PLAZA : 0;
  if (x < -58) h *= 1-smooth(-58,-74,x);
  return h;
}
// 밟고 오를 수 있는 단 [x0,z0,x1,z1,윗면 높이]
const STEPS = [];
for (let k=0;k<4;k++) {
  const y=(k+1)*PLAZA/4;
  STEPS.push([-25,-11.6,-7.5,-7.5-k,y],[24,-11.6,47,-7.5-k,y]);         // 스탠드
  STEPS.push([-7.5,-11.6,3.2,-8.7-k*.55,y],[19.8,-11.6,24,-8.7-k*.55,y]); // 옆 계단
  STEPS.push([3+k*.8,-17,20-k*.8,-1.8-k*1.25,y]);                      // 축대
  span('solid',-28.7,-.2,-11.75,-25,PLAZA+.04,-11.4,C.stone); span('solid',-28.75,-.2,-11.75,-28.35,PLAZA+.04,3,C.stone); span('solid',46.9,-.2,-11.75,47.15,PLAZA+.04,-7,C.stone);
  // 조회대
}
STEPS.push([-28.5,-11.6,-25,-10.5,PLAZA]);
function groundH(x,z) { let h=baseH(x,z); for (const s of STEPS) if (x>=s[0]&&x<=s[2]&&z>=s[1]&&z<=s[3]&&s[4]>h) h=s[4]; return h; }

/* ── 부딪히는 것 ── */
const SOLID = [...BLOCKS, [-21.3,-24.3,-4.7,-20.5], TOWER, LINK, [GYM[0],GYM[1],-46.5,GYM[3]]]; // 체육관동 1층 앞쪽은 기둥만 있어 지나갈 수 있다
const POSTS = [];   // [x, z, 반지름]
const inside = (x,z,poly) => { let r=false; for (let i=0,j=poly.length-1;i<poly.length;j=i++) { const [a,b]=poly[i],[c,d]=poly[j]; if ((b>z)!==(d>z) && x<(c-a)*(z-b)/(d-b)+a) r=!r; } return r; };
function blocked(x,z,r=.45) {
  if (!inside(x,z,SITE)) return true;
  for (const b of SOLID) if (x>b[0]-r&&x<b[2]+r&&z>b[1]-r&&z<b[3]+r) return true;
  for (const p of POSTS) if ((x-p[0])**2+(z-p[1])**2 < (p[2]+r)**2) return true;
  return false;
}

/* ── 벽과 창문 ── */
// 벽을 밖에서 볼 때 왼쪽 끝(x,z)에서 오른쪽으로 len만큼. n은 바깥 방향.
const wall = (x,z,len,nx,nz,y=PLAZA) => ({x,z,len,nx,nz,tx:nz,tz:-nx,y});
function on(w, name, s0,s1, y0,y1, d0,d1, color) {
  const ax=w.x+w.tx*s0+w.nx*d0, az=w.z+w.tz*s0+w.nz*d0, bx=w.x+w.tx*s1+w.nx*d1, bz=w.z+w.tz*s1+w.nz*d1;
  span(name, ax,w.y+y0,az, bx,w.y+y1,bz, color);
}
const wallM = (w,s,y,d) => M(w.x+w.tx*s+w.nx*d, w.y+y, w.z+w.tz*s+w.nz*d, Math.atan2(w.nx,w.nz));
const GLASS = ['#5f8aa3','#6d9bb2','#547d96','#7fa9ba','#5a8298'];
function windowAt(w, s, y, ww, hh, frame, o={}) {
  const a=s-ww/2, b=s+ww/2, t=.09, n=o.n??3;
  on(w,'glass',a,b,y,y+hh,-.1,.03, GLASS[Math.floor(rnd()*GLASS.length)]);
  on(w,'solid',a-t,b+t,y+hh,y+hh+t,-.05,.12,frame); on(w,'solid',a-t,b+t,y-t,y,-.05,.16,frame);
  for (let k=0;k<=n;k++) { const p=a+(b-a)*k/n; on(w,'solid',p-t/2,p+t/2,y,y+hh,-.05,.09,frame); }
  if (hh>1.2) on(w,'solid',a,b,y+hh*.66,y+hh*.66+.06,-.05,.08,frame);
  if (o.rail) { on(w,'solid',a,b,y+.52,y+.57,.2,.25,C.dark); on(w,'solid',a,b,y+.2,y+.25,.2,.25,C.dark); }
}
function arch(w, s, y, ww, rise, color) {
  const sh=new THREE.Shape(); sh.moveTo(-ww/2,0); sh.absellipse(0,0,ww/2,rise,Math.PI,0,true); sh.lineTo(-ww/2,0);
  bake('solid', new THREE.ExtrudeGeometry(sh,{depth:.1,bevelEnabled:false,curveSegments:14}), wallM(w,s,y,0), C.cream);
  const pts=[]; for(let k=0;k<=12;k++){const t=Math.PI-Math.PI*k/12; pts.push(new THREE.Vector3(Math.cos(t)*(ww/2+.08),Math.sin(t)*(rise+.05),.1));}
  bake('solid', new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts),14,.13,5), wallM(w,s,y,0), color);
}
function parapet(w, trim) { on(w,'brick',0,w.len,FH*FLOORS-.01,FH*FLOORS+.9,-.3,0,C.brick); on(w,'solid',-.05,w.len+.05,FH*FLOORS+.9,FH*FLOORS+1.05,-.38,.12,trim); }
// 1층 겉벽: 창과 문 자리를 실제로 뚫어 안팎이 이어지게 한다. holes=[왼쪽,오른쪽,아래,위]
const DOOR_H=2.7;
function groundWall(w, holes=[], mat='brick', color=C.brick) {
  let p=0; for (const [a,b,lo,hi] of [...holes].sort((m,n)=>m[0]-n[0])) { if(a>p) on(w,mat,p,a,-.6,FH+.35,-.08,.02,color); if(lo>0) on(w,mat,a,b,-.6,lo,-.08,.02,color); on(w,mat,a,b,hi,FH+.35,-.08,.02,color); p=b; }
  if (p<w.len) on(w,mat,p,w.len,-.6,FH+.35,-.08,.02,color);
}
// kind 한 글자가 창 한 칸: p 파란 창, a 아치+흰 판, r 빨간 창+아치+흰 판
function facade(w, kinds, o={}) {
  const band=o.band??C.cream, L=o.span??w.len, bw=L/kinds.length;
  parapet(w, o.trim??C.cream);
  const away=s=>(o.skip&&s>o.skip[0]&&s<o.skip[1])||(o.door&&s+bw*.36>o.door[0]&&s-bw*.36<o.door[1]);
  groundWall(w,[...[...kinds].map((_,i)=>(i+.5)*bw).filter(s=>!away(s)).map(s=>[s-bw*.36,s+bw*.36,1.12,2.72]),...(o.door?[[...o.door,0,DOOR_H]]:[])]);
  for (let f=1;f<=FLOORS-(o.top?0:1);f++) on(w,'solid',0,o.bandTo??w.len,f*FH-.1,f*FH+.1,0,.2,band);
  [...kinds].forEach((k,i)=>{
    const s=(i+.5)*bw, ww=bw*.72;
    for (let f=0;f<FLOORS;f++) {
      if (f===0 && away(s)) continue;
      const y=f*FH+1.12, fr = f===0 ? '#dfe4e4' : k==='r' ? C.redF : C.blueF;
      windowAt(w,s,y,ww,1.6,fr,{rail:f>0&&o.rail!==false});
      if (f>0 && k!=='p') on(w,'solid',s-ww/2-.12,s+ww/2+.12,f*FH+.12,y-.1,0,.07,C.cream);
      if (f===FLOORS-1 && k!=='p') arch(w,s,y+1.68,ww+.15,.78,o.arch??band);
    }
    if (i>0) on(w,'brick',i*bw-.24,i*bw+.24,away(i*bw)?FH:0,FH*FLOORS,0,.22,C.brick);
  });
}
function blankWall(w,s0,s1) {
  for (let f=1;f<FLOORS;f++) on(w,'solid',s0,s1,f*FH-.07,f*FH+.07,0,.08,C.cream);
  for (let i=0;i<9;i++) { const c=s0+(s1-s0)*(i+1.5)/11; on(w,'brick',c-.12,c+.12,FH*1.35,FH*(2.1+.45*Math.sin(i*1.1)),0,.1,'#b58468'); } // 벽돌 돋을새김
}
function balconies(w,s0,s1) {
  on(w,'solid',s0,s1,0,FH*FLOORS,0,.05,'#6f4b3a');
  for (let f=1;f<FLOORS;f++) { on(w,'solid',s0,s1,f*FH-.35,f*FH+1.15,0,1.3,C.white); windowAt(w,(s0+s1)/2,f*FH+1.4,(s1-s0)*.6,1.35,C.blueF,{n:2}); }
  on(w,'solid',s0,s1,FH*FLOORS-.5,FH*FLOORS+1.8,-2.5,1.3,C.white);
}
function gable(w,s0,s1) {
  const W=s1-s0, y=FH*4+2.8, sh=new THREE.Shape(); sh.moveTo(0,0); sh.lineTo(W,0); sh.lineTo(W,2.1); sh.lineTo(W/2,4.4); sh.lineTo(0,2.1); sh.lineTo(0,0);
  bake('solid', new THREE.ExtrudeGeometry(sh,{depth:.34,bevelEnabled:false}), wallM(w,s0,y,-.28), C.cream);
  bake('solid', new THREE.CylinderGeometry(.42,.42,.12,18), wallM(w,(s0+s1)/2,y+2.75,.08).multiply(M(0,0,0,0,Math.PI/2)), '#8fb6c4');
  for (const [a,b] of [[0,W/2],[W,W/2]]) { const A=new THREE.Vector3(a,2.1,.34).applyMatrix4(wallM(w,s0,y,-.28)), B=new THREE.Vector3(b,4.4,.34).applyMatrix4(wallM(w,s0,y,-.28)); rod('solid',A.toArray(),B.toArray(),.1,'#c9b58f'); }
}

function buildMain() {
  for (const [a,b,c,d] of BLOCKS) { span('brick',a,PLAZA+FH,b,c,ROOF,d,C.brick); span('solid',a,ROOF,b,c,ROOF+.06,d,C.roof); }
  // 앞에서 보이는 벽
  const lw=wall(-35.5,2,26.3,1,0), fr=wall(-35.5,-24.3,40.3,0,1);
  facade(lw,'paaaap',{band:C.red,trim:C.yellow,door:[18.4,21]});
  facade(fr,'prrprr',{band:C.red,span:25.8,bandTo:25.8,skip:[13,26],door:[20.2,23.8]});
  gable(fr,4.35,12.85); gable(fr,17.25,25.75);
  // 박공 위 아치는 박공 앞으로 다시
  for (const i of [1,2,4,5]) arch({...fr,z:fr.z+.09},(i+.5)*4.3,FH*4+2.8,4.3*.72+.15,.78,C.red);
  balconies(fr,26.1,29.7); blankWall(fr,30,40.2);
  // 현관
  LAYER='porch';
  for (const [p,q,lo] of [[14.5,20.2,0],[23.8,30.5,0],[20.2,23.8,DOOR_H]]) on(fr,'solid',p,q,lo,4.1,.03,3.6,'#cfcdc6'); on(fr,'solid',14.2,30.8,4.1,4.4,.03,4.1,'#e6e4dc');
  for (const [p,q] of [[16.6,19.7],[24.3,29.6]]) { on(fr,'glass',p,q,.6,2.7,3.4,3.63,'#4c6a78'); const n=Math.round((q-p)/1.5); for (let k=0;k<=n;k++) { const v=p+(q-p)*k/n; on(fr,'solid',v-.05,v+.05,.6,2.7,3.5,3.7,'#8a8f90'); } }
  on(fr,'solid',19.6,24.4,2.9,3.05,3.3,5,'#dedcd4');
  // 나머지 네 출입구의 문틀과 처마
  for (const [w,s,h] of [[lw,19.7,1.3],[wall(-27,-39,11,1,0),1.05,.75],[wall(27,-58.5,9.5,-1,0),1.05,.75],[wall(45,-29,42,1,0),31.5,1.3]]) { for (const e of [-1,1]) on(w,'solid',s+e*h-(e<0?.14:0),s+e*h+(e<0?0:.14),0,DOOR_H,-.26,.2,'#e6e4dc'); on(w,'solid',s-h-.14,s+h+.14,DOOR_H,DOOR_H+.16,-.26,.2,'#e6e4dc'); on(w,'solid',s-h-.4,s+h+.4,DOOR_H+.16,DOOR_H+.3,.02,1.5,C.teal); }
  LAYER='main';
  // 안뜰 쪽
  facade(wall(4.8,-24.3,34.2,1,0),'ppaaaapp'); facade(wall(4.8,-58.5,22.2,0,1),'paaap');
  facade(wall(33,-49,20,-1,0),'paaap');
  const re=wall(33,-29,12,0,1); groundWall(re); parapet(re,C.cream); balconies(re,.2,3.6); blankWall(re,3.8,12);
  // 옆과 뒤
  facade(wall(45,-29,42,1,0),'paaaappppp',{rail:false,door:[30.2,32.8]}); facade(wall(45,-71,53,0,-1),'ppppaaaapppp',{rail:false});
  facade(wall(-8,-71,12.5,-1,0),'ppp',{rail:false}); parapet(wall(-8,-58.5,5,0,-1),C.cream); groundWall(wall(-8,-58.5,5,0,-1));
  facade(wall(-13,-58.5,19.5,-1,0),'pppp',{rail:false}); facade(wall(-13,-39,14,0,-1),'ppp',{rail:false});
  facade(wall(-27,-39,11,1,0),'pp',{rail:false,door:[.3,1.8]}); facade(wall(-27,-50,27,0,-1),'pppppp',{rail:false});
  facade(wall(-54,-50,23.4,-1,0),'ppppp',{rail:false}); facade(wall(-54,-26.6,5,0,1),'p',{rail:false});
  facade(wall(-49,-26.6,28.6,-1,0),'pppppp',{rail:false});
  const le=wall(-49,2,13.5,0,1); groundWall(le); parapet(le,C.yellow); blankWall(le,0,13.5);
  // 연노랑 계단탑: 둥근 지붕과 붉은 유리창
  const [a,b,c,d]=TOWER, ty=ROOF+2.4; span('solid',a,PLAZA+FH,b,c,ty,d,'#ece7bd'); groundWall(wall(a,b,d-b,-1,0),[[.3,1.8,0,DOOR_H]],'solid','#ece7bd'); groundWall(wall(a,d,c-a,0,1),[],'solid','#ece7bd');
  const cap=new THREE.Shape(); cap.moveTo(0,0); cap.lineTo(6.4,0); cap.lineTo(6.4,.35); cap.quadraticCurveTo(2.6,2.2,0,1.9); cap.lineTo(0,0);
  bake('solid',new THREE.ExtrudeGeometry(cap,{depth:9.9,bevelEnabled:false,curveSegments:12}),M(a-.2,ty,b-.2),'#f3efd2');
  const tw=wall(a,d,6,0,1); on(tw,'glass',1.6,4.2,1,16.5,0,.06,'#7a5a58');
  for (let k=0;k<=10;k++) on(tw,'solid',1.5,4.3,1+k*1.55,1.12+k*1.55,0,.13,C.redF);
  for (const s of [1.5,2.85,4.2]) on(tw,'solid',s,s+.12,1,16.6,0,.13,C.redF);
  // 옥상 계단실·실외기
  span('solid',-49,ROOF,-46,-40.5,ROOF+2.8,-38.5,C.white); span('solid',-37,ROOF,-34.6,-31.5,ROOF+2.8,-29.5,C.white); span('solid',35,ROOF,-49,44,ROOF+2.8,-42.5,C.white);
  for (const [x,z,n] of [[-37,-46,4],[-37,-42.5,4],[0,-55,3],[40,-55,3],[40,-39,3]]) for (let k=0;k<n;k++) { span('solid',x+k*1.7,ROOF,z,x+k*1.7+1.2,ROOF+1.2,z+1.2,'#d5dad8'); span('solid',x+k*1.7+.2,ROOF+1.2,z+.2,x+k*1.7+1,ROOF+1.26,z+1,C.dark); }
  tube('solid',[[-39,ROOF,-25],[-39,ROOF+4.5,-25]],.05,C.metal,2); for (let k=0;k<4;k++) rod('solid',[-40+k*.2,ROOF+2.8+k*.5,-25],[-38-k*.2,ROOF+2.8+k*.5,-25],.03,C.metal,4);
  // 옥상 난간
  for (const [x0,z0,x1,z1] of [[-10,-24.6,4.5,-24.6],[4.5,-24.6,4.5,-58],[33.3,-29.3,44.7,-29.3]]) for (const h of [1.4,1.8]) rod('solid',[x0,ROOF+h,z0],[x1,ROOF+h,z1],.035,C.steel,4);
}

function buildGym() {
  const [a,b,c,d]=GYM, y0=.3, g1=4.2, top=y0+13.6;
  span('brick',a,y0+g1,b,c,y0+11.3,d,C.brickLt); span('brick',a,y0-.3,b,-46.5,y0+g1,d,C.brickLt);
  span('solid',a-.1,y0+11.3,b-.1,c+.12,top,d+.1,C.metal);
  for (let k=0;k<8;k++) { const z=b+1+k*4.65; span('solid',c-1.1,y0-.2,z,c-.3,y0+g1,z+.8,'#e9e7e1'); POSTS.push([c-.7,z+.4,.5]); }
  span('solid',-46.5,y0+g1-.3,b,c,y0+g1,d,'#e9e7e1');
  const w=wall(c,d,34.5,1,0,y0), s=wall(a,d,24.5,0,1,y0), n=wall(a,b,34.5,-1,0,y0);
  for (const y of [5,8.3]) for (const [p,q] of [[2.5,2.4],[8.6,6.6],[16.2,6.6],[23.8,6.6],[30.6,4.4]]) windowAt(w,p,y,q,1.7,'#e8ecec',{n:Math.round(q/1.1)});
  on(w,'solid',0,34.5,7.5,7.7,0,.1,'#f0d3b8'); on(w,'solid',0,34.5,10.7,10.85,0,.1,'#f0d3b8');
  for (const y of [1.4,5,8.3]) for (const p of [4,10,16,21]) windowAt(s,p,y,3.4,1.5,'#e8ecec',{n:3});
  for (const y of [5,8.3]) for (let p=4;p<34;p+=6) windowAt(n,p,y,3.6,1.5,'#e8ecec',{n:3});
  // 태양광 판
  span('solid',a,top,b,c,top+.05,d,'#c9cdcc');
  for (let i=0;i<9;i++) for (let j=0;j<13;j++) box('panel',a+3.4+i*2.2,top+.5,b+2.4+j*2.45,2.05,.06,2.2,'#26466e',0,0,-.12);
  // 회색 연결동
  const [e,f,g,h]=LINK; span('solid',e,.3,f,g,14,h,'#b7b8b2'); span('solid',e,14,f,g,14.3,h,'#8d908d');
  const k=wall(g,h,h-f,1,0,.6); on(k,'glass',1.6,4.4,1.2,12.4,0,.06,'#4c7287');
  for (let i=0;i<=9;i++) on(k,'solid',1.5,4.5,1.2+i*1.24,1.3+i*1.24,0,.12,'#e8ecec'); for (const p of [1.5,2.95,4.4]) on(k,'solid',p,p+.1,1.2,12.5,0,.12,'#e8ecec');
  for (let i=0;i<6;i++) on(k,'solid',i*1.05,i*1.05+.04,0,13.4,0,.03,'#9da09a');
}

// 구름다리: 본관 2·3층과 별관을 잇는 유리 다리. 아래는 뚫려 있어 지나다닐 수 있다.
function buildBridge() {
  const x0=-49.1,x1=-45.4,z0=2,z1=LINK[1],n=4,g=(z1-z0)/n,W='#eef1f0';
  for (const f of [1,2,3]) { const y=PLAZA+FH*f; span('solid',x0-.15,y-.32,z0,x1+.15,y,z1,f===3?C.teal:W); }
  for (const f of [1,2]) { const y=PLAZA+FH*f; for (const x of [x0,x1]) { span('glass',x-.03,y+.1,z0,x+.03,y+FH-.34,z1,f===1?'#8cc4da':'#9fd0e2'); span('solid',x-.07,y+1,z0,x+.07,y+1.08,z1,W); for (let i=0;i<=n;i++) span('solid',x-.08,y,z0+i*g-.06,x+.08,y+FH-.3,z0+i*g+.06,W); } }
}

function buildField() {
  // 스탠드: 콘크리트 단 + 주황·하늘색 통나무 무늬 + 초록 아치 지붕
  for (const [x0,x1] of [[-25,-7.5],[24,47]]) {
    for (let k=0;k<4;k++) {
      const y=(k+1)*PLAZA/4, zf=-7.5-k; span('solid',x0,-.1,-11.6,x1,y,zf,'#c4b295');
      let hue=0; for (let x=x0+.15,i=0;x<x1;x+=.3,i++) { if(i%7===0) hue=rnd()>.5?1:0; bake('solid',new THREE.CylinderGeometry(.15,.15,PLAZA/4-.07,6,1,true),M(x,y-PLAZA/8-.03,zf),hue?C.orange:C.sky); }
    }
    const cs=[]; for(let k=0;k<=8;k++){const t=k/8; cs.push([-12.6+5.4*t, PLAZA+2.35+Math.sin(Math.PI*(.16+.72*t))*1.05]);}
    for (let k=0;k<8;k++) { const [z0,y0]=cs[k],[z1,y1]=cs[k+1], L=Math.hypot(z1-z0,y1-y0); box('canopy',(x0+x1)/2,(y0+y1)/2,(z0+z1)/2,x1-x0+1,.07,L+.02,C.teal,0,-Math.atan2(y1-y0,z1-z0)); }
    const n=Math.round((x1-x0)/3.5); for (let i=0;i<=n;i++) { const x=x0+(x1-x0)*i/n; tube('solid',[[x,.2,-8.6],[x,2.6,-8.6],[x,3.6,-8.2],[x,4.75,-9.6],[x,4.6,-11.4],[x,PLAZA,-12.1]],.075,C.steel,18,5); POSTS.push([x,-8.6,.1]); }
    for (const h of [.55,1]) rod('solid',[x0,PLAZA+h,-12],[x1,PLAZA+h,-12],.04,C.steel,5);
  }
  for (const [x0,x1] of [[-7.5,3.2],[19.8,24]]) for (let k=0;k<4;k++) span('solid',x0,-.1,-11.6,x1,(k+1)*PLAZA/4,-8.7-k*.55,'#c9c8c2');
  // 조회대
  for (let k=0;k<4;k++) { const y=(k+1)*PLAZA/4, x0=3+k*.8,x1=20-k*.8,z1=-1.8-k*1.25; span('solid',x0,-.1,-17,x1,y-.03,z1,C.stone); span('solid',x0+.35,y-.05,-17,x1-.35,y,z1-.35,C.deck);
    for (let i=1;i<4;i++) span('solid',x0+.35,y,z1-.35-i*.28,x1-.35,y+.004,z1-.37-i*.28,'#5f3830'); }
  const cx=11.5, Y=PLAZA; // 하얀 곡면 지붕
  const arc=t=>[-15.3+8.6*t, Y+3.1+Math.sin(Math.PI*(.2+.62*t))*1.35];
  for (let k=0;k<10;k++) { const [z0,y0]=arc(k/10),[z1,y1]=arc((k+1)/10); box('solid',cx,(y0+y1)/2,(z0+z1)/2,10.4,.08,Math.hypot(z1-z0,y1-y0)+.02,C.white,0,-Math.atan2(y1-y0,z1-z0)); }
  for (let i=0;i<9;i++) { const x=cx-5.2+i*1.3; for (let k=0;k<10;k++) { const [z0,y0]=arc(k/10-.04),[z1,y1]=arc((k+1)/10-.04+(k===9?.1:0)); box('solid',x,(y0+y1)/2+.12,(z0+z1)/2,.12,.24,Math.hypot(z1-z0,y1-y0)+.04,'#ffffff',0,-Math.atan2(y1-y0,z1-z0)); } }
  for (const s of [-1,1]) { const x=cx+s*4.1; box('solid',x,Y+1.35,-14.2,.55,2.7,1.1,C.white); rod('solid',[x,Y+2.6,-14.2],[x,Y+4,-13.2],.13,C.white,8); rod('solid',[x,Y,-11.6],[x,Y+4.2,-8.2],.16,C.white,8); rod('solid',[x,Y,-11.8],[x,Y+4.2,-12.6],.1,C.white,8); POSTS.push([x,-14.2,.6],[x,-11.6,.2]); }
  // 국기 게양대
  span('solid',-4.6,PLAZA,-15,-.4,PLAZA+.35,-13.6,C.stone); for (const x of [-3.9,-2.5,-1.1]) { rod('solid',[x,PLAZA,-14.3],[x,PLAZA+8.6,-14.3],.06,'#dfe3e4',8); POSTS.push([x,-14.3,.15]); }
  // 둥근 간판이 달린 휘어진 기둥
  for (let k=0;k<3;k++) tube('solid',[[1.2+k*.5,PLAZA,-15.4],[.7+k*.42,PLAZA+2.4,-15.4],[.9+k*.36,PLAZA+4.6,-15.4],[2.1+k*.1,PLAZA+6.5-k*.5,-15.4]],.07,C.steel,14,6); POSTS.push([1.7,-15.4,.5]);
  // 축구 골대 (파란 기둥)
  for (const [x,s] of [[-26.3,-1],[47.6,1]]) { for (const z of [22,28]) { rod('solid',[x,0,z],[x,2.3,z],.14,'#2f6fd0',8); rod('solid',[x,2.3,z],[x+s*1.3,0,z],.04,C.white,5); POSTS.push([x,z,.16]); } rod('solid',[x,2.25,22],[x,2.25,28],.07,C.white,6); netPlane([x,2.25,22],[x,2.25,28],[x+s*1.3,0,28],[x+s*1.3,0,22]); }
  // 흰 선
  const line=(x0,z0,x1,z1)=>{const L=Math.hypot(x1-x0,z1-z0); box('line',(x0+x1)/2,.012,(z0+z1)/2,L,.01,.11,'#ffffff',-Math.atan2(z1-z0,x1-x0));};
  for (const l of [[-25,2,46,2],[-25,45,46,45],[-25,2,-25,45],[46,2,46,45],[10.5,2,10.5,45],[-25,17,-18,17],[-25,33,-18,33],[-18,17,-18,33],[46,17,39,17],[46,33,39,33],[39,17,39,33]]) line(...l);
  for (let k=0;k<32;k++) { const a=k/32*6.2832,b=(k+1)/32*6.2832; line(10.5+Math.cos(a)*6,25+Math.sin(a)*6,10.5+Math.cos(b)*6,25+Math.sin(b)*6); }
  // 운동장 끝: 미끄럼틀, 철봉, 늑목
  span('solid',21,0,70,23.4,.12,72.4,'#8a5a3c'); for (const [x,z] of [[21,70],[23.4,70],[21,72.4],[23.4,72.4]]) rod('solid',[x,0,z],[x,3.3,z],.09,'#e4574a',6);
  span('solid',21,1.7,70,23.4,1.85,72.4,C.yellow); box('solid',22.2,3.55,71.2,3,.14,3,'#3f8fd0',0,.0,.0); box('solid',19.2,.95,71.2,4.2,.1,1,'#58b7e6',0,0,.46); for (const s of [-.5,.5]) box('solid',19.2,1.08,71.2+s,4.2,.3,.07,'#e4574a',0,0,.46); POSTS.push([22.2,71.2,1.6]);
  for (let k=0;k<4;k++) { const x=27+k*2,h=1.3+k*.28; rod('solid',[x,0,74+k*.7],[x,h,74+k*.7],.05,'#3f8fd0',6); rod('solid',[x,h-.04,74+k*.7],[x+2,h-.04,74.7+k*.7],.035,C.steel,6); POSTS.push([x,74+k*.7,.08]); } rod('solid',[35,0,76.8],[35,2.2,76.8],.05,'#3f8fd0',6);
  for (let k=0;k<=5;k++) rod('solid',[8,.4+k*.42,66],[11,.4+k*.42,67.1],.045,'#f0a03c',6); for (const [x,z] of [[8,66],[9.5,66.55],[11,67.1]]) { rod('solid',[x,0,z],[x,2.8,z],.06,'#3f8fd0',6); POSTS.push([x,z,.15]); }
  // 놀이터
  const px=51,pz=-63,p0=PLAZA; for (const [x,z] of [[-1.5,-1.5],[1.5,-1.5],[-1.5,1.5],[1.5,1.5]]) rod('solid',[px+x,p0,pz+z],[px+x,p0+3.6,pz+z],.11,'#4a7fd0',8);
  span('solid',px-1.5,p0+1.5,pz-1.5,px+1.5,p0+1.66,pz+1.5,C.orange); bake('solid',new THREE.ConeGeometry(2.6,1.6,4),M(px,p0+4.3,pz,Math.PI/4),'#e4574a');
  box('solid',px,p0+.85,pz+3.1,1.1,.1,3.7,C.yellow,0,.46); for (const s of [-.55,.55]) box('solid',px+s,p0+.98,pz+3.1,.07,.3,3.7,'#7a5cc0',0,.46);
  for (let k=0;k<4;k++) span('solid',px-1.6-k*.4,p0,pz-.6,px-1.2-k*.4,p0+1.5-k*.38,pz+.6,'#58b7a0'); POSTS.push([px,pz,1.7]);
}

/* ── 교문과 길가 (거리뷰와 학교 누리집 사진 기준) ── */
const GATE_Z=[-12,-24.4];
SOLID.push([51.8,-13.4,54.4,-10.8],[45,-39.4,48.3,-32.2]);
function buildGate() {
  const P0=PLAZA, st='#d9d8d2';
  // 돌기둥 두 개
  for (const z of GATE_Z) { for (let k=0;k<5;k++) span('solid',55.1+(k%2)*.05,P0-.5+k*.62,z-.8+(k%2)*.05,56.9-(k%2)*.05,P0-.5+(k+1)*.62-.03,z+.8-(k%2)*.05,k%2?st:'#cfcdc6'); span('solid',54.95,P0+2.6,z-.95,57.05,P0+2.85,z+.95,'#e6e4de'); }
  // 접이식 문 (반쯤 열림)
  for (let k=0;k<11;k++) { const z=GATE_Z[0]-1-k*.42; tube('solid',[[56.1,P0+.05,z],[56.1,P0+.85,z],[56,P0+1.25,z-.13],[55.9,P0+.85,z-.26],[55.9,P0+.05,z-.26]],.028,'#c5cacc',10,5); if(k<10){rod('solid',[56,P0+.3,z],[56,P0+.8,z-.42],.018,'#c5cacc',4);rod('solid',[56,P0+.8,z],[56,P0+.3,z-.42],.018,'#c5cacc',4);} } span('solid',55.7,P0,GATE_Z[0]-5.9,56.3,P0+1.25,GATE_Z[0]-5.4,'#e8b33c');
  // 배움터 지킴이실
  span('solid',52,P0,-13.2,54.2,P0+1,-11,'#efc33c'); span('glass',52.05,P0+1,-13.15,54.15,P0+2.1,-11.05,'#6d9bb2'); for(const [x,z] of [[52,-13.2],[54.1,-13.2],[52,-11.1],[54.1,-11.1]]) span('solid',x,P0+1,z,x+.1,P0+2.2,z+.1,C.white); span('solid',51.7,P0+2.2,-13.5,54.5,P0+2.4,-10.7,'#e6e4de');
  // 현수막 기둥
  for (const z of [-11.4,-25]) rod('solid',[56,P0,z],[56,P0+5.6,z],.06,C.steel,6);
  // 전통무늬 담장: 위에서 아래로 갈수록 길이 낮아진다
  // 하얀 돋을무늬 담장: 길에서 가슴 높이쯤 올라온다
  const wallTop=z=>Math.max(.62,roadY(z)+1.15);
  for (let z=-9.6;z<88;z+=4) { const z1=Math.min(88,z+4), y0=roadY(z), y1=roadY(z1), t0=wallTop(z), t1=wallTop(z1); const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute([56.36,y0-.4,z, 56.36,y1-.4,z1, 56.36,t1,z1, 56.36,t0,z],3)); g.setAttribute('uv',new THREE.Float32BufferAttribute([z/4,1-(t0-y0+.4)/2.4, z1/4,1-(t1-y1+.4)/2.4, z1/4,1, z/4,1],2)); g.setIndex([0,2,1,0,3,2]); g.computeVertexNormals(); bake('mural',g,M(),'#ffffff');
    const a=Math.atan2(t0-t1,z1-z), lo=Math.min(t0,t1); span('solid',55.7,-.3,z,56.31,lo-.02,z1,'#eceae5'); box('solid',56.03,(t0+t1)/2+.03,(z+z1)/2,.84,.14,(z1-z)/Math.cos(a)+.03,'#dddbd4',0,a); if(t0!==t1) box('solid',56,(t0+t1)/2-.14,(z+z1)/2,.6,.24,(z1-z),'#eceae5',0,a); }
  span('solid',55.6,-.2,-11.2,56.4,P0+.9,-9.6,'#e2e1da');
  // 유치원의 둥근 입구
  bake('solid',new THREE.CylinderGeometry(3.4,3.4,1.1,24,1,false,0,Math.PI),M(45,P0+.55,-35.8),C.white); bake('glass',new THREE.CylinderGeometry(3.3,3.3,1.5,24,1,true,0,Math.PI),M(45,P0+1.85,-35.8),'#6d9bb2');
  for (let k=0;k<=8;k++) { const a=k/8*Math.PI; rod('solid',[45+Math.sin(a)*3.36,P0+1,-35.8+Math.cos(a)*3.36],[45+Math.sin(a)*3.36,P0+2.7,-35.8+Math.cos(a)*3.36],.06,'#e9eeee',5); }
  bake('solid',new THREE.CylinderGeometry(3.5,3.5,1.5,24,1,false,0,Math.PI),M(45,P0+3.3,-35.8),C.white);
  // 화단 바위와 회양목
  for (let k=0;k<22;k++) { const z=-26.5-k*1.02, r=.5+rnd()*.35; bake('solid',new THREE.IcosahedronGeometry(1,1),M(55+rnd()*.7,P0+r*.5,z,rnd()*6,0,0,r,r*.85,r),rnd()>.5?'#5b7f43':'#6b8f4c'); if(k%4===0&&Math.abs(z+28.6)>2.6) bake('solid',new THREE.IcosahedronGeometry(1,0),M(56.5,P0-.1,z+.4,rnd()*6,0,0,.55,.4,.7),'#a5a39b'); }
  // 길가: 볼라드, 화분, 어린이 보호 표지
  for (const z of [-14,-16.6,-19.2,-21.8,-24.3,-33.6]) { const y=roadY(z); for(let k=0;k<4;k++) bake('solid',new THREE.CylinderGeometry(.13,.13,.24,8),M(57.6,y+.12+k*.24,z),k%2?'#f0a03c':'#2f6b52'); }
  for (const z of [-15.3,-23]) { const y=roadY(z); bake('solid',new THREE.CylinderGeometry(.55,.3,.6,4),M(57.3,y+.3,z,Math.PI/4),'#bdbab0'); bake('solid',new THREE.IcosahedronGeometry(.42,1),M(57.3,y+.75,z),'#5b7f43'); }
  for (const z of [-5,18,44,70]) { const y=roadY(z); rod('solid',[57,y,z],[57,y+3,z],.05,'#6a6f72',5); span('solid',56.9,y+1.9,z-.28,57.1,y+3.3,z+.28,'#f2b52c'); }
  for (let z=-4;z<84;z+=2.2) { const y=roadY(z); tube('solid',[[57.35,y,z],[57.35,y+.8,z],[57.35,y+.95,z+1],[57.35,y+.8,z+2],[57.35,y,z+2]],.03,'#b9bec0',8,4); }
  // 별관 옆 흰 계단실, 운동장 구석 창고
  span('solid',-65,.1,47,-58,9.6,49.6,C.white); for(let k=0;k<3;k++) span('glass',-64,1.6+k*2.8,49.55,-59,2.9+k*2.8,49.64,'#6d9bb2'); SOLID.push([-65,47,-58,49.6]);
  span('solid',-35.4,.1,47.6,-30.6,2,50.2,'#8c9499'); box('solid',-33,2.35,48.9,5.6,.12,3.2,'#2f5d4c',0,.1); SOLID.push([-35.4,47.6,-30.6,50.2]);
}
function gateBoards(G) {
  const add=(b,x,y,z,ry)=>{b.position.set(x,y,z);b.rotation.y=ry;G.add(b);}, T=(t,bg,fg,size=92)=>(g,w,h)=>{g.fillStyle=bg;g.fillRect(0,0,w,h);g.fillStyle=fg;g.font=`900 ${size}px "Noto Sans KR",sans-serif`;g.textAlign='center';g.textBaseline='middle';g.fillText(t,w/2,h/2+5);};
  for (const [x,ry] of [[56.06,Math.PI/2],[55.94,-Math.PI/2]]) { add(board(13,1.15,1536,136,T('꿈과 사랑으로 미래를 열어가는 시흥도원교육','#f7f3dc','#2f7a5e',78)),x,PLAZA+4.9,-18.2,ry); }
  for (const z of GATE_Z) add(board(1.3,.5,256,98,T('시흥도원초등학교','#3a4a52','#ffffff',30)),56.93,PLAZA+1.9,z,Math.PI/2);
  add(board(.5,.5,64,64,(g)=>{g.fillStyle='#fff';g.beginPath();g.arc(32,32,31,0,7);g.fill();g.fillStyle='#24489a';g.beginPath();g.arc(32,32,27,0,7);g.fill();g.fillStyle='#fff';g.font='900 30px sans-serif';g.textAlign='center';g.fillText('34',32,43);}),56.93,PLAZA+1.25,GATE_Z[0],Math.PI/2);
  for (const [z,word] of [[-5,'천천히'],[18,'절대감속'],[44,'절대감속'],[70,'학교앞']]) add(board(.5,1.3,64,166,(g,w,h)=>{g.fillStyle='#f2b52c';g.fillRect(0,0,w,h);g.fillStyle='#2a1d18';g.font='900 34px "Noto Sans KR",sans-serif';g.textAlign='center';[...word].forEach((c,i)=>g.fillText(c,w/2,(word.length>3?36:44)+i*(word.length>3?38:46)));}),57.12,roadY(z)+2.6,z,Math.PI/2);
  const band=new THREE.Mesh(new THREE.CylinderGeometry(3.54,3.54,1,28,1,true,0,Math.PI),new THREE.MeshBasicMaterial({toneMapped:false,map:tex(canvas(1024,96,(g,w,h)=>{g.fillStyle='#eaf3d8';g.fillRect(0,0,w,h);g.font='900 50px "Noto Sans KR",sans-serif';g.textBaseline='middle';g.textAlign='center';const t='시흥도원초등학교 병설유치원';g.fillStyle='#d8582f';g.fillText(t,w/2,h/2+4);}))})); band.position.set(45,PLAZA+3.3,-35.8); G.add(band);
}
/* ── 뒷산 ── */
function mountain() {
  const g=new THREE.PlaneGeometry(1000,300,150,46); g.rotateX(-Math.PI/2); const p=g.attributes.position, peaks=[[-60,-30,82,88],[40,-60,62,110],[-190,-40,58,100],[180,-50,46,120],[-330,-60,64,120],[330,-70,50,130],[-20,60,18,150]];
  for (let i=0;i<p.count;i++) { const x=p.getX(i), z=p.getZ(i); let y=0; for (const [a,b,h,r] of peaks) y+=h*Math.exp(-((x-a)**2+((z-b)*1.5)**2)/(r*r)); y+=(rnd()-.5)*4.5*Math.min(1,y/14); p.setY(i,z>140?-3:y-3); }
  const n=g.toNonIndexed(); n.computeVertexNormals(); const c=new Float32Array(n.attributes.position.count*3); n.setAttribute('color',new THREE.BufferAttribute(c,3)); const m=new THREE.Mesh(n,new THREE.MeshLambertMaterial({vertexColors:true})); m.position.set(0,0,-300); m.userData.r=Array.from({length:c.length/9},()=>rnd()); return m;
}

function netPlane(a,b,c,d,mat='net') { const g=new THREE.BufferGeometry(), v=[a,b,c,d], w=Math.hypot(b[0]-a[0],b[1]-a[1],b[2]-a[2]), h=Math.hypot(d[0]-a[0],d[1]-a[1],d[2]-a[2]);
  g.setAttribute('position',new THREE.Float32BufferAttribute(v.flat(),3)); g.setAttribute('uv',new THREE.Float32BufferAttribute([0,0,w,0,w,h,0,h],2)); g.setIndex([0,1,2,0,2,3]); g.computeVertexNormals(); bake(mat,g,M(),mat==='net'?'#ffffff':C.fence); }
function fence(pts,h) { for (let i=0;i<pts.length-1;i++) { const [a,b]=pts[i],[c,d]=pts[i+1],L=Math.hypot(c-a,d-b),n=Math.max(1,Math.round(L/4)); for (let k=0;k<n;k++) { const x0=a+(c-a)*k/n,z0=b+(d-b)*k/n,x1=a+(c-a)*(k+1)/n,z1=b+(d-b)*(k+1)/n,y0=baseH(x0,z0),y1=baseH(x1,z1);
  rod('solid',[x0,y0-.2,z0],[x0,y0+h,z0],.05,C.fence,5); rod('solid',[x0,y0+h,z0],[x1,y1+h,z1],.035,C.fence,4); netPlane([x0,y0,z0],[x1,y1,z1],[x1,y1+h,z1],[x0,y0+h,z0],'mesh'); } } }

/* ── 나무 ── */
const TREES=[]; // [x,z,크기,종류]
const tree=(x,z,s=1,k='g')=>{TREES.push([x,z,s,k]); if(inside(x,z,SITE)) POSTS.push([x,z,.28*s]);};
const treeRow=(x0,z0,x1,z1,n,s,k='g')=>{for(let i=0;i<n;i++){const t=n>1?i/(n-1):0; tree(x0+(x1-x0)*t+(rnd()-.5)*.9,z0+(z1-z0)*t+(rnd()-.5)*.9,s*(.85+rnd()*.35),k);}};
function plantTrees() {
  treeRow(52.5,3,52.5,80,14,1.25); treeRow(-31,56,50,86,15,1.15); treeRow(-20,56,36,77,8,.8);
  treeRow(-32,8,-32,42,6,1.2); tree(-32.5,17,1.25,'m'); tree(-32,27,1.2,'m');
  treeRow(-31,-15,-11,-15,4,.85,'w'); treeRow(-33,-20,-33,-4,3,.6,'m'); // 이팝나무, 단풍
  treeRow(9,-31,9,-52,4,1.15,'p'); treeRow(17,-33,17,-50,3,1.3); tree(25,-34,1.2); tree(24,-43,1.1,'p'); tree(14,-26,1.05,'p');
  treeRow(27,-17,46,-17,4,1.2); treeRow(28,-24,44,-24,3,1.15); tree(41,-15,.9,'w');
  treeRow(-25,-77,52,-77,14,1.2); treeRow(-62,-50,-62,-6,8,1.3); treeRow(-46,-60,-35,-72,4,1.2); treeRow(53.5,-28,53.5,-42,4,1);
  // 학교 밖
  treeRow(-90,-20,-80,-60,6,1.3); for(let k=0;k<26;k++){const a=rnd()*6.28,r=150+rnd()*110; tree(Math.cos(a)*r,Math.sin(a)*r,1.4+rnd());}
}
function drawTrees(group) {
  const leaf=new THREE.IcosahedronGeometry(1,1), L=[],T=[], // 카메라 코앞의 나뭇잎은 그리지 않아 캐릭터를 가리지 않는다
    leafMat=snowy(new THREE.MeshLambertMaterial(),false,'if(length(vViewPosition)<6.2) discard;\n#include <map_fragment>');
  for (const [x,z,s,k] of TREES) { const y=groundH(x,z), h=(k==='p'?3.4:2.6)*s; T.push([x,y+h/2,z,s,h]);
    if (k==='p') for (let i=0;i<4;i++) L.push([x+(rnd()-.5)*.8*s,y+h*.7+i*1.15*s,z+(rnd()-.5)*.8*s,(2.1-i*.42)*s,.75*s,k]);
    else for (let i=0;i<5;i++) { const a=i*1.257+rnd(), r=i===4?0:1.05*s; L.push([x+Math.cos(a)*r,y+h+(i===4?1.5:.35+rnd()*.7)*s,z+Math.sin(a)*r,(1.25+rnd()*.35)*s,(1.1+rnd()*.25)*s,k]); } }
  const lm=new THREE.InstancedMesh(leaf,leafMat,L.length), tm=new THREE.InstancedMesh(new THREE.CylinderGeometry(.13,.2,1,6),new THREE.MeshLambertMaterial({color:C.wood}),T.length), c=new THREE.Color();
  const br=[]; for(const [x,z,s,k] of TREES) if(k!=='p') for(let i=0;i<7;i++) br.push([x,z,s,i*.9+rnd(),.45+rnd()*.5]);
  const bm=new THREE.InstancedMesh(new THREE.CylinderGeometry(.03,.09,1,5),new THREE.MeshLambertMaterial({color:'#6f5a48'}),br.length); br.forEach(([x,z,s,a,t],i)=>{const h=2.4*s,L=(1.7+t)*s; bm.setMatrixAt(i,M(x+Math.sin(a)*Math.sin(t)*L/2,groundH(x,z)+h+Math.cos(t)*L/2-.3*s,z+Math.cos(a)*Math.sin(t)*L/2,a,t,0,s,L,s));}); bm.castShadow=true; bm.visible=false; group.add(bm);
  const rot=L.map(()=>rnd()*6), pickC=L.map(()=>rnd()), zero=new THREE.Matrix4().makeScale(0,0,0);
  // 철마다 잎 색을 바꾸고, 겨울에는 늘푸른나무만 잎을 남긴다
  group.userData.season=n=>{ const pal=[
      {g:['#f6c6d6','#f9d7e2','#f2b3c8','#fbe6ec'],m:['#c4563f','#b5483a','#cf6b4a'],w:['#8fbf6a','#a3cc7c','#7fb35e'],p:['#4a8055','#558c5c','#3f7349']},
      {g:['#5d9c45','#6cab4d','#4f8d40','#79b455'],m:['#a8412f','#bb5334','#8f3a30'],w:['#eef3df','#dfeccb','#f7f8ee'],p:['#3d7048','#48794a','#35643f']},
      {g:['#e0a13a','#d9822f','#c9622d','#e8bd4c'],m:['#b5302a','#c9402f','#9c2a28'],w:['#d9b04a','#c99a3c','#e2c263'],p:['#3d6a45','#486f45','#35603c']},
      {g:['#8a7a66'],m:['#8a7a66'],w:['#8a7a66'],p:['#3f6a4c','#4a7350','#36604a']}][n];
    L.forEach(([x,y,z,r,ry,k],i)=>{ const bare=n===3&&k!=='p'; lm.setMatrixAt(i,bare?zero:M(x,y,z,rot[i],0,0,r,ry,r)); const p=pal[k]; lm.setColorAt(i,c.set(p[Math.floor(pickC[i]*p.length)])); }); lm.instanceMatrix.needsUpdate=true; if(lm.instanceColor) lm.instanceColor.needsUpdate=true; bm.visible=n===3; };
  group.userData.season(1);
  T.forEach(([x,y,z,s,h],i)=>tm.setMatrixAt(i,M(x,y,z,0,0,0,s,h+.4,s)));
  lm.castShadow=lm.receiveShadow=tm.castShadow=true; group.add(lm,tm);
}
function bushes() { for (const [x0,z0,x1,z1,n] of [[-25,-13.3,-8,-13.3,14],[25,-13.3,46,-13.3,17],[-29.6,-8,-29.6,2,8],[-34.4,-22,-34.4,0,12],[6.2,-27,6.2,-56,12]]) for (let k=0;k<n;k++) { const t=k/(n-1),x=x0+(x1-x0)*t,z=z0+(z1-z0)*t,r=.55+rnd()*.3; if(x<-34&&Math.abs(z+17.7)<2.4) continue; /* 서편 출구 앞은 비워 둔다 */ bake('solid',new THREE.IcosahedronGeometry(1,1),M(x,groundH(x,z)+r*.55,z,rnd()*6,0,0,r,r*.85,r),rnd()>.5?'#4f8a42':'#5f9a4a'); } }

/* ── 동네 ── */
function car(x,z,ry,col) { const y=baseH(x,z), m=M(x,y,z,ry); const p=(gx,gy,gz,sx,sy,sz,c)=>bake('solid',new THREE.BoxGeometry(sx,sy,sz),m.clone().multiply(M(gx,gy,gz)),c);
  p(0,.6,0,1.8,.6,4.3,col); p(0,1.12,-.15,1.55,.5,2.3,C.dark); p(0,1.38,-.15,1.5,.06,2.1,col); for (const [a,b] of [[-.8,1.35],[.8,1.35],[-.8,-1.35],[.8,-1.35]]) p(a,.32,b,.26,.62,.62,'#1f2326'); if(inside(x,z,SITE)) POSTS.push([x,z,1.5]); }
function town() {
  const cs=['#f2f3f2','#e9ebec','#3b4046','#9aa3a9','#c23b33','#2f5f93'];
  for (const [x,z,r] of [[-24,-55,0],[-21,-55,0],[-18,-55,0],[-23,-43,0],[-20,-43,0],[-17.5,-43,0],[-27,-62,.7],[-23.5,-66,.7],[-34,19,1.57],[-36.5,38,0]]) car(x,z,r,cs[Math.floor(rnd()*cs.length)]);
  for (const z of [-68,-52,20,38,60,77]) car(64.6,z+rnd()*2,0,cs[Math.floor(rnd()*cs.length)]);
  // 길 건너 빌라
  const wc=['#c9866a','#ddd6c9','#b7694f','#e8e3d8','#a9a39a'];
  for (let r=0;r<3;r++) for (let k=0;k<11;k++) { if(r===0&&[2,3,4,5,7].includes(k)) continue; const x=74+r*19,z=-72+k*17.5+(rnd()-.5)*3,h=9+Math.floor(rnd()*3)*2.8,w=11+rnd()*2,d=11.5+rnd()*2; box('brick',x,h/2-1.5,z,w,h+3,d,wc[Math.floor(rnd()*5)]); box('solid',x,h+.25,z,w+.3,.5,d+.3,'#e2dfd6'); box('solid',x,h+.52,z,w-.4,.06,d-.4,rnd()>.35?'#4f8f72':'#9a9f9c'); box('solid',x+1.5,h+1.4,z+2,3.4,2.2,3.6,'#d8d4ca');
    if (r===0) for (let f=0;f<Math.floor(h/2.8);f++) for (const q of [-3.4,0,3.4]) { box('glass',x-w/2-.02,1.6+f*2.8,z+q,.08,1.3,2.1,GLASS[1]); box('solid',x-w/2-.05,.88+f*2.8,z+q,.14,.1,2.4,'#f0eee8'); } }
  // 밭과 비닐하우스
  for (let k=0;k<5;k++) { bake('canopy2',new THREE.CylinderGeometry(3,3,26,14,1,true,0,Math.PI),M(-66-k*8,0,92+k*4,.36,0,Math.PI/2),'#dfe9ea'); }
  // 먼 산과 아파트
  for (const [x,z,r,h] of [[-190,430,120,34],[-20,480,150,42],[170,450,110,30],[-440,160,130,40],[-420,-190,140,44],[460,-140,150,36]]) bake('far',new THREE.SphereGeometry(1,20,10,0,6.3,0,1.57),M(x,-2,z,0,0,0,r,h,r*.8),'#6f9c78');
  for (let k=0;k<16;k++) box('far',205+(k%4)*22,24+rnd()*10,120+Math.floor(k/4)*30,14,52+rnd()*20,9,rnd()>.5?'#e9e4da':'#dfe5e8');
}

/* ── 바닥 그림 ── */
const GX0=-105,GZ0=-110,GS=210;
function groundMesh() {
  const N=2048,k=N/GS, X=x=>(x-GX0)*k, Z=z=>(z-GZ0)*k;
  const c=canvas(N,N,g=>{
    const poly=(p,col)=>{g.fillStyle=col;g.beginPath();p.forEach(([x,z],i)=>i?g.lineTo(X(x),Z(z)):g.moveTo(X(x),Z(z)));g.closePath();g.fill();}, rect=(a,b,c,d,col)=>{g.fillStyle=col;g.fillRect(X(a),Z(b),(c-a)*k,(d-b)*k);};
    const way=(p,w,col)=>{g.strokeStyle=col;g.lineWidth=w*k;g.lineJoin='round';g.beginPath();p.forEach(([x,z],i)=>i?g.lineTo(X(x),Z(z)):g.moveTo(X(x),Z(z)));g.stroke();};
    g.fillStyle='#8fb06a';g.fillRect(0,0,N,N);
    // 밭이랑
    for (const [x,z,w,h,col] of [[-104,62,34,46,'#a98d62'],[-66,72,30,36,'#93a55e'],[-104,-20,26,36,'#b39468'],[-104,20,26,36,'#8fa65a'],[-30,86,46,20,'#a98d62']]) { rect(x,z,x+w,z+h,col); g.fillStyle='rgba(70,50,25,.16)'; for(let i=0;i<w;i+=1.4) g.fillRect(X(x+i),Z(z),.5*k,h*k); }
    rect(64,-110,105,100,'#b8b4aa'); // 길 건너
    rect(63,-110,68,105,'#b3a294'); rect(62,-32,110,-25,'#9c5b56'); for(let i=0;i<5;i++) rect(64.2,-31.4+i*1.35,66.6,-30.7+i*1.35,i%2?'#eceae3':'#e3b33a'); rect(-34,-108,56,-94,'#c0a47a'); // 건너편 골목, 뒤편 흙 주차장
    poly(SITE,'#86a862');            // 학교 안 풀밭
    poly([[-58,-56],[-32,-80],[56,-80],[56,-6],[-28.5,-6],[-28.5,20],[-58,20]],'#b7a992');
    rect(-28,-55,-12,-38,'#8b8c8a'); poly([[-56,-52],[-12,-52],[-10,-72],[-32,-76]],'#8b8c8a'); rect(-13,-76,50,-71,'#a99e88');
    g.fillStyle='rgba(255,255,255,.75)'; for(let i=0;i<5;i++){g.fillRect(X(-25.4+i*2.8),Z(-45.6),.12*k,5*k);g.fillRect(X(-25.4+i*2.8),Z(-57.6),.12*k,5*k);}
    // 앞마당 보도블록 + 노란 유도선
    rect(-30,-24,56,-11,'#bfae93'); rect(4.8,-30,33,-24,'#bfae93'); for(let i=0;i<2600;i++){g.fillStyle=['rgba(176,120,92,.35)','rgba(214,190,140,.4)','rgba(140,130,115,.3)'][i%3]; g.fillRect(X(-30+Math.floor(rnd()*215)*.4),Z(-24+Math.floor(rnd()*32)*.4),.38*k,.38*k);}
    rect(-30,-20.4,56,-20,'#e2b83d');
    rect(6,-57,27,-32,'#7fa05a'); way([[12,-30],[16,-42],[22,-54]],2,'#cbbd9f');
    rect(-28,-14,-8,-11.6,'#6d8f4c'); rect(25,-19,47,-11.8,'#6d8f4c'); rect(28,-28.5,45,-23,'#7fa05a');
    // 체육관동 둘레
    poly([[-69,50],[-69,3],[-28.5,3],[-28.5,47],[-39,53]],'#a7a59d'); rect(-33.8,3,-28.5,45,'#7a9a55');
    // 운동장
    poly([[-28.5,-9],[49.5,-9],[49.5,78],[-28,49]],'#ddbf9b'); g.save(); g.beginPath(); [[-28.5,-9],[49.5,-9],[49.5,78],[-28,49]].forEach(([x,z],i)=>i?g.lineTo(X(x),Z(z)):g.moveTo(X(x),Z(z))); g.clip();
    for(let i=0;i<150;i++){const x=-28+rnd()*78,z=-9+rnd()*86,r=1.5+rnd()*6,q=g.createRadialGradient(X(x),Z(z),0,X(x),Z(z),r*k),d=rnd()>.5;q.addColorStop(0,d?'rgba(196,160,122,.09)':'rgba(240,218,186,.12)');q.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=q;g.fillRect(X(x-r),Z(z-r),2*r*k,2*r*k);} g.restore();
    rect(46.5,-72,55.5,-46,'#e6cd98');
    // 길
    way([[59.5,-110],[59.5,105]],7,'#9d9c98'); way([[56.6,-110],[56.6,105]],1.6,'#b98a72'); way([[-80,-110],[-74,48],[-42,60],[62,98],[110,116]],6,'#a3a19c'); way([[-110,-96],[60,-89],[110,-92]],6,'#a3a19c');
    way([[-39,58],[-37,46],[-36,4]],4,'#b3b0a6'); g.setLineDash([2*k,2*k]); way([[59.5,-110],[59.5,105]],.15,'#f3efe2'); g.setLineDash([]);
  });
  const xs=[],zs=[]; for(let v=GX0;v<=GX0+GS;v+=1.5) xs.push(v); for(let v=GZ0;v<=GZ0+GS;v+=1.5) zs.push(v); if(!zs.includes(-11.5)) zs.push(-11.5,-11.49); zs.sort((a,b)=>a-b); xs.push(-28.51,-28.49,47.01,56.28,56.32); xs.sort((a,b)=>a-b);
  const p=[],u=[],ix=[],W=xs.length; for(const z of zs) for(const x of xs){p.push(x,baseH(x,z),z);u.push((x-GX0)/GS,1-(z-GZ0)/GS);} for(let j=0;j<zs.length-1;j++)for(let i=0;i<W-1;i++){const a=j*W+i;ix.push(a,a+W,a+1,a+1,a+W,a+W+1);}
  const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(p,3)); g.setAttribute('uv',new THREE.Float32BufferAttribute(u,2)); g.setIndex(ix); g.computeVertexNormals();
  const m=new THREE.MeshLambertMaterial({map:tex(c)}), dt=new THREE.CanvasTexture(noise); dt.wrapS=dt.wrapT=THREE.RepeatWrapping; dt.anisotropy=4;
  dt.generateMipmaps=true; snowy(m,true); { const f=m.onBeforeCompile; m.onBeforeCompile=q=>{ f(q); q.uniforms.dt={value:dt}; q.fragmentShader='uniform sampler2D dt;\n'+q.fragmentShader.replace('#include <map_fragment>','#include <map_fragment>\n diffuseColor.rgb *= .62+.76*texture2D(dt,vMapUv*46.).r;'); }; m.customProgramCacheKey=()=>'ground'; }
  const mesh=new THREE.Mesh(g,m); mesh.receiveShadow=true; return mesh;
}

/* ── 글자판과 깃발 ── */
function board(w,h,pw,ph,fn) { return new THREE.Mesh(new THREE.PlaneGeometry(w,h), new THREE.MeshBasicMaterial({map:tex(canvas(pw,ph,fn)),transparent:true,toneMapped:false,side:THREE.DoubleSide})); }
function taegukgi(g,W,H) { g.fillStyle='#fff'; g.fillRect(0,0,W,H); g.save(); g.translate(W/2,H/2); const a=Math.atan2(H,W), R=H/4; g.rotate(a);
  g.fillStyle='#cd2e3a'; g.beginPath(); g.arc(0,0,R,Math.PI,0); g.fill(); g.fillStyle='#0047a0'; g.beginPath(); g.arc(0,0,R,0,Math.PI); g.fill(); g.fillStyle='#cd2e3a'; g.beginPath(); g.arc(-R/2,0,R/2,0,7); g.fill(); g.fillStyle='#0047a0'; g.beginPath(); g.arc(R/2,0,R/2,0,7); g.fill(); g.restore();
  const tri=(sx,sy,bars)=>{ g.save(); g.translate(W/2,H/2); g.rotate(Math.atan2(sy*H,sx*W)); g.translate(R*2*.875,0); g.fillStyle='#111'; const t=R/6,L=R; bars.forEach((b,i)=>{const x=(i-1)*t*1.5-t/2; if(b) g.fillRect(x,-L/2,t,L); else {g.fillRect(x,-L/2,t,L/2-t/4);g.fillRect(x,t/4,t,L/2-t/4);}}); g.restore(); };
  tri(-1,-1,[1,1,1]); tri(1,1,[0,0,0]); tri(1,-1,[0,1,0]); tri(-1,1,[1,0,1]); }

function flush(group, layer, mats) {
  for (const id of Object.keys(buckets)) { const [n,l]=id.split('@'); if(l!==layer) continue; const b=buckets[id]; delete buckets[id];
    const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(b.p,3)); g.setAttribute('normal',new THREE.Float32BufferAttribute(b.n,3)); g.setAttribute('color',new THREE.Float32BufferAttribute(b.c,3)); g.setAttribute('uv',new THREE.Float32BufferAttribute(b.u,2)); g.setIndex(b.i);
    const m=new THREE.Mesh(g,mats[n]); m.castShadow=!['line','net','mesh','far','glass','pane','tube','wire','sign'].includes(n); m.receiveShadow=!['net','mesh','far','pane','tube'].includes(n); group.add(m); }
}

function buildSchool(scene) {
  const G=new THREE.Group(); scene.add(G);
  G.add(groundMesh()); const farM=new THREE.MeshLambertMaterial({color:'#8fb06a'}), hole=new THREE.Shape().absarc(0,0,700,0,Math.PI*2); hole.holes.push(new THREE.Path([[GX0+1,-GZ0-1],[GX0+GS-1,-GZ0-1],[GX0+GS-1,-GZ0-GS+1],[GX0+1,-GZ0-GS+1]].map(p=>new THREE.Vector2(...p)))); const far=new THREE.Mesh(new THREE.ShapeGeometry(hole,40),farM); far.rotation.x=-Math.PI/2; far.position.y=-.12; G.add(far);
  LAYER='main'; buildMain(); LAYER='gym'; buildGym(); buildBridge(); LAYER=''; buildField(); town(); plantTrees(); drawTrees(G); bushes();
  fence([[-28.5,3],[-28.5,47]],3.4);  fence([[56,88],[56,-10.6]],3); fence([[56,-48],[56,-80],[-32,-80],[-58,-54],[-58,0],[-69,3],[-69,50]],1.9);
  fence([[53.9,-26],[53.9,-48]],1.7); buildGate(); buildStreet(G);
  for (let z=3;z<47;z+=2) POSTS.push([-28.5,z,.95]);
  // 가로등
  for (const [x,z] of [[4,-19],[22.5,-14],[-9.5,-13]]) { rod('solid',[x,PLAZA,z],[x,PLAZA+5,z],.07,C.steel,6); rod('solid',[x-1.1,PLAZA+5,z],[x+1.1,PLAZA+5,z],.05,C.steel,5); for(const s of [-1,1]) box('lamp',x+s,PLAZA+4.93,z,.7,.09,.25,'#fff4d0'); POSTS.push([x,z,.12]); }

  const meshTex=tex(canvas(64,64,(g,w)=>{g.strokeStyle='#fff';g.lineWidth=5;g.beginPath();for(const o of[-w,0,w]){g.moveTo(o,0);g.lineTo(o+w,w);g.moveTo(o+w,0);g.lineTo(o,w);}g.stroke();}),2.2);
  const mats={ plain:new THREE.MeshLambertMaterial({vertexColors:true}),
    solid:snowy(new THREE.MeshLambertMaterial({vertexColors:true})), ceil:new THREE.MeshLambertMaterial({vertexColors:true,shadowSide:THREE.FrontSide}), brick:new THREE.MeshLambertMaterial({vertexColors:true,map:brickTex}),
    glass:new THREE.MeshPhongMaterial({vertexColors:true,specular:'#9fc4d6',shininess:70,emissive:'#ffcf7a',emissiveIntensity:0}),
    panel:new THREE.MeshPhongMaterial({vertexColors:true,specular:'#aac8ff',shininess:60}), line:new THREE.MeshLambertMaterial({color:'#fff',transparent:true,opacity:.72}),
    canopy:new THREE.MeshLambertMaterial({vertexColors:true,side:THREE.DoubleSide,emissive:'#0d5a4a',emissiveIntensity:.35}), canopy2:new THREE.MeshLambertMaterial({vertexColors:true,side:THREE.DoubleSide,transparent:true,opacity:.8}),
    net:new THREE.MeshBasicMaterial({map:meshTex,transparent:true,opacity:.5,side:THREE.DoubleSide,depthWrite:false}), mesh:new THREE.MeshBasicMaterial({map:meshTex,color:C.fence,transparent:true,opacity:.36,side:THREE.DoubleSide,depthWrite:false}),
    mural:new THREE.MeshLambertMaterial({map:tex(canvas(512,300,(g,w,h)=>{ g.fillStyle='#f1f0ec';g.fillRect(0,0,w,h); g.strokeStyle='#c9c8c3';g.lineWidth=2; for(let r=0;r<7;r++){const y=96+r*30;g.beginPath();g.moveTo(0,y);g.lineTo(w,y);g.stroke();for(let c=0;c<9;c++){const x=c*64+(r%2)*32;g.beginPath();g.moveTo(x,y);g.lineTo(x,y+30);g.stroke();}}
      for(let k=0;k<8;k++){const x=k*64+32;g.fillStyle='#e2e1dc';g.beginPath();g.arc(x,8,27,0,Math.PI);g.fill();g.fillStyle='#d3d2cc';g.beginPath();g.arc(x,6,19,0,Math.PI);g.fill();g.fillStyle='#fff';g.beginPath();g.arc(k*64,24,7,0,7);g.fill();g.stroke();}
      g.strokeStyle='#d0cfc9';g.lineWidth=5;for(let k=0;k<8;k++){const x=k*64+8;g.beginPath();g.moveTo(x,86);g.lineTo(x,46);g.lineTo(x+46,46);g.lineTo(x+46,74);g.lineTo(x+16,74);g.lineTo(x+16,60);g.lineTo(x+32,60);g.stroke();}}),1)}),
    sign:new THREE.MeshLambertMaterial({map:tex(SIGN.cv),alphaTest:.35}), wire:new THREE.MeshBasicMaterial({color:'#2a2c2e'}),
    far:new THREE.MeshLambertMaterial({vertexColors:true}), pane:new THREE.MeshBasicMaterial({color:'#bfe0ec',transparent:true,opacity:.16,depthWrite:false}), tube:new THREE.MeshBasicMaterial({color:'#fffdf2',toneMapped:false}),
    wood:new THREE.MeshLambertMaterial({vertexColors:true,map:tex(canvas(256,256,(g,w,h)=>{for(let r=0;r<8;r++)for(let c=0;c<2;c++){const v=222+rnd()*30;g.fillStyle=`rgb(${v},${v-4},${v-9})`;g.fillRect(c*128+(r%2)*64-64,r*32,128,31);g.fillRect(c*128+(r%2)*64+64,r*32,127,31);}g.fillStyle='rgba(80,50,20,.25)';for(let r=0;r<8;r++)g.fillRect(0,r*32+31,w,1);}),.5)}),
    tile:new THREE.MeshLambertMaterial({vertexColors:true,map:tex(canvas(256,256,(g,w,h)=>{g.fillStyle='#f4f1ea';g.fillRect(0,0,w,h);for(let i=0;i<900;i++){g.fillStyle=['rgba(120,130,125,.35)','rgba(190,160,120,.4)','rgba(255,255,255,.7)'][i%3];g.fillRect(rnd()*w,rnd()*h,2+rnd()*3,2+rnd()*3);}g.strokeStyle='rgba(110,105,95,.35)';g.lineWidth=2;g.strokeRect(0,0,w,h);}),.8)}), lamp:new THREE.MeshLambertMaterial({color:'#fff4d0',emissive:'#ffdf9a',emissiveIntensity:0}),
  };
  const main=new THREE.Group(), gym=new THREE.Group(), porch=new THREE.Group(); G.add(main,gym,porch); flush(porch,'porch',mats); flush(G,'',mats); flush(main,'main',mats); flush(gym,'gym',mats);

  // 본관 겉껍질은 실내에서 볼 때 그림자만 남기고 숨길 수 있게 재료를 따로 둔다
  const shell={}; main.traverse(o=>{ if(o.isMesh) { const m=o.material; if(!shell[m.uuid]) { const c=shell[m.uuid]=m.clone(); c.onBeforeCompile=m.onBeforeCompile; c.customProgramCacheKey=m.customProgramCacheKey; } o.material=shell[m.uuid]; } });

  // 글자
  const sign=board(12,1.35,1024,116,(g,w,h)=>{g.font='900 96px "Noto Sans KR",sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillStyle='#2d5fa8';g.fillText('즐 거 운   학 교',w/2,h/2+4);}); sign.position.set(-13.5,PLAZA+3.55,-20.62); porch.add(sign);
  const round=board(1.9,1.9,256,256,(g,w)=>{g.fillStyle='#e9a7c4';g.beginPath();g.arc(w/2,w/2,w/2-2,0,7);g.fill();g.fillStyle='#fdf3b8';g.beginPath();g.arc(w/2,w/2,w/2-20,0,7);g.fill();g.fillStyle='#7a4fb0';g.font='900 50px "Noto Sans KR",sans-serif';g.textAlign='center';g.fillText('시흥도원',w/2,w/2+4);g.fillStyle='#e8a52c';g.fillRect(88,160,38,28);g.fillRect(130,160,38,28);}); round.position.set(2.7,PLAZA+4.6,-15.3); G.add(round);
gateBoards(G);
  // 깃발
  const flags=[]; [[-3.9,(g,w,h)=>{g.fillStyle='#f7f7f2';g.fillRect(0,0,w,h);g.fillStyle='#35a58c';g.beginPath();g.arc(w/2,h/2,h*.3,0,7);g.fill();}],[-2.5,taegukgi],[-1.1,(g,w,h)=>{g.fillStyle='#fff';g.fillRect(0,0,w,h);g.fillStyle='#e08aa8';for(let k=0;k<5;k++){g.beginPath();g.arc(w/2+Math.cos(k*1.257-1.57)*h*.17,h/2+Math.sin(k*1.257-1.57)*h*.17,h*.15,0,7);g.fill();}g.fillStyle='#f2c94c';g.beginPath();g.arc(w/2,h/2,h*.09,0,7);g.fill();}]].forEach(([x,fn],i)=>{
    const g=new THREE.PlaneGeometry(1.8,1.2,10,1); g.translate(.9,0,0); const m=new THREE.Mesh(g,new THREE.MeshLambertMaterial({map:tex(canvas(384,256,fn)),side:THREE.DoubleSide})); m.position.set(x+.06,PLAZA+7.7+(i===1?.25:0),-14.3); G.add(m); flags.push(m); });

  // 운동회 날 장식: 만국기 느낌의 색 깃발, 빨강·하양 아치, 큰 공
  const fest=new THREE.Group(); fest.visible=false; scene.add(fest);
  { const cols=['#e4483a','#f6c33b','#3f8fd0','#4fae62','#ffffff','#f08bb0'], tri=[],cc=[],c=new THREE.Color(), pts=[];
    const rope=(a,b,sag)=>{const n=30;for(let i=0;i<=n;i++){const t=i/n,f=q=>[a[0]+(b[0]-a[0])*q,a[1]+(b[1]-a[1])*q-Math.sin(Math.PI*q)*sag,a[2]+(b[2]-a[2])*q]; const p=f(t); if(i<n)pts.push(...p,...f((i+1)/n)); if(i&&i<n){const d=new THREE.Vector3(b[0]-a[0],0,b[2]-a[2]).normalize().multiplyScalar(.5);c.set(cols[i%6]);tri.push(p[0]-d.x,p[1],p[2]-d.z,p[0]+d.x,p[1],p[2]+d.z,p[0]-d.x,p[1]-.75,p[2]-d.z, p[0]+d.x,p[1],p[2]+d.z,p[0]+d.x,p[1]-.75,p[2]+d.z,p[0]-d.x,p[1]-.75,p[2]-d.z);for(let q=0;q<6;q++)cc.push(c.r,c.g,c.b);}}};
    for (const [x,z] of [[-26,46],[0,58],[24,66],[48,74],[49,30],[-27,6]]) rope([0,18,-24],[x,5.5,z],3);
    const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(tri,3)); g.setAttribute('color',new THREE.Float32BufferAttribute(cc,3)); g.computeVertexNormals(); fest.add(new THREE.Mesh(g,new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.DoubleSide})));
    const lg=new THREE.BufferGeometry(); lg.setAttribute('position',new THREE.Float32BufferAttribute(pts,3)); fest.add(new THREE.LineSegments(lg,new THREE.LineBasicMaterial({color:'#777'})));
    const path=[[6,.7],[6,4.6],[7.6,6],[15.4,6],[17,4.6],[17,.7]]; for(let i=0;i<5;i++) for(let k=0;k<4;k++){const a=path[i],b=path[i+1],t=(k+.5)/4,m=new THREE.Mesh(new THREE.SphereGeometry(.82,14,10),new THREE.MeshLambertMaterial({color:(i*4+k)%2?'#ffffff':'#e23b3b'})); m.position.set(a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,1.5); m.castShadow=true; fest.add(m);}
    const ball=new THREE.MeshLambertMaterial({map:tex(canvas(256,64,(g,w,h)=>cols.forEach((q,i)=>{g.fillStyle=q;g.fillRect(i*w/6,0,w/6+1,h);})))}); for(const [x,z,r] of [[-14,8,1.3],[-10.5,10,1],[30,9,1.4],[34,12,1.1]]){const m=new THREE.Mesh(new THREE.SphereGeometry(r,20,14),ball);m.position.set(x,r,z);m.rotation.z=x;m.castShadow=true;fest.add(m);} }
  // 구름
  const cg=new THREE.SphereGeometry(1,10,8), clouds=new THREE.InstancedMesh(cg,new THREE.MeshBasicMaterial({color:'#fff',fog:false,toneMapped:false}),70); let q=0; for(let k=0;k<14;k++){const a=k/14*6.28+rnd()*.3,r=280+rnd()*130,x=Math.cos(a)*r,z=Math.sin(a)*r,y=95+rnd()*60;for(let i=0;i<5;i++){const s=9+rnd()*11;clouds.setMatrixAt(q++,M(x+(i-2)*11,y+rnd()*4,z+rnd()*9,0,0,0,s,s*.55,s));}} clouds.frustumCulled=false; scene.add(clouds);
  const hill=mountain(); scene.add(hill);
  // 계절 바꾸기: 0 봄, 1 여름, 2 가을, 3 겨울
  const setSeason=(n,snow)=>{ G.userData.season(n); SEASON.snow.value=snow?1:0; SEASON.mix.value=n===1?0:1; SEASON.grass.value.set(['#b7d36c','#8fb06a','#c2ad62','#b3a47c'][n]); farM.color.set(snow?'#e3eaf0':['#a9c96a','#8fb06a','#b9a964','#b0a47f'][n]);
    const pal=[['#86b061','#93ba6b','#c9c79a','#7aa558'],['#52894b','#5b9450','#4a8047','#639a56'],['#a9713c','#b98544','#94884a','#a25f38'],['#7d705c','#8b7d68','#5b6b55','#94866f']][n], c=new THREE.Color(), col=hill.geometry.attributes.color; hill.userData.r.forEach((r,i)=>{ c.set(pal[Math.floor(r*4)]); if(snow) c.lerp(new THREE.Color('#e8eef4'),.45+r*.4); for(let k=0;k<3;k++) col.setXYZ(i*3+k,c.r,c.g,c.b); }); col.needsUpdate=true; };
  setSeason(1,false);
  const imats={...mats, solid:mats.plain};
  return { mats, imats, setSeason, ground:G, main, gym, porch, shell:Object.values(shell), flags, fest, clouds };
}
