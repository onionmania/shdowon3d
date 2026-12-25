/* 분위기: 시간·계절·날씨·소리, 캐릭터 꾸미기 */
'use strict';
const LIFE = (() => {
  const A=APP, {$}=A, st={season:1, weather:0, sound:true, vol:.7};
  try { const s=JSON.parse(localStorage.getItem('dowon3d-life')||'{}'); if(s.sound===false) st.sound=false; } catch {}
  const auto=(new Date().getMonth()); st.season=auto<2||auto===11?3:auto<5?0:auto<8?1:2;

  /* ── 소리 (모두 코드로 만든다) ── */
  let ac, master, rainG, birdT=2, stepN=0;
  function ctx() { if(!st.sound) return null; try { if(!ac) { ac=new (window.AudioContext||window.webkitAudioContext)(); master=ac.createGain(); master.gain.value=st.vol; master.connect(ac.destination); } if(ac.state==='suspended') ac.resume(); return ac; } catch { return null; } }
  addEventListener('pointerdown',()=>ctx(),{once:true}); addEventListener('keydown',()=>ctx(),{once:true});
  let nb; const noiseBuf=()=>{ if(nb) return nb; nb=ac.createBuffer(1,ac.sampleRate*2,ac.sampleRate); const d=nb.getChannelData(0); for(let i=0;i<d.length;i++) d[i]=Math.random()*2-1; return nb; };
  function hiss(dur,freq,q,gain,type='bandpass',at=0) { const c=ctx(); if(!c||c.state!=='running') return; const s=c.createBufferSource(), f=c.createBiquadFilter(), g=c.createGain(), t=c.currentTime+at; s.buffer=noiseBuf(); f.type=type; f.frequency.value=freq; f.Q.value=q; g.gain.setValueAtTime(gain,t); g.gain.exponentialRampToValueAtTime(.0008,t+dur); s.connect(f).connect(g).connect(master); s.start(t,Math.random()); s.stop(t+dur); }
  function tone(freq,dur,gain,type='sine',at=0,to) { const c=ctx(); if(!c||c.state!=='running') return; const o=c.createOscillator(), g=c.createGain(), t=c.currentTime+at; o.type=type; o.frequency.setValueAtTime(freq,t); if(to) o.frequency.exponentialRampToValueAtTime(to,t+dur); g.gain.setValueAtTime(0.0001,t); g.gain.linearRampToValueAtTime(gain,t+.012); g.gain.exponentialRampToValueAtTime(.0008,t+dur); o.connect(g).connect(master); o.start(t); o.stop(t+dur+.02); }
  const sfx={ step(){ A.ins?hiss(.06,1500,1.2,.10):SEASON.snow.value>.5?hiss(.12,2600,.8,.12):hiss(.09,520,.9,.17); }, jump(){tone(300,.16,.10,'triangle',0,560);}, door(){hiss(.5,900,.7,.05,'lowpass');}, tag(){tone(880,.12,.18,'square');tone(440,.25,.16,'square',.1);}, star(){[660,880,1320].forEach((f,i)=>tone(f,.3,.16,'triangle',i*.1));}, win(){[523,659,784,1047,1319].forEach((f,i)=>tone(f,.4,.16,'triangle',i*.12));}, go(){tone(520,.15,.18,'square');tone(780,.4,.18,'square',.18);},
    bell(){ const m=[[659,0],[523,.55],[587,1.1],[392,1.65],[392,2.75],[587,3.3],[659,3.85],[523,4.4]]; for(const [f,t] of m) { tone(f,1.3,.15,'sine',t); tone(f*2,.9,.05,'sine',t); tone(f*3.01,.4,.02,'sine',t); } },
    alarm(){ for(let i=0;i<6;i++) tone(i%2?640:880,.38,.11,'sawtooth',i*.4); } };
  function rainSound(on) { const c=ctx(); if(!c) return; if(on&&!rainG) { const s=c.createBufferSource(), f=c.createBiquadFilter(); s.buffer=noiseBuf(); s.loop=true; f.type='highpass'; f.frequency.value=1100; rainG=c.createGain(); rainG.gain.value=0; s.connect(f).connect(rainG).connect(master); s.start(); } if(rainG) rainG.gain.setTargetAtTime(on?(A.ins?.03:.10):0,c.currentTime,.4); }

  /* ── 날씨 알갱이: 카메라 둘레에서만 내린다 ── */
  const N=A.coarse?500:1000, seeds=Array.from({length:N},()=>[Math.random(),Math.random(),Math.random(),Math.random()]);
  const rain=new THREE.LineSegments(new THREE.BufferGeometry(),new THREE.LineBasicMaterial({color:'#cfe2ee',transparent:true,opacity:.5,fog:false})); rain.geometry.setAttribute('position',new THREE.BufferAttribute(new Float32Array(N*6),3)); rain.frustumCulled=false; rain.visible=false;
  const dot=tex(canvas(32,32,g=>{const r=g.createRadialGradient(16,16,2,16,16,15);r.addColorStop(0,'#fff');r.addColorStop(.6,'#fff');r.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=r;g.fillRect(0,0,32,32);})), petalT=tex(canvas(32,32,g=>{g.fillStyle='#fff';g.beginPath();g.ellipse(16,16,13,8,.5,0,7);g.fill();}));
  const flakes=new THREE.Points(new THREE.BufferGeometry(),new THREE.PointsMaterial({map:dot,size:.13,transparent:true,depthWrite:false,fog:false,toneMapped:false})); flakes.geometry.setAttribute('position',new THREE.BufferAttribute(new Float32Array(N*3),3)); flakes.frustumCulled=false; flakes.visible=false;
  A.scene.add(rain,flakes);
  const BX=34, BY=22; let t0=0;
  function fall(dt) { t0+=dt; const C=A.cam.position, under=A.mode==='walk'&&(A.ins||inFoot(C.x,C.z)&&C.y<ROOF), kind=st.weather===1?'rain':st.weather===2?'snow':st.season===0?'petal':st.season===2?'leaf':'';
    rain.visible=kind==='rain'&&!under; flakes.visible=!!kind&&kind!=='rain'&&!under; if(!rain.visible&&!flakes.visible) return;
    const near=A.mode==='walk'?1:3.4, wr=(v,c,L)=>c+((v*L-c)%L+L)%L-L/2;
    if(rain.visible) { const p=rain.geometry.attributes.position.array; for(let i=0;i<N;i++){const s=seeds[i],L=BX*near,H=BY*near,x=wr(s[0],C.x,L),z=wr(s[2],C.z,L),y=C.y-H/2+(((s[1]-t0*(1.1+s[3]*.3))%1)+1)%1*H; p[i*6]=x;p[i*6+1]=y;p[i*6+2]=z;p[i*6+3]=x+.03;p[i*6+4]=y+.55*near;p[i*6+5]=z;} rain.geometry.attributes.position.needsUpdate=true; }
    else { const n=kind==='snow'?N:Math.floor(N*.16), v=kind==='snow'?.075:.05, p=flakes.geometry.attributes.position.array; for(let i=0;i<n;i++){const s=seeds[i],L=BX*near,H=BY*near,w=Math.sin(t0*(.6+s[3])+s[0]*20)*.9; p[i*3]=wr(s[0],C.x,L)+w;p[i*3+1]=C.y-H/2+(((s[1]-t0*v*(.7+s[3]*.7))%1)+1)%1*H;p[i*3+2]=wr(s[2],C.z,L)+Math.cos(t0*.7+s[1]*20)*.7;} flakes.geometry.setDrawRange(0,n); const m=flakes.material; m.map=kind==='snow'?dot:petalT; m.size=(kind==='snow'?.13:.2)*near; m.color.set(kind==='snow'?'#ffffff':kind==='petal'?'#ffc9da':'#e08a34'); flakes.geometry.attributes.position.needsUpdate=true; } }

  /* ── 적용 ── */
  function paint() { const w=st.weather, dim=w===1?.42:w===2?.68:1, sky=A.scene.children.find(o=>o.material?.uniforms?.a); const u=sky.material.uniforms, g=new THREE.Color(A.time===2?'#1b2436':w===1?'#8d9ba6':'#c3ced8'); if(w) { u.a.value.lerp(g,.75); u.b.value.lerp(g,.6); A.scene.fog.color.copy(u.b.value); } A.scene.fog.near=w===1?60:w===2?70:170; A.scene.fog.far=w===1?330:w===2?360:620; const sun=A.scene.children.find(o=>o.isDirectionalLight&&o.castShadow); sun.intensity*=dim; A.world.clouds.visible=!w; }
  A.onTime.push(()=>A.world&&paint());
  function apply() { A.world.setSeason(st.season, st.weather===2||st.season===3); A.setTime(A.time); A.renderer.shadowMap.needsUpdate=true; rainSound(st.weather===1); }

  /* ── 분위기 창 ── */
  const rows=[['시간',['낮','노을','밤'],()=>A.time,v=>{A.setTime(v);}],['계절',['봄','여름','가을','겨울'],()=>st.season,v=>{st.season=v;apply();}],['날씨',['맑음','비','눈'],()=>st.weather,v=>{st.weather=v;apply();}],['학교',['평소','운동회 날'],()=>A.world.fest.visible?1:0,v=>A.setFest(!!v)],['소리',['켜기','끄기'],()=>st.sound?0:1,v=>{st.sound=!v; try{localStorage.setItem('dowon3d-life',JSON.stringify({sound:st.sound}));}catch{} if(!st.sound){ac?.close();ac=master=rainG=nb=null;}else{ctx();rainSound(st.weather===1);} }]];
  function sheet() { const box=$('moodRows'); box.replaceChildren(...rows.map(([n,opts,get,set])=>{ const d=document.createElement('div'); d.className='seg'; const l=document.createElement('span'); l.textContent=n; d.append(l); const g=document.createElement('div'); opts.forEach((o,i)=>{const b=document.createElement('button');b.textContent=o;b.setAttribute('aria-pressed',get()===i);b.onclick=()=>{set(i);[...g.children].forEach((c,k)=>c.setAttribute('aria-pressed',get()===k));};g.append(b);}); d.append(g); return d; })); $('mood').hidden=false; }
  $('bMood').onclick=()=>{ $('mood').hidden?sheet():$('mood').hidden=true; }; $('moodX').onclick=()=>$('mood').hidden=true; $('moodBell').onclick=()=>sfx.bell(); $('walkMood').onclick=()=>$('bMood').onclick();

  /* ── 꾸미기 창 ── */
  let draft, prev, ps, pc, spin=2.6; const PW=220, PH=280;
  function drawPreview() { if(!ps) { ps=new THREE.Scene(); ps.add(new THREE.HemisphereLight('#ffffff','#c9b8a6',2.4)); const d=new THREE.DirectionalLight('#fff',1.6); d.position.set(-1.5,3,-3); ps.add(d); pc=new THREE.PerspectiveCamera(30,PW/PH,.1,20); pc.position.set(0,1.35,-4.1); pc.lookAt(0,.95,0); }
    if(prev) { ps.remove(prev.g); prev.dispose(); } prev=makeAvatar(draft); prev.g.rotation.y=spin-2.6+.35; ps.add(prev.g);
    const R=A.renderer, rt=new THREE.WebGLRenderTarget(PW*2,PH*2,{samples:4}), old=R.toneMapping, sh=R.shadowMap.needsUpdate; R.toneMapping=THREE.NoToneMapping; const cc=R.getClearColor(new THREE.Color()), ca=R.getClearAlpha(); R.setClearColor('#dcefe9',1); R.setRenderTarget(rt); R.clear(); R.render(ps,pc); const px=new Uint8Array(PW*PH*16); R.readRenderTargetPixels(rt,0,0,PW*2,PH*2,px); R.setRenderTarget(null); R.setClearColor(cc,ca); R.toneMapping=old; R.shadowMap.needsUpdate=sh; rt.dispose();
    const c=$('avView').getContext('2d'), im=c.createImageData(PW*2,PH*2); for(let y=0;y<PH*2;y++) for(let x=0;x<PW*2;x++){const a=((PH*2-1-y)*PW*2+x)*4,b=(y*PW*2+x)*4;for(let k=0;k<3;k++)im.data[b+k]=255*Math.pow(px[a+k]/255,1/2.2);im.data[b+3]=255;} c.putImageData(im,0,0); }
  function dress() { draft={...A.myAv}; const box=$('avRows'), row=(n,k,items,color)=>{ const d=document.createElement('div'); d.className='seg'+(color?' sw':''); const l=document.createElement('span'); l.textContent=n; const g=document.createElement('div'); items.forEach((o,i)=>{const b=document.createElement('button'); if(color){b.style.background=o;b.setAttribute('aria-label',`${n} ${i+1}`);}else b.textContent=o; b.setAttribute('aria-pressed',draft[k]===i); b.onclick=()=>{draft[k]=i;[...g.children].forEach((c,j)=>c.setAttribute('aria-pressed',j===i));drawPreview();}; g.append(b);}); d.append(l,g); return d; };
    const num=document.createElement('div'); num.className='seg'; num.innerHTML='<span>등번호</span><div><button type="button">−</button><b id="avN"></b><button type="button">+</button></div>'; const show=()=>num.querySelector('b').textContent=draft.n; show(); const [m,p]=num.querySelectorAll('button'); m.setAttribute('aria-label','번호 줄이기'); p.setAttribute('aria-label','번호 늘리기'); m.onclick=()=>{draft.n=(draft.n+99)%100;show();drawPreview();}; p.onclick=()=>{draft.n=(draft.n+1)%100;show();drawPreview();};
    box.replaceChildren(row('머리','h',AV.hair),row('머리색','c',AV.hairC,1),row('얼굴','f',AV.face),row('피부','s',AV.skin,1),row('조끼','t',AV.top,1),row('바지','p',AV.pants,1),num); $('dress').hidden=false; drawPreview(); }
  $('bDress').onclick=dress; $('avView').onclick=()=>{spin+=.8;drawPreview();}; $('avRand').onclick=()=>{ $('dress').hidden=true; A.setAvatar(avRandom()); dress(); }; $('avOk').onclick=()=>{ A.setAvatar(draft); saveAvatar(draft); $('dress').hidden=true; for(const f of dressed) f(draft); }; $('avNo').onclick=()=>$('dress').hidden=true;
  const dressed=[];

  /* ── 매 순간 ── */
  let lastStep=0, wasAir=false, doorO=0;
  A.HOOK.step.push(()=>{ const n=Math.floor(A.me.step/Math.PI); if(n!==lastStep&&!A.me.air&&A.me.spd>1.2) sfx.step(); lastStep=n; if(A.me.air&&!wasAir&&A.me.vy>3) sfx.jump(); wasAir=A.me.air; });
  function tick(dt) { fall(A.calm?dt*.4:dt); if(A.mode==='walk') { if(st.weather===1&&rainG&&ac) rainG.gain.setTargetAtTime(A.ins?.03:.10,ac.currentTime,.4); birdT-=dt; if(birdT<0){birdT=3+Math.random()*6; if(!A.ins&&A.time===0&&st.weather===0&&st.season!==3){const f=2400+Math.random()*1200;for(let i=0;i<3;i++)tone(f+Math.random()*300,.09,.028,'sine',i*.13,f*1.25);}} } }
  A.HOOK.frame.push(tick);
  A.ready.push(s=>{ if(s?.life) Object.assign(st,s.life); apply(); });
  return { st, sfx, tone, hiss, apply, tick, dressed, doorSound(){sfx.door();} };
})();
