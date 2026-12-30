/* 시흥도원초등학교 3D — 화면, 걷기, 보물찾기 */
'use strict';
{
const $ = id => document.getElementById(id);
const fail = t => { $('load').querySelector('h2').textContent='3D를 열지 못했어요'; $('loadP').textContent=t; };

// 보물 자리: [x, z, 힌트, 찾았을 때 이름]. 새 보물은 줄만 추가하면 된다.
const SPOTS = [
  [11.5,-9.6,'마이크 소리가 울려 퍼지는 하얀 지붕 아래','조회대'],
  [-2.5,-12.4,'태극기가 펄럭이는 기둥 앞','국기 게양대'],
  [-16,-9.2,'본관 가까운 쪽, 주황·하늘색 계단 위','왼쪽 스탠드'],
  [38,-9.2,'교문 가까운 쪽, 초록 지붕 응원석','오른쪽 스탠드'],
  [-24.6,25,'별관 앞, 골키퍼가 서는 자리','축구 골대'],
  [45.4,25,'나무가 줄지어 선 쪽 골키퍼 자리','건너편 축구 골대'],
  [18.5,66,'운동장 맨 끝, 쭉 미끄러지는 곳 가까이','미끄럼틀'],
  [31,71.5,'매달리기 연습을 하는 쇠막대 앞','철봉'],
  [20,-46,'건물이 ㄷ자로 감싸 안은 나무 그늘','안뜰'],
  [48.5,-57,'고운 모래와 알록달록한 놀이기구','놀이터'],
  [-20,-49.5,'본관 뒤, 자동차들이 쉬는 곳','뒤편 주차장'],
  [-44,36,'기둥 사이, 비 와도 젖지 않는 1층','별관 기둥 아래'],
  [-14,-18.6,'‘즐거운 학교’ 글씨 아래','본관 현관'],
  [10.5,25,'운동장 한가운데 동그라미','운동장 가운데'],
];
const ROUND = 8;

let renderer;
try { if (!window.THREE) throw 0; renderer = new THREE.WebGLRenderer({ canvas:$('view'), antialias:true, powerPreference:'high-performance' }); }
catch (e) { fail(window.THREE ? '이 기기나 브라우저에서 3D(WebGL)를 쓸 수 없어요. 다른 브라우저로 열어 주세요.' : '인터넷 연결을 확인하고 새로고침해 주세요.'); throw new Error('no 3D'); }
const coarse = matchMedia('(pointer:coarse)').matches, calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
let ratio = Math.min(devicePixelRatio||1, coarse?1.75:2);
renderer.setPixelRatio(ratio); renderer.shadowMap.enabled=true; renderer.shadowMap.type=THREE.PCFSoftShadowMap; renderer.shadowMap.autoUpdate=false;
renderer.toneMapping=THREE.LinearToneMapping;
const scene=new THREE.Scene(), cam=new THREE.PerspectiveCamera(45,1,.25,3200);
scene.fog=new THREE.Fog('#cfe6ef',170,620);
const hemi=new THREE.HemisphereLight('#dff1ff','#b99a78',1.5), sun=new THREE.DirectionalLight('#fff1d6',3);
sun.castShadow=true; sun.shadow.mapSize.set(coarse?2048:4096,coarse?2048:4096); Object.assign(sun.shadow.camera,{left:-100,right:100,top:95,bottom:-95,near:10,far:330}); sun.shadow.bias=-.0006; sun.shadow.normalBias=.12;
scene.add(hemi,sun,sun.target);
const skyM=new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,fog:false,uniforms:{a:{value:new THREE.Color()},b:{value:new THREE.Color()}},vertexShader:'varying vec3 p;void main(){p=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'uniform vec3 a,b;varying vec3 p;void main(){gl_FragColor=vec4(mix(b,a,pow(max(p.y,0.),.55)),1.);\n#include <colorspace_fragment>\n}'});
const sky=new THREE.Mesh(new THREE.SphereGeometry(2900,24,16),skyM); scene.add(sky);

/* ── 시간 ── */
const TIMES=[
  {n:'낮',a:'#3f95dc',b:'#d3ebf5',sun:[70,115,85],sc:'#fff5e4',si:3,hc:'#e9f4ff',hg:'#cdbfae',hi:2.1,ex:.84,glow:0,cl:'#ffffff'},
  {n:'노을',a:'#5c78b8',b:'#ffc796',sun:[-95,48,85],sc:'#ffc48c',si:2.9,hc:'#c9c6ea',hg:'#b58468',hi:1.15,ex:.86,glow:.25,cl:'#ffd9c2'},
  {n:'밤',a:'#0d1a3a',b:'#33507f',sun:[60,110,60],sc:'#9db8ff',si:.85,hc:'#5f7dc0',hg:'#3c4164',hi:1.05,ex:.95,glow:.95,cl:'#48608f'},
];
let world, time=0, shown=''; const onTime=[];
// 그림자는 지금 있는 곳 둘레만 그린다. 멀리 걸어가면 따라 옮긴다
const sunC=[0,0]; function placeSun(x,z) { const t=TIMES[time]; sunC[0]=x; sunC[1]=z; sun.position.set(x+t.sun[0],t.sun[1],z+t.sun[2]); sun.target.position.set(x,0,z); sun.target.updateMatrixWorld(); renderer.shadowMap.needsUpdate=true; }
function followSun() { const o=mode==='walk'&&!inside(me.x,me.z,SITE), x=o?me.x:0, z=o?me.z:0; if(noShadow) return; if(o?Math.hypot(x-sunC[0],z-sunC[1])>38:sunC[0]||sunC[1]) placeSun(x,z); }
function setTime(i) { time=i; const t=TIMES[i]; skyM.uniforms.a.value.set(t.a); skyM.uniforms.b.value.set(t.b); scene.fog.color.set(t.b); placeSun(sunC[0],sunC[1]); sun.color.set(t.sc); sun.intensity=t.si;  renderer.toneMappingExposure=t.ex;
  world.mats.glass.emissiveIntensity=t.glow*.75; world.mats.lamp.emissiveIntensity=t.glow*2.5; TOWN.glow.value=t.glow; for(const [k,v] of [['turf',2.6],['pline',1.7]]) world.mats[k].color.setScalar(1+t.glow*v); world.mats.canopy.emissiveIntensity=i===2?.1:.35; world.clouds.material.color.set(t.cl); renderer.shadowMap.needsUpdate=true; shown=''; light(inK); for(const f of onTime) f(); }
function setFest(on) { world.fest.visible=on; renderer.shadowMap.needsUpdate=true; }

/* ── 캐릭터 ── */
let myAv=loadAvatar(), body=makeAvatar(myAv), hero=body.g, limb=body.limb; hero.visible=false; scene.add(hero);
function setAvatar(a) { myAv=a; const v=hero.visible; scene.remove(hero); body.dispose(); body=makeAvatar(a); hero=body.g; limb=body.limb; hero.visible=v; hero.position.set(me.x,me.y,me.z); hero.rotation.y=me.face; scene.add(hero); }
// 다른 파일이 끼어드는 자리
const HOOK={ step:[], frame:[], map:[], act:[], exit:[], speed:()=>1, blocked:()=>false, frozen:()=>false, split:null, lift:()=>true };
let noInput=false, noShadow=false;
const blob=new THREE.Mesh(new THREE.CircleGeometry(.36,20),new THREE.MeshBasicMaterial({color:'#2a1a10',transparent:true,opacity:.32,depthWrite:false})); blob.rotation.x=-Math.PI/2; blob.visible=false; scene.add(blob);

/* ── 보물 ── */
const star=new THREE.Group(), beam=new THREE.Mesh(new THREE.CylinderGeometry(.35,.35,40,14,1,true),new THREE.MeshBasicMaterial({color:'#ffd34d',transparent:true,opacity:.42,depthWrite:false,side:THREE.DoubleSide,fog:false}));
{ const s=new THREE.Shape(); for(let i=0;i<10;i++){const r=i%2?.24:.55,a=i*Math.PI/5+Math.PI/2; s[i?'lineTo':'moveTo'](Math.cos(a)*r,Math.sin(a)*r);} const g=new THREE.ExtrudeGeometry(s,{depth:.16,bevelEnabled:true,bevelSize:.05,bevelThickness:.05,bevelSegments:2}); g.translate(0,0,-.08); star.add(new THREE.Mesh(g,new THREE.MeshPhongMaterial({color:'#ffc52e',emissive:'#c77d00',emissiveIntensity:.55,shininess:90}))); star.visible=beam.visible=false; scene.add(star,beam); }

/* ── 상태 ── */
let mode='sky';                       // sky: 하늘에서 보기, walk: 걷기
const orbit={yaw:.42,pitch:.56,dist:150,tx:3,ty:2,tz:-2,auto:false}, goal={...orbit};
const me={x:11,y:0,z:3,vy:0,yaw:0,face:0,spd:0,step:0,air:false}, look={yaw:0,pitch:.24,d:6.4,di:3.6,do:6.4};
let ins=false, cur=0, skyF=-1;          // ins: 실내에 있는지, cur: 지금 층(0=1층), skyF: 하늘에서 볼 층(0=겉모습, -1=동네)
let game=null, touched=0;             // game: {order,i,t,practice}
const key={}, stick={x:0,y:0};
const viewDist=()=>innerWidth<innerHeight?Math.min(235,150/Math.max(.62,innerWidth/innerHeight*1.12)):150;
const Hh=(x,z)=>ins?inH(x,z,me.y):groundH(x,z), low=()=>!ins||cur===0&&me.y<PLAZA+1.3, Bl=(x,z)=>HOOK.blocked(x,z)?true:low()&&inPass(x,z)?false:ins?inBlocked(x,z,me.y):blocked(x,z);
const fill=[new THREE.DirectionalLight('#fff6e6',.8),new THREE.DirectionalLight('#eaf2ff',.5)]; fill[0].position.set(3,2,1.2); fill[1].position.set(-1.5,1,-3); for(const l of fill) scene.add(l);
const FI=[.8,.5]; let inK=0; // 0 바깥 밝기, 1 실내 밝기
// 바깥에서 보이는 입구 표시
const marks=GATES.map(g=>{const s=new THREE.Sprite(new THREE.SpriteMaterial({toneMapped:false,fog:false,map:tex(canvas(512,200,c=>{c.fillStyle='#1f8a52';c.beginPath();c.roundRect(4,4,504,132,60);c.fill();c.beginPath();c.moveTo(216,130);c.lineTo(296,130);c.lineTo(256,192);c.fill();c.fillStyle='#fff';c.font='900 74px "Noto Sans KR",sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillText(g.name,256,74);}))})); s.scale.set(3.1,1.21,1); s.position.set(g.out[0],groundH(g.out[0],g.out[1])+2.9,g.out[1]); s.visible=false; scene.add(s); return s;});
// 이름표에서 바로 들어갈 실내 자리
const INN={main:[-13.5,-26.2,.6,0],gym:[-49,16,2.9,2],bridge:[-47.2,.6,Math.PI,1]};
const need=f=>{ if(f>=0&&f<FLOORS&&!IN.groups[f]) { buildFloor(f,world.imats,scene); IN.groups[f].visible=IN.ceil[f].visible=false; for(const g of IN.annex[f]??[]) g.visible=false; } };
// 무엇을 보여 줄지 한곳에서 정한다
function show() {
  $('osm').hidden=mode==='walk'||skyF>=0;
  const walk=mode==='walk', near=walk&&!ins&&GATES.some(g=>Math.hypot(me.x-g.out[0],me.z-g.out[1])<24), camIn=walk&&(ins&&cur>0||inFoot(cam.position.x,cam.position.z)&&cam.position.y<PLAZA+FH);
  const f=walk?(ins?cur:near||camIn?0:-1):skyF>0?skyF-1:-1, up=f>0||!walk&&f>=0, an=(f===1||f===2)&&(!walk||me.z>-6), id=`${mode}${ins}${f}${an}${camIn}`; if(id===shown) return; const was=shown; shown=id;
  if(f>=0) need(f); if((walk||f>=0)&&!IN.st.length) buildStairs(world.imats,scene);
  // 겉껍질: 위층에서는 없애고, 1층 안에서는 그림자만 남긴다
  world.main.visible=!up; world.porch.visible=!(up&&!walk); for(const m of world.shell) m.colorWrite=m.depthWrite=!camIn; world.gym.visible=!an;
  for(let k=0;k<FLOORS;k++) { if(IN.groups[k]){IN.groups[k].visible=k===f;IN.ceil[k].visible=walk&&k===f;} if(IN.st[k]) IN.st[k].visible=walk?(camIn&&ins)||k===0&&f===0:k===f; const a=IN.annex[k]; if(a){a[0].visible=an&&k===f;a[1].visible=walk&&an&&k===f;} }
  for(const m of marks) m.visible=walk&&!ins;
  const key=q=>q.replace(/true|false/g,''); if(key(was)!==key(id)||was.includes('sky')) renderer.shadowMap.needsUpdate=!noShadow;
  if(!walk) light(f>=0?.35:0); if(walk&&ins) setTimeout(()=>{ if(ins){need(f+1);need(f-1);} },60);
}
// 안팎을 오갈 때 눈이 적응하듯 밝기를 서서히 바꾼다
const cA=new THREE.Color(), cB=new THREE.Color();
function light(k) { inK=k; const t=TIMES[time]; hemi.intensity=t.hi+([1.5,1.9,2.6][time]*t.hi-t.hi)*k; hemi.groundColor.copy(cA.set(t.hg)).lerp(cB.set('#fff3e2'),k); hemi.color.copy(cA.set(t.hc)).lerp(cB.set(time?'#ffeccb':t.hc),k); fill.forEach((l,i)=>l.intensity=FI[i]*k); }
// 자동문
const doors=GATES.map(g=>{ const w=(g.b-g.a)/2, G=new THREE.Group(), glass=new THREE.MeshLambertMaterial({color:'#8fc4d6',transparent:true,opacity:.42,depthWrite:false}), fr=new THREE.MeshLambertMaterial({color:'#e9eeee'}), leaf=[-1,1].map(e=>{ const L=new THREE.Group(), add=(sx,sy,x,y,m,d=.05)=>{const q=new THREE.Mesh(new THREE.BoxGeometry(sx,sy,d),m);q.position.set(x,y,0);L.add(q);}; add(w-.1,DOOR_H-.1,0,DOOR_H/2,glass,.02); for(const x of [-w/2+.04,w/2-.04]) add(.08,DOOR_H-.02,x,DOOR_H/2,fr); for(const y of [.06,1.05,DOOR_H-.06]) add(w,.09,0,y,fr); L.userData.e=e; G.add(L); return L; });
  G.position.set(g.ax==='x'?(g.a+g.b)/2:g.c-g.n*.04,PLAZA+.01,g.ax==='x'?g.c:(g.a+g.b)/2); if(g.ax==='z') G.rotation.y=Math.PI/2; scene.add(G); return {g,G,leaf,w,o:0,x:G.position.x,z:G.position.z}; });
function moveDoors(dt) { for(const d of doors) { const want=mode==='walk'&&low()&&Math.hypot(me.x-d.x,me.z-d.z)<4.6?1:0; d.o+=Math.sign(want-d.o)*Math.min(Math.abs(want-d.o),dt/.4); const t=d.o*d.o*(3-2*d.o); for(const L of d.leaf) L.position.x=L.userData.e*(d.w/2+t*d.w*.97); } }
function resize() { const w=innerWidth,h=innerHeight; renderer.setSize(w,h,false); cam.aspect=w/h; cam.fov=w<h?56:45; cam.updateProjectionMatrix(); }
let sel=null; const townDist=()=>innerWidth<innerHeight?1500:1080;
// 하늘에서 볼 때 처음 자리: 동네, 학교 겉모습, 각 층
const home=n=>n<0?{tx:120,ty:0,tz:-90,pitch:.86,yaw:.35,dist:townDist()}:n?{tx:-6,ty:floorY(n-1),tz:n===2||n===3?-14:-30,pitch:.98,yaw:.1,dist:viewDist()*(innerWidth<innerHeight?.92:n===2||n===3?.82:.68)}:{tx:3,ty:2,tz:-2,pitch:.56,yaw:.42,dist:viewDist()};
const touch=matchMedia('(hover:none)').matches;
const guide=n=>n<0?(touch?'한 손가락으로 움직이고, 두 손가락으로 돌리거나 키워요.':'끌어서 움직이고, 오른쪽 버튼으로 끌어 돌려요. 휠로 키워요.'):n?`${n}층이에요. 크게 키우면 방 이름이 더 보여요.`:'이름표를 누르면 그곳을 볼 수 있어요.';

function toSky() { mode='sky'; if(riding) ride(false); if(flying) fly(false); for(const f of HOOK.exit) f(); game=null; sel=null; const far=outTown(); ins=false; star.visible=beam.visible=hero.visible=blob.visible=false; for(const i of ['head','tools','dock','tags']) $(i).hidden=false; $('walk').hidden=true; $('info').hidden=true; skyF=far?-1:0; openF=!far; Object.assign(goal,far?{tx:me.x,ty:0,tz:me.z,pitch:.8,yaw:look.yaw,dist:innerWidth<innerHeight?420:300}:home(0)); orbit.dist=Math.min(orbit.dist,60); orbit.tx=me.x; orbit.tz=me.z; $('headP').textContent=guide(skyF); markF(); show(); mkTags(); $('floors').hidden=$('cam').hidden=false; }
// 학교 담장을 사이에 두고 서면 카메라가 담장 너머로 넘어가지 않게 한다 (교문은 뚫려 있다)
const fenceCut=(side,x,y,z)=>TOWN.out(x,z)!==side&&y<Math.max(baseH(x,z),x>50?roadY(z):0)+2.8&&!(x>50&&z>-23.5&&z<-18.4)&&!(x<-34&&x>-41&&z>49&&z<58);
function toWalk(x,z,yaw,f=-1) { if(flying) fly(false); mode='walk'; ins=f>=0; skyF=ins||!TOWN.out(x,z)?0:-1; markF(); cur=ins?f:0; need(cur); if(!IN.st.length) buildStairs(world.imats,scene); me.x=x; me.z=z; me.air=false; me.spd=0; me.y=ins?floorY(f):groundH(x,z); look.d=look[ins?'di':'do']; camD=ins?1.5:look.d; cam.position.set(x,me.y+1.7,z); shown=''; show(); light(ins?1:0); me.vy=0; me.face=look.yaw=yaw; look.pitch=ins?.2:.24; hero.visible=blob.visible=true; for(const i of ['head','tools','dock','tags','info','floors','cam']) $(i).hidden=true; $('walk').hidden=false; $('quest').hidden=!game; $('skip').hidden=!(game&&game.practice); $('view').focus({preventScroll:true}); }

/* ── 이름표 ── */
let tags=[];
function mkTags() { const list=skyF<0?TOWN.places():skyF?ROOMS[skyF-1].filter(r=>r.name).map(r=>({name:r.name,desc:`${skyF}층에 있어요.${r.kind==='lock'?' 안에는 들어갈 수 없어요.':''}`,at:[(r.x0+r.x1)/2,floorY(skyF-1)+2.4,(r.z0+r.z1)/2],room:r,pri:r.name==='화장실'?3:r.kind==='lock'?4:/^\d-\d/.test(r.name)||r.annex?1:2})):PLACES;
  $('tags').replaceChildren(); $('tags').classList.toggle('small',skyF>0); tags=list.map(p=>{const b=document.createElement('button'); if(p.shop) { b.className='shop'; b.style.setProperty('--c',p.bg); const i=new Image(); i.src=p.icon.toDataURL(); i.alt=''; const t=document.createElement('span'); t.textContent=p.name; b.append(i,t); b.title=p.name; } else b.textContent=p.name; b.onclick=()=>pick(p); b.style.visibility='hidden'; $('tags').append(b); return {p,b,v:new THREE.Vector3(...p.at)};}).sort((a,b)=>a.p.pri-b.p.pri); }
// 왼쪽 단추: 동네와 학교. 학교를 누르면 겉모습과 1~5층이 펼쳐진다
let openF=false;
const markF=()=>{ for(const b of $('floors').querySelectorAll('[data-f]')) b.setAttribute('aria-pressed',+b.dataset.f===skyF); $('fList').hidden=!openF; $('bSchool').setAttribute('aria-expanded',openF); $('bSchool').setAttribute('aria-pressed',skyF>=0); };
function setFloor(n) { skyF=n; openF=n>=0; sel=null; $('info').hidden=true; orbit.auto=false; markF(); $('load2').hidden=n<1||!!IN.groups[n-1]; setTimeout(()=>{ show(); mkTags(); $('load2').hidden=true; Object.assign(goal,home(n)); const d=goal.yaw-orbit.yaw; orbit.yaw+=Math.round(d/6.2832)*6.2832; $('headP').textContent=guide(n); },30); }
for(const b of $('floors').querySelectorAll('[data-f]')) b.onclick=()=>setFloor(+b.dataset.f);
$('bSchool').onclick=()=>{ if(skyF>=0) { openF=!openF; markF(); } else setFloor(0); };
// 방 문 앞 복도 자리와 바라보는 방향
function doorSpot(r) { const q=frameOf(r), s=doorsOf(r)[0], [x,z]=q.at(s,-1.6); return [x,z,{S:0,N:Math.PI,E:Math.PI/2,W:-Math.PI/2}[r.side],r.f]; }
function pick(p) { sel=p; orbit.auto=false; if(p.yaw!==undefined) goal.yaw=orbit.yaw+Math.atan2(Math.sin(p.yaw-orbit.yaw),Math.cos(p.yaw-orbit.yaw)); $('iName').textContent=p.name; $('iDesc').textContent=p.desc; $('iIn').hidden=!INN[p.id]; $('info').hidden=false; Object.assign(goal,{tx:p.at[0],ty:p.room?p.at[1]:Math.min(p.at[1],8),tz:p.at[2],dist:p.room?(innerWidth<innerHeight?38:26):innerWidth<innerHeight?70:52,pitch:p.room?.95:.5});  if(p.pitch) goal.pitch=p.pitch; if(p.dist) goal.dist=p.dist*(p.shop&&innerWidth<innerHeight?1.35:1); }
const _p=new THREE.Vector3();
let farT=null; function placeTags() { const isFar=skyF<0&&orbit.dist>520; if(isFar!==farT) { farT=isFar; $('tags').classList.toggle('far',isFar); for(const t of tags) t.w=undefined; } const used=[], w=innerWidth,h=innerHeight, top=$('head').offsetHeight+24, bottom=h-(sel?$('info').offsetHeight+(w<561?150:110):90), rt=$('tools').getBoundingClientRect(); used.push([rt.left,rt.top,rt.right,rt.bottom]); const fr=$('floors').getBoundingClientRect(); used.push([fr.left,fr.top,fr.right,fr.bottom]); const cr=$('cam').getBoundingClientRect(); used.push([cr.left,cr.top,cr.right,cr.bottom]);
  for (const t of tags) { _p.copy(t.v).project(cam); const x=(_p.x*.5+.5)*w,y=(-_p.y*.5+.5)*h, bw=(t.w??=t.b.offsetWidth)/2+4, r=[x-bw,y-(t.p.shop&&isFar?40:50),x+bw,y]; const ok=_p.z<1&&r[0]>4&&r[2]<w-4&&r[1]>top&&r[3]<bottom&&!used.some(u=>r[0]<u[2]&&r[2]>u[0]&&r[1]<u[3]&&r[3]>u[1]); t.b.style.visibility=ok?'visible':'hidden'; if(ok){used.push(r); t.b.style.transform=`translate(${x-bw+4}px,${y-48}px)`;} } }

/* ── 입력 ──
   하늘에서 볼 때는 지도처럼: 왼쪽으로 끌면 이동, 오른쪽(또는 Shift·Ctrl)으로 끌면 회전, 휠은 가리킨 곳으로 확대.
   손가락은 하나로 이동, 둘로 벌려 확대·비틀어 회전·위아래로 밀어 기울이기. 이동/회전 단추로 끌기의 뜻을 바꿀 수 있다 */
const view=$('view'), ptr=new Map(); let grip='move', turning=false, two=null, tap=null;
// 이름표 위에서 끌어도 화면이 움직이게, 이름표는 가만히 눌렀다 뗄 때만 고른 것으로 본다
const tagAt=(x,y)=>tags.find(t=>{ if(t.b.style.visibility!=='visible') return false; const r=t.b.getBoundingClientRect(); return x>=r.left&&x<=r.right&&y>=r.top&&y<=r.bottom; });
// 나침반: 회전 단추를 켜거나 화면을 돌리면 나타난다. 누르면 북쪽이 위인 지도 시점, 한 번 더 누르면 보던 각도
const NORTH=Math.atan2(.7888,.6147), near=(a,b)=>b+Math.atan2(Math.sin(a-b),Math.cos(a-b)); let spun=false, was=null, dialA=null;
const markN=()=>{ $('gNorth').hidden=!(grip==='turn'||spun); }, spin=()=>{ if(!spun) { spun=true; markN(); } };
function dial() { const a=Math.round((orbit.yaw-NORTH)*573)/10; if(a===dialA||$('gNorth').hidden) return; dialA=a; $('gDial').setAttribute('transform',`rotate(${a} 40 40)`); for(const t of $('gDial').querySelectorAll('text')) t.setAttribute('transform',`rotate(${-a-t.dataset.r} 40 13)`); }
$('gNorth').onclick=()=>{ orbit.auto=false; const flat=Math.abs(near(goal.yaw,NORTH)-NORTH)<.02&&goal.pitch>1.45; if(flat) { const w=was??{yaw:goal.yaw,pitch:home(skyF).pitch}; goal.yaw=near(w.yaw,orbit.yaw); goal.pitch=w.pitch; } else { was={yaw:goal.yaw,pitch:goal.pitch}; goal.yaw=near(NORTH,orbit.yaw); goal.pitch=1.5; } keep(); };
const setGrip=g=>{ grip=g; $('gMove').setAttribute('aria-pressed',g==='move'); $('gTurn').setAttribute('aria-pressed',g==='turn'); markN(); view.style.cursor=mode==='sky'?(g==='move'?'grab':'move'):''; };
$('gMove').onclick=()=>setGrip('move'); $('gTurn').onclick=()=>setGrip('turn'); $('gIn').onclick=()=>zoom(.7); $('gOut').onclick=()=>zoom(1/.7); $('gHome').onclick=()=>{ spun=false; was=null; markN(); setFloor(skyF); };
const ray=new THREE.Raycaster(), _n=new THREE.Vector2();
// 화면의 점이 가리키는 바닥 자리. 하늘을 가리키면 알맞은 거리에서 자른다
function groundAt(x,y) { _n.set(x/innerWidth*2-1,1-y/innerHeight*2); ray.setFromCamera(_n,cam); const o=ray.ray.origin,d=ray.ray.direction,t=Math.min((o.y-orbit.ty)/Math.max(.02,-d.y),orbit.dist*2.2); return [o.x+d.x*t,o.z+d.z*t]; }
// 너무 멀리 벗어나지 않게, 낮은 각도에서 건물 속으로 들어가지 않게
function keep() { const B=skyF<0?TOWN.BOX:[-110,-110,110,110], m=skyF<0?60:0; for(const o of [goal,orbit]) { o.tx=Math.min(B[2]+m,Math.max(B[0]-m,o.tx)); o.tz=Math.min(B[3]+m,Math.max(B[1]-m,o.tz)); } goal.pitch=Math.min(1.5,Math.max(skyF<0?Math.max(.16,Math.asin(Math.min(.95,20/goal.dist))):.12,goal.pitch)); }
function slide(x0,y0,x1,y1) { const a=groundAt(x0,y0), b=groundAt(x1,y1), dx=a[0]-b[0], dz=a[1]-b[1]; goal.tx+=dx; goal.tz+=dz; orbit.tx+=dx; orbit.tz+=dz; keep(); }
function turn(dx,dy) { spin(); goal.yaw-=dx*.006; goal.pitch+=dy*.005; keep(); }
view.addEventListener('pointerdown',e=>{view.setPointerCapture(e.pointerId); ptr.set(e.pointerId,[e.clientX,e.clientY]); two=null; tap=mode==='sky'&&ptr.size===1&&e.button===0?[e.clientX,e.clientY]:null; if(ptr.size===1) turning=e.pointerType!=='touch'&&(e.button===2||e.button===1||e.shiftKey||e.ctrlKey||e.metaKey)!==(grip==='turn')||e.pointerType==='touch'&&grip==='turn'; if(mode==='sky') view.style.cursor=turning?'move':'grabbing'; touched=performance.now(); view.focus({preventScroll:true});});
view.addEventListener('contextmenu',e=>e.preventDefault());
view.addEventListener('pointermove',e=>{const o=ptr.get(e.pointerId); if(!o) { if(mode==='sky'&&e.pointerType==='mouse') view.style.cursor=tagAt(e.clientX,e.clientY)?'pointer':grip==='move'?'grab':'move'; return; } if(tap&&Math.hypot(e.clientX-tap[0],e.clientY-tap[1])>7) tap=null; const x=e.clientX,y=e.clientY,dx=x-o[0],dy=y-o[1]; ptr.set(e.pointerId,[x,y]); touched=performance.now();
  if(mode!=='sky') { look.yaw-=dx*.0055; look.pitch=Math.min(flying?1.45:1.1,Math.max(flying?-.6:-.25,look.pitch+dy*.004)); return; }
  if(ptr.size===2) { const [a,b]=[...ptr.values()], n={d:Math.hypot(a[0]-b[0],a[1]-b[1]),a:Math.atan2(b[1]-a[1],b[0]-a[0]),x:(a[0]+b[0])/2,y:(a[1]+b[1])/2}; if(two&&two.d>10) { zoom(two.d/n.d,n.x,n.y); { const q=Math.atan2(Math.sin(n.a-two.a),Math.cos(n.a-two.a)); goal.yaw+=q; if(Math.abs(q)>.012) spin(); } goal.pitch+=(n.y-two.y)*.004; keep(); } two=n; return; }
  if(ptr.size===1) turning?turn(dx,dy):slide(o[0],o[1],x,y); });
for (const n of ['pointerup','pointercancel']) view.addEventListener(n,e=>{const t=n==='pointerup'&&tap&&mode==='sky'&&tagAt(...tap); tap=null; ptr.delete(e.pointerId); two=null; if(t) { setGrip(grip); t.b.click(); return; } if(ptr.size===1) turning=grip==='turn'; if(!ptr.size) setGrip(grip);});
const zoom=(f,x,y)=>{ if(mode==='sky') { const d=goal.dist; goal.dist=Math.min(skyF<0?1700:260,Math.max(skyF<0?38:22,d*f)); if(x!==undefined) { const p=groundAt(x,y), k=1-goal.dist/d, m=Math.min(1,orbit.dist*.9/Math.max(1,Math.hypot(p[0]-orbit.tx,p[1]-orbit.tz))); goal.tx+=(p[0]-orbit.tx)*m*k; goal.tz+=(p[1]-orbit.tz)*m*k; } keep(); } else {const k=ins?'di':'do'; look[k]=Math.min(ins?6:flying?40:12,Math.max(ins?1.8:3,look[k]*f));} };
view.addEventListener('wheel',e=>{e.preventDefault(); zoom(Math.exp(Math.max(-240,Math.min(240,e.deltaY*(e.deltaMode?33:1)))*.0014),e.clientX,e.clientY);},{passive:false});
// 하늘에서 보기: 방향키·WASD로 이동, Q·E로 회전
const skyKey={}, SK={ArrowUp:'f',KeyW:'f',ArrowDown:'b',KeyS:'b',ArrowLeft:'l',KeyA:'l',ArrowRight:'r',KeyD:'r',KeyQ:'q',KeyE:'e'};
addEventListener('keydown',e=>{ if(mode!=='sky'||!SK[e.code]||e.ctrlKey||e.metaKey||e.altKey||!$('modal').hidden||/INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return; skyKey[SK[e.code]]=1; e.preventDefault(); });
addEventListener('keyup',e=>{ if(SK[e.code]) skyKey[SK[e.code]]=0; }); addEventListener('blur',()=>{ for(const k in skyKey) skyKey[k]=0; });
function skyKeys(dt) { const x=(skyKey.r?1:0)-(skyKey.l?1:0), z=(skyKey.b?1:0)-(skyKey.f?1:0), q=(skyKey.q?1:0)-(skyKey.e?1:0); if(q) { goal.yaw+=q*dt*1.5; spin(); } if(!x&&!z) return; const v=goal.dist*.75*dt, c=Math.cos(orbit.yaw), n=Math.sin(orbit.yaw); goal.tx+=(x*c+z*n)*v; goal.tz+=(z*c-x*n)*v; keep(); }
setGrip('move');
const MAPK={ArrowUp:'f',KeyW:'f',ArrowDown:'b',KeyS:'b',ArrowLeft:'l',KeyA:'l',ArrowRight:'r',KeyD:'r',ShiftLeft:'run',ShiftRight:'run'};
addEventListener('keydown',e=>{ if(mode!=='walk'||!$('modal').hidden) return; if(MAPK[e.code]){key[MAPK[e.code]]=1;e.preventDefault();} if(e.code==='Space'&&(flying||e.target.tagName!=='BUTTON')){flying?key.up=1:jump();e.preventDefault();} if(e.code==='KeyC'&&flying) key.down=1; if(e.code==='KeyE'&&todo){todo();e.preventDefault();} if(e.code==='Escape') toSky(); });
// F: 하늘에서 보던 중에도 바로 날아오른다. 날 수 없는 곳에서는 이유를 알려 준다
addEventListener('keydown',e=>{ if(e.code!=='KeyF'||e.repeat||e.ctrlKey||e.metaKey||!$('modal').hidden||/INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return; e.preventDefault();
  if(mode==='sky') { if(!$('dock').hidden&&$('editor').hidden) { game=null; toWalk(11.5,3,0); fly(true); } } else if(flying||!$('fly').hidden) fly(!flying); else pop(ins?'밖으로 나가면 날 수 있어요':'놀이 중에는 날 수 없어요'); });
addEventListener('keyup',e=>{ if(MAPK[e.code]) key[MAPK[e.code]]=0; if(e.code==='Space') key.up=0; if(e.code==='KeyC') key.down=0; }); addEventListener('blur',()=>{for(const k in key) key[k]=0;});
{ const s=$('stick'),n=s.firstElementChild; let id=null; const mv=e=>{const r=s.getBoundingClientRect(),R=r.width/2; let x=(e.clientX-r.left-R)/R,y=(e.clientY-r.top-R)/R; const l=Math.hypot(x,y); if(l>1){x/=l;y/=l;} stick.x=x;stick.y=y; n.style.transform=`translate(${x*R*.6}px,${y*R*.6}px)`;};
  s.addEventListener('pointerdown',e=>{id=e.pointerId;s.setPointerCapture(id);mv(e);}); s.addEventListener('pointermove',e=>{if(e.pointerId===id)mv(e);}); for(const q of ['pointerup','pointercancel']) s.addEventListener(q,()=>{id=null;stick.x=stick.y=0;n.style.transform='';}); }
const jump=()=>{ if(!flying&&!me.air){me.vy=6.2;me.air=true;} };
$('jump').addEventListener('pointerdown',e=>{e.preventDefault();jump();}); $('jump').addEventListener('click',e=>{if(e.detail===0)jump();});
// 높이 막대: 위쪽을 누르면 위로, 아래쪽은 아래로. 누른 채 밀어서 바꿀 수 있다
const liftSet=k=>{ key.up=k==='up'?1:0; key.down=k==='down'?1:0; for(const e of $('lift').children) e.classList.toggle('on',e.dataset.k===k); };
{ const b=$('lift'); let id=null; const at=e=>{ const r=b.getBoundingClientRect(); liftSet(e.clientY<r.top+r.height/2?'up':'down'); };
  b.addEventListener('pointerdown',e=>{ e.preventDefault(); id=e.pointerId; b.setPointerCapture(id); at(e); }); b.addEventListener('pointermove',e=>{ if(e.pointerId===id) at(e); }); for(const q of ['pointerup','pointercancel','lostpointercapture']) b.addEventListener(q,e=>{ if(e.pointerId===id) { id=null; liftSet(''); } }); b.addEventListener('contextmenu',e=>e.preventDefault()); }

/* ── 창 ── */
function modal(t,p,btns) { for(const o of $('modal').querySelectorAll('.paths,.pk,.bigart')) o.remove(); $('mT').textContent=t; $('mP').textContent=p; $('mB').replaceChildren(...btns.map(([n,fn,main])=>{const b=document.createElement('button'); b.textContent=n; b.className=main?'go':'sub'; b.onclick=()=>{$('modal').hidden=true;fn();}; return b;})); $('modal').hidden=false; $('mB').firstElementChild.focus(); }
let popT; function pop(t) { document.getElementById('pop')?.remove(); const d=document.createElement('div'); d.id='pop'; d.className='j'; d.textContent=t; d.setAttribute('role','status'); $('ui').append(d); clearTimeout(popT); popT=setTimeout(()=>d.remove(),1700); }
let ac; function beep(ns) { try { ac??=new (window.AudioContext||window.webkitAudioContext)(); ac.resume(); ns.forEach((f,i)=>{const o=ac.createOscillator(),g=ac.createGain(),t=ac.currentTime+i*.11; o.type='triangle'; o.frequency.value=f; g.gain.setValueAtTime(.16,t); g.gain.exponentialRampToValueAtTime(.001,t+.3); o.connect(g).connect(ac.destination); o.start(t); o.stop(t+.32);}); } catch {} }

/* ── 보물찾기 ── */
// 지금 찾을 곳. f가 -1이면 바깥
function T() { const i=game.order[game.i]; if(game.kind==='room'){const r=QUEST[i],[x,z]=doorSpot(r);return {x,z,y:floorY(r.f),f:r.f,r,name:r.name,hint:`${r.f+1}층 ${r.name}${/^\d-\d/.test(r.name)?' 교실':''} 찾아가기`};} const s=(game.kind==='town'?TOWN.spots():SPOTS)[i], f=s[4]??-1; return {x:s[0],z:s[1],y:f<0?groundH(s[0],s[1]):floorY(f),f,name:s[3],hint:s[2]}; }
let QUEST=ROOMS.flat().filter(r=>r.kind!=='lock'&&r.name&&r.name!=='다목적실'), RQ=5;
const fmt=s=>`${Math.floor(s/60)}:${String(Math.floor(s%60)).padStart(2,'0')}`;
const best=(k,v)=>{ try { if(v!==undefined) localStorage.setItem('dowon3d-best'+k,v); return +localStorage.getItem('dowon3d-best'+k)||0; } catch { return 0; } };
const KN={star:'',room:'-room',town:'-town'}, TQ=6;
const remakeQuest=()=>{ QUEST=ROOMS.flat().filter(r=>r.kind!=='lock'&&r.name&&!/^다목적실/.test(r.name)); };
function huntMenu() { modal('어떤 놀이를 할까요?',window.SOLO?'골라서 시작해 보세요.':'혼자서도, 친구들과 함께도 할 수 있어요.',[...(window.SOLO?[]:[['친구들과 함께하기',()=>PLAY.lobby(),1]]),['대피 훈련',()=>PLAY.evacMenu(),1],['교정 보물찾기',()=>gameMenu('star'),1],['교실 찾기',()=>gameMenu('room'),1],['동네 한 바퀴',()=>gameMenu('town'),1],['닫기',()=>{}]]); }
function gameMenu(k) { const b=best(KN[k]); modal({room:'교실 찾기',town:'동네 한 바퀴'}[k]??'교정 보물찾기',(k==='town'?`정문에서 출발해 동네 곳곳에 숨은 황금별 ${TQ}개를 힌트를 보고 찾아요. 자전거를 타면 빨라요. 찻길은 횡단보도로 건너요.`:k==='room'?`중앙 현관에서 출발해 교실 ${RQ}곳을 차례로 찾아가요. 문 앞에 도착하면 성공이에요.`:`학교 바깥 곳곳에 숨은 황금별 ${ROUND}개를 힌트를 보고 차례로 찾아요.`)+` 가까워질수록 막대가 빨갛게 차올라요.${b?` 최고 기록은 ${fmt(b)}이에요.`:''}`,[['시작하기',()=>startHunt(false,null,k),1],[k==='room'?'연습 모드 (도착할 곳이 보여요)':'연습 모드 (보물 자리가 보여요)',()=>startHunt(true,null,k)],['닫기',()=>{}]]); }
function startHunt(practice,saved,kind='star') { const o=(kind==='room'?QUEST:kind==='town'?TOWN.spots():SPOTS).map((_,i)=>i); for(let i=o.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[o[i],o[j]]=[o[j],o[i]];} game=saved??{kind,order:kind==='room'?o.slice(0,RQ):practice?o:o.slice(0,kind==='town'?TQ:ROUND),i:0,t:0,practice}; if(!saved) kind==='room'?toWalk(...GATES[0].inn,0):kind==='town'?(toWalk(58.8,-20.8,-Math.PI/2),ride(true)):toWalk(11.5,2,0); showSpot(); }
function showSpot() { const s=T(); star.position.set(s.x,s.y+1.15,s.z); beam.position.set(s.x,20,s.z); $('hint').textContent=s.hint; }
function found() { const s=T(); beep([660,880,1320]); game.i++; if(game.i<game.order.length){pop(`찾았다! ${s.name}`);showSpot();return;}
  star.visible=beam.visible=false; const {t,practice,order,kind}=game; game=null; $('quest').hidden=true; beep([523,659,784,1047,1319]); let msg=practice?`연습으로 ${order.length}곳을 모두 둘러봤어요.`:kind==='room'?`교실 ${order.length}곳을 ${fmt(t)}에 모두 찾아갔어요.`:`황금별 ${order.length}개를 ${fmt(t)}에 모두 찾았어요.`; if(!practice){const b=best(KN[kind]); if(!b||t<b){best(KN[kind],t);msg+=' 새 최고 기록이에요!';}else msg+=` 최고 기록은 ${fmt(b)}이에요.`;}
  modal('다 찾았어요!',msg,[['다시 하기',()=>startHunt(practice,null,kind),1],['계속 걷기',()=>{}],['하늘에서 보기',toSky]]); }
$('skip').onclick=()=>{ if(!game) return; if(game.kind==='room'){const [x,z,,f]=doorSpot(T().r);const c=[[2.2,0],[-2.2,0],[0,2.2],[0,-2.2],[1.7,0],[-1.7,0],[0,1.7],[0,-1.7]].find(([a,b])=>{need(f);return !inBlocked(x+a,z+b,floorY(f))&&!roomAt(f,x+a,z+b);})??[0,0];toWalk(x+c[0],z+c[1],Math.atan2(c[0],c[1]),f);return;} const s=SPOTS[game.order[game.i]]; if(s[4]>=0){toWalk(s[0],s[1]+.1,0,s[4]);return;} if(ins) toWalk(11.5,2,0); for(const [dx,dz] of [[0,3],[3,0],[-3,0],[0,-3],[2,2],[0,2]]) if(!blocked(s[0]+dx,s[1]+dz)){me.x=s[0]+dx;me.z=s[1]+dz;me.y=groundH(me.x,me.z);look.yaw=me.face=Math.atan2(dx,dz);break;} $('view').focus({preventScroll:true}); };

$('bWalk').onclick=()=>modal('어디서 출발할까요?','',[['하늘을 날아서',()=>{game=null;toWalk(11.5,3,0);fly(true);},1],['운동장에서',()=>{game=null;toWalk(11.5,3,0);},1],['학교 안에서',()=>{game=null;toWalk(...GATES[0].inn,0);},1],['교문 밖 동네에서',()=>{game=null;toWalk(58.8,-20.8,-Math.PI/2);},1],['닫기',()=>{}]]); $('bHunt').onclick=huntMenu; $('exit').onclick=toSky; $('iNo').onclick=()=>{sel=null;$('info').hidden=true;if(!skyF)Object.assign(goal,home(0),{yaw:goal.yaw});else if(skyF<0)Object.assign(goal,{dist:Math.max(goal.dist,innerWidth<innerHeight?420:300),pitch:.8});}; $('iIn').onclick=()=>{game=null;toWalk(...INN[sel.id]);}; $('iGo').onclick=()=>{game=null;toWalk(...(sel.room?doorSpot(sel.room):sel.go));};


/* ── 작은 지도 ── */
const mc=$('map').firstElementChild, mg=mc.getContext('2d'); let mapBg;
const MX0=x=>(x+76)/178*340, MZ0=z=>(z+86)/178*340;
function drawMapBg() { mapBg=canvas(340,340,g=>{ g.fillStyle='#9cc07c';g.fillRect(0,0,340,340); const poly=(p,c)=>{g.fillStyle=c;g.beginPath();p.forEach(([x,z],i)=>g[i?'lineTo':'moveTo'](MX0(x),MZ0(z)));g.fill();}, r=(b,c)=>{g.fillStyle=c;g.fillRect(MX0(b[0]),MZ0(b[1]),(b[2]-b[0])*1.91,(b[3]-b[1])*1.91);}; poly(SITE,'#d9cdb4'); poly([[-28.5,-7.5],[49.5,-7.5],[49.5,78],[-28.5,49]],'#ecd3ad'); for(const b of BLOCKS) r(b,'#a24a30'); r(TOWER,'#e8dfa6'); r(GYM,'#d58d5e'); r(LINK,'#a9adac'); r([-25,-12,-7.5,-7.5],'#35b59a'); r([24,-12,47,-7.5],'#35b59a'); r([6,-15,17,-7],'#ffffff'); r([48,-68,54,-58],'#ffb73a'); }); }
const inBg=[], IX=x=>(x+70)/122*340, IZ=z=>(z+74)/122*340, IK=340/122; const MC={class:'#f2a35c',group:'#d9cdf0',office:'#a9d5a8',science:'#f3c6dc',library:'#b5dd62',gym:'#b5dd62',cafe:'#b5dd62',lock:'#c4c4bf'};
function inMap(f) { return inBg[f]??=canvas(340,340,g=>{ g.fillStyle='#dfe9e2';g.fillRect(0,0,340,340); const r=(a,b,c,d,col,line)=>{g.fillStyle=col;g.fillRect(IX(a),IZ(b),(c-a)*IK,(d-b)*IK);if(line){g.strokeStyle='#6b5a4c';g.lineWidth=1.5;g.strokeRect(IX(a),IZ(b),(c-a)*IK,(d-b)*IK);}}; for(const b of SLAB) r(...b,'#fffaf0'); if(f===1||f===2) for(const b of ANNEX) r(...b,'#fffaf0'); for(const q of ROOMS[f]) r(q.x0,q.z0,q.x1,q.z1,MC[q.kind]??'#f6dfa6',1); for(const s of STAIRS) r(s.x0,s.z0,s.x1,s.z1,'#8fc7d8',1); r(EV.x0,EV.z0,EV.x1,EV.z1,'#e8893f',1); g.fillStyle='#33231b';g.font='900 46px "Noto Sans KR",sans-serif';g.fillText(`${f+1}층`,246,326); }); }
const outTown=()=>!ins&&(me.x>57||me.x<-72||me.z>90||me.z<-82||!inside(me.x,me.z,SITE));
function drawMap() { let MX=ins?IX:MX0,MZ=ins?IZ:MZ0; if(outTown()) [MX,MZ]=TOWN.drawMap(mg,me.x,me.z); else mg.drawImage(ins?inMap(cur):mapBg,0,0); if(game?.practice&&(T().f<0?!ins:ins&&T().f===cur)){const t=T(),s=[t.x,t.z];mg.fillStyle='#ffb000';mg.strokeStyle='#fff';mg.lineWidth=3;mg.beginPath();mg.arc(MX(s[0]),MZ(s[1]),9,0,7);mg.fill();mg.stroke();} mg.save(); mg.translate(MX(me.x),MZ(me.z)); mg.rotate(-look.yaw); mg.fillStyle='#1457c9'; mg.strokeStyle='#fff'; mg.lineWidth=4; mg.beginPath(); mg.moveTo(0,-16); mg.lineTo(11,12); mg.lineTo(0,6); mg.lineTo(-11,12); mg.closePath(); mg.stroke(); mg.fill(); mg.restore(); for(const f of HOOK.map) f(mg,MX,MZ); }
const AREAS=[['조회대',2.5,-17,20.5,-1.8],['왼쪽 스탠드',-26,-12.5,-7.5,-7],['오른쪽 스탠드',24,-12.5,47.5,-7],['본관 현관',-22,-24,-4,-17],['국기 게양대',-5,-16.5,2.5,-12],['안뜰',5,-58,33,-26],['놀이터',45,-80,56,-50],['교문',49,-26,57,-10],['뒤편 주차장',-58,-80,-8,-39],['별관',-69,3,-28.5,54],['앞마당',-50,-27,56,-7.5],['뒤뜰',-9,-80,46,-70],['미끄럼틀과 철봉',5,62,37,80],['운동장',-28.5,-7.5,56,88]];
let area='', areaT=0;
function whereAmI() { const a=ins?`${cur+1}층 ${roomAt(cur,me.x,me.z)?.name??stairAt(me.x,me.z)?.name??(me.z>2&&me.z<LINK[1]?'구름다리':me.z>2?'별관 앞 복도':me.z>-34.8&&me.x<-41&&me.x>-49?'서쪽 복도':'복도')}`:outTown()?TOWN.where(me.x,me.z):AREAS.find(a=>me.x>=a[1]&&me.x<=a[3]&&me.z>=a[2]&&me.z<=a[4])?.[0]??''; if(a!==area){area=a;$('here').textContent=a;areaT=2.6;} areaT-=.1; $('here').style.opacity=areaT>0||ins?1:0; act(); }
/* ── 문과 승강기 ── */
let todo=null; function act() { let t=null; if(ins&&Math.hypot(me.x-(EV.x0+1.77),me.z-EV.z0)<2.2) t=['승강기 타기',()=>HOOK.lift()&&lift5()]; for(const f of HOOK.act) t??=f(); todo=t?.[1]; $('act').hidden=!t; if(t) $('act').textContent=t[0]; }
function lift5() { for(const k in key) key[k]=0; modal('몇 층으로 갈까요?',`지금은 ${cur+1}층이에요.`,[...[4,3,2,1,0].filter(f=>f!==cur).map(f=>[`${f+1}층`,()=>toWalk(EV.x0+1.77,EV.z0-1.3,Math.PI,f)]),['그냥 있기',()=>{}]]); }
$('act').onclick=()=>todo?.();

/* ── 자전거: 바깥에서만 탄다 ── */
let riding=false, bikeM=null; $('ride').onclick=()=>ride(!riding);
function ride(on) { if(on&&ins) return; riding=on; if(on&&!bikeM) { bikeM=TOWN.bike(); scene.add(bikeM); } $('ride').textContent=on?'자전거에서 내리기':'자전거 타기'; $('ride').setAttribute('aria-pressed',on); if(bikeM) bikeM.visible=on; if(on) pop('안전모 쓰고 출발!'); }

/* ── 날기 ── 바깥에서만. 건물에 닿으면 저절로 넘어간다 */
let flying=false; const TOP=220;
const landable=(x,z)=>!inFoot(x,z)&&!blocked(x,z);
function fly(on) { if(on===flying||on&&(ins||mode!=='walk')) return; flying=on; liftSet(''); if(on&&riding) ride(false);
  if(on) { me.y+=12; look.do0=look.do; look.d=look.do=11; look.pitch=.42; pop('날아라!'); }
  else { look.do=look.do0??6.4; look.pitch=Math.min(look.pitch,.5); me.vy=0; me.air=true; if(mode==='walk'&&!landable(me.x,me.z)) find: for(let r=1;r<80;r+=1) for(let a=0;a<6.28;a+=.25) { const x=me.x+Math.cos(a)*r, z=me.z+Math.sin(a)*r; if(landable(x,z)) { me.x=x; me.z=z; break find; } } }
  $('lift').hidden=!on; $('jump').hidden=on; $('fly').textContent=on?'착륙하기':'날기'; $('fly').setAttribute('aria-pressed',on); }
$('fly').onclick=()=>fly(!flying);
function stepFly(dt,ix,iz,l) {
  const low=groundH(me.x,me.z)+1.5, v=(22+Math.min(me.y,120)*.45)*(key.run?2:1); let want=0;
  if(l>.12) { want=v*Math.min(1,l); const dir=Math.atan2(-ix,-iz)+look.yaw; me.face=lerpA(me.face,dir,1-Math.exp(-12*dt)); me.dir=dir; if(performance.now()-touched>1200&&!ptr.size) look.yaw+=-ix/Math.max(1,l)*dt*.9; }
  me.spd+=(want-me.spd)*(1-Math.exp(-6*dt)); if(me.spd>.05) { me.x=Math.max(-600,Math.min(900,me.x-Math.sin(me.dir)*me.spd*dt)); me.z=Math.max(-900,Math.min(600,me.z-Math.cos(me.dir)*me.spd*dt)); }
  me.y+=((key.up?1:0)-(key.down?1:0))*24*dt; { const ax=want?-Math.sin(me.dir)*me.spd*.45:0, az=want?-Math.cos(me.dir)*me.spd*.45:0; if([0,.5,1].some(k=>hitCam(me.x+ax*k,me.y-.6,me.z+az*k))) me.y+=55*dt; } me.y=Math.max(low,Math.min(TOP,me.y)); me.vy=0; me.air=true;
  limb['l-1'].rotation.x=limb.l1.rotation.x=.25; limb['a-1'].rotation.x=limb.a1.rotation.x=2.9; hero.position.set(me.x,me.y,me.z); hero.rotation.y=me.face; blob.position.set(me.x,groundH(me.x,me.z)+.03,me.z); blob.scale.setScalar(.4);
  show(); marks.forEach(m=>m.visible=false); size+=(1-size)*(1-Math.exp(-5*dt)); look.d+=(look.do-look.d)*(1-Math.exp(-4*dt)); }

/* ── 움직임 ── */
const lerpA=(a,b,t)=>a+Math.atan2(Math.sin(b-a),Math.cos(b-a))*t;
function stepWalk(dt) {
  let ix=(key.r?1:0)-(key.l?1:0)+stick.x, iz=(key.b?1:0)-(key.f?1:0)+stick.y; if(noInput||HOOK.frozen()) ix=iz=0; const l=Math.hypot(ix,iz); let want=0;
  const canFly=!ins&&!game&&!HOOK.split&&$('strip').hidden&&$('mpBar').hidden; $('fly').hidden=!canFly; if(flying&&!canFly) fly(false); if(flying) { $('ride').hidden=true; for(const f of HOOK.step) f(dt); stepFly(dt,ix,iz,l); return; }
  if (l>.12) { const a=Math.min(1,l); want=(key.run?9.5:stick.x||stick.y?3+a*5:5.6)*(a)*(ins?.8:riding?1.9:1)*HOOK.speed(); const dir=Math.atan2(-ix,-iz)+look.yaw; me.face=lerpA(me.face,dir,1-Math.exp(-12*dt)); me.dir=dir; if(performance.now()-touched>1200&&!ptr.size) look.yaw+=-ix/Math.max(1,l)*dt*.9; }
  me.spd+=(want-me.spd)*(1-Math.exp(-10*dt));
  if (me.spd>.05) { const n=Math.ceil(me.spd*dt/.2); for(let k=0;k<n;k++){ const d=me.spd*dt/n, dx=-Math.sin(me.dir)*d, dz=-Math.cos(me.dir)*d, ok=(x,z)=>!Bl(x,z)&&Hh(x,z)-me.y<.55; if(ok(me.x+dx,me.z+dz)){me.x+=dx;me.z+=dz;} else if(ok(me.x+dx,me.z)) me.x+=dx; else if(ok(me.x,me.z+dz)) me.z+=dz; } }
  const g0=Hh(me.x,me.z), g=g0===Infinity?me.y:g0; me.vy-=17*dt; let y=me.y+me.vy*dt; if(y<=g||(!me.air&&y-g<.5)){ if(g>me.y&&!me.air) y=me.y+Math.min(g-me.y,dt*5.5); else if(!me.air&&me.y-g>.02) y=Math.max(g,me.y-dt*5.5); else y=g; me.vy=0; if(me.air&&y<=g){me.air=false;y=g;} } else me.air=true; me.y=y;
  // 문을 지나면 안팎이 저절로 바뀐다
  if(ins?cur===0&&!inFoot(me.x,me.z):inFoot(me.x,me.z)) { ins=!ins; cur=0; }
  { const close=ins||low()&&doors.some(d=>Math.hypot(me.x-d.x,me.z-d.z)<5.5), want=close?look.di:look.do; look.d+=(want-look.d)*(1-Math.exp(-4*dt)); size+=((ins?.8:1)-size)*(1-Math.exp(-5*dt)); }
  if(!ins) show(); marks.forEach((m,i)=>m.visible=!ins&&Math.hypot(me.x-GATES[i].out[0],me.z-GATES[i].out[1])>8);
  if(ins){ const c=floorOf(me.y); if(c!==cur){cur=c;} show(); if(y>floorY(cur)+1.5&&me.air&&!stairAt(me.x,me.z)) me.vy=Math.min(me.vy,0); }
  me.step+=me.spd*dt*2.3; const sw=Math.min(1,me.spd/5)*.85, s=me.air?.8:Math.sin(me.step)*sw;
  limb['l-1'].rotation.x=s; limb.l1.rotation.x=-s; limb['a-1'].rotation.x=me.air?2.4:-s; limb.a1.rotation.x=me.air?2.4:s;
  hero.position.set(me.x,me.y+Math.abs(Math.sin(me.step))*.05*sw,me.z); hero.rotation.y=me.face; blob.position.set(me.x,g+.03,me.z); blob.scale.setScalar(Math.max(.4,1-(me.y-g)*.3));
  if(riding) { if(ins||HOOK.split) ride(false); else { const p=me.step*.55,q=.75; limb['l-1'].rotation.x=-.7+Math.sin(p)*q*.6; limb.l1.rotation.x=-.7-Math.sin(p)*q*.6; limb['a-1'].rotation.x=limb.a1.rotation.x=-1.05; hero.position.y=me.y+.36; bikeM.visible=hero.visible; bikeM.position.set(me.x,me.y,me.z); bikeM.rotation.y=me.face+Math.PI; } }
  $('ride').hidden=ins||!!HOOK.split;
  for(const f of HOOK.step) f(dt);
  if (game) { game.t+=dt; const s=T(), d=Math.hypot(me.x-s.x,me.z-s.z); star.rotation.y+=dt*2; star.position.y=s.y+1.15+Math.sin(game.t*3)*.12; star.visible=beam.visible=false; if(s.f<0?!ins:ins&&s.f===cur){star.visible=game.kind!=='room'||game.practice;beam.visible=game.practice&&!ins;} if(star.visible||game.kind==='room') if((s.f<0?!ins:ins&&s.f===cur)&&(d<1.5||s.r&&roomAt(cur,me.x,me.z)===s.r)) found(); }
}
const hitIn=(x,y,z)=>{ if(hitRect(x,z,.12,IN.walls[cur])||hitRect(x,z,.12,IN.stair.filter((_,i)=>i%4!==3))) return true; if(stairAt(x,z)) return y>me.y+2.75; const hi=cur===2&&z>GYM[1]?5.2:CEIL-.18; return y>floorY(cur)+hi||y<floorY(cur)+.2; };
const hitCam=(x,y,z)=>{ if(y<groundH(x,z)+.25) return true; if((x>66||x<-76||z>90||z<-84)||!inside(x,z,SITE)) return TOWN.hit(x,y,z); if(z>-12.9&&z<-6.9&&y>PLAZA+2&&y<PLAZA+3.8&&(x>-25.7&&x<-6.8||x>23.3&&x<47.7)) return true; const top=y<ROOF+1; if(top) for(const b of BLOCKS) if(x>b[0]-.3&&x<b[2]+.3&&z>b[1]-.3&&z<b[3]+.3) return true; for(const b of [TOWER,LINK]) if(y<18&&x>b[0]-.3&&x<b[2]+.3&&z>b[1]-.3&&z<b[3]+.3) return true; return y<14.5&&x>GYM[0]-.3&&x<GYM[2]+.3&&z>GYM[1]-.3&&z<GYM[3]+.3&&(y>3.9||x<-46.2); };
// 카메라가 부딪히는 곳: 문 통로는 비어 있고, 1층은 안팎 벽을 함께 본다
const hitU=(x,y,z)=>{ if(ins&&cur>0) return hitIn(x,y,z); if(y<PLAZA+DOOR_H-.08&&y>PLAZA+.2&&inPass(x,z,.12)) return false; if(inFoot(x,z)) return ins||y<PLAZA+CEIL-.18?hitIn(x,y,z):true; if(inRect(x,z,[-21.3,-24.3,-4.7,-20.5])&&y<PLAZA+4.5) return true; return hitCam(x,y,z)||ins&&hitRect(x,z,.12,IN.walls[0]); };
let camD=6.4, lift=0, size=1;
function moveCam(dt) {
  if (mode==='sky') { skyKeys(dt); const k=1-Math.exp(-5*dt); for(const q of ['yaw','pitch','dist','tx','ty','tz']) orbit[q]+=(goal[q]-orbit[q])*k; const c=Math.cos(orbit.pitch); cam.position.set(orbit.tx+Math.sin(orbit.yaw)*c*orbit.dist,orbit.ty+Math.sin(orbit.pitch)*orbit.dist,orbit.tz+Math.cos(orbit.yaw)*c*orbit.dist); const P=cam.position, over=[...BLOCKS,TOWER,LINK,GYM].some(b=>P.x>b[0]-4&&P.x<b[2]+4&&P.z>b[1]-4&&P.z<b[3]+4); lift+=((over?Math.max(0,ROOF+6-P.y):0)-lift)*k; if(!skyF) P.y=Math.max(P.y+lift,4); { const far=orbit.dist>300; scene.fog.near=far?orbit.dist*1.1:170; scene.fog.far=far?orbit.dist+1500:620; } cam.lookAt(orbit.tx,orbit.ty,orbit.tz); dial(); }
  else { const hi=flying?me.y:0; scene.fog.near=170+hi*4; scene.fog.far=620+hi*10; const hx=me.x,hy=me.y+1.55+(1-size)*.85,hz=me.z,c=Math.cos(look.pitch),vx=Math.sin(look.yaw)*c,vy=Math.sin(look.pitch),vz=Math.cos(look.yaw)*c; let d=look.d; const side=!ins&&TOWN.out(hx,hz); for(let s=.6;!flying&&s<=look.d;s+=.12) if(hitU(hx+vx*s,hy+vy*s,hz+vz*s)||!ins&&fenceCut(side,hx+vx*s,hy+vy*s,hz+vz*s)){d=Math.max(ins?.55:.9,s-(ins?.14:.35));break;} camD=d<camD?d:camD+(d-camD)*(1-Math.exp(-4*dt)); cam.position.set(hx+vx*camD,hy+vy*camD,hz+vz*camD); cam.lookAt(hx,hy+.25,hz); hero.visible=camD>(ins?1.75:1.1); hero.scale.setScalar(size); show(); { const k=(ins&&cur>0||inFoot(cam.position.x,cam.position.z))?1:0; if(Math.abs(k-inK)>.002) light(inK+(k-inK)*(1-Math.exp(-3.5*dt))); } }
  sky.position.copy(cam.position); followSun();
}
function waveFlags(t) { for(const [i,f] of world.flags.entries()){const p=f.geometry.attributes.position; for(let k=0;k<p.count;k++){const x=p.getX(k); p.setZ(k,Math.sin(x*3.4-t*4.2+i)*.13*x);} p.needsUpdate=true; f.geometry.computeVertexNormals();} }

const getCtx=()=>({me:{...me},look:{...look},ins,cur,camD,size,inK,cam:cam.position.clone()});
function setCtx(c) { Object.assign(me,c.me); Object.assign(look,c.look); ins=c.ins; cur=c.cur; camD=c.camD; size=c.size; cam.position.copy(c.cam); shown=''; light(c.inK); }
let last=0, hud=0, slow=0, frames=0;
function frame(dt,now) { if(HOOK.split) { HOOK.split(dt,now); return; } for(const f of HOOK.frame) f(dt,now); if(!$('modal').hidden) dt=Math.min(dt,.05); if(mode==='walk'&&$('modal').hidden) stepWalk(dt); moveCam(dt); moveDoors(dt); if(!calm) waveFlags(now/1000); world.clouds.rotation.y+=calm?0:dt*.002;
  hud-=dt; if(mode==='walk'&&hud<=0){hud=.1;drawMap();whereAmI(); if(game){const s=T(),d=Math.hypot(me.x-s.x,me.z-s.z)+(s.f<0?(ins?30:0):ins?Math.abs(s.f-cur)*22:30),h=Math.max(.04,1-d/(game.kind==='town'?420:85)),i=$('heat').firstElementChild; i.style.width=h*100+'%'; i.style.background=h>.86?'#e23f2c':h>.68?'#f28a2b':h>.45?'#f0c23a':'#5aa9dc'; $('heatT').textContent=h>.86?'바로 근처예요!':h>.68?'가까워요':h>.45?'조금 더 가 봐요':'아직 멀어요'; $('qN').textContent=`${game.practice?'연습 ':game.kind==='room'?'교실 ':'보물 '}${game.i+1}/${game.order.length}`; $('qT').textContent=fmt(game.t);}}
  TOWN.tick(dt,mode==='walk'?me.x:orbit.tx,mode==='walk'?me.z:orbit.tz,mode==='walk'&&!flying,mode==='sky'&&(skyF<0||orbit.dist>300)||flying&&me.y>70,mode==='walk'&&!ins&&!flying?me:null,mode==='sky'?skyF<1&&orbit.dist<115:!flying||me.y<55);
  renderer.render(scene,cam); if(mode==='sky') placeTags(); }
function loop(now) { requestAnimationFrame(loop); const raw=(now-last)/1000; last=now; if(raw>.03&&raw<.5) slow++; if(++frames===90){ if(slow>45){ if(ratio>1){ratio=Math.max(1,ratio-.35);renderer.setPixelRatio(ratio);resize();} else if(slow>70) SURF.simple(); } slow=frames=0; } frame(Math.min(raw,.05),now); }

function boot(saved) {
  try { world=buildSchool(scene); } catch(e) { console.error(e); fail('모형을 만드는 중에 문제가 생겼어요. 새로고침해 주세요.'); return; }
  window.APP.world=world; setTime(saved?.time??0); setFest(!!saved?.fest); drawMapBg(); mkTags(); markF(); addEventListener('resize',resize); resize(); Object.assign(goal,home(-1)); Object.assign(orbit,home(-1)); orbit.dist*=1.12; $('headP').textContent=guide(-1);
  if (saved?.mode==='walk') { if(saved.game) game=saved.game; toWalk(...saved.at,saved.f??-1); if(game) startHunt(game.practice,game); }
  for(const f of window.APP.ready) f(saved);
  renderer.compile(scene,cam); $('load').style.opacity=0; $('load').style.pointerEvents='none'; setTimeout(()=>$('load').remove(),600);
  window.__t={frame,me,look,orbit,goal,cam,renderer,scene,doors,toWalk,toSky,setFloor,doorSpot,need,show,QUEST,get ins(){return ins},get cur(){return cur},T,pick,startHunt,SPOTS,setTime,setFest,key,get world(){return world},get game(){return game}}; // 점검용
  if (!window.__still) requestAnimationFrame(t=>{last=t;loop(t);});
}
window.APP={ $, scene, cam, renderer, me, look, key, stick, HOOK, SPOTS, ready:[], onTime, modal, pop, beep, best, fmt, toWalk, toSky, stepWalk, moveCam, moveDoors, waveFlags, show, need, light, getCtx, setCtx, setTime, setFest, setAvatar, doorSpot, inMap, remakeQuest, resize, star, world:null, coarse, calm, lift5,
  get mode(){return mode}, get ins(){return ins}, get cur(){return cur}, get time(){return time}, get hero(){return hero}, set hero(b){body=b;hero=b.g;limb=b.limb;}, get body(){return body}, get myAv(){return myAv}, get QUEST(){return QUEST}, get mapBg(){return mapBg}, get game(){return game}, set game(g){game=g}, set noInput(v){noInput=v}, set noShadow(v){noShadow=v}, get audio(){beep([]);return ac}, inBgClear(){inBg.length=0;}, get riding(){return riding}, ride, get modalOpen(){return !$('modal').hidden}, get sel(){return sel} };
window.claude?.hot?.snapshot?.(()=>({mode,time,fest:!!world?.fest.visible,at:[me.x,me.z,look.yaw],f:ins?cur:-1,game}));
const start=d=>{ let done; const go=()=>{ if(done) return; done=1; setTimeout(()=>boot(d),30); }; setTimeout(go,2500); Promise.all(['900 40px "Noto Sans KR"'].map(f=>document.fonts?.load(f,'시흥도원초등학교즐거운'))).then(go,go); };
window.claude?.hot?.ready ? window.claude.hot.ready(start) : start(window.claude?.hot?.data);
}
