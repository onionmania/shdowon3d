/* 주유소 네 곳 — HD현대오일뱅크·SK·GS칼텍스 두 곳
   자리와 지붕은 카카오맵 항공사진(tools/town/gas.py), 캐노피와 주유기 모습은 거리뷰(2018~2019년).
   간판은 이름만 우리 글꼴과 비슷한 색으로 적고 상표 그림은 쓰지 않는다. */
'use strict';
const GAS=(()=>{
  const PI=Math.PI, P=a=>{const p=[];for(let i=0;i<a.length;i+=2)p.push([a[i]/100,a[i+1]/100]);return p;};
  const mix=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t], len=(a,b)=>Math.hypot(b[0]-a[0],b[1]-a[1]), dirY=(a,b)=>Math.atan2(-(b[1]-a[1]),b[0]-a[0]), mid=p=>p.reduce((s,q)=>[s[0]+q[0]/p.length,s[1]+q[1]/p.length],[0,0]);
  const bi=q=>(s,t)=>mix(mix(q[0],q[1],s),mix(q[3],q[2],s),t), Y=(x,z)=>Math.max(0,baseH(x,z)), F='"Noto Sans KR","Pretendard",sans-serif';
  const slab=(p,y0,y1,c,mt='solid')=>{ const g=new THREE.ExtrudeGeometry(new THREE.Shape(p.map(([x,z])=>new THREE.Vector2(x,-z))),{depth:y1-y0,bevelEnabled:false}); bake(mt,g,M(0,y0,0,0,-PI/2),c); };
  // 두 점을 잇는 들보. o: 바깥쪽(+)으로 민 거리
  const beam=(a,b,y,h,w,c,o=0,mt='solid')=>{ const m=mix(a,b,.5),r=dirY(a,b); box(mt,m[0]+Math.sin(r)*o,y,m[1]+Math.cos(r)*o,len(a,b),h,w,c,r); };
  const post=(x,z,y0,y1,r,c,base='#8d9296')=>{ bake('solid',new THREE.CylinderGeometry(r,r,y1-y0,14),M(x,(y0+y1)/2,z),c); bake('solid',new THREE.CylinderGeometry(r+.06,r+.1,.5,14),M(x,y0+.25,z),base); TOWN.solid(x,z,r+.12); };
  const cache=new Map(), art=(k,w,h,fn)=>cache.get(k)??(cache.set(k,FASHION.art(w,h,fn)),cache.get(k));
  const put=(uv,w,h,x,y,z,ry)=>{ const L=LAYER; LAYER='fash'; FASHION.signF(uv,w,h,x,y,z,ry); LAYER=L; };
  const fit=(g,t,w,s)=>{ g.font=`900 ${s}px ${F}`; const m=g.measureText(t).width; if(m>w) g.font=`900 ${s*w/m}px ${F}`; };
  // 글자만 있는 간판. 높이 h에 맞춰 너비를 돌려준다
  const word=(t,c)=>art('w'+t+c,Math.min(520,[...t].length*46+20),76,(g,w,h)=>{ g.fillStyle=c; fit(g,t,w-10,62); g.textAlign='center'; g.textBaseline='middle'; g.fillText(t,w/2,h/2+3); }), wide=t=>Math.min(520,[...t].length*46+20)/76;
  const text=(t,c,h,x,y,z,ry)=>put(word(t,c),h*wide(t),h,x,y,z,ry);
  // 가장자리(a→b)의 바깥면. 바깥을 볼 때 글자가 바로 보이게 돌린다
  const out=(a,b,c)=>{ const m=mix(a,b,.5), r=dirY(a,b), s=Math.sign((m[0]-c[0])*Math.sin(r)+(m[1]-c[1])*Math.cos(r))||1; return {r:r+(s<0?PI:0),at:(t,o)=>{const q=mix(a,b,s<0?1-t:t),R=r+(s<0?PI:0);return [q[0]+Math.sin(R)*o,q[1]+Math.cos(R)*o];},L:len(a,b)}; };
  // 캐노피 둘레 띠: 줄무늬 [높이 시작,끝,색]들
  const band=(q,y,h,C,w=.3,skip=[])=>{ const c=mid(q); q.forEach((a,i)=>{ if(skip.includes(i)) return; const E=out(a,q[(i+1)%q.length],c); C.forEach(([p0,p1,col],k)=>{ const [x,z]=E.at(.5,-w/2+.035); box('solid',x,y+h*(p0+p1)/2,z,E.L,h*(p1-p0),w,col,E.r); }); }); };
  const lights=(f,S,T,y)=>{ for(const s of S) for(const t of T) { const [x,z]=f(s,t); bake('solid',new THREE.CylinderGeometry(.26,.3,.1,14),M(x,y-.05,z),'#e4e6e4'); bake('lamp',new THREE.CylinderGeometry(.21,.21,.03,14),M(x,y-.11,z),'#fff6df'); } };

  // 밤에 지붕 밑 바닥과 천장이 환해지는 빛
  const pool=(q,y,h)=>{ const c=mid(q), g=q=>new THREE.ShapeGeometry(new THREE.Shape(q.map(([x,z])=>new THREE.Vector2(x,-z)))); bake('pool',g(q.map(p=>mix(p,c,-.12))),M(0,y+.09,0,0,-PI/2),'#352f22'); bake('pool',g(q),M(0,y+.1,0,0,-PI/2),'#352f22'); bake('pool',g(q.map(p=>mix(p,c,.02))),M(0,y+h-.04,0,0,-PI/2),'#4a4334'); };

  /* 주유기: 양쪽에 화면과 주유건. 노란 손잡이는 휘발유, 초록은 경유 */
  function pump(x,z,ry,B) { const y=Y(x,z)+.16, S=PARKS.Kit(x,z,ry,y,TOWN.solid); S.box(0,.14,0,1,.28,.6,'#3a3e42'); S.box(0,.72,0,.96,.9,.54,B.a); S.box(0,1.42,0,.96,.52,.5,'#f1f3f2'); S.box(0,2.2,0,1.02,.32,.56,B.a); for(const e of[-.43,.43]) S.box(e,1.86,0,.07,.4,.42,'#c9cdcd'); S.box(0,.3,0,.98,.06,.56,B.b);
    for(const e of[-1,1]) { S.box(-.12,1.47,e*.255,.5,.34,.02,'#12181c'); S.box(-.12,1.52,e*.268,.42,.1,.01,'#8fe0b0'); S.box(-.12,1.39,e*.268,.42,.09,.01,'#8fe0b0'); S.box(.3,1.47,e*.26,.2,.3,.03,'#2a2f34'); S.box(.3,1.36,e*.28,.13,.09,.02,'#d9dcdc'); S.box(0,.74,e*.275,.9,.05,.02,B.b);
      [['#f0c22e',-.36],['#3f9a4a',-.14],['#f0c22e',.1]].forEach(([c,u],i)=>{ S.box(u,.98,e*.3,.15,.3,.09,'#22262a'); S.box(u,1.06,e*.37,.06,.22,.07,c); S.rod([u,.95,e*.38],[u,.84,e*.47],.018,'#c9cdcd',6); S.tube([[u,1.1,e*.37],[u+.1,.62,e*.5],[u+.16,.38,e*.48],[u+.24,.8,e*.42],[u*.5+.24,2.02,e*.3]],.022,'#17191b',14,5); }); }
    S.post(0,0,.62); }
  // 주유기 섬: 턱, 양 끝 구부린 쇠봉, 주유기 n대, 소화기와 휴지통
  function island(a,b,B,n=2) { const L=len(a,b), r=dirY(a,b), [x,z]=mix(a,b,.5), y=Y(x,z), S=PARKS.Kit(x,z,r,y,TOWN.solid); S.box(0,.08,0,L,.16,1.15,'#b9b6ac'); S.box(0,.165,0,L-.12,.02,1.02,'#c9c6bc'); for(const e of[-1,1]) { S.box(e*(L/2-.03),.09,0,.1,.18,1.17,'#e8c22e'); S.tube([[e*(L/2-.28),.1,-.42],[e*(L/2-.28),.72,-.42],[e*(L/2-.28),.82,-.3],[e*(L/2-.28),.82,.3],[e*(L/2-.28),.72,.42],[e*(L/2-.28),.1,.42]],.055,B.a,18,7); S.post(e*(L/2-.28),0,.5); }
    for(let i=0;i<n;i++) { const [X,Z]=mix(a,b,(i+.5)/n*.76+.12); pump(X,Z,r,B); } { S.box(0,.62,0,.34,.8,.34,'#d9dcdb'); S.box(0,1.05,0,.38,.07,.38,B.a); } S.cyl(L/2-.75,.42,.28,.09,.09,.44,'#cf2f28',10); S.cyl(L/2-.75,.68,.28,.03,.05,.09,'#22262a',8); }
  // 값 알림판: 숫자는 발광 글씨
  const PRICE={hd:[1737,1742],sk:[1737,1742],gs1:[1779,1779],gs2:[1737,1742]};
  const priceArt=(k,B)=>art('pr'+k,220,400,(g,W,H)=>{ g.fillStyle=B.a;g.fillRect(0,0,W,H); g.fillStyle='#fff';g.fillRect(0,0,W,92); g.fillStyle=B.t??B.a; g.textAlign='center';g.textBaseline='middle'; fit(g,B.n,W-20,44); g.fillText(B.n,W/2,49); [['휘발유',PRICE[k][0],'#ffd23a'],['경유',PRICE[k][1],'#8fe07a']].forEach(([n,p,c],i)=>{ const v=108+i*142; g.fillStyle='#fff';g.font=`800 32px ${F}`;g.fillText(n,W/2,v+18); g.fillStyle='#101418';g.fillRect(14,v+40,W-28,82); g.fillStyle=c;g.font='900 68px "DejaVu Sans Mono","Consolas",monospace';g.fillText(p,W/2,v+84,W-44); }); });
  function price(k,x,z,ry,B,w=1.5,h=3.4) { const y=Y(x,z), uv=priceArt(k,B);
    box('solid',x,y+.12,z,w+.3,.24,.7,'#8d9296',ry); box('solid',x,y+.24+h/2,z,w,h,.34,B.a,ry); for(const e of[0,PI]) put(uv,w-.08,h-.1,x+Math.sin(ry+e)*.18,y+.24+h/2,z+Math.cos(ry+e)*.18,ry+e); TOWN.solid(x-Math.cos(ry)*.45,z+Math.sin(ry)*.45,.45); TOWN.solid(x+Math.cos(ry)*.45,z-Math.sin(ry)*.45,.45); }
  const poleArt=(B,round)=>art('po'+B.n+(round?1:0),256,round?340:180,(g,W,V)=>{ if(round){ g.fillStyle='#fff';g.beginPath();g.ellipse(W/2,V/2,W/2-2,V/2-2,0,0,7);g.fill(); g.fillStyle=B.a;g.beginPath();g.ellipse(W/2,V/2,W/2-14,V/2-14,0,0,7);g.fill(); g.save();g.clip();g.fillStyle=B.b;g.fillRect(0,V*.72,W,V);g.restore(); } else { g.fillStyle='#fff';g.fillRect(0,0,W,V);g.fillStyle=B.a;g.fillRect(8,8,W-16,V-16);g.fillStyle=B.b;g.fillRect(8,V-34,W-16,26); } g.fillStyle='#fff';g.textAlign='center';g.textBaseline='middle'; const q=B.two??[B.n]; q.forEach((t,i)=>{ fit(g,t,W-56,60); g.fillText(t,W/2,V*(round?.46:.43)+(i-(q.length-1)/2)*62); }); });
  // 높은 기둥 간판. round: 달걀 모양
  function pole(x,z,ry,B,h,o={}) { const y=Y(x,z), w=o.w??2.4, H=o.h??1.7; post(x,z,y,y+h-H/2,.17,o.c??'#c9cdcd'); const uv=poleArt(B,o.round);
    const c=y+h; if(o.round) { const g=new THREE.CylinderGeometry(1,1,.36,28); bake('solid',g,M(x,c,z,ry,PI/2,0,w/2,1,H/2),'#e9ecec'); } else box('solid',x,c,z,w,H,.36,'#e9ecec',ry); for(const e of[0,PI]) put(uv,w-.04,H-.04,x+Math.sin(ry+e)*.2,c,z+Math.cos(ry+e)*.2,ry+e); }
  const hang=(t,B,x,y,z,ry,w=3,h=.8)=>{ box('solid',x,y,z,w,h,.2,B.a,ry); for(const e of[-1,1]) rod('solid',[x+Math.cos(ry)*w*.4*e,y+h/2,z-Math.sin(ry)*w*.4*e],[x+Math.cos(ry)*w*.4*e,y+h/2+.5,z-Math.sin(ry)*w*.4*e],.025,'#8d9296',5); for(const e of[0,PI]) text(t,'#ffffff',Math.min(h*.72,w*.86/wide(t)),x+Math.sin(ry+e)*.115,y,z+Math.cos(ry+e)*.115,ry+e); };
  const mark=(t,x,z,ry,c='#f1f2ee',s=1.6)=>{ const uv=word(t,c), g=new THREE.PlaneGeometry(s*wide(t),s*1.5),u=g.attributes.uv; for(let k=0;k<4;k++) u.setXY(k,u.getX(k)?uv[2]:uv[0],u.getY(k)?uv[3]:uv[1]); const L=LAYER; LAYER='fash'; bake('fsign',g,M(x,Y(x,z)+.07,z,ry,-PI/2),'#ffffff'); LAYER=L; };
  const arrow=(x,z,ry,c='#f1f2ee')=>{ const g=new THREE.ShapeGeometry(new THREE.Shape([[-.14,-1.3],[.14,-1.3],[.14,.3],[.45,.3],[0,1.3],[-.45,.3],[-.14,.3]].map(p=>new THREE.Vector2(...p)))); bake('pline',g,M(x,Y(x,z)+.05,z,ry,-PI/2),c); };
  // 자동 세차기: 문틀, 파란 솔, 비닐막
  function wash(q,y,h) { const f=bi(q), r=dirY(q[0],q[1]), L=len(q[0],q[1]), D=len(q[1],q[2]); for(const s of[0,1]) { const a=f(s,.02),b=f(s,.98); beam(a,b,y+h-.35,.7,.3,'#e9ecec'); for(const p of[a,b]) { box('solid',p[0],y+h/2,p[1],.35,h,.35,'#e9ecec',r); TOWN.solid(p[0],p[1],.3); } } slab([f(0,0),f(1,0),f(1,1),f(0,1)],y+h-.12,y+h+.12,'#dfe3e3'); for(const t of[.02,.98]) { beam(f(0,t),f(1,t),y+h/2,h-.3,.08,'#b9ccd4'); for(let i=0;i<=4;i++){const p=f(i/4,t);TOWN.solid(p[0],p[1],.35);} } for(const s of[.35,.65]) for(const t of[.2,.8]) { const [x,z]=f(s,t); bake('solid',new THREE.CylinderGeometry(.42,.42,2.3,9),M(x,y+1.35,z),'#2f74c0'); bake('solid',new THREE.CylinderGeometry(.46,.46,.14,9),M(x,y+2.55,z),'#cfd4d4'); } }
  // 사무실 창과 유리문. 가장 긴 벽 n에는 문도 낸다
  const windows=(B,dir)=>{ const [dx,dz]=dir, v=B.W.map(w=>w.nx*dx+w.nz*dz+Math.min(w.L,20)*.01), n=v.indexOf(Math.max(...v)); B.W.forEach((w,i)=>{ if(w.L<4) return; if(i===n) { const m=.5, k=Math.max(2,Math.round((w.L-1)/2.2)), u=(w.L-1)/k; w.face('glass',w.L/2,B.y+1.5,w.L-1,2.5,.04,'#7f9ea4'); for(let q=0;q<=k;q++) w.face('solid',m+u*q,B.y+1.5,.09,2.5,.07,'#e6e9e8'); for(const h of[.28,2.2,2.74]) w.face('solid',w.L/2,B.y+h,w.L-1,.08,.07,'#e6e9e8'); const g=m+u*(Math.floor(k/2)+.5); w.bx('solid',g+u*.3,B.y+1.2,.12,.05,.8,.06,'#d9dcdc'); w.bx('solid',g,B.y+.05,.6,u,.1,1,'#9a958b'); } else { const k=Math.max(1,Math.round(w.L/3.2)); for(let q=0;q<k;q++) win(w,w.L*(q+.5)/k,B.y+1.8,1.5,1.1,{f:'#e6e7e3'}); } }); };

  function build() { const d=Object.fromEntries(Object.entries(TOWNMAP.sport).filter(([k])=>/^(hd|sk|gs)/.test(k)).map(([k,v])=>[k,Array.isArray(v[0])?v.map(P):P(v)])); LAYER='gas'; const W='#ffffff';
    const HD={n:'HD현대오일뱅크',two:['HD현대','오일뱅크'],a:'#1f62ae',b:'#7fc043'}, SK={n:'SK주유소',a:'#e2392c',b:'#f39a2c'}, GS={n:'GS칼텍스',a:'#159a93',b:'#f08a2a'};
    const EAST=Math.atan2(.7888,.6147);
    poleArt(HD,1); for(const [k,B] of[['hd',HD],['sk',SK],['gs1',GS],['gs2',GS]]) priceArt(k,B); poleArt(GS);   // 키 큰 그림부터 나란히 놓는다

    /* ── HD현대오일뱅크: 수인로 3356 ── */
    { const q=d.hd,f=bi(q),y=Y(...mid(q)),h=5,R=dirY(q[0],q[1]);  // q0-q1이 큰길 쪽
      // 가운데가 뚫려 하늘빛이 드는 지붕
      const rim='#eff1ef', s0=.12,s1=.82,t0=.26,t1=.8; for(const p of [[f(0,0),f(1,0),f(1,t0),f(0,t0)],[f(0,t1),f(1,t1),f(1,1),f(0,1)],[f(0,t0),f(s0,t0),f(s0,t1),f(0,t1)],[f(s1,t0),f(1,t0),f(1,t1),f(s1,t1)]]) slab(p,y+h,y+h+.55,rim); slab([f(s0,t0),f(s1,t0),f(s1,t1),f(s0,t1)],y+h+.42,y+h+.5,'#7fa6a8','glass'); for(let i=0;i<=6;i++) { const a=f(s0+(s1-s0)*i/6,t0),b=f(s0+(s1-s0)*i/6,t1); beam(a,b,y+h+.42,.4,.22,rim); } beam(f(s0,.53),f(s1,.53),y+h+.42,.34,.18,rim);
      for(let i=1;i<26;i++) { beam(f(i/26,.02),f(i/26,t0),y+h-.01,.03,.05,'#d6d3c6'); } band(q,y+h,1.15,[[0,.12,'#f6f7f5'],[.12,.24,HD.b],[.24,.8,HD.a],[.8,1,'#f6f7f5']],.3); lights(f,[.1,.3,.5,.7,.9],[.13,.9],y+h);
      const c=mid(q); q.forEach((a,i)=>{ const E=out(a,q[(i+1)%4],c), big=E.L>14; const [x,z]=E.at(big?.76:.5,.07), hh=.78; text('HD현대오일뱅크',W,hh,x,y+h+.6,z,E.r); if(big){ const [X,Z]=E.at(.12,.07); text('셀프',W,hh,X,y+h+.6,Z,E.r); } });
      for(const t of[.2,.86]) for(const s of[.12,.5,.88]) { const [x,z]=f(s,t); post(x,z,Y(x,z),y+h,.26,'#eceeec',HD.a); }
      pool(q,y,h); d.hdi.forEach((l,i)=>island(l[0],l[1],HD,2)); hang('셀프 주유소',HD,...((p)=>[p[0],y+h-.75,p[1]])(f(.36,.16)),R,3.2,.8);
      { const [a,b]=d.hdp; pole(a[0],a[1],R+PI/2,HD,8.4,{round:1,w:2.2,h:3}); price('hd',b[0],b[1],R+PI/2,HD); }
      const m=f(.05,-.22), n=f(1.12,.3); arrow(m[0],m[1],R-PI/2+.5); mark('IN',...f(.2,-.13),R); mark('OUT',...f(1.09,-.02),R+PI); arrow(n[0],n[1],R+PI);
      wash(d.hdw,y,3.5); { const E=out(d.hdw[1],d.hdw[2],mid(d.hdw)), [x,z]=E.at(.5,.2); text('AUTO WASH','#1f62ae',.55,x,y+3.15,z,E.r); } }
    /* ── SK주유소: 수인로 3380. 2층 건물 아래가 주유소 ── */
    { const q=d.sk,f=bi(q),y=Y(...mid(q)),h=4.55,R=dirY(q[0],q[1]), top=y+10.6; slab(q,y+h,y+h+.3,'#d9dad6'); slab([f(0,0),f(1,0),f(1,1),f(0,1)],y+h+.3,top,'#cfd1cc'); slab(q,top,top+.12,'#b9bdbd');
      for(let i=1;i<18;i++) beam(f(i/36,.03),f(i/36,.6),y+h-.01,.03,.05,'#b9bab4'); const c=mid(q);
      // 앞과 서쪽: 흰 띠, 유리 2층, 붉은 머리띠. 뒤와 동쪽은 벽과 창
      q.forEach((a,i)=>{ const E=out(a,q[(i+1)%4],c), B=(mt,s,yy,w,hh,dp,col,o=0)=>{const [x,z]=E.at(s,o);box(mt,x,yy,z,w,hh,dp,col,E.r);}; if(i===0||i===3) { B('solid',.5,y+h+.62,E.L+.1,1.35,.36,'#f6f6f3',.1); B('solid',.5,y+h+.42,E.L+.12,.26,.38,SK.a,.11); B('solid',.5,y+h+.2,E.L+.12,.1,.38,SK.b,.11); B('glass',.5,y+7.4,E.L-.4,2.9,.1,'#7d9ca0',.02); const k=Math.round(E.L/1.9); for(let j=0;j<=k;j++) B('solid',.01+.98*j/k,y+7.4,.1,2.9,.14,'#eceeec',.05); B('solid',.5,y+7,E.L-.3,.08,.14,'#eceeec',.06); B('solid',.5,y+9.75,E.L+.2,1.8,.4,'#c8322e',.12); B('solid',.5,y+8.86,E.L+.2,.14,.44,'#f1f1ee',.13); if(i===0){ const [x,z]=E.at(.42,.32),[X,Z]=E.at(.12,.32); text('SK주유소',SK.a,.74,x,y+h+.87,z,E.r); text('Self','#e2392c',.7,X,y+h+.87,Z,E.r); } else { const [x,z]=E.at(.5,.32); text('SK주유소',SK.a,.74,x,y+h+.87,z,E.r); } }
        else { const k=Math.round(E.L/3.4); for(let j=0;j<k;j++) for(const v of[6.3,9]) { B('solid',(j+.5)/k,y+v,1.7,1.2,.08,'#eceae4',.03); B('glass',(j+.5)/k,y+v,1.5,1,.08,'#6f8f98',.06); } } });
      // 지붕 태양광판 두 줄
      for(const [t0,t1] of[[.1,.44],[.56,.93]]) { const g=[f(.03,t0),f(.97,t0),f(.97,t1),f(.03,t1)],G=bi(g); slab(g,top+.35,top+.42,'#1c2a3c'); for(let i=0;i<=27;i++) beam(G(i/27,0),G(i/27,1),top+.43,.03,.05,'#8fa0ae'); for(const t of[0,.25,.5,.75,1]) beam(G(0,t),G(1,t),top+.43,.03,.05,'#8fa0ae'); }
      // 서쪽으로 내민 지붕
      { const w=d.skw,g=bi(w); slab(w,y+h+.02,y+h+.6,'#eeeeea'); band(w,y+h,1.3,[[0,.08,'#f6f6f3'],[.08,.2,SK.b],[.2,.42,SK.a],[.42,1,'#f6f6f3']],.3,[1]); const p=g(.2,.3); post(p[0],p[1],Y(...p),y+h,.24,'#c9cccb',SK.b); lights(g,[.5],[.5],y+h); }
      for(const [s,t] of[[.04,.32],[.265,.32],[.49,.32],[.63,.32]]) { const p=f(s,t); post(p[0],p[1],Y(...p),y+h,.33,'#aeb4b6',SK.b); } lights(f,[.06,.17,.28,.39,.5,.6],[.12,.46],y+h); pool([f(0,0),f(.66,0),f(.66,.6),f(0,.6)],y,h); d.ski.forEach(l=>island(l[0],l[1],SK,2)); { const p=d.skp; price('sk',p[0][0],p[0][1],R+PI/2,SK); } mark('IN',...f(-.02,-.12),R); arrow(...f(.58,.0),R+PI); hang('셀프 주유',SK,...((p)=>[p[0],y+h-.6,p[1]])(f(.265,.1)),R,2.6,.7); }
    /* ── GS칼텍스 두 곳 ── */
    { const q=d.gs1,f=bi(q),y=Y(...mid(q)),h=4.9,T=GS.a; // q0-q1이 서해안로 쪽(북→남)
      slab(q,y+h,y+h+.5,'#d9dcd9'); slab(q,y+h+.5,y+h+.6,'#3f7fb8'); for(const s of[0,.17,.5,.8,1]) beam(f(s,0),f(s,1),y+h+.64,.1,.12,'#dfe6ea'); for(let i=1;i<22;i++) beam(f(i/22,.02),f(i/22,.98),y+h-.01,.03,.05,'#b9bdb9'); band(q,y+h,1.05,[[0,.68,T],[.68,1,'#f3f5f4']],.3,[2]);
      const c=mid(q),E=out(q[0],q[1],c),[x,z]=E.at(.5,.07); text('GS칼텍스',W,.72,x,y+h+.36,z,E.r); const N=out(q[3],q[0],c),[x1,z1]=N.at(.45,.07); text('GS칼텍스',W,.72,x1,y+h+.36,z1,N.r);
      for(const t of[.1,.8]) for(const s of[.1,.5,.92]) { const p=f(s,t); post(p[0],p[1],Y(...p),y+h,.2,T,'#e9ecec'); } lights(f,[.15,.5,.85],[.15,.5,.85],y+h);
      // 남쪽: 지붕 없이 들보만 짠 틀
      const w=d.gs1f,g=bi(w); band(w,y+h,1.05,[[0,.68,T],[.68,1,'#f3f5f4']],.34,[3]); { const e=out(w[1],w[2],mid(w)),[a,b]=e.at(.5,.07); text('GS칼텍스',W,.72,a,y+h+.36,b,e.r); const e2=out(w[0],w[1],mid(w)),[a2,b2]=e2.at(.5,.07); text('까치주유소',W,.7,a2,y+h+.36,b2,e2.r); }
      for(const s of[.25,.5,.75]) beam(g(s,0),g(s,1),y+h+.5,.36,.2,T); for(const t of[.33,.66]) beam(g(0,t),g(1,t),y+h+.5,.36,.2,T); for(const [s,t] of[[.9,.08],[.9,.92],[.08,.92]]) { const p=g(s,t); post(p[0],p[1],Y(...p),y+h,.24,T,'#e9ecec'); } { const p=g(.5,.96); post(p[0],p[1],Y(...p),y+9.6,.22,T,'#e9ecec'); bake('solid',new THREE.ConeGeometry(.32,1.2,12),M(p[0],y+10.2,p[1]),'#0f7f79'); } { const p=f(.98,.42); hang('까치 주유소',GS,p[0],y+h-.65,p[1],dirY(w[0],w[3]),3.2,.8); }
      pool(q,y,h); pool(w,y,h); d.gs1i.forEach(l=>island(l[0],l[1],GS,2)); const [a,b]=d.gs1p; pole(a[0],a[1],EAST+PI/2+.2,GS,8,{c:T,w:2.8,h:1.9}); price('gs1',b[0],b[1],EAST,GS,1.5,2.3);
      for(const [p,r] of d.gs1b) { beam(p,r,Y(...p)+.32,.6,1.05,T); for(let i=0;i<7;i++) { const [X,Z]=mix(p,r,(i+.5)/7); bake('solid',new THREE.IcosahedronGeometry(.44,1),M(X,Y(X,Z)+.78,Z,i,0,0,1,.75,1),i%3?'#4f7a48':'#6f9a4c'); TOWN.solid(X,Z,.55); } }
      mark('IN',...g(1.12,.35),EAST); arrow(...g(1.12,.62),EAST); mark('셀프',...g(1.12,.05),EAST,'#e9f0ea',1.3); }
    { const q=d.gs2,f=bi(q),y=Y(...mid(q)),h=5,T=GS.a, A=d.gs2a; // q0-q1이 수인로 쪽
      slab(q,y+h,y+h+.5,'#dfe1de'); slab(q,y+h+.5,y+h+.6,'#54362c'); for(const s of[.33,.66]) beam(f(s,0),f(s,1),y+h+.62,.06,.12,'#6b493c'); for(let i=1;i<20;i++) beam(f(i/20,.02),f(i/20,.8),y+h-.01,.03,.05,'#c3c6c1');
      // 둥근 초록 채광창
      { const [a,b]=d.gs2v,L=len(a,b),r=dirY(a,b),[x,z]=mix(a,b,.5), g=new THREE.CylinderGeometry(1.75,1.75,L,16,1,false,0,PI); bake('solid',g,new THREE.Matrix4().makeTranslation(x,y+h+.5,z).multiply(new THREE.Matrix4().makeRotationY(r)).multiply(new THREE.Matrix4().makeRotationZ(PI/2)),'#2f7f6a'); for(let i=0;i<=7;i++){ const p=mix(a,b,i/7); bake('solid',new THREE.TorusGeometry(1.78,.05,5,16,PI),M(p[0],y+h+.5,p[1],r+PI/2),'#cfe3da'); } }
      // 앞으로 길게 뻗은 활 모양 띠와 양 날개
      const face=(a,b,flip)=>{ beam(a,b,y+h+.5,1.1,.32,'#f3f5f4'); beam(a,b,y+h+.22,.52,.35,T); }; for(let i=1;i<A.length;i++) face(A[i-1],A[i]); face(...d.gs2w); face(...d.gs2e); const c=mid(q); { const e=out(A[2],A[3],c),[x,z]=e.at(.5,.2); text('GS칼텍스',W,.56,x,y+h+.22,z,e.r); const e1=out(A[1],A[2],c),[x1,z1]=e1.at(.5,.2); text('셀프주유소',T,.54,x1,y+h+.76,z1,e1.r); const e2=out(...d.gs2w,c),[x2,z2]=e2.at(.45,.2); text('GS칼텍스',W,.56,x2,y+h+.22,z2,e2.r); const e3=out(...d.gs2e,c),[x3,z3]=e3.at(.5,.2); text('GS칼텍스',W,.56,x3,y+h+.22,z3,e3.r); }
      for(let i=1;i<6;i++) { beam(mix(d.gs2w[0],d.gs2w[1],i/6),mix(q[0],q[3],i/6),y+h+.42,.24,.14,'#e4e8e8'); } for(const p of [mix(A[0],d.gs2w[1],.06),mix(A[4],d.gs2e[1],.06),f(.06,.08),f(.5,.06),f(.94,.08),f(.05,.72),f(.95,.72)]) post(p[0],p[1],Y(...p),y+h,.28,'#dfe4e4',T); lights(f,[.15,.5,.85],[.1,.42,.7],y+h); pool([f(0,0),f(1,0),f(1,.8),f(0,.8)],y,h); d.gs2i.forEach(l=>island(l[0],l[1],GS,2));
      { const [a,b]=d.gs2p, r=dirY(q[0],q[1]); price('gs2',a[0],a[1],r+PI/2,GS); pole(b[0],b[1],r+PI/2,GS,8,{c:T,w:2.8,h:1.9}); mark('IN',...f(-.45,.1),r-PI/2); arrow(...f(-.28,.12),r-PI/2); arrow(...f(1.25,-.25),r-PI/2+.5); }
      // 길가 화단: 진달래와 철쭉
      { const b=d.gs2b,g=bi(b),y0=Y(...mid(b)); slab(b,y0-.1,y0+.28,'#a39e92'); slab([g(.02,.06),g(.98,.06),g(.98,.94),g(.02,.94)],y0+.2,y0+.32,'#5f7a42'); [['#d2407f',.12,.5,1.2],['#e0482f',.33,.45,1],['#d2407f',.63,.45,1.25],['#e0482f',.82,.4,1]].forEach(([c,s,t,r])=>{ const [x,z]=g(s,t); for(let i=0;i<5;i++) bake('solid',new THREE.IcosahedronGeometry(r*.55,1),M(x+Math.cos(i*2.4)*r*.4,y0+.65+(i%2)*.2,z+Math.sin(i*2.4)*r*.4,i,i),i%2?c:'#4f7a40'); TOWN.solid(x,z,r); }); for(let i=0;i<9;i++){ const [x,z]=g((i+.5)/9,.88); bake('solid',new THREE.IcosahedronGeometry(.4,1),M(x,y0+.5,z,i),'#5a8046'); } for(let i=0;i<=8;i++) for(const t of[.2,.5,.8]) { const [x,z]=g(i/8,t); TOWN.solid(x,z,.55); } } }

    LAYER='fash'; const S=[.7888,.6147],E=[.6147,-.7888]; windows(FASHION.shop('hd_office',{col:'#b4b8b8',rib:'#a4a9a9',roof:'#3f4a52',cap:'#eef0ee',frame:'#e4e7e6',f:[{d:'s',s:[['신천셀프주유소','#1f62ae',W]],fh:.7,g:0}]}),S);
    windows(FASHION.shop('sk_back',{col:'#e2dcc9',roof:'#8d9294',cap:'#8d9294',f:[{d:'s',g:0,s:[]}]}),S); windows(FASHION.shop('sk_shop',{col:'#d6d3ca',roof:'#8d9294',cap:'#8d9294',f:[{d:'s',g:0,s:[],awn:'#c8322e'},{d:'w',g:0,s:[]}]}),S);
    windows(FASHION.shop('gasoffice',{col:'#5fb5ab',roof:'#4a4a4c',cap:'#e9ecec',frame:'#3f8f88',f:[{d:'w',g:0,s:[['까치주유소','#159a93',W]],up:'glass'},{d:'s',g:0,s:[],up:'glass'}]}),[-E[0],-E[1]]);
    windows(FASHION.shop('gs2_office',{col:'#dfe5e2',roof:'#4f9a78',cap:'#159a93',frame:'#f1f3f2',f:[{d:'n',g:0,s:[['기정에너지주유소','#159a93',W]],fh:.8}]}),[-S[0],-S[1]]);
    windows(FASHION.shop('gongim',{col:'#c9ccca',rib:'#b4b8b6',roof:'#4a4e52',cap:'#2f5fa8',f:[{d:'e',g:0,s:[['공임나라','#2f5fa8',W]]},{d:'n',g:0,s:[['자동차 정비','#2f5fa8',W]]}]}),E);
    LAYER=''; }
  const mount=(G,mats)=>{ const m=mats.pool=new THREE.MeshBasicMaterial({vertexColors:true,transparent:true,opacity:0,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide,fog:false}); m.onBeforeRender=()=>{m.opacity=TOWN.glow.value;}; flush(G,'gas',mats); };
  return {build,mount,U:{P,mix,len,dirY,mid,bi,Y,slab,beam,post,out,text,word,wide,put,art,mark,arrow,windows,fit,F}};
})();
