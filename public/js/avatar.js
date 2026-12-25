/* 캐릭터: 꾸미기 값 하나로 똑같은 모습을 만든다 (여럿이 함께할 때도 같은 값만 주고받는다) */
'use strict';
const AV = {
  hair:['짧은 머리','단발','양갈래','묶은 머리','곱슬','빵모자','야구 모자'], hairC:['#3a2a22','#15120f','#7a4a2a','#c98a3a','#a33b2c','#6a5acd','#e58fb0','#dfe3e8'],
  skin:['#f6cda8','#ffdfc4','#dfa87a','#a8714a'], top:['#ff7a2e','#e4483a','#f6c33b','#4fae62','#2f8f7c','#3f8fd0','#5a63c8','#a05ac0','#f08bb0','#f4f4f0','#33383d','#9ed13f'],
  pants:['#2f4f86','#33383d','#8a6a4a','#b9c2c8','#a8412f','#3f7a5a'], face:['기본','안경','선글라스','볼 스티커'],
};
const AV_KEYS = ['h','c','s','t','n','p','f'];
const avEncode = a => AV_KEYS.map(k=>a[k]|0).join('.');
const avDecode = str => { const v=String(str||'').split('.').map(x=>parseInt(x,10)), lim=[AV.hair.length,AV.hairC.length,AV.skin.length,AV.top.length,100,AV.pants.length,AV.face.length]; const o={}; AV_KEYS.forEach((k,i)=>o[k]=Number.isFinite(v[i])?Math.max(0,Math.min(lim[i]-1,v[i])):(k==='n'?7:0)); return o; };
const avRandom = () => { const r=n=>Math.floor(Math.random()*n); return {h:r(AV.hair.length),c:r(5),s:r(4),t:r(AV.top.length),n:1+r(30),p:r(AV.pants.length),f:r(5)?0:1+r(3)}; };
function loadAvatar() { try { const s=localStorage.getItem('dowon3d-avatar'); if(s) return avDecode(s); } catch {} return avDecode('0.0.0.0.7.0.0'); }
function saveAvatar(a) { try { localStorage.setItem('dowon3d-avatar',avEncode(a)); } catch {} }

// 여러 도형을 한 덩어리로 합쳐 그리는 횟수를 줄인다 (30명이 모여도 가볍게)
function fuse(parts) {
  const p=[],n=[],c=[],ix=[],v=new THREE.Vector3(),nm=new THREE.Matrix3(),col=new THREE.Color();
  for (const [geo,m,color] of parts) { const a=geo.attributes,b=p.length/3; nm.getNormalMatrix(m); col.set(color);
    for(let i=0;i<a.position.count;i++){v.fromBufferAttribute(a.position,i).applyMatrix4(m);p.push(v.x,v.y,v.z);v.fromBufferAttribute(a.normal,i).applyMatrix3(nm).normalize();n.push(v.x,v.y,v.z);c.push(col.r,col.g,col.b);}
    if(geo.index) for(const q of geo.index.array) ix.push(b+q); else for(let i=0;i<a.position.count;i++) ix.push(b+i); geo.dispose(); }
  const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(p,3)); g.setAttribute('normal',new THREE.Float32BufferAttribute(n,3)); g.setAttribute('color',new THREE.Float32BufferAttribute(c,3)); g.setIndex(ix); return g;
}
const avMat = new THREE.MeshLambertMaterial({vertexColors:true}), numTex={};
function makeAvatar(a, vest) {
  const g=new THREE.Group(), limb={}, S=(r,w=14,h=10,...q)=>new THREE.SphereGeometry(r,w,h,...q), hc=AV.hairC[a.c], sk=AV.skin[a.s], tc=vest??AV.top[a.t], pc=AV.pants[a.p], parts=[];
  const add=(geo,color,...m)=>parts.push([geo,M(...m),color]);
  add(new THREE.CapsuleGeometry(.23,.3,3,12),'#ffffff',0,.86,0); add(S(.245),pc,0,.62,0); add(new THREE.CylinderGeometry(.265,.29,.46,14),tc,0,.82,0); add(S(.31,18,14),sk,0,1.38,0);
  for (const s of [-1,1]) { add(S(.036,8,6),'#2a1d18',s*.11,1.36,-.29); add(S(.05,8,6),'#f2a58e',s*.19,1.28,-.235); }
  const cap=(r,t,rx,y=1.42,z=.03)=>add(S(r,18,12,0,6.3,0,t),hc,0,y,z,0,rx);
  if(a.h===0) cap(.335,1.75,.42);
  else if(a.h===1) { cap(.345,1.75,.42); add(S(.33,16,10,.35,2.45,.9,1.35),hc,0,1.33,.04,0,0,0,1.1,1.15,1.05); for(const s of[-1,1]) add(S(.12,10,8),hc,s*.29,1.2,.02,0,0,0,.8,1.5,1); }
  else if(a.h===2) { cap(.34,1.75,.42); for(const s of[-1,1]) { add(S(.13,10,8),hc,s*.4,1.36,.06,0,0,0,.85,1.35,.85); add(new THREE.TorusGeometry(.055,.025,5,10),'#e4483a',s*.33,1.47,.05,Math.PI/2); } }
  else if(a.h===3) { cap(.34,1.75,.42); add(S(.13,10,8),hc,0,1.42,.42,0,0,0,.9,1.7,.8); add(new THREE.TorusGeometry(.06,.025,5,10),'#f6c33b',0,1.57,.36); }
  else if(a.h===4) { for(let i=0;i<20;i++){const t=i*2.4,y=1-i/20*1.15,r=Math.sqrt(Math.max(0,1-y*y));const x=Math.cos(t)*r*.3,z=Math.sin(t)*r*.3+.05;if(z<-.2&&y<.55)continue;add(S(.115,8,6),hc,x,1.4+y*.3,z);} }
  else if(a.h===5) { cap(.335,1.75,.42); add(S(.35,16,8,0,6.3,0,1.3),'#a8332c',0,1.5,.03,0,.15,0,1.05,.95,1.05); add(S(.08,8,6),'#ffffff',0,1.84,.06); add(new THREE.TorusGeometry(.32,.05,6,18),'#ffffff',0,1.56,.02,0,Math.PI/2+.15); }
  else { cap(.33,1.75,.42); add(S(.35,16,8,0,6.3,0,1.35),'#2f5fa8',0,1.46,.02); add(new THREE.CylinderGeometry(.22,.22,.03,16,1,false,Math.PI/2,Math.PI),'#24489a',0,1.53,-.24,0,.12,0,1,1,1.25); }
  if(a.f===1||a.f===2) { for(const s of[-1,1]) a.f===1?add(new THREE.TorusGeometry(.075,.014,6,16),'#2a1d18',s*.115,1.365,-.3):add(new THREE.CylinderGeometry(.09,.09,.03,14),'#1b1f23',s*.115,1.37,-.3,0,Math.PI/2); add(new THREE.BoxGeometry(.08,.016,.016),'#2a1d18',0,1.38,-.32); }
  if(a.f===3) for(const s of[-1,1]) add(new THREE.ConeGeometry(.05,.05,5),s<0?'#e4483a':'#3f8fd0',s*.2,1.24,-.24,0,-1.2);
  const mesh=(ps)=>{const m=new THREE.Mesh(fuse(ps),avMat);m.frustumCulled=false;return m;}; g.add(mesh(parts));
  for (const s of [-1,1]) { const A=mesh([[new THREE.CapsuleGeometry(.07,.3,3,8),M(0,-.18,0),sk],[new THREE.CylinderGeometry(.085,.09,.14,8),M(0,-.04,0),'#ffffff']]); A.position.set(s*.3,1.03,0); g.add(A); limb['a'+s]=A;
    const L=mesh([[new THREE.CapsuleGeometry(.09,.26,3,8),M(0,-.18,0),pc],[new THREE.BoxGeometry(.16,.12,.28),M(0,-.47,-.04),'#ffffff']]); L.position.set(s*.12,.56,0); g.add(L); limb['l'+s]=L; }
  const dark=['#f6c33b','#f4f4f0','#9ed13f'].includes(tc), id=a.n+(dark?'d':''), nt=numTex[id]??=tex(canvas(64,64,q=>{q.fillStyle=dark?'#33231b':'#fff';q.font='900 46px sans-serif';q.textAlign='center';q.fillText(a.n,32,49);})), num=new THREE.Mesh(new THREE.PlaneGeometry(.28,.28),new THREE.MeshBasicMaterial({transparent:true,map:nt})); num.position.set(0,.84,.297); num.frustumCulled=false; g.add(num);
  return { g, limb, dispose(){ g.traverse(o=>{ if(o.isMesh) o.geometry.dispose(); }); num.material.dispose(); },
    pose(step,spd,air){ const w=Math.min(1,spd/5)*.85, s=air?.8:Math.sin(step)*w; limb['l-1'].rotation.x=s; limb.l1.rotation.x=-s; limb['a-1'].rotation.x=air?2.4:-s; limb.a1.rotation.x=air?2.4:s; } };
}
function nameSprite(text, bg='#33231b', fg='#fff') { const t=tex(canvas(256,64,c=>{ c.font='900 34px "Noto Sans KR",sans-serif'; const w=Math.min(246,c.measureText(text).width+34); c.fillStyle=bg; c.beginPath(); c.roundRect(128-w/2,6,w,52,26); c.fill(); c.fillStyle=fg; c.textAlign='center'; c.textBaseline='middle'; c.fillText(text,128,34,226); })); const s=new THREE.Sprite(new THREE.SpriteMaterial({map:t,toneMapped:false,fog:false,depthWrite:false})); s.scale.set(1.5,.375,1); s.position.y=2.02; s.userData.free=()=>{t.dispose();s.material.dispose();}; return s; }
