/* 함께하기: 방, 술래잡기, 팀 보물찾기, 대피 훈련, 4화면 연습
   모두 한 가지 엔진으로 돈다. 각자는 자기 상태만 알리고, 방장 화면이 판을 진행한다.
   통신은 LINK 하나만 바꾸면 다른 서버로 옮길 수 있다: {me, list(), set(patch), leave()} */
'use strict';
const PLAY = (() => {
  const A=APP, {$, me, look, HOOK}=A, V3=THREE.Vector3;
  const TEAMS=[['빨강','#e4483a'],['파랑','#3f8fd0'],['노랑','#e8b01c'],['초록','#3f9a55'],['보라','#8a55c0'],['주황','#f0802a']];
  const SAY=['안녕!','이쪽이야!','도와줘!','잘했어!','모여라!','미안해!'];
  const ZF=[-27.2,-7,48.6,72];                       // 술래잡기 운동장 구역
  const CAP=30;
  let kind='', link=null, locals=[], active=0, all=false, ghosts=new Map(), g=null, seen={}, k={}, hostId='', t=0, sendT=0, field=null, fieldKey='', hazards=[], trail=[], code='', rawG=null;
  const on=()=>!!kind, isHost=()=>kind!=='room'||hostId===link?.me;
  const L=()=>locals[active];                        // 지금 조종하는 사람
  const r2=v=>Math.round(v*100)/100;

  /* ── 보물 자리: 바깥 + 교실 문 안쪽 ── */
  const stars=()=>[...A.SPOTS.map(s=>({x:s[0],z:s[1],f:s[4]??-1,n:s[3]})),...A.QUEST.map(r=>{const [x,z]=frameOf(r).at(doorsOf(r)[0],1);return {x,z,f:r.f,n:`${r.f+1}층 ${r.name}`};}),...TOWN.spots().map(s=>({x:s[0],z:s[1],f:-1,n:s[3],tw:1}))];
  const starY=s=>s.f<0?groundH(s.x,s.z):floorY(s.f);

  /* ── 다른 사람 모습 ── */
  function ghost(p) { let o=ghosts.get(p.id); const vest=g&&g.kind==='tag'&&g.ph!=='end'?(g.it.includes(p.id)?'#d8232f':'#3f8fd0'):p.team!=null&&g?.kind==='team'?TEAMS[p.team][1]:undefined, sig=p.a+'|'+(vest||'')+'|'+p.n;
    if(o&&o.sig!==sig) { drop(p.id,o); o=null; }
    if(!o) { const b=makeAvatar(avDecode(p.a),vest), n=nameSprite(p.n||'친구',vest??'#33231b'); b.g.add(n); A.scene.add(b.g); o={b,n,sig,x:p.x,y:p.y,z:p.z,face:p.face,step:0,spd:0}; ghosts.set(p.id,o); }
    return o; }
  function drop(id,o=ghosts.get(id)) { if(!o) return; A.scene.remove(o.b.g); o.n.userData.free(); o.b.dispose(); if(o.say) o.say.userData.free(); ghosts.delete(id); }
  function moveGhost(o,p,dt) { const d=Math.hypot(p.x-o.x,p.z-o.z); if(d>9||Math.abs(p.y-o.y)>4) { o.x=p.x;o.y=p.y;o.z=p.z; } const q=1-Math.exp(-9*dt), nx=o.x+(p.x-o.x)*q, nz=o.z+(p.z-o.z)*q, v=Math.hypot(nx-o.x,nz-o.z)/Math.max(dt,.001); o.spd+=(Math.min(9,v)-o.spd)*.25; o.x=nx;o.z=nz;o.y+=(p.y-o.y)*(1-Math.exp(-14*dt)); o.face+=Math.atan2(Math.sin(p.face-o.face),Math.cos(p.face-o.face))*q; o.step+=o.spd*dt*2.3; o.b.pose(o.step,o.spd,false); o.b.g.position.set(o.x,o.y,o.z); o.b.g.rotation.y=o.face; o.b.g.scale.setScalar(p.f<0?1:.8); if(p.b&&!o.bk){o.bk=TOWN.bike();o.bk.rotation.y=Math.PI;o.bk.position.y=-.36;o.b.g.add(o.bk);} if(o.bk) o.bk.visible=!!p.b; if(p.b) o.b.g.position.y+=.36;
    const e=p.e; if(e&&e[1]!==o.eT) { o.eT=e[1]; if(o.say){o.b.g.remove(o.say);o.say.userData.free();} o.say=nameSprite(SAY[e[0]]??'','#ffffff','#33231b'); o.say.position.y=2.45; o.say.scale.multiplyScalar(1.15); o.b.g.add(o.say); o.sayT=2.6; } if(o.say&&(o.sayT-=dt)<0){o.b.g.remove(o.say);o.say.userData.free();o.say=null;} }
  // 지금 화면에서 보이는 사람인지 (다른 층 사람은 숨긴다)
  const visible=p=>p.f<0?!(A.ins&&A.cur>0&&false):A.ins?p.f===A.cur:p.f===0&&Math.hypot(p.x-me.x,p.z-me.z)<30;

  /* ── 사람 목록 ── */
  const mine=P=>({id:P.id,n:P.n,a:P.a,team:P.team,x:P.c?P.c.me.x:me.x,y:P.c?P.c.me.y:me.y,z:P.c?P.c.me.z:me.z,face:P.c?P.c.me.face:me.face,f:P.c?(P.c.ins?P.c.cur:-1):(A.ins?A.cur:-1),c:P.claims,e:P.e,j:P.j,local:true,P});
  function people() { if(kind==='split'||kind==='solo') return locals.map((P,i)=>{ if(kind==='split'&&i!==active&&P.c) return mine(P); const c=P.c; P.c=null; const m=mine(P); P.c=c; return i===active||kind==='solo'?m:mine(P); });
    const out=[]; for(const q of link.list()) { if(q.id===link.me) { out.push(mine(locals[0])); continue; } const s=q.s; if(!Array.isArray(s.p)||!s.p.every(Number.isFinite)) continue; out.push({id:q.id,n:String(s.n??'친구').slice(0,8),a:s.a,team:Number.isInteger(s.t)&&s.t>=0&&s.t<TEAMS.length?s.t:0,x:s.p[0],y:s.p[1],z:s.p[2],face:s.p[3],f:s.p[4],c:Array.isArray(s.c)?s.c:[],e:Array.isArray(s.e)?s.e:null,j:+s.j||0,h:+s.h||0,b:!!s.b,g:s.g,k:s.k}); } return out; }

  /* ── 방 연결 ── */
  async function roomLink(name) { const room=await (window.claude?.use?.('room')??null); if(!room) return null; let ch; try { ch=await room.join('dowon-'+name); } catch(e) { return {error:e?.code||'x'}; }
    const o={ me:null, name, alive:true, list:()=>ch.peers().filter(p=>p.kind!=='agent').map(p=>({id:p.peer,s:p.presence||{}})), set:p=>ch.presence(p).catch(()=>{}), leave:()=>{o.alive=false;return ch.leave().catch(()=>{});} };
    for(let i=0;i<60&&!o.me;i++) { o.me=ch.peers().find(p=>p.sameTab)?.peer??null; if(!o.me) await new Promise(r=>setTimeout(r,100)); } ch.onConnection?.(c=>{ if(!c&&o.alive) setTimeout(()=>{ if(o.alive&&!ch.connected()) A.pop('연결을 다시 잇는 중이에요'); },2500); }); return o.me?o:null; }
  const myName=v=>{ try { if(v!==undefined) localStorage.setItem('dowon3d-name',v); return localStorage.getItem('dowon3d-name')||''; } catch { return v||''; } };
  const nick=()=>['씩씩한','재빠른','웃는','용감한','반짝이는','느긋한'][Math.floor(Math.random()*6)]+' '+['토끼','다람쥐','고래','부엉이','여우','거북이'][Math.floor(Math.random()*6)];

  function lobby() { $('lobby').hidden=false; $('lbName').value=myName()||nick().slice(0,8); $('lbMsg').textContent=''; $('lbCode').value=''; }
  $('lbX').onclick=()=>$('lobby').hidden=true;
  $('lbSplit').onclick=()=>{ $('lobby').hidden=true; startSplit(); };
  async function enter(make) { const name=$('lbName').value.trim().slice(0,8)||nick().slice(0,8); myName(name); let c=make?String(1000+Math.floor(Math.random()*9000)):$('lbCode').value.trim(); if(!/^\d{4}$/.test(c)) { $('lbMsg').textContent='방 번호 네 자리를 넣어 주세요.'; return; }
    for(const b of ['lbMake','lbJoin']) $(b).disabled=true; $('lbMsg').textContent=make?'방을 만드는 중이에요.':'방에 들어가는 중이에요.'; let l=await roomLink(c); for(let i=0;make&&i<6&&l&&!l.error&&l.list().length>1;i++) { l.leave(); c=String(1000+Math.floor(Math.random()*9000)); l=await roomLink(c); } for(const b of ['lbMake','lbJoin']) $(b).disabled=false;
    if(!l||l.error) { $('lbMsg').textContent=!l?'여기서는 다른 사람과 연결할 수 없어요. 클로드에 로그인한 화면에서 열어 주세요. 혼자 연습은 할 수 있어요.':l.error==='full'?`이 방은 ${CAP}명이 꽉 찼어요.`:'방에 들어가지 못했어요. 잠시 뒤 다시 해 주세요.'; return; }
    if(!make) { await new Promise(r=>setTimeout(r,1500)); const n=l.list().length; if(n<2) { l.leave(); $('lbMsg').textContent=`${c}번 방에 아직 아무도 없어요. 번호를 확인해 주세요.`; return; } if(n>CAP) { l.leave(); $('lbMsg').textContent=`이 방은 ${CAP}명이 꽉 찼어요.`; return; } }
    leave(); kind='room'; link=l; code=c; locals=[{id:l.me,n:name,a:avEncode(A.myAv),team:Math.floor(Math.random()*4),claims:[],e:null,j:Date.now(),h:make?1:0,sent:''}]; $('lobby').hidden=true; hostId=make?l.me:''; A.game=null; A.toWalk(11.5+(Math.random()-.5)*8,6+Math.random()*6,0); enterUI(); if(make) A.modal(`방 번호 ${c}`,'친구들이 이 번호를 넣으면 들어올 수 있어요. 오른쪽 위 방 단추에서 놀이를 시작하세요.',[['좋아요',()=>{},1]]); }
  $('lbMake').onclick=()=>enter(true); $('lbJoin').onclick=()=>enter(false); $('lbCode').addEventListener('keydown',e=>{if(e.key==='Enter')enter(false);});

  function leave() { if(!on()) return; link?.leave?.(); link=null; for(const id of [...ghosts.keys()]) drop(id); if(kind==='split') stopSplit(); clearHaz(); g=null; k={}; kind=''; locals=[]; seen={}; A.renderer.setScissorTest(false); for(const i of ['mpBar','mpPanel','strip','sayBox','split']) $(i).hidden=true; $('map').hidden=false; starPool.forEach(s=>s.visible=false); guide.visible=false; applyVest(); }
  HOOK.exit.push(leave);

  /* ── 화면 위 단추 ── */
  function enterUI() { $('mpBar').hidden=kind==='solo'; $('sayBox').hidden=kind==='solo'; $('mpPanel').hidden=true; bar(); }
  function bar() { const n=kind==='room'?link.list().length:locals.length; $('mpBar').textContent=kind==='room'?`방 ${code} · ${n}명`:'연습 방 · 4명'; }
  $('mpBar').onclick=()=>{ $('mpPanel').hidden=!$('mpPanel').hidden; if(!$('mpPanel').hidden) panel(); };
  function panel() { const P=people(), list=$('mpList'); list.replaceChildren(...P.map(p=>{const d=document.createElement('div'); const i=document.createElement('i'); i.style.background=TEAMS[p.team??0][1]; const s=document.createElement('span'); s.textContent=p.n+(p.id===(kind==='room'?hostId:locals[0].id)?' (방장)':'')+(p.local&&kind==='room'?' (나)':''); d.append(i,s); if(isHost()&&!p.local) { const b=document.createElement('button'); b.textContent='내보내기'; b.onclick=()=>{ k.out=[...(k.out||[]),p.id].slice(-40); push(); panel(); }; d.append(b); } return d;})); $('mpHost').hidden=!isHost(); $('mpWait').hidden=isHost(); $('mpFz').textContent=k.fz?'다시 움직이기':'모두 멈춤'; $('mpEnd').hidden=!g; $('mpT').textContent=kind==='room'?`방 번호 ${code}`:'혼자 하는 연습 방'; }
  $('mpX').onclick=()=>$('mpPanel').hidden=true; $('mpLeave').onclick=()=>{ $('mpPanel').hidden=true; const s=kind==='split'; leave(); if(s) A.toWalk(11.5,3,0); };
  $('mpFz').onclick=()=>{ k.fz=k.fz?0:1; push(); panel(); }; $('mpCall').onclick=()=>{ const m=people().find(p=>p.id===L().id); k.call=[Date.now(),r2(m.x),r2(m.z),m.f]; push(); A.pop('모두 불러 모았어요'); }; $('mpEnd').onclick=()=>{ g=null; push(); panel(); };
  $('mpTag').onclick=()=>pickTag(); $('mpTeam').onclick=()=>pickTeam(); $('mpEvac').onclick=()=>evacMenu();
  $('sayBox').replaceChildren(...SAY.map((s,i)=>{const b=document.createElement('button');b.textContent=s;b.onclick=()=>{ for(const P of all?locals:[L()]) P.e=[i,Date.now()]; $('sayBox').classList.remove('open'); };return b;})); { const b=document.createElement('button'); b.className='tog'; b.textContent='말하기'; b.onclick=()=>$('sayBox').classList.toggle('open'); $('sayBox').prepend(b); }

  /* ── 방장: 놀이 시작 ── */
  const nid=()=>(g?.id??Math.floor(Math.random()*1e5))+1;
  function begin(x) { g={id:nid(),ph:'ready',l:5,...x}; k.fz=0; $('mpPanel').hidden=true; push(); }
  function push() { if(kind==='room'&&isHost()) link.set({g:g??null,k:Object.keys(k).length?k:null,h:locals[0].h||(locals[0].h=1)}); }
  function pickTag() { A.modal('술래잡기','술래(빨간 조끼)에게 잡히면 나도 술래가 돼요. 끝까지 남으면 이겨요. 처음 5초는 도망갈 시간이에요.',[['운동장에서 2분',()=>tag('field',120),1],['학교 전체에서 4분',()=>tag('all',240),1],['그만두기',()=>{}]]); }
  function tag(z,len) { const P=people(); if(P.length<2) { A.pop('두 명부터 할 수 있어요'); return; } const n=Math.max(1,Math.round(P.length/8)), it=[...P].sort(()=>Math.random()-.5).slice(0,n).map(p=>p.id); begin({kind:'tag',z,len,it,s:Math.floor(Math.random()*1e4)}); }
  function pickTeam() { A.modal('팀 보물찾기','팀끼리 힘을 모아 황금별을 먼저 찾아요. 조끼 색이 우리 팀이에요.',[...[2,4,6].map(n=>[`${n}팀, 바깥에서`,()=>team(n,false),n===4]),['4팀, 학교 전체에서',()=>team(4,true),1],['4팀, 동네 전체에서',()=>team(4,'town'),1],['그만두기',()=>{}]]); }
  function team(n,inside) { const S=stars(), out=S.map((s,i)=>i).filter(i=>S[i].f<0&&!S[i].tw), tw=S.map((s,i)=>i).filter(i=>S[i].tw), inn=S.map((s,i)=>i).filter(i=>S[i].f>=0), sh=a=>a.sort(()=>Math.random()-.5); begin({kind:'team',tm:n,tw:inside==='town'?1:0,len:inside==='town'?600:inside?420:240,st:inside==='town'?[...sh(tw),...sh(out).slice(0,2)]:inside?[...sh(out).slice(0,8),...sh(inn).slice(0,16)]:sh(out).slice(0,14),got:{},ord:sh(people().map(p=>p.id))}); }

  /* ── 대피 훈련 ── */
  const GOALP=[11,30], HAZN=['서쪽 계단','가운데 계단','동쪽 계단',...GATES.map(q=>q.name)];
  const hazRect=i=>i<3?[STAIRS[i].x0,STAIRS[i].z0,STAIRS[i].x1,STAIRS[i].z1]:GATES[i-3].pass;
  const classes=()=>ROOMS.flat().filter(r=>/^(class|group|kinder)$/.test(r.kind)&&r.name);
  function evacMenu() { const cs=classes().filter(r=>r.kind==='class'), go=(r,pr)=>evac(r,pr); if(!on()) { A.modal('대피 훈련','교실에서 비상벨이 울려요. 불이 난 계단을 피해 운동장 가운데로 대피해요. 끝나면 내가 간 길과 가장 짧은 길을 비교해 줘요.',[['시작하기',()=>go(cs[Math.floor(Math.random()*cs.length)],0),1],['우리 반 고르기',()=>A.modal('어느 교실에서 출발할까요?','',[...cs.map(r=>[r.name,()=>go(r,0)]),['그만두기',()=>{}]])],['연습 모드 (대피로가 보여요)',()=>go(cs[Math.floor(Math.random()*cs.length)],1)],['닫기',()=>{}]]); }
    else A.modal('다 함께 대피 훈련','모두 같은 교실에서 출발해 운동장 가운데로 대피해요.',[['시작하기',()=>go(cs[Math.floor(Math.random()*cs.length)],0),1],['교실 고르기',()=>A.modal('어느 교실에서 출발할까요?','',[...cs.map(r=>[r.name,()=>go(r,0)]),['그만두기',()=>{}]])],['연습 모드 (대피로가 보여요)',()=>go(cs[0],1)],['그만두기',()=>{}]]); }
  function evac(r,pr) { $('load2').textContent='대피로를 살피는 중'; $('load2').hidden=false; setTimeout(()=>{ if(!on()) { kind='solo'; locals=[{id:'me',n:'나',a:avEncode(A.myAv),team:0,claims:[],e:null,j:0}]; active=0; hostId='me'; A.game=null; if(A.mode!=='walk') A.toWalk(11,3,0); enterUI(); }
      const [sx,sz]=startSpot(r); let bl; for(let n=0;n<12;n++) { const st=[0,1,2].sort(()=>Math.random()-.5).slice(0,1+Math.floor(Math.random()*2)), dr=[3,4,5,6,7].sort(()=>Math.random()-.5).slice(0,Math.floor(Math.random()*3)); bl=[...st,...dr]; buildField(bl); if(distAt(sx,sz,floorY(r.f))<Infinity) break; bl=[0]; buildField(bl); }
      $('load2').hidden=true; $('load2').textContent='층을 여는 중'; begin({kind:'evac',r:[r.f,ROOMS[r.f].indexOf(r)],bl,len:240,fin:{},pr:pr?1:0,l:4}); },40); }
  const startSpot=r=>frameOf(r).at(doorsOf(r)[0],1.1);

  /* 길 찾기: 도착점에서 거꾸로 퍼뜨린 거리표 하나로 최단 거리와 안내를 모두 얻는다 */
  const G=.5, keyOf=(i,j,h)=>((i+300)*1000+(j+400))*64+Math.round((h+.3)/.34);
  const hazHit=(x,z,bl,m=.3)=>bl.some(i=>{const r=hazRect(i);return x>r[0]-m&&x<r[2]+m&&z>r[1]-m&&z<r[3]+m;});
  function stand(x,z,h,bl) { if(hazHit(x,z,bl,.62)) return Infinity; const up=h>PLAZA+1.2; if(!up&&inPass(x,z,.36)) return PLAZA; if(up||inFoot(x,z)) return inBlocked(x,z,h)?Infinity:inH(x,z,h); return !inside(x,z,SITE)||blocked(x,z)?Infinity:groundH(x,z); }
  const tight=(x,z,h)=>(h>PLAZA+1.2||inFoot(x,z))?(inPass(x,z,.7)?0:inBlocked(x,z,h,.55)?.45:0):inPass(x,z,.7)?0:blocked(x,z,.8)?.45:0;
  function buildField(bl) { const kk=bl.join(','); if(fieldKey===kk&&field) return; for(let f=0;f<FLOORS;f++) A.need(f); A.show(); const D=new Map(), W=new Map(), buckets=[[]], i0=Math.round(GOALP[0]/G), j0=Math.round(GOALP[1]/G); D.set(keyOf(i0,j0,0),0); buckets[0].push([i0,j0,groundH(...GOALP),0]);
    for(let b=0;b<buckets.length;b++) { const q=buckets[b]; if(!q) continue; for(let n=0;n<q.length;n++) { const [i,j,h,d]=q[n]; if(D.get(keyOf(i,j,h))<d-1e-6) continue; for(let a=-1;a<=1;a++) for(let c=-1;c<=1;c++) { if(!a&&!c) continue; const x=(i+a)*G, z=(j+c)*G, h2=stand(x,z,h,bl); if(h2===Infinity||Math.abs(h2-h)>.54) continue; if(a&&c&&(stand(x,j*G,h,bl)===Infinity||stand(i*G,z,h,bl)===Infinity)) continue; const key=keyOf(i+a,j+c,h2), old=D.get(key), nd0=d+G*(a&&c?1.4142:1); if(old!==undefined&&nd0>=old) continue; const nd=nd0+(W.get(key)??(W.set(key,tight(x,z,h2)),W.get(key))); if(nd<(D.get(key)??Infinity)-1e-6) { D.set(key,nd); const bi=Math.floor(nd*2); (buckets[bi]??=[]).push([i+a,j+c,h2,nd]); } } } buckets[b]=null; }
    field=D; fieldKey=kk; }
  function cell(x,z,h) { let best=null; const i=Math.round(x/G), j=Math.round(z/G); for(let a=-2;a<=2;a++) for(let c=-2;c<=2;c++) for(const dh of [0,-.34,.34]) { const d=field?.get(keyOf(i+a,j+c,h+dh)); if(d!==undefined) { const s=d+Math.hypot((i+a)*G-x,(j+c)*G-z)*1.2; if(!best||s<best.s) best={i:i+a,j:j+c,h:h+dh,d,s}; } } return best; }
  const distAt=(x,z,h)=>cell(x,z,h)?.d??Infinity;
  function route(x,z,h,max=1e9) { const out=[], c=cell(x,z,h); if(!c) return out; let {i,j,d}=c; h=c.h; out.push([i*G,j*G,h]); while(d>.3&&out.length<max) { let nx=null; for(let a=-1;a<=1;a++) for(let e=-1;e<=1;e++) for(const dh of [0,-.34,.34,-.68,.68]) { const q=field.get(keyOf(i+a,j+e,h+dh)); if(q!==undefined&&q<d-1e-6&&(!nx||q+G*(a&&e?1.41:1)<nx.s)) nx={i:i+a,j:j+e,h:h+dh,d:q,s:q+G*(a&&e?1.41:1)}; } if(!nx) break; ({i,j,h,d}=nx); out.push([i*G,j*G,h]); } return out; }

  // 불과 연기
  const flameG=new THREE.ConeGeometry(.35,1.1,7), smokeT=tex(canvas(64,64,q=>{const r=q.createRadialGradient(32,32,3,32,32,31);r.addColorStop(0,'rgba(90,84,80,.85)');r.addColorStop(.6,'rgba(90,84,80,.45)');r.addColorStop(1,'rgba(90,84,80,0)');q.fillStyle=r;q.fillRect(0,0,64,64);})), fm=['#ff5a1f','#ff9a2a','#ffd24a'].map(c=>new THREE.MeshBasicMaterial({color:c,transparent:true,opacity:.88,toneMapped:false})), sm=new THREE.SpriteMaterial({map:smokeT,transparent:true,depthWrite:false});
  function makeHaz(i) { const r=hazRect(i), H=new THREE.Group(), s=i<3?STAIRS[i]:null, cx=(r[0]+r[2])/2, cz=s?(s.open>0?s.z1-.9:s.z0+.9):(r[1]+r[3])/2, w=s?(s.x1-s.x0):2.4; for(let n=0;n<7;n++) { const m=new THREE.Mesh(flameG,fm[n%3]); m.position.set((n/6-.5)*(w-1),.55,(n%2-.5)*.5); m.userData.p=n; H.add(m); } for(let n=0;n<9;n++) { const m=new THREE.Sprite(sm); m.userData.s=n; H.add(m); } const b=board(2,.5,256,64,(q,W,h)=>{q.fillStyle='#d8232f';q.fillRect(0,0,W,h);q.fillStyle='#fff';q.font='900 38px "Noto Sans KR",sans-serif';q.textAlign='center';q.textBaseline='middle';q.fillText('통행 금지',W/2,h/2+3);}); b.position.set(0,1.75,s?s.open*1.15:0); if(!s&&GATES[i-3].ax==='z') H.rotation.y=Math.PI/2; H.add(b); H.position.set(cx,PLAZA,cz); H.userData={i}; A.scene.add(H); return H; }
  function clearHaz() { for(const h of hazards) A.scene.remove(h); hazards=[]; guide.visible=false; }
  function animHaz(tt) { for(const H of hazards) { H.position.y=H.userData.i<3?floorY(A.ins?A.cur:0):PLAZA; for(const m of H.children) { if(m.userData.p!==undefined) m.scale.set(1,.75+.45*Math.sin(tt*9+m.userData.p*1.7),1); else if(m.userData.s!==undefined) { const u=(tt*.35+m.userData.s*.37)%1; m.position.set(Math.sin(m.userData.s*2.3)*1.4+Math.sin(tt+m.userData.s)*.3,1+u*2,Math.cos(m.userData.s*1.9)*.4); m.scale.setScalar(.9+u*1.7); } } } }
  // 연습 모드 안내 화살표
  const guide=new THREE.InstancedMesh(new THREE.ConeGeometry(.16,.42,4),new THREE.MeshBasicMaterial({color:'#18a058',toneMapped:false}),24); guide.frustumCulled=false; guide.visible=false; A.scene.add(guide);
  function drawGuide() { const R=route(me.x,me.z,me.y,50), m=new THREE.Matrix4(), q=new THREE.Quaternion(), up=new V3(0,1,0), d=new V3(); let n=0; for(let i=2;i+1<R.length&&n<24;i+=2) { const a=R[i],b=R[i+1]; d.set(b[0]-a[0],(b[2]-a[2])*.6,b[1]-a[1]).normalize(); q.setFromUnitVectors(up,d); m.compose(new V3(a[0],a[2]+.25,a[1]),q,new V3(1,1,1)); guide.setMatrixAt(n++,m); } guide.count=n; guide.instanceMatrix.needsUpdate=true; guide.visible=n>0; }

  /* ── 별 ── */
  const starPool=[]; function showStars() { const S=g?.kind==='team'&&g.ph!=='ready'?stars():null; let n=0; if(S) for(const i of g.st) { const s=S[i]; if(!s||g.got[i]||locals.some(P=>P.claims.includes(i))) continue; if(s.f>=0?!(A.ins&&A.cur===s.f):A.ins&&A.cur>0) continue; let m=starPool[n]; if(!m) { m=A.star.clone(); starPool[n]=m; A.scene.add(m); } m.position.set(s.x,starY(s)+1.15+Math.sin(t*3+i)*.12,s.z); m.rotation.y=t*2; m.visible=true; n++; } for(;n<starPool.length;n++) starPool[n].visible=false; }

  /* ── 내 쪽 처리: 새 판이 시작되면 자리로 ── */
  function place(P,i,N) { const rnd2=()=>Math.random()-.5; P.claims=[]; P.trail=[]; P.out=false; P.dist=0; if(g.kind==='tag') { if(g.it.includes(P.id)) A.toWalk(11+rnd2()*4,25+rnd2()*4,Math.random()*6); else { let x,z,n=0; do { x=ZF[0]+3+Math.random()*(ZF[2]-ZF[0]-6); z=4+Math.random()*52; } while(++n<40&&(blocked(x,z)||Math.hypot(x-11,z-25)<11)); A.toWalk(x,z,Math.random()*6); } }
    else if(g.kind==='team') { P.team=g.ord.indexOf(P.id)>=0?g.ord.indexOf(P.id)%g.tm:Math.floor(Math.random()*g.tm); A.toWalk(4+P.team*3+rnd2(),4+rnd2()*3,0); }
    else { const r=ROOMS[g.r[0]][g.r[1]], [x,z]=startSpot(r); A.toWalk(x+rnd2()*.3,z+rnd2()*.3,{S:Math.PI,N:0,E:-Math.PI/2,W:Math.PI/2}[r.side],r.f); } }
  function applyVest() { if(!on()&&A.hero) { A.setAvatar(A.myAv); return; } if(kind==='split') { for(const P of locals) { const v=vestOf(P); if(P.vest!==v) { P.vest=v; const hid=P.b; P.b=makeAvatar(avDecode(P.a),v); A.scene.remove(hid.g); hid.dispose(); A.scene.add(P.b.g); } } return; } const P=locals[0]; if(!P) return; const v=vestOf(P); if(P.vest!==v) { P.vest=v; const o=A.body, vis=o.g.visible; A.scene.remove(o.g); o.dispose(); const b=makeAvatar(A.myAv,v); b.g.visible=vis; A.scene.add(b.g); A.hero=b; } }
  const vestOf=P=>!g||g.ph==='end'?undefined:g.kind==='tag'?(g.it.includes(P.id)?'#d8232f':'#3f8fd0'):g.kind==='team'?TEAMS[P.team][1]:undefined;
  function onRound() { clearHaz(); seen={id:g.id,ph:'ready',it:g.it?.length??0,got:0}; const keep=active; locals.forEach((P,i)=>{ if(kind==='split') { active=i; A.setCtx(P.c); } place(P,i,locals.length); if(kind==='split') P.c=A.getCtx(); }); active=keep; if(kind==='split') A.setCtx(locals[active].c); if(g.kind==='evac') { buildField(g.bl); hazards=g.bl.map(makeHaz); for(const P of locals) { const [x,z]=startSpot(ROOMS[g.r[0]][g.r[1]]); P.best=route(x,z,floorY(g.r[0])); P.bestD=P.best.reduce((s,p,i,a)=>i?s+Math.hypot(p[0]-a[i-1][0],p[1]-a[i-1][1]):0,0); } LIFE.sfx.alarm(); } applyVest(); A.pop(g.kind==='tag'?(g.it.includes(L().id)?'내가 술래!':'도망가요!'):g.kind==='team'?`우리는 ${TEAMS[L().team][0]} 팀`:'비상벨! 대피하세요'); }

  function hostTick(dt) { if(!g||g.ph==='end') return; const P=people(); g.l-=dt; let ch=false; const w=Math.ceil(g.l); if(w!==g.w){g.w=w;ch=true;}
    if(g.ph==='ready'&&g.l<=0) { g.ph='play'; g.l=g.len; ch=true; }
    else if(g.ph==='play') {
      if(g.kind==='tag') { g.it=g.it.filter(id=>P.some(p=>p.id===id)); if(!g.it.length&&P.length) { g.it.push(P[Math.floor(Math.random()*P.length)].id); ch=true; } g.cool??={}; for(const a of P) if(g.it.includes(a.id)&&!(g.cool[a.id]>g.l)) for(const b of P) if(!g.it.includes(b.id)&&(a.f===b.f)&&Math.abs(a.y-b.y)<1.4&&Math.hypot(a.x-b.x,a.z-b.z)<1.25) { g.it.push(b.id); g.cool[b.id]=g.l-1.5; ch=true; } if(g.it.length>=P.length||g.l<=0) { g.ph='end'; g.win=P.filter(p=>!g.it.includes(p.id)).map(p=>p.n); ch=true; } }
      if(g.kind==='team') { for(const p of P) for(const i of p.c) if(g.st.includes(i)&&!g.got[i]) { g.got[i]=[p.team,p.n]; ch=true; } if(Object.keys(g.got).length>=g.st.length||g.l<=0) { g.ph='end'; ch=true; } }
      if(g.kind==='evac') { for(const p of P) if(!g.fin[p.id]&&p.f<0&&Math.hypot(p.x-GOALP[0],p.z-GOALP[1])<4) { g.fin[p.id]=[r2(g.len-g.l),p.n]; ch=true; } if(P.every(p=>g.fin[p.id])||g.l<=0) { g.ph='end'; ch=true; } } }
    if(ch) { const {cool,...rest}=g; if(kind==='room') link.set({g:rest,k:Object.keys(k).length?k:null}); } }

  // 방장 바뀜: 만든 사람이 우선, 없으면 가장 먼저 들어온 사람
  function elect(P) { const h=P.filter(p=>p.id===link.me?locals[0].h:p.h).sort((a,b)=>a.j-b.j||(a.id<b.id?-1:1))[0]??[...P].sort((a,b)=>a.j-b.j||(a.id<b.id?-1:1))[0]; const was=hostId; hostId=h?.id??link.me; if(hostId===link.me) { if(was!==hostId) { locals[0].h=1; push(); if(was) A.pop('이제 내가 방장이에요'); } } else { const q=P.find(p=>p.id===hostId); if(q) { const ng=q.g&&typeof q.g==='object'&&['tag','team','evac'].includes(q.g.kind)?q.g:null; if(ng) { if(ng===rawG&&g) return kick(q); if(ng.kind==='evac'&&(!Array.isArray(ng.bl)||!ROOMS[ng.r?.[0]]?.[ng.r?.[1]])) return; if(ng.kind==='team'&&(!Array.isArray(ng.st)||!Array.isArray(ng.ord))) return; if(ng.kind==='tag'&&!Array.isArray(ng.it)) return; rawG=ng; g=JSON.parse(JSON.stringify(ng)); g.got??={}; g.fin??={}; } else { g=null; rawG=null; } kick(q); } } }
  function kick(q) { k=q.k&&typeof q.k==='object'?{...q.k}:{}; if(Array.isArray(k.out)&&k.out.includes(link.me)) { leave(); A.toWalk(11.5,3,0); A.modal('방에서 나왔어요','방장이 내보냈어요.',[['알겠어요',()=>{},1]]); } }

  /* ── 매 순간 ── */
  function selfRules(P,dt) { // 지금 불러온 사람(P)의 규칙
    if(!g||g.ph!=='play') return; const f=A.ins?A.cur:-1;
    if(g.kind==='team') { const S=stars(); for(const i of g.st) if(!g.got[i]&&!P.claims.includes(i)) { const s=S[i]; if(s&&s.f===f&&Math.hypot(me.x-s.x,me.z-s.z)<1.35) { P.claims.push(i); LIFE.sfx.star(); A.pop(`${s.n} 별을 찾았어요!`); } } }
    if(g.kind==='evac'&&!g.fin[P.id]) { P.tt=(P.tt??0)+dt; if(P.lx!==undefined) P.dist+=Math.min(3,Math.hypot(me.x-P.lx,me.z-P.lz)); P.lx=me.x; P.lz=me.z; if(P.tt>.25) { P.tt=0; P.trail.push([r2(me.x),r2(me.z),r2(me.y)]); } } }
  HOOK.frozen=()=>on()&&(!!k.fz&&!(isHost()&&(kind==='room'))||(g?.ph==='ready'&&(g.kind!=='tag'||g.it.includes(L()?.id))&&g.kind!=='evac')||(g?.kind==='evac'&&!!g.fin[L()?.id]&&g.ph!=='end'&&kind!=='room'));
  HOOK.speed=()=>g?.kind==='tag'&&g.ph==='play'&&g.it.includes(L()?.id)?1.08:1;
  HOOK.blocked=(x,z)=>{ if(!g||g.ph==='end') return false; if(!g.tw&&!inside(x,z,SITE)&&inside(me.x,me.z,SITE)) return true; if(g.kind==='tag'&&g.z==='field') return !(x>ZF[0]&&x<ZF[2]&&z>ZF[1]&&z<ZF[3])&&(me.x>ZF[0]&&me.x<ZF[2]&&me.z>ZF[1]&&me.z<ZF[3]); if(g.kind==='evac') return hazHit(x,z,g.bl)&&!hazHit(me.x,me.z,g.bl); return false; };
  HOOK.lift=()=>{ if(g?.kind==='evac'&&g.ph!=='end') { A.pop('불이 났을 때 승강기는 위험해요!'); return false; } return true; };
  HOOK.map.push((m,MX,MZ)=>{ if(!on()) return; const f=A.ins?A.cur:-1; if(g?.kind==='evac') { m.fillStyle='#e4483a'; for(const i of g.bl) { const r=hazRect(i); if(A.ins||i>2) m.fillRect(MX(r[0])-2,MZ(r[1])-2,Math.max(8,MX(r[2])-MX(r[0])+4),Math.max(8,MZ(r[3])-MZ(r[1])+4)); } if(f<0) { m.strokeStyle='#18a058'; m.lineWidth=5; m.beginPath(); m.arc(MX(GOALP[0]),MZ(GOALP[1]),12,0,7); m.stroke(); } }
    for(const p of people()) { if(p.id===L().id||(p.f<0)!==(f<0)||f>=0&&p.f!==f) continue; if(g?.kind==='tag'&&g.ph==='play'&&!g.it.includes(L().id)&&g.it.includes(p.id)) {} m.fillStyle=g?.kind==='tag'?(g.it.includes(p.id)?'#d8232f':'#3f8fd0'):TEAMS[p.team??0][1]; m.beginPath(); m.arc(MX(p.x),MZ(p.z),7,0,7); m.fill(); m.lineWidth=2; m.strokeStyle='#fff'; m.stroke(); } });

  const zoneRing=new THREE.Mesh(new THREE.RingGeometry(3.6,4,40),new THREE.MeshBasicMaterial({color:'#18a058',transparent:true,opacity:.85,depthWrite:false,toneMapped:false})); zoneRing.rotation.x=-Math.PI/2; zoneRing.position.set(GOALP[0],.06,GOALP[1]); zoneRing.visible=false; const zoneSign=nameSprite('여기로 모여요','#18a058'); zoneSign.position.set(GOALP[0],4.2,GOALP[1]); zoneSign.scale.set(6,1.5,1); zoneSign.visible=false; A.scene.add(zoneRing,zoneSign);
  let uiT=0;
  function common(dt) { t+=dt; if(kind==='room') { const P0=people(); elect(P0); if(!on()) return; }
    if(isHost()) hostTick(dt);
    if(g&&g.id!==seen.id) onRound(); if(!g&&seen.id) { seen={}; clearHaz(); applyVest(); }
    if(g) { if(g.ph!==seen.ph) { seen.ph=g.ph; if(g.ph==='play') { LIFE.sfx.go(); if(g.kind!=='evac') A.pop('시작!'); if(g.kind==='evac') LIFE.sfx.alarm(); } if(g.ph==='end') finish(); applyVest(); } if(g.kind==='tag'&&g.it.length!==seen.it) { if(g.it.length>seen.it) LIFE.sfx.tag(); seen.it=g.it.length; applyVest(); } if(g.kind==='evac'&&g.ph==='play') { seen.al=(seen.al??3)-dt; if(seen.al<0) { seen.al=5.5; LIFE.sfx.alarm(); } } }
    const ev=g?.kind==='evac'&&g.ph!=='end'; zoneRing.visible=zoneSign.visible=!!ev;
    if(k.call&&k.call[0]!==seen.call&&!isHost()) { seen.call=k.call[0]; const [,x,z,f]=k.call; if([x,z,f].every(Number.isFinite)) A.toWalk(x+(Math.random()-.5)*3,z+(Math.random()-.5)*3,look.yaw,f); A.pop('방장이 불러 모았어요'); }
    animHaz(t); uiT-=dt; if(uiT<0) { uiT=.25; strip(); if(kind==='room') { bar(); if(!$('mpPanel').hidden&&uiT>0&&(seen.cnt!==link.list().length)) { seen.cnt=link.list().length; panel(); } } } }
  HOOK.frame.push((dt)=>{ if(!on()||kind==='split') return; common(dt); if(!on()) return; const P=locals[0]; if(A.mode==='walk') selfRules(P,dt); if(g?.kind==='evac'&&g.pr&&g.ph!=='end'&&!g.fin[P.id]) drawGuide(); else guide.visible=false; showStars();
    if(kind==='room') { const ids=new Set(); for(const p of people()) { if(p.local) continue; ids.add(p.id); const o=ghost(p); moveGhost(o,p,dt); o.b.g.visible=visible(p); } for(const id of [...ghosts.keys()]) if(!ids.has(id)) drop(id); sendT-=dt; if(sendT<0) { sendT=.12; const m=[r2(me.x),r2(me.y),r2(me.z),r2(me.face),A.ins?A.cur:-1], s={p:m,n:P.n,a:avEncode(A.myAv),t:P.team,c:P.claims,e:P.e,j:P.j,h:P.h?1:0,...(A.riding?{b:1}:{})}, j=JSON.stringify(s); if(j!==P.sent) { P.sent=j; link.set(s); } } } });

  function strip() { const el=$('strip'); if(!g) { el.hidden=true; return; } el.hidden=false; const P=people(), left=g.ph==='ready'?`${Math.max(1,Math.ceil(g.l))}`:A.fmt(Math.max(0,g.l)); let html=[]; const add=(tx,c)=>{const s=document.createElement('span');s.textContent=tx;if(c)s.style.background=c;html.push(s);}; add(g.ph==='ready'?`${left}초 뒤 시작`:g.ph==='end'?'끝!':left);
    if(g.kind==='tag') { const n=P.filter(p=>!g.it.includes(p.id)).length; add(`술래 ${P.length-n}`,'#d8232f'); add(`남은 사람 ${n}`,'#3f8fd0'); } if(g.kind==='team') score().forEach((s,i)=>add(`${TEAMS[i][0]} ${s}`,TEAMS[i][1])); if(g.kind==='evac') { add(`대피 ${Object.keys(g.fin).length}/${P.length}`,'#18a058'); add('막힌 곳: '+g.bl.map(i=>HAZN[i]).join(', '),'#d8232f'); } el.replaceChildren(...html); }
  const score=()=>{ const s=Array(g.tm).fill(0); for(const v of Object.values(g.got)) if(s[v[0]]!==undefined) s[v[0]]++; return s; };
  function finish() { guide.visible=false; LIFE.sfx.win(); const again=isHost(); const btn=[...(again?[['다시 하기',()=>{ g.kind==='tag'?tag(g.z,g.len):g.kind==='team'?team(g.tm,g.tw?'town':g.st.some(i=>stars()[i]?.f>=0)):evac(ROOMS[g.r[0]][g.r[1]],g.pr); },1]]:[]),[kind==='solo'?'그만하기':'계속 돌아다니기',()=>{ if(kind==='solo') { leave(); } },!again]];
    if(g.kind==='tag') A.modal(g.win?.length?'끝까지 남았어요!':'모두 잡혔어요!',g.win?.length?`살아남은 사람: ${g.win.map(String).join(', ')}`:'술래 팀이 이겼어요. 정말 빨랐어요!',btn);
    if(g.kind==='team') { const s=score(), m=Math.max(...s), w=s.map((v,i)=>v===m?TEAMS[i][0]:0).filter(Boolean); A.modal(w.length>1?`비겼어요! ${w.join(', ')} 팀`:`${w[0]} 팀 승리!`,s.map((v,i)=>`${TEAMS[i][0]} ${v}개`).join(' · '),btn); }
    if(g.kind==='evac') evacResult(btn); }
  function evacResult(btn) { const P=L(), f=g.fin[P.id], rank=Object.values(g.fin).sort((a,b)=>a[0]-b[0]), ok=!!f, eff=ok?Math.min(100,Math.round(P.bestD/Math.max(P.dist,P.bestD)*100)):0;
    A.modal(ok?`${A.fmt(f[0])} 만에 대피했어요`:'시간이 다 됐어요',(ok?`걸은 거리 ${Math.round(P.dist)}m, 가장 짧은 길 ${Math.round(P.bestD)}m. ${eff>=90?'거의 가장 빠른 길로 대피했어요!':eff>=65?'좋아요! 조금만 더 줄여 봐요.':'많이 돌아갔어요. 파란 길을 살펴봐요.'}`:'파란 선이 가장 짧은 대피로예요. 막힌 곳을 먼저 떠올려 봐요.')+(rank.length>1?` 순서: ${rank.slice(0,5).map((r,i)=>`${i+1}. ${r[1]}`).join('  ')}`:'')+' 실제로는 낮은 자세로, 입과 코를 막고, 승강기 대신 계단을 이용해요.',btn);
    const wrap=document.createElement('div'); wrap.className='paths'; const lv=h=>h>PLAZA+.4?floorOf(h):-1, fl=[...new Set([...P.best,...P.trail].map(p=>{const a=inFoot(p[0],p[1])||p[2]>PLAZA+1;return a?floorOf(p[2]):-1;}))].sort((a,b)=>b-a); void lv;
    const lvl=p=>(inFoot(p[0],p[1])||p[2]>PLAZA+1)?floorOf(p[2]):-1; for(const n of fl) { const c=document.createElement('canvas'); c.width=c.height=340; const q=c.getContext('2d'); q.drawImage(n<0?A.mapBg:A.inMap(n),0,0); const mx=n<0?x=>(x+76)/178*340:x=>(x+70)/122*340, mz=n<0?z=>(z+86)/178*340:z=>(z+74)/122*340; q.fillStyle='rgba(216,35,47,.75)'; for(const i of g.bl) { if(n<0&&i<3) continue; if(n>0&&i>2) continue; const r=hazRect(i); q.fillRect(mx(r[0])-2,mz(r[1])-2,Math.max(8,mx(r[2])-mx(r[0])+4),Math.max(8,mz(r[3])-mz(r[1])+4)); }
      const line=(pts,col,w,off)=>{ q.strokeStyle=col;q.lineWidth=w;q.lineJoin='round';q.lineCap='round';q.beginPath();let on=false;for(const p of pts){if(lvl(p)!==n){on=false;continue;}const X=mx(p[0])+off,Y=mz(p[1])+off;on?q.lineTo(X,Y):q.moveTo(X,Y);on=true;}q.stroke(); }; line(P.best,'#1f6fd0',8,0); line(P.trail,'#e4483a',4,3); const fig=document.createElement('figure'), cap=document.createElement('figcaption'); cap.textContent=n<0?'바깥':`${n+1}층`; fig.append(c,cap); wrap.append(fig); }
    const key=document.createElement('p'); key.className='pk'; key.innerHTML='<b style="color:#e4483a">빨간 선</b> 내가 간 길 · <b style="color:#1f6fd0">파란 선</b> 가장 짧은 길'; $('mP').after(key,wrap); }

  /* ── 4화면 연습: 한 사람이 네 명을 조종 ── */
  function startSplit() { leave(); A.game=null; A.toWalk(11,6,0); kind='split'; active=0; all=false; hostId='p1'; const look0=[A.myAv,avDecode('2.3.1.8.12.1.0'),avDecode('4.1.2.5.3.4.1'),avDecode('6.0.0.3.21.2.0')]; locals=look0.map((a,i)=>({id:'p'+(i+1),n:i?`연습 ${i+1}`:'연습 1',a:avEncode(a),team:i%4,claims:[],e:null,j:i,b:null,vest:undefined})); A.hero.visible=false; locals.forEach((P,i)=>{ P.b=i?makeAvatar(avDecode(P.a)):A.body; if(i) A.scene.add(P.b.g); A.hero=P.b; A.toWalk(5+i*4,6,0); P.c=A.getCtx(); }); A.hero=locals[0].b; A.setCtx(locals[0].c); A.noShadow=true; HOOK.split=splitFrame; $('split').hidden=false; $('map').hidden=true; enterUI(); panes(); A.pop('칸을 누르면 그 친구를 조종해요'); }
  function stopSplit() { HOOK.split=null; A.noShadow=false; for(const P of locals.slice(1)) { A.scene.remove(P.b.g); P.b.dispose(); } const b=locals[0].b; A.hero=b; A.cam.position.copy(locals[0].c.cam); A.setAvatar(A.myAv); A.resize(); A.setCtx({...locals[0].c}); }
  function panes() { [...$('panes').children].forEach((b,i)=>{ b.classList.toggle('on',i===active||all); }); $('spAll').setAttribute('aria-pressed',all); }
  [0,1,2,3].forEach(i=>{ const b=document.createElement('button'); b.innerHTML='<span></span>'; b.onclick=()=>choose(i); $('panes').append(b); });
  function choose(i) { if(kind!=='split') return; locals[active].c=A.getCtx(); active=i; all=false; A.hero=locals[i].b; A.setCtx(locals[i].c); panes(); }
  $('spAll').onclick=()=>{ all=!all; panes(); }; addEventListener('keydown',e=>{ if(kind==='split'&&/^Digit[1-4]$/.test(e.code)&&!A.modalOpen) choose(+e.code[5]-1); });
  // 칸 위에서도 끌어서 둘러볼 수 있게
  { let px=null, moved=0; $('panes').addEventListener('click',e=>{ if(moved>10) e.stopPropagation(); },true); $('panes').addEventListener('pointerdown',e=>{px=[e.clientX,e.clientY];moved=0;}); $('panes').addEventListener('pointermove',e=>{ if(!px||!e.buttons) return; moved+=Math.abs(e.clientX-px[0])+Math.abs(e.clientY-px[1]); look.yaw-=(e.clientX-px[0])*.008; look.pitch=Math.min(1.1,Math.max(-.25,look.pitch+(e.clientY-px[1])*.005)); px=[e.clientX,e.clientY]; }); $('panes').addEventListener('pointerup',()=>px=null); }
  function splitFrame(dt,now) { const R=A.renderer, W=innerWidth, H=innerHeight; locals[active].c=A.getCtx(); common(dt); if(kind!=='split') return; const paused=A.modalOpen, keep=active; LIFE.tick(dt/2); if(!A.calm) A.waveFlags(now/1000); R.setScissorTest(true); const P=people();
    for(let i=0;i<4;i++) { const q=locals[i]; active=i; A.hero=q.b; A.setCtx(q.c); A.noInput=!(all||i===keep); if(!paused) { A.stepWalk(dt); selfRules(q,dt); } A.moveDoors(dt/4); A.moveCam(dt); const heroVis=q.b.g.visible; for(let j=0;j<4;j++) if(j!==i) { const p=mine(locals[j]); locals[j].b.g.visible=visible(p); } if(g?.kind==='evac'&&g.pr&&g.ph!=='end'&&!g.fin[q.id]) drawGuide(); else guide.visible=false; showStars(); animHaz(t); const x=(i%2)*W/2, y=i<2?H/2:0; R.setViewport(x,y,W/2,H/2); R.setScissor(x,y,W/2,H/2); R.render(A.scene,A.cam); q.b.g.visible=heroVis; q.c=A.getCtx(); for(const s of locals) s.b.g.visible=true; }
    A.noInput=false; active=keep; A.hero=locals[keep].b; A.setCtx(locals[keep].c); R.setScissorTest(false); R.setViewport(0,0,W,H);
    [...$('panes').children].forEach((b,i)=>{ const s=locals[i], role=g?.kind==='tag'&&g.ph!=='end'?(g.it.includes(s.id)?' · 술래':' · 도망'):g?.kind==='team'?` · ${TEAMS[s.team][0]} 팀`:g?.kind==='evac'?(g.fin[s.id]?' · 대피 완료':''):'', where=s.c.ins?`${s.c.cur+1}층`:'바깥', tx=`${i+1} ${s.n}${role} · ${where}`; if(b.firstChild.textContent!==tx) b.firstChild.textContent=tx; }); void P; }

  LIFE.dressed.push(a=>{ if(on()) { locals[0].a=avEncode(a); locals[0].vest='x'; applyVest(); } });
  return { lobby, evacMenu, leave, startSplit, choose, tag, team, evac, enter, classes, get on(){return on()}, get kind(){return kind}, get g(){return g}, set g(v){g=v}, get locals(){return locals}, people, get host(){return isHost()}, route, distAt, buildField, set all(v){all=v}, roomLink, get code(){return code}, startSpot, GOALP };
})();
