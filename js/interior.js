/* 시흥도원초등학교 3D — 실내 (2026학년도 교실 배치도(안) 기준)
   좌표는 school.js와 같다. 층 번호 f는 0=1층 … 4=5층. */
'use strict';
const floorY = f => PLAZA + f*FH;
const CEIL = 3.15;                       // 바닥에서 천장까지

/* ── 방 자료: [이름, 꾸밈, x0, z0, x1, z1, 문이 있는 쪽] ──
   꾸밈이 'lock'이면 들어갈 수 없는 방. 이름을 ''로 두면 이름표 없이 잠긴 문만 보인다. */
const A=[-54,-34.8,-49,-26.6,'E'], T1=[-49,-50,-40,-39,'S'], T2=[-40,-50,-33.5,-39,'S'];
const F=(a,b)=>[a,-34.8,b,-24.3,'N'], F1=F(-35.5,-26.8), F2=F(-26.8,-18.1), F3=F(-18.1,-9.4);
const L1=[-45.5,-24.3,-35.5,-15.5,'W'], L2=[-45.5,-15.5,-35.5,-6.8,'W'], L3=[-45.5,-6.8,-35.5,2,'W'];
const D1=[-13,-58.5,-9,-49,'E'], D2=[-13,-49,-9,-39,'E'];
const R1=[-5.8,-58.5,4.8,-47.1,'W'], R2=[-5.8,-47.1,4.8,-35.7,'W'], R3=[-5.8,-35.7,4.8,-24.3,'W'];
const B=(a,b)=>[a,-71,b,-62.5,'S'], XX=B(33,36.6);
const C0=[36.6,-71,45,-58.5,'W',[10.4]], C1=[36.6,-58.5,45,-48.7,'W'], C2=[36.6,-48.7,45,-38.9,'W'], C3=[36.6,-38.9,45,-29,'W'];
const ROOMS = [
 [ // 1층
  ['','lock',...A],['화장실','lock',...T1],['','lock',...T2],['회의실','meet',...F(-35.5,-25)],['교장실','lock',...F(-25,-17.5)],
  ['도서실','library',-49,-24.3,-41,2,'E'],['봉사실','office',...D1],['','lock',...D2],['꿈돌이 1','kinder',...R1],['꿈돌이 2','kinder',...R2],['행정실','lock',...R3],
  ['','lock',...B(-8,13)],['','lock',...B(13,22.5)],['','lock',...B(22.5,33)],['','lock',...XX],['','lock',36.6,-71,45,-64,'W',[-9]],['유치원','kinder',36.6,-58.5,45,-29,'W'],
 ],
 [ // 2층
  ['학부모상주실','office',...A],['화장실','lock',...T1],['면담실','meet',...T2],['교무실','office',...F(-35.5,-18.1)],['방송실','cast',...F3],
  ['학생자치실','meet',...L1],['가상스포츠교실','vr',-45.5,-15.5,-35.5,2,'W'],['','lock',...D1],['교과전담실','office',...D2],
  ['연수회의실','meet',...B(-8,5.3)],['자료실','lock',...B(5.3,11.3)],['미술실','art',...B(11.3,23)],['화장실','lock',...B(23,33)],['','lock',...XX],
  ['예절실','floor',...R1],['보건교육실','class',...R2],['보건실','health',...R3],['6학년 연구실','office',...C0],['6-1','class',...C1],['6-2','class',...C2],['6학년 모둠학습실','group',...C3],
 ],
 [ // 3층
  ['3학년 연구실','office',...A],['화장실','lock',...T1],['교사휴게실','lock',...T2],['시청각실','hall',...F(-35.5,-21.6)],['컴퓨터실','computer',...F(-21.6,-9.4)],
  ['3-1','class',...L1],['3-2','class',...L2],['3학년 모둠학습실','group',...L3],['기초학력교실 2','group',...D1],['기초학력교실 1','group',...D2],
  ['국악실','music',...B(-8,4.5)],['악기실','lock',...B(4.5,11.3)],['놀이실','floor',...B(11.3,23)],['화장실','lock',...B(23,33)],['','lock',...XX],
  ['1학년 연구실','office',...R1],['1-1','class',...R2],['1-2','class',...R3],['2학년 연구실','office',...C0],['2-1','class',...C1],['2-2','class',...C2],['2학년 모둠학습실','group',...C3],
 ],
 [ // 4층
  ['4학년 연구실','office',...A],['화장실','lock',...T1],['늘봄준비실','office',...T2],['한사랑반','group',...F1],['늘봄활동실 1','floor',...F2],['늘봄활동실 2','floor',...F3],
  ['4-1','class',...L1],['4-2','class',...L2],['4학년 모둠학습실','group',...L3],['과학자료실 1','lock',...D1],['과학자료실 2','lock',...D2],
  ['초록별과학실','science',...B(-8,6.2)],['과학준비실','lock',...B(6.2,11.3)],['푸르미과학실','science',...B(11.3,23.7)],['화장실','lock',...B(23.7,33)],['','lock',...XX],
  ['Wee클래스','meet',...R1],['자료실','lock',...R2],['활동실','floor',...R3],['5학년 연구실','office',...C0],['5-1','class',...C1],['5학년 모둠학습실','group',...C2],['5-2','class',...C3],
 ],
 [ // 5층
  ['교사휴게실','lock',...A],['화장실','lock',...T1],['다목적실','floor',...T2],['비품실 1','lock',...F1],['비품실 2','lock',...F2],['비품실 3','lock',...F3],
  ['다목적실','floor',...L1],['다목적실','group',...L2],['다목적실','floor',...L3],['서고','lock',...D1],['다목적실','floor',...D2],
  ['도서관','library',...B(-8,12.1)],['모둠학습실','group',...B(12.1,23.7)],['화장실','lock',...B(23.7,33)],['','lock',...XX],
  ['다목적회의실','meet',...R1],['다목적실','group',...R2],['다목적실','floor',...R3],['강당 보조실','lock',...C0],['한빛관(강당)','hall',36.6,-58.5,45,-29,'W'],
 ],
].map((list,f)=>list.map(([name,kind,x0,z0,x1,z1,side,doors])=>({name,kind,x0,z0,x1,z1,side,doors,f})));
ROOMS[1].push({name:'식당',kind:'cafe',x0:GYM[0],z0:GYM[1],x1:GYM[2],z1:GYM[3],side:'N',doors:[17],f:1,annex:1});
ROOMS[2].push({name:'체육관',kind:'gym',x0:GYM[0],z0:GYM[1],x1:GYM[2],z1:GYM[3],side:'N',doors:[17],f:2,annex:1});

// 계단 세 곳. open: 복도로 열린 쪽
const STAIRS=[{name:'서쪽 계단',x0:-54,x1:-49,z0:-50,z1:-39,open:1},{name:'가운데 계단',x0:-33.5,x1:-27,z0:-50,z1:-39,open:1},{name:'동쪽 계단',x0:27,x1:33,z0:-58.5,z1:-49,open:-1}];
const S_IN=2, S_RUN=5;
const EV={x0:-39,z0:-27.5,x1:-35.5,z1:-24.3};
// 자동문: 벽 방향 ax의 c 자리에서 a~b를 지나간다. n은 바깥쪽 방향, pass는 안팎을 잇는 통로 [x0,z0,x1,z1]
// out/inn: 문 바로 바깥·안쪽 자리 [x, z, 보는 방향]
const GATES=[
  {name:'중앙 현관',ax:'x',c:-20.95,a:-15.3,b:-11.7,n:1,pass:[-15.3,-25.4,-11.7,-19.6],out:[-13.5,-18.2,0],inn:[-13.5,-26.2,0]},
  {name:'서편 출구',ax:'z',c:-35.5,a:-19,b:-16.4,n:1,pass:[-36.6,-19,-34.4,-16.4],out:[-34,-17.7,1.57],inn:[-36.9,-17.7,1.57]},
  {name:'뒤편 출구',ax:'z',c:-27,a:-40.8,b:-39.3,n:1,pass:[-28.1,-40.8,-25.9,-39.3],out:[-25.4,-40.05,1.57],inn:[-28.6,-40.05,1.57]},
  {name:'동편 출구',ax:'z',c:27,a:-58.2,b:-56.7,n:-1,pass:[25.9,-58.2,28.1,-56.7],out:[25.4,-57.45,-1.57],inn:[28.6,-57.45,-1.57]},
  {name:'유치원 출구',ax:'z',c:45,a:-61.8,b:-59.2,n:1,pass:[43.9,-61.8,46.1,-59.2],out:[46.5,-60.5,1.57],inn:[43.5,-60.5,1.57]},
];
const inPass=(x,z,m=.32)=>GATES.some(({ax,pass:p})=>ax==='x'?x>p[0]+m&&x<p[2]-m&&z>p[1]&&z<p[3]:x>p[0]&&x<p[2]&&z>p[1]+m&&z<p[3]-m);
const SLAB=[[-54,-39,-27,-26.6],[-49,-50,-33.5,-39],[-49,-26.6,-35.5,2],[-35.5,-26.6,-27,-24.3],[-27,-39,4.8,-24.3],[-13,-58.5,4.8,-39],[-8,-71,45,-58.5],[33,-58.5,45,-29],[-54,-41,-49,-39],[-33.5,-41,-27,-39],[27,-58.5,33,-56.5]];
const BRIDGE=[-49,2,-45.5,LINK[1]], ANNEX=[BRIDGE,LINK,GYM];
// 바깥벽: 밖에서 볼 때 왼쪽 끝 x,z, 길이, 바깥 방향, 창 칸 수, 창이 있는 길이
const OUTER=[[-35.5,2,26.3,1,0,6],[-35.5,-24.3,40.3,0,1,6,25.8],[4.8,-24.3,34.2,1,0,8],[4.8,-58.5,22.2,0,1,5],[33,-49,20,-1,0,5],[33,-29,12,0,1,0],[45,-29,42,1,0,10],[45,-71,53,0,-1,12],[-8,-71,12.5,-1,0,3],[-8,-58.5,5,0,-1,0],[-13,-58.5,19.5,-1,0,4],[-13,-39,14,0,-1,3],[-27,-50,27,0,-1,6],[-54,-50,23.4,-1,0,5],[-54,-26.6,5,0,1,1],[-49,-26.6,28.6,-1,0,6],[-49,2,13.5,0,1,0],[-27,-39,11,1,0,0],[27,-58.5,9.5,-1,0,0],[27,-49,6,0,1,0]];

const IN = { walls:[[],[],[],[],[]], stuff:[[],[],[],[],[]], stair:[], groups:[], ceil:[], annex:[], st:[] };
const hitRect=(x,z,r,L)=>{ for(const b of L) if(x>b[0]-r&&x<b[2]+r&&z>b[1]-r&&z<b[3]+r) return true; return false; };
const inRect=(x,z,b)=>x>=b[0]&&x<=b[2]&&z>=b[1]&&z<=b[3];
const stairAt=(x,z)=>STAIRS.find(s=>x>=s.x0&&x<=s.x1&&z>=s.z0&&z<=s.z1);
const inFoot=(x,z)=>SLAB.some(b=>inRect(x,z,b))||!!stairAt(x,z); // 본관 안쪽인지
const stairU=(s,z)=>s.open>0?s.z1-z:z-s.z0;
// 지금 높이 y에서 밟게 되는 바닥. 밟을 곳이 없으면 Infinity
function inH(x,z,y) {
  const c=[], s=stairAt(x,z), u=s?stairU(s,z):0;
  if(!s||u<=S_IN) for(let k=0;k<FLOORS;k++) c.push(floorY(k));
  else { const t=Math.min(1,(u-S_IN)/S_RUN), up=(x>(s.x0+s.x1)/2)===(s.open>0); for(let k=0;k<FLOORS-1;k++) c.push(floorY(k)+(t>=1?FH/2:up?t*FH/2:FH-t*FH/2)); }
  let best=Infinity; for(const h of c) if(h<=y+.55&&h>=y-1.9&&(best===Infinity||h>best)) best=h; return best;
}
const floorOf=y=>Math.max(0,Math.min(FLOORS-1,Math.floor((y-PLAZA)/FH+.47)));
function inBlocked(x,z,y,r=.28) {
  const f=floorOf(y); if(!SLAB.some(b=>inRect(x,z,b))&&!stairAt(x,z)&&!((f===1||f===2)&&ANNEX.some(b=>inRect(x,z,b)))) return true;
  return hitRect(x,z,r,IN.walls[f])||hitRect(x,z,r,IN.stuff[f])||hitRect(x,z,r,IN.stair);
}
const roomAt=(f,x,z)=>ROOMS[f].find(r=>x>r.x0&&x<r.x1&&z>r.z0&&z<r.z1);

/* ── 벽 ── */
const P={wall:'#f3eee2',base:'#8fb7a4',door:'#c98d4f',lock:'#8c9599',frame:'#e9ecec',floor:'#e6dfcf'};
// 축 방향 벽 조각. ax 'x'면 z=c에서 x를 따라 a~b
function slab(ax,c,a,b,y0,y1,t,col,mat='solid') { if(b-a<.01) return; ax==='x'?span(mat,a,y0,c-t/2,b,y1,c+t/2,col):span(mat,c-t/2,y0,a,c+t/2,y1,b,col); }
const wallRect=(ax,c,a,b,t=.16)=>ax==='x'?[a,c-t/2,b,c+t/2]:[c-t/2,a,c+t/2,b];
function cut(ivs,holes) { let out=ivs; for(const [a,b] of holes) out=out.flatMap(([p,q])=>b<=p||a>=q?[[p,q]]:[[p,Math.max(p,a)],[Math.min(q,b),q]].filter(([m,n])=>n-m>.02)); return out; }
const merge=iv=>{ const s=[...iv].sort((a,b)=>a[0]-b[0]),o=[]; for(const [a,b] of s) if(o.length&&a<=o.at(-1)[1]+.01) o.at(-1)[1]=Math.max(o.at(-1)[1],b); else o.push([a,b]); return o; };

// 방 안 좌표: s는 문 있는 벽을 따라, d는 벽에서 안쪽으로
function frameOf(r) { const h=r.side==='S'||r.side==='N', W=h?r.x1-r.x0:r.z1-r.z0, D=h?r.z1-r.z0:r.x1-r.x0;
  const at=(s,d)=>r.side==='S'?[r.x0+s,r.z1-d]:r.side==='N'?[r.x0+s,r.z0+d]:r.side==='E'?[r.x1-d,r.z0+s]:[r.x0+d,r.z0+s];
  return {W,D,at,h,box:(s,d,y,w,dp,ht,col,mat='solid')=>{const [x,z]=at(s,d); box(mat,x,floorY(r.f)+y+ht/2,z,h?w:dp,ht,h?dp:w,col);}, hit:(s,d,w,dp)=>{const [x,z]=at(s,d),a=(h?w:dp)/2,b=(h?dp:w)/2; IN.stuff[r.f].push([x-a,z-b,x+a,z+b]);}}; }
const doorsOf=r=>{ if(r.doors) return r.doors.map(Math.abs); const W=(r.side==='S'||r.side==='N')?r.x1-r.x0:r.z1-r.z0; return r.kind!=='lock'&&W>8.5?[1.5,W-1.5]:[W/2]; };

function furnish(r) {
  const q=frameOf(r),{W,D}=q, k=r.kind, wood='#d9b07a', leg='#9aa5aa';
  const desk=(s,d,c='#e2bd86')=>{ q.box(s,d,.66,.46,.68,.04,c); q.box(s,d,0,.3,.04,.66,leg); q.box(s+.5,d,.4,.36,.38,.04,'#4f9a86'); q.box(s+.67,d,.44,.04,.36,.4,'#4f9a86'); q.box(s+.5,d,0,.05,.05,.4,leg); q.hit(s+.2,d,.7,.6); };
  const table=(s,d,w,dp,c,n=2,h=.7)=>{ q.box(s,d,h,w,dp,.06,c); for(const a of[-1,1]) q.box(s+a*(w/2-.15),d,0,.06,dp*.7,h,leg); q.hit(s,d,w,dp); for(let i=0;i<n;i++) for(const a of[-1,1]){const p=s-w/2+(i+.5)*w/n; q.box(p,d+a*(dp/2+.32),.4,.36,.36,.05,'#e8893f'); q.box(p,d+a*(dp/2+.32),0,.06,.06,.4,leg);} };
  const board=()=>{ q.box(.12,D/2,.85,.06,Math.min(4.2,D*.5),1.2,'#2d6650'); q.box(.1,D/2,.8,.05,Math.min(4.4,D*.5+.2),1.3,'#c9a36a'); q.box(.16,D/2,2.15,.08,1.5,.02,C.white); q.box(.14,D/2+Math.min(3,D*.36),1.2,.08,1.6,.95,'#20262b'); };
  const shelf=(s,d,w,dp,h)=>{ q.box(s,d,0,w,dp,h,'#b98a56'); const along=w>dp, n=Math.floor((along?w:dp)/.28); for(let l=0;l<Math.floor(h/.42);l++) for(let i=0;i<n;i++) for(const a of[-1,1]) if(rnd()>.12){const p=-(along?w:dp)/2+(i+.5)*.28, hh=.24+rnd()*.1, c=['#c8473c','#3f7fb8','#e8b33c','#4f9a5e','#8a5fa8','#e9e3d4'][Math.floor(rnd()*6)]; along?q.box(s+p,d+a*(dp/2),.08+l*.42,.22,.06,hh,c):q.box(s+a*(w/2),d+p,.08+l*.42,.06,.22,hh,c);} q.hit(s,d,w,dp); };
  const mats=(cols)=>{ const n=Math.floor((W-1.6)/1.5),m=Math.floor((D-2.4)/1.5); for(let i=0;i<n;i++)for(let j=0;j<m;j++) q.box(W/2+(i-(n-1)/2)*1.5,D/2+.4+(j-(m-1)/2)*1.5,.01,1.48,1.48,.03,cols[(i+j)%cols.length]); };
  if(k==='class') { board(); q.box(1.7,D-1.6,0,.6,1.3,.75,wood); q.hit(1.7,D-1.6,.6,1.3); const n=Math.min(4,Math.floor((W-4.2)/1.35)), m=Math.min(5,Math.floor((D-2.4)/1.45)); for(let i=0;i<n;i++)for(let j=0;j<m;j++) desk(2.9+i*1.4,D/2+.3+(j-(m-1)/2)*1.45);
    for(let j=0;j<Math.floor((D-2.6)/.5);j++) q.box(W-.28,2+j*.5,0,.38,.47,.95,['#f0c05a','#8fc7b4','#f3e6cf'][j%3]); q.hit(W-.28,2+(D-2.6)/2,.4,D-2.8); q.box(W-.1,D/2,1.15,.05,D*.6,1.2,'#7fae8c'); for(let j=0;j<8;j++) q.box(W-.14,D/2+(j-3.5)*D*.07,1.3+(j%2)*.45,.02,.36,.4,['#fff','#f7d774','#f2a7a0','#a9d5ee'][j%4]); }
  else if(k==='group') { board(); const n=Math.max(1,Math.floor((W-3)/3)); for(let i=0;i<n;i++) for(const d of D>7?[D*.36,D*.74]:[D*.62]) table(3+i*3,d,1.6,1.1,['#f3d28a','#a9d8c8','#f0b7a8'][i%3]); }
  else if(k==='science') { board(); const n=Math.floor((W-3)/2.9); for(let i=0;i<n;i++) for(const d of [D*.36,D*.74]) { table(3+i*2.9,d,1.7,1.2,'#3b4348',2,.8); q.box(3+i*2.9,d,.86,.3,.3,.03,'#dfe6e8'); q.box(3.1+i*2.9,d+.2,.86,.09,.09,.24,['#6fc0e8','#f08a7a','#b7dd7a'][i%3]); } q.box(W-.3,D/2,0,.5,D*.6,2,'#cfd8da'); q.hit(W-.3,D/2,.5,D*.6); }
  else if(k==='computer') { board(); const n=Math.floor((W-3.2)/1.9); for(let i=0;i<n;i++) for(const d of [D*.34,D*.72]) { const s=3+i*1.9; q.box(s,d,.68,.7,2.9,.05,'#e6e2d8'); q.box(s,d,0,.6,2.7,.68,'#c9ccc8'); for(const a of[-1,0,1]) { q.box(s-.12,d+a*.95,.82,.05,.58,.38,'#1f262c'); q.box(s-.09,d+a*.95,.85,.01,.52,.32,'#5fa8d8'); q.box(s+.7,d+a*.95,.4,.36,.36,.06,'#4a6fa8'); } q.hit(s,d,.7,2.9); } }
  else if(k==='library') { const n=Math.floor((W-3)/2.6); for(let i=0;i<n;i++) if(i%4!==3) shelf(2.4+i*2.6,D-2.2,.45,3,1.5); else table(2.6+i*2.6,D-2.4,1.5,1.3,wood); q.box(W/2,D-.28,0,W*.94,.3,.9,'#b98a56'); q.box(W/2,1.9,0,2.6,.6,1,'#c98d4f'); q.hit(W/2,1.9,2.6,.6); }
  else if(k==='music') { board(); for(let i=0;i<Math.floor((W-3)/1.9);i++) for(let j=0;j<3;j++) { const [x,z]=q.at(3+i*1.9,D*.28+j*1.9),y=floorY(r.f)+.32; for(const a of[-1,1]) bake('solid',new THREE.CylinderGeometry(.27,.1,.32,12),M(x+(q.h?a*.17:0),y,z+(q.h?0:a*.17),0,q.h?0:a*Math.PI/2,q.h?-a*Math.PI/2:0),'#a8382c'); for(const a of[-1,1]) bake('solid',new THREE.CylinderGeometry(.29,.29,.03,14),M(x+(q.h?a*.34:0),y,z+(q.h?0:a*.34),0,q.h?0:Math.PI/2,q.h?Math.PI/2:0),'#f6ecd4'); q.box(3+i*1.9,D*.28+j*1.9+.62,0,.5,.5,.1,'#3f6fae'); } }
  else if(k==='art') { board(); const n=Math.floor((W-3)/2.8); for(let i=0;i<n;i++) for(const d of [D*.36,D*.74]) { table(3+i*2.8,d,1.6,1.2,'#e9e2d0'); q.box(2.7+i*2.8,d,.76,.42,.56,.01,['#f7d774','#a9d5ee','#f2a7a0','#c4e2a8'][i%4]); q.box(3.3+i*2.8,d+.2,.76,.16,.16,.16,'#e4574a'); } }
  else if(k==='kinder') { mats(['#f7dc8c','#bfe3d2','#f6c1b4','#c3dcf3']); const n=Math.max(1,Math.floor(W/6)); for(let i=0;i<n;i++) { table(W*(i+.5)/n,D*.6,1.5,1.1,'#ffffff',2,.5); q.box(W*(i+.5)/n+1.9,D-.5,0,1.5,.4,.8,'#8fc7b4'); q.hit(W*(i+.5)/n+1.9,D-.5,1.5,.4); } }
  else if(k==='floor') { mats(['#a9d8c8','#f3dc9a']); board(); q.box(W-.35,D/2,0,.45,2.4,1.1,'#d9a55f'); q.hit(W-.35,D/2,.45,2.4); }
  else if(k==='meet') { const w=Math.min(W-3.4,6); table(W/2,D*.56,Math.max(1.6,w),1.4,wood,Math.max(2,Math.round(w/1.1))); q.box(.12,D*.55,1,.05,2,1.1,'#20262b'); }
  else if(k==='office') { const n=Math.max(1,Math.floor((W-2)/2.3)); for(let i=0;i<n;i++) for(const d of D>6.5?[D*.42,D*.78]:[D*.62]) { const s=1.9+i*2.3; q.box(s,d,.7,1.5,.7,.05,'#ddd6c6'); q.box(s,d,0,1.4,.6,.7,'#b9b5aa'); q.box(s,d+.18,.86,.55,.05,.36,'#1f262c'); q.box(s,d-.65,.42,.45,.45,.08,'#3f5f7a'); q.box(s,d-.86,.5,.45,.06,.5,'#3f5f7a'); q.hit(s,d,1.5,.7); } }
  else if(k==='cast') { q.box(W*.3,D-1.2,0,3.4,.08,2.6,'#3f9a5a'); q.box(W*.3,D-2.6,0,2,.7,.8,'#e6e2d8'); q.hit(W*.3,D-2.6,2,.7); q.box(W*.76,D*.45,0,2.8,.9,.8,'#3b4348'); for(const a of[-.9,0,.9]) q.box(W*.76+a,D*.45+.2,.95,.75,.06,.5,'#4f9ad0'); q.hit(W*.76,D*.45,2.8,.9); q.box(W*.34,D*.4,0,.12,.12,1.3,'#22282c'); q.box(W*.34,D*.4,1.3,.3,.5,.3,'#22282c'); }
  else if(k==='vr') { q.box(.14,D/2,.5,.06,D*.72,2.2,'#4fae62'); q.box(.18,D/2,.5,.02,D*.7,1,'#7cc96a'); q.box(.18,D/2,1.5,.02,D*.7,1.15,'#8fd0f2'); q.box(.21,D/2,.7,.02,2.6,.9,'#fff'); q.box(.23,D/2,.75,.02,2.4,.78,'#6fb85e'); q.box(W/2,D/2,.01,W-1,D-2,.02,'#5a9d58'); q.box(5.2,D/2,.03,.1,1.4,.02,'#fff'); const [x,z]=q.at(5.2,D/2); bake('solid',new THREE.SphereGeometry(.13,12,8),M(x,floorY(r.f)+.17,z),'#fff'); }
  else if(k==='health') { for(let i=0;i<2;i++) { q.box(W-1.4-i*2.4,D-1.6,.25,1.1,2.2,.3,'#fdfdfb'); q.box(W-1.4-i*2.4,D-.7,.55,.8,.4,.12,'#a9d5ee'); q.box(W-1.4-i*2.4,D-2.1,.55,1.12,1.2,.05,'#8fc7b4'); q.hit(W-1.4-i*2.4,D-1.6,1.1,2.2); q.box(W-2.6-i*2.4,D-1.6,.3,.03,2.4,1.7,'#dcefe8'); } q.box(2.6,D*.55,0,1.6,.8,.75,'#e6e2d8'); q.hit(2.6,D*.55,1.6,.8); q.box(.3,D*.55,0,.4,2.4,1.9,'#fff'); q.box(.52,D*.55,1.1,.02,.6,.18,'#e23b3b'); q.box(.52,D*.55,.89,.02,.18,.6,'#e23b3b'); }
  else if(k==='hall') { q.box(1.7,D/2,0,3,D-.4,.5,'#a86f45'); q.hit(1.7,D/2,3,D-.4); q.box(.2,D/2,.5,.1,D-.6,2.5,'#9c2f3a'); q.box(.28,D/2,1.1,.05,Math.min(4,D*.5),1.5,'#f4f4ef'); for(let s=4.8;s<W-2.4;s+=1.25) for(let j=0;j<Math.floor((D-2.6)/.75);j++) if(Math.abs(j-(Math.floor((D-2.6)/.75)-1)/2)>.6) { const d=1.9+j*.75; q.box(s,d,.4,.44,.48,.08,'#2f6d96'); q.box(s+.22,d,.45,.06,.48,.5,'#2f6d96'); q.box(s,d,0,.08,.3,.4,leg); q.hit(s,d,.44,.48); } }
  else if(k==='cafe') { for(let i=0;i<5;i++) for(let j=0;j<6;j++) { const s=3.4+i*4.4,d=9+j*3.8; table(s,d,3.2,.9,'#f3ead6',4); } q.box(W/2,5.4,0,15,.9,1,'#cfd8da'); q.box(W/2,5.4,1,15,.7,.06,'#f0a03c'); q.hit(W/2,5.4,15,.9); }
  else if(k==='gym') { const L=(s,d,w,dp,c='#fff')=>q.box(s,d,.012,w,dp,.006,c,'solid'), m=W/2, a=2.5,b=D-2.5; L(m,a,W-4,.08);L(m,b,W-4,.08);L(2,D/2,.08,b-a);L(W-2,D/2,.08,b-a);L(m,D/2,W-4,.08); for(let i=0;i<28;i++){const t=i/28*6.283;L(m+Math.cos(t)*2,D/2+Math.sin(t)*2,.3,.3,'#fff');}
    for(const e of[0,1]) { const d=e?D-1.2:1.2, g=e?-1:1; q.box(m,d+g*2.4,.012,4.6,4.6,.005,'#c8623e'); q.box(m,d-g*.6,2.6,.2,1.3,.2,'#5a6468'); q.box(m,d,2.5,1.9,.08,1.15,'#fff'); q.box(m,d+g*.05,2.62,.62,.03,.45,'#e4574a'); const [x,z]=q.at(m,d+g*.42); bake('solid',new THREE.TorusGeometry(.24,.025,6,18),M(x,floorY(2)+2.72,z,0,Math.PI/2),'#f07a2e'); }
    q.box(1,D/2,0,.8,6,1,'#3f6fae'); q.hit(1,D/2,.8,6); for(let i=0;i<4;i++){const [x,z]=q.at(W-1.2,8+i*.6);bake('solid',new THREE.SphereGeometry(.14,12,8),M(x,floorY(2)+.14,z),'#e07a30');} }
}

function buildFloor(f, mats, scene) {
  const y=floorY(f), key='f'+f, W=IN.walls[f], main=ROOMS[f].filter(r=>!r.annex), ann=ROOMS[f].filter(r=>r.annex);
  LAYER=key;
  for(const [a,b,c,d] of SLAB) span('tile',a,y-.12,b,c,y+(f?0:.03),d,P.floor); // 1층은 바깥 땅과 겹치지 않게 3cm 높인다
  for(const r of main) if(r.kind!=='lock') span('wood',r.x0,y,r.z0,r.x1,y+(f?.008:.036),r.z1,r.kind==='hall'||r.kind==='meet'?'#cfa77d':'#e3bf8d');
  const lines={}; // 'x|z값' → {iv, holes, look}
  const line=(ax,c)=>lines[ax+c.toFixed(2)]??={ax,c,iv:[],doors:[],see:[],ext:[]};
  // 바깥벽
  OUTER.forEach(([x,z,len,nx,nz,n,wl],i)=>{ if(i>=17) return; const t=[nz,-nx], ax=nz?'x':'z', c=nz?z:x, s=nz?x:z, e=s+(nz?t[0]:t[1])*len, a=Math.min(s,e), b=Math.max(s,e), l=line(ax,c); l.ext.push([a,b]);
    const I=-(nz||nx)*.16, dg=f===0?GATES.find(g=>g.ax===ax&&(i===1?g.ax==='x':g.c===c)&&g.a>a&&g.b<b):null, dr=dg?[[dg.a,dg.b]]:[]; const g=n?(wl??len)/n:0; let holes=[]; for(let k=0;k<n;k++){const p=s+(nz?t[0]:t[1])*(k+.5)*g; holes.push([p-g*.36,p+g*.36]);} if(i===1&&f) holes.push([-9,-6.2]); if(f===0) holes=holes.filter(([p,q])=>!(dg&&q>dg.a&&p<dg.b)&&!(i===1&&q>-21.3)); if(i===5) holes.push([33.4,36.3]);
    const link=i===16&&(f===1||f===2)?[-48.4,-46.1]:null;
    for(const [p,q] of cut([[a,b]],[...holes,...dr,...(link?[link]:[])])) slab(ax,c+I,p,q,y,y+CEIL,.2,P.wall);
    for(const [p,q] of holes) { const low=.95; slab(ax,c+I,p,q,y,y+low,.2,P.wall); slab(ax,c+I,p,q,y+2.65,y+CEIL,.2,P.wall); slab(ax,c+I,p,q,y+low,y+2.65,.03,'#cfe6ee','pane'); const m=Math.max(2,Math.round((q-p)/1.1)); for(let j=0;j<=m;j++){const v=p+(q-p)*j/m; slab(ax,c+I,v-.035,v+.035,y+low,y+2.65,.1,P.frame);} slab(ax,c+I,p,q,y+low-.03,y+low+.04,.3,P.frame); slab(ax,c+I,p,q,y+2,y+2.06,.1,P.frame); }
    for(const [p,q] of dr) slab(ax,c+I,p,q,y+DOOR_H,y+CEIL,.2,P.wall);
    if(link) slab(ax,c+I,...link,y+2.2,y+CEIL,.2,P.wall); for(const [p,q] of cut([[a,b]],[...dr,...(link?[link]:[])])) W.push(wallRect(ax,c,p,q,.2)); });
  // 방 벽
  for(const r of main) { for(const [ax,c,a,b] of [['x',r.z0,r.x0,r.x1],['x',r.z1,r.x0,r.x1],['z',r.x0,r.z0,r.z1],['z',r.x1,r.z0,r.z1]]) line(ax,c).iv.push([a,b]);
    const c={S:r.z1,N:r.z0,E:r.x1,W:r.x0}[r.side], ax=r.side==='S'||r.side==='N'?'x':'z', s0=ax==='x'?r.x0:r.z0, L=line(ax,c); r.at=[]; if(r.doors?.[0]===-9) continue;
    for(const d of doorsOf(r)) { const p=s0+d; L.doors.push({a:p-.55,b:p+.55,r}); r.at.push(p); } if(r.kind!=='lock') L.see.push([s0+.4,s0+(ax==='x'?r.x1-r.x0:r.z1-r.z0)-.4]); }
  for(const l of Object.values(lines)) { const iv=cut(merge(l.iv),[...l.ext,...STAIRS.flatMap(s=>l.ax==='z'&&(l.c===s.x0||l.c===s.x1)?[[s.z0,s.z1]]:[])]);
    const holes=l.doors.map(d=>[d.a,d.b]); const solid=cut(iv,holes); const inIv=(p)=>iv.some(([a,b])=>p>a&&p<b);
    const see=l.see.flatMap(s=>cut([s],l.doors.map(d=>[d.a-.25,d.b+.25]))).filter(([a,b])=>b-a>1&&inIv((a+b)/2));
    for(const [a,b] of cut(solid,see)) slab(l.ax,l.c,a,b,y,y+CEIL,.16,P.wall);
    for(const [a,b] of see) { slab(l.ax,l.c,a,b,y,y+1.05,.16,P.wall); slab(l.ax,l.c,a,b,y+2.25,y+CEIL,.16,P.wall); slab(l.ax,l.c,a,b,y+1.05,y+2.25,.02,'#d6eaf0','pane'); const m=Math.max(1,Math.round((b-a)/1.3)); for(let j=0;j<=m;j++){const v=a+(b-a)*j/m; slab(l.ax,l.c,v-.03,v+.03,y+1.05,y+2.25,.1,P.door);} for(const h of[1.02,2.22]) slab(l.ax,l.c,a,b,y+h,y+h+.06,.2,P.door); }
    for(const [a,b] of solid) { slab(l.ax,l.c,a,b,y,y+.12,.19,P.base); W.push(wallRect(l.ax,l.c,a,b)); }
    for(const {a,b,r} of l.doors) { slab(l.ax,l.c,a,b,y+2.1,y+CEIL,.16,P.wall); for(const v of[a,b]) slab(l.ax,l.c,v-.05,v+.05,y,y+2.12,.24,P.door); slab(l.ax,l.c,a,b,y+2.06,y+2.14,.24,P.door);
      const out=r.side==='S'||r.side==='E'?1:-1; if(r.kind==='lock') { slab(l.ax,l.c,a,b,y,y+2.08,.08,r.name==='화장실'?'#5f9fc0':P.lock); slab(l.ax,l.c+out*.06,b-.22,b-.14,y+.9,y+1.1,.05,'#3a4246'); W.push(wallRect(l.ax,l.c,a,b)); } else slab(l.ax,l.c+out*.12,b+.03,b+1.05,y+.02,y+2.05,.05,P.door); }
  }
  for(const r of main) if(r.kind!=='lock') furnish(r);
  // 복도 게시판
  for(const r of main) if(r.kind==='lock'&&r.at?.length) { const q=frameOf(r); if(q.W<6) continue; for(const s of [q.W*.22,q.W*.78]) { q.box(s,-.12,1,2.1,.05,1.2,'#7fae8c'); for(let k=0;k<4;k++) q.box(s-.72+k*.48,-.16,1.2+(k%2)*.3,.36,.02,.48,['#fff','#f7d774','#a9d5ee','#f2a7a0'][(k+f)%4]); } }
  // 승강기
  const e=EV; span('solid',e.x0,y,e.z0,e.x1,y+CEIL,e.z1,'#d8d6cd'); for(const a of[0,1]) span('solid',e.x0+.75+a*1.02,y,e.z0-.05,e.x0+1.75+a*1.02,y+2.1,e.z0,'#aab4b8'); span('solid',e.x0+3,y+1,e.z0-.05,e.x0+3.15,y+1.3,e.z0,'#f0a03c'); W.push([e.x0,e.z0,e.x1,e.z1]);
  // 출구 표시와 문
  if(f===0) for(const g of GATES) { const [x,z]=g.inn, w=(g.b-g.a)/2; g.ax==='x'?span('solid',x-w,y+.03,z-.7,x+w,y+.045,z+.7,'#6d7f86'):span('solid',x-.6,y+.03,z-w,x+.6,y+.045,z+w,'#6d7f86'); }
  // 이름표
  const names=[...new Set(ROOMS[f].map(r=>r.name).filter(Boolean)),'승강기',...(f===0?GATES.map(g=>g.name):[]),...STAIRS.map(s=>s.name)];
  const at=tex(canvas(1024,1024,g=>{g.textAlign='center';g.textBaseline='middle';names.forEach((n,i)=>{const x=i%3*341,yy=Math.floor(i/3)*85;const ex=/출구|현관/.test(n);g.fillStyle=ex?'#1f8a52':'#2b5f55';g.fillRect(x,yy,339,83);g.fillStyle='#fff';let s=52;do{g.font=`700 ${s}px "Noto Sans KR",sans-serif`;s-=2;}while(g.measureText(n).width>320);g.fillText(n,x+170,yy+44);});}));
  const vp=[],vu=[],vi=[],plate=(n,x,z,yy,dx,dz,w=1.5)=>{ const i=names.indexOf(n),h=w*.245,tx=dz,tz=-dx,b=vp.length/3,u0=(i%3*341+1)/1024,u1=(i%3*341+338)/1024,v1=1-(Math.floor(i/3)*85+1)/1024,v0=1-(Math.floor(i/3)*85+82)/1024; for(const [s,t,u,v] of [[-1,-1,u0,v0],[1,-1,u1,v0],[1,1,u1,v1],[-1,1,u0,v1]]){vp.push(x+tx*s*w/2,yy+t*h/2,z+tz*s*w/2);vu.push(u,v);} vi.push(b,b+1,b+2,b,b+2,b+3); };
  for(const r of main) if(r.name&&r.at) { const q=frameOf(r),d={S:[0,1],N:[0,-1],E:[1,0],W:[-1,0]}[r.side]; for(const p of doorsOf(r)) { const [x,z]=q.at(p,-.13); plate(r.name,x,z,y+2.42,...d); } }
  plate('승강기',e.x0+1.77,e.z0-.03,y+2.4,0,-1); for(const s of STAIRS) plate(s.name,(s.x0+s.x1)/2,s.open>0?s.z1+.12:s.z0-.12,y+2.85,0,s.open,1.6);
  if(f===0) { plate('중앙 현관',-13.5,-24.58,y+2.92,0,-1,1.6); plate('서편 출구',-35.78,-17.7,y+2.92,-1,0,1.6); plate('유치원 출구',44.72,-60.5,y+2.92,-1,0,1.6); plate('뒤편 출구',-27.22,-40.05,y+2.95,-1,0,1.4); plate('동편 출구',27.22,-57.45,y+2.95,1,0,1.4); }
  const pg=new THREE.BufferGeometry(); pg.setAttribute('position',new THREE.Float32BufferAttribute(vp,3)); pg.setAttribute('uv',new THREE.Float32BufferAttribute(vu,2)); pg.setIndex(vi);
  const G=new THREE.Group(); G.add(new THREE.Mesh(pg,new THREE.MeshBasicMaterial({map:at,toneMapped:false}))); flush(G,key,mats);
  // 천장
  LAYER='c'+f; for(const [a,b,c,d] of SLAB) span('ceil',a,y+CEIL,b,c,y+CEIL+.5,d,'#f7f5ee');
  const lamp=(x,z,w,d)=>box('tube',x,y+CEIL-.03,z,w,.05,d,'#ffffff'); for(let x=-52;x<-10;x+=4) lamp(x,-36.9,1.6,.25); for(let z=-60;z<-26;z+=4) lamp(-7.4,z,.25,1.6); for(let x=-3;x<35;x+=4) lamp(x,-60.5,1.6,.25); for(let z=-56;z<-30;z+=4) lamp(34.8,z,.25,1.6); for(let z=-22;z<1;z+=4) lamp(-47.2,z,.25,1.6);
  for(const r of main) if(r.kind!=='lock') for(let x=r.x0+2;x<r.x1-1;x+=3.4) for(let z=r.z0+2;z<r.z1-1;z+=3.4) lamp(x,z,1.3,.3);
  const K=new THREE.Group(); flush(K,'c'+f,mats);
  scene.add(G,K); IN.groups[f]=G; IN.ceil[f]=K;
  // 별관 2층 식당, 3층 체육관
  if(ann.length) { LAYER='a'+f; const r=ann[0], hi=f===2?5.5:CEIL, [gx0,gz0,gx1,gz1]=GYM, [lx0,lz0,lx1,lz1]=LINK, wa=(ax,c,a,b,h=hi)=>{slab(ax,c,a,b,y,y+h,.2,P.wall);W.push(wallRect(ax,c,a,b,.2));};
    for(const b of [BRIDGE,LINK]) span('tile',b[0],y-.12,b[1],b[2],y,b[3],P.floor); span(f===2?'wood':'tile',gx0,y-.12,gz0,gx1,y,gz1,f===2?'#dba66a':'#e9e2d2');
    for(const x of[-49,-45.5]) { const z1=LINK[1]; W.push(wallRect('z',x,2,z1,.2)); slab('z',x,2,z1,y,y+.12,.2,P.frame); slab('z',x,2,z1,y+.12,y+CEIL-.1,.03,'#cfe6ee','pane'); slab('z',x,2,z1,y+1,y+1.07,.14,C.teal); slab('z',x,2,z1,y+CEIL-.1,y+CEIL,.2,P.frame); for(let i=0;i<=4;i++){const v=2+(z1-2)*i/4;slab('z',x,v-.05,v+.05,y,y+CEIL,.16,P.frame);} } wa('x',lz0,lx0,-49,CEIL); wa('x',lz0,-45.5,lx1,CEIL); wa('z',lx0,lz0,lz1,CEIL); wa('z',lx1,lz0,lz1,CEIL); wa('x',lz1,gx1,lx1,CEIL);
    const dc=gx0+17; wa('x',gz0,gx0,dc-1.1); wa('x',gz0,dc+1.1,gx1); slab('x',gz0,dc-1.1,dc+1.1,y+2.3,y+hi,.2,P.wall);
    for(const [ax,c,a,b] of [['z',gx0,gz0,gz1],['z',gx1,gz0,gz1],['x',gz1,gx0,gx1]]) { const n=Math.round((b-a)/5),g=(b-a)/n; for(let i=0;i<n;i++){const p=a+i*g+.7,q=a+(i+1)*g-.7; slab(ax,c,p,q,y+1.3,y+2.9,.03,'#cfe6ee','pane'); for(let j=0;j<=3;j++){const v=p+(q-p)*j/3;slab(ax,c,v-.04,v+.04,y+1.3,y+2.9,.1,P.frame);} slab(ax,c,p,q,y,y+1.3,.2,P.wall); slab(ax,c,p,q,y+2.9,y+hi,.2,P.wall); slab(ax,c,a+i*g,p,y,y+hi,.2,P.wall); slab(ax,c,q,a+(i+1)*g,y,y+hi,.2,P.wall);} W.push(wallRect(ax,c,a,b,.2)); }
    span('solid',-48.4,y+.004,2.1,-46.1,y+.02,LINK[1]-.1,'#8fd0c0');
    furnish(r); r.at=[dc];
    const an=board(3.2,.7,512,112,(g,w,h)=>{g.fillStyle='#2b5f55';g.fillRect(0,0,w,h);g.fillStyle='#fff';g.font='700 70px "Noto Sans KR",sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText(r.name,w/2,h/2+4);}); an.rotation.y=Math.PI; an.position.set(dc,y+2.7,gz0-.13);
    const N=new THREE.Group(); N.add(an); flush(N,'a'+f,mats);
    LAYER='ac'+f; for(const b of [BRIDGE,LINK]) span('ceil',b[0],y+CEIL,b[1],b[2],y+CEIL+.5,b[3],'#f7f5ee'); span('ceil',gx0,y+hi,gz0,gx1,y+hi+.5,gz1,'#eef0ec'); for(let x=gx0+4;x<gx1;x+=5.5) for(let z=gz0+4;z<gz1;z+=5.5) box('tube',x,y+hi-.04,z,1.6,.06,.5,'#fff'); if(f===2) for(let z=gz0+3;z<gz1;z+=4) span('solid',gx0,y+hi-.45,z-.1,gx1,y+hi-.15,z+.1,'#b9c2c4');
    const Q=new THREE.Group(); flush(Q,'ac'+f,mats); scene.add(N,Q); IN.annex[f]=[N,Q]; }
  LAYER='';
}

function buildStairs(mats, scene) {
  for(let f=0;f<FLOORS;f++) { LAYER='s'+f; const y=floorY(f);
    for(const s of STAIRS) { const zz=u=>s.open>0?s.z1-u:s.z0+u, xm=(s.x0+s.x1)/2, L=s.z1-s.z0, up=s.open>0?[xm,s.x1]:[s.x0,xm], dn=s.open>0?[s.x0,xm]:[xm,s.x1], far=s.open>0?s.z0:s.z1;
      for(const [x,e] of [[s.x0,1],[s.x1,-1]]) { const g=f===0&&GATES.find(g=>g.ax==='z'&&g.c===x&&g.a>s.z0-.01&&g.b<s.z1+.01), xx=x+e*.1; if(g) { slab('z',xx,s.z0,g.a,y,y+FH,.18,P.wall); slab('z',xx,g.b,s.z1,y,y+FH,.18,P.wall); slab('z',xx,g.a,g.b,y+DOOR_H,y+FH,.18,P.wall); } else slab('z',xx,s.z0,s.z1,y,y+FH,.18,P.wall); }
      slab('x',far+s.open*.1,s.x0,s.x1,y,y+.9,.18,P.wall); slab('x',far+s.open*.1,s.x0,s.x1,y+2.6,y+FH,.18,P.wall); slab('x',far+s.open*.1,s.x0,s.x0+.8,y+.9,y+2.6,.18,P.wall); slab('x',far+s.open*.1,s.x1-.8,s.x1,y+.9,y+2.6,.18,P.wall); slab('x',far+s.open*.1,s.x0+.8,s.x1-.8,y+.9,y+2.6,.03,'#cfe6ee','pane');
      if(f<FLOORS-1) { const n=10, h=FH/2/n, w=S_RUN/n; for(let i=0;i<n;i++) { const a=zz(S_IN+i*w), b=zz(S_IN+(i+1)*w); span('solid',up[0],y+i*h-.12,a,up[1],y+(i+1)*h,b,'#d5cfc0'); span('solid',up[0],y+(i+1)*h,a,up[1],y+(i+1)*h+.008,zz(S_IN+i*w+.06),'#e8b33c'); span('solid',dn[0],y+FH-(i+1)*h-.12,a,dn[1],y+FH-i*h,b,'#d5cfc0'); span('solid',dn[0],y+FH-i*h,zz(S_IN+(i+1)*w-.06),dn[1],y+FH-i*h+.008,b,'#e8b33c'); }
        span('solid',s.x0,y+FH/2-.14,zz(S_IN+S_RUN),s.x1,y+FH/2,far,'#d5cfc0');
        for(const [A,B] of [[0,FH/2],[FH,FH/2]]) { rod('solid',[xm,y+A+.95,zz(S_IN)],[xm,y+B+.95,zz(S_IN+S_RUN)],.045,'#c98d4f',6); for(let i=0;i<=6;i++){const t=i/6; rod('solid',[xm,y+A+(B-A)*t,zz(S_IN+S_RUN*t)],[xm,y+A+(B-A)*t+.95,zz(S_IN+S_RUN*t)],.02,C.steel,4);} }
        if(f===0) { span('solid',dn[0],y,zz(S_IN+.05),dn[1],y+FH-.15,zz(S_IN+.15),'#8fb3c0'); } }
      else { span('solid',up[0],y,zz(S_IN),up[1],y+1,zz(S_IN+.08),C.steel); span('ceil',s.x0,y+CEIL,s.z0,s.x1,y+CEIL+.5,s.z1,'#f7f5ee'); }
      if(f===0) { IN.stair.push(wallRect('z',s.x0,s.z0,s.z1,.18),wallRect('z',s.x1,s.z0,s.z1,.18),wallRect('x',far,s.x0,s.x1,.18)); const p=zz(S_IN+.1),q=zz(S_IN+S_RUN); IN.stair.push([xm-.05,Math.min(p,q),xm+.05,Math.max(p,q)]); span('solid',s.x0,y-.1,s.z0,s.x1,y+.028,s.z1,P.floor); } }
    const g=new THREE.Group(); flush(g,'s'+f,mats); scene.add(g); IN.st[f]=g; }
  LAYER='';
}
