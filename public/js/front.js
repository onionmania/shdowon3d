/* 정문 앞 건물과 길가 — 자리는 위성사진(tools/town/front.py), 모습은 거리뷰를 보고 한 채씩 맞췄다.
   벽마다 [창 종류]를 정하면 층마다 알아서 채운다. 바깥에서 볼 때 왼쪽이 0이다. */
'use strict';
const FRONTS=Object.fromEntries(TOWNMAP.front.map(([i,n,fl,fh,...p])=>[n,{fl,fh,p:p.map(([a,b])=>[a/10,b/10])}]));

/* 벽 하나를 다루는 자: s는 왼쪽 끝에서 잰 거리, o는 벽에서 튀어나온 거리 */
function wallOf(p,q,cw) { const [a,b]=cw?[p,q]:[q,p], L=Math.hypot(b[0]-a[0],b[1]-a[1]), ux=(b[0]-a[0])/L, uz=(b[1]-a[1])/L, nx=-uz, nz=ux, ry=Math.atan2(nx,nz);
  const at=(s,o=0)=>[a[0]+ux*s+nx*o,a[1]+uz*s+nz*o];
  const face=(mat,s,y,w,h,o,col)=>{ const g=new THREE.PlaneGeometry(w,h),u=g.attributes.uv,[x,z]=at(s,o); for(let k=0;k<4;k++) u.setXY(k,u.getX(k)*w,u.getY(k)*h); bake(mat,g,M(x,y,z,ry),col); };
  const bx=(mat,s,y,o,w,h,d,col)=>{ const [x,z]=at(s,o); box(mat,x,y,z,w,h,d,col,ry); };
  const text=(uv,s,y,w,h,o=.1)=>{ const [x,z]=at(s,o); signAt(uv,w,h,x,y,z,ry); };
  return {a,b,L,nx,nz,ry,at,face,bx,text}; }

// 편의점 간판을 달 벽 (town.js가 먼저 부른다)
function storeSign() { const F=FRONTS.store,P=F.p,W=wallOf(P[5],P[0],true),y=Math.max(...P.map(p=>baseH(p[0],p[1])))+.02; return {a:W.a,q:W.b,L:W.L,nx:W.nx,nz:W.nz,y,top:y+13.5,used:[]}; }

/* 창문들 */
const FR='#eceae2', GL=['#6f8f92','#7c9a9c','#66858b','#84a09c'];
function win(W,s,y,w,h,o={}) { const c=o.f??FR; W.face('solid',s,y,w+.16,h+.16,.035,c); W.face('glass',s,y,w,h,.06,o.gl??GL[Math.floor(rnd()*4)]); const n=o.n??(w>2.4?3:2); for(let k=1;k<n;k++) W.face('solid',s-w/2+w*k/n,y,.06,h,.08,c); W.bx('solid',s,y-h/2-.1,.07,w+.26,.07,.16,c);
  if(o.bar) { for(let k=0,m=Math.round(w/.22);k<=m;k++) W.face('solid',s-w/2+w*k/m,y,.025,h+.1,.2,'#dadcd8'); for(const q of [-.5,0,.5]) W.face('solid',s,y+q*h,w+.1,.035,.21,'#dadcd8'); }
  if(o.awn) W.bx('solid',s,y+h/2+.16,.22,w+.3,.05,.46,o.awn); }
function rail(W,s,y,w,col,h=.95,o=.42) { W.bx('solid',s,y+h,o,w,.05,.05,col); W.bx('solid',s,y+.12,o,w,.04,.04,col); const m=Math.max(3,Math.round(w/.26)); for(let k=0;k<=m;k++) W.face('solid',s-w/2+w*k/m,y+h/2,.028,h,o,col); for(const e of [-1,1]) W.bx('solid',s+e*w/2,y+h*.5,o/2,.05,h,o,col); }
function acUnit(W,s,y,o=.6) { W.bx('solid',s,y,o,.86,.62,.34,'#e6e5df'); const [x,z]=W.at(s-.12,o+.175); bake('solid',new THREE.CircleGeometry(.22,14),M(x,y,z,W.ry),'#8a8e8e'); }
// 발코니 한 칸: 유리문, 난간, 가끔 실외기나 차양
function balc(W,s,y,w,fh,o) { const dark=rnd()<(o.dark??.2), c=dark?'#5b4a3c':FR; W.bx('solid',s,y+.02,.24,w+.1,.14,.5,o.slab??o.col); win(W,s,y+1.32,w-.25,2.05,{f:c,n:w>3?4:3,gl:rnd()<.5?'#8fb3b8':'#7c9ea4'}); rail(W,s,y+.1,w,o.rail??'#c9cdcb'); if(rnd()<.33) acUnit(W,s+(rnd()-.5)*(w-1.3),y+.5,.68); if(o.awn&&rnd()<.4) W.bx('solid',s,y+2.5,.4,w+.1,.05,.8,o.awn); }

/* 건물 하나. e: 벽마다 창 종류, g: 벽마다 1층, band: 층 사이 띠 */
function raise(name,o) {
  const F=FRONTS[name], P=F.p, n=P.length, fl=F.fl, fh=F.fh, g0=o.gh??fh; let ar=0; P.forEach((p,i)=>{const q=P[(i+1)%n];ar+=p[0]*q[1]-q[0]*p[1];}); const cw=ar<0, mat=o.mat??'plast';
  const hs=P.map(p=>baseH(p[0],p[1])), y=Math.max(...hs)+.02+(o.lift??0), low=Math.min(...hs)-.4, top=y+g0+(fl-1)*fh, Ws=P.map((p,i)=>wallOf(p,P[(i+1)%n],cw)), out={y,top,g0,fh,W:Ws};
  // 뒤집힌 다각형이면 왼쪽·오른쪽이 바뀌므로 wallOf가 바로잡는다
  Ws.forEach((W,i)=>{ const L=W.L, col=o.wc?.[i]??o.col, g=o.g?.[i], e=o.e[i]??'-', yb=g==='p'?y+g0:low; W.face(mat,L/2,(yb+top)/2,L,top-yb,0,col);
    if(o.rib) for(let v=y+.4;v<top;v+=.42) W.face('solid',L/2,v,L,.035,.02,'#c3bfb5');
    if(o.band) for(let f=1;f<=fl;f++) W.face('solid',L/2,f===fl?top-.12:y+g0+(f-1)*fh+(o.bandUp??0),L,o.bandH??.26,.025,o.band);
    if(o.plinth) W.face('solid',L/2,(low+y+.5)/2,L,y+.5-low,.03,o.plinth);
    W.bx(mat,L/2,top+.38,-.11,L,.76,.22,col); W.bx('solid',L/2,top+.8,-.1,L+.1,.1,.36,o.cap??'#cfcac0');
    // 위층
    for(let f=1;f<fl;f++) { const b=y+g0+(f-1)*fh; cell(W,e,b,f,L,o); }
    // 1층
    if(g==='p') { const m=Math.max(1,Math.round(L/3.4)); for(let k=0;k<=m;k++) { const s=Math.min(L-.28,Math.max(.28,L*k/m)); W.bx(mat,s,(low+y+g0)/2,-.28,.56,y+g0-low,.56,col); } W.bx('solid',L/2,y+g0-.2,-.12,L,.4,.24,o.beam??col); }
    else if(g==='s') { const m=Math.max(1,Math.round(L/2.6)); W.face('glass',L/2,y+1.35,L-.6,2.3,.05,'#6d8a90'); for(let k=0;k<=m;k++) W.face('solid',.3+(L-.6)*k/m,y+1.35,.09,2.4,.07,'#c9cbc8'); W.bx('solid',L/2,y+.12,.06,L-.5,.26,.12,'#8e8a82'); W.bx('solid',L/2,y+2.56,.1,L-.4,.14,.2,'#b5b3ab'); }
    else if(g==='x') {}
    else if(g!=='-'&&!o.g?.length||g==='w') cell(W,e,y,0,L,o); });
  // 필로티 안쪽: 뒤로 물린 어두운 벽과 천장
  if(o.g?.includes('p')) { const cx=P.reduce((s,p)=>s+p[0],0)/n, cz=P.reduce((s,p)=>s+p[1],0)/n; const S=new THREE.Shape(P.map(p=>new THREE.Vector2(p[0],p[1]))); bake('solid',new THREE.ShapeGeometry(S),M(0,y+g0,0,0,Math.PI/2),'#8d8a82'); const k=o.core??.55; for(let i=0;i<n;i++) { const a=P[i],b=P[(i+1)%n],i2=p=>[cx+(p[0]-cx)*k,cz+(p[1]-cz)*k],W=wallOf(i2(a),i2(b),cw); W.face(mat,W.L/2,(low+y+g0)/2,W.L,y+g0-low,0,o.inner??'#7d776b'); if(W.L>3) W.face('solid',W.L/2,y+.45,W.L,.5,.03,'#d9b23a'); } }
  // 지붕
  { const S=new THREE.Shape(P.map(p=>new THREE.Vector2(p[0],-p[1]))); bake('froof',new THREE.ShapeGeometry(S),M(0,top+.1,0,0,-Math.PI/2),o.roof); const W=Ws.reduce((a,b)=>a.L>b.L?a:b), c=o.box??[.5,-4]; for(const [t,d] of [c,...(o.boxes??[])]) { W.bx(mat,W.L*t,top+1.3,d,3.4,2.5,3,col2(o)); W.bx('solid',W.L*t,top+2.62,d,3.7,.14,3.3,'#c9c4b8'); W.face('solid',W.L*t+.5,top+1.05,.85,1.9,d+1.53,'#6d7a80'); } for(let k=0;k<3;k++) W.bx('solid',W.L*(.18+k*.3)+rnd(),top+.5,-1.4-rnd()*2,.9,.7,.4,'#dcdcd6'); const [tx,tz]=W.at(W.L*(o.tank??.78),-3); bake('solid',new THREE.CylinderGeometry(.75,.8,1.5,12),M(tx,top+.9,tz),o.tankc??'#e2bf45'); }
  return out;
}
const col2=o=>o.boxc??o.col;
// 벽 한 층. 'w' 창, 'b' 발코니, 'y' 둥근 내민창, 's' 작은 창, 'n' 좁은 벽의 넓은 창, 'c' 계단창이 가운데 있는 벽
function cell(W,e,b,f,L,o) { const yc=b+1.55, R=(i,k)=>{const v=Math.sin(i*12.9+k*7.7+L)*4375.5;return v-Math.floor(v);};
  if(e==='w') { const m=Math.max(1,Math.round(L/3.1)); for(let k=0;k<m;k++) { const s=L*(k+.5)/m, small=(k%3)===1; win(W,s,small?yc+.35:yc,small?1:1.75,small?.55:1.3,{bar:f===0||!small&&R(k,f)<.12,awn:o.awn&&R(k,f+3)<.18?o.awn:0}); if(!small&&R(k,f+9)<.16) acUnit(W,s,b+.55,.3); } W.face('solid',L*.5/m+1.35,b+(o.fh??2.85)/2,.09,2.9,.09,'#d5d2c8'); }
  else if(e==='b') { const m=Math.max(1,Math.round(L/4.2)), g=.35; if(f===0) return; for(let k=0;k<m;k++) balc(W,L*(k+.5)/m,b,L/m-g,2.85,o); }
  else if(e==='n') win(W,L/2,yc,Math.min(L-.7,3.4),1.5,{n:4,gl:'#6d8790'});
  else if(e==='s') win(W,L/2,yc+.2,Math.min(L*.5,.9),.7);
  else if(e==='y') { const m=Math.max(1,Math.round(L/6.4)); for(let k=0;k<m;k++) { const s=L*(k+.5)/m; bay(W,s,b,o); win(W,s+2.7>L-.6?s-2.6:s+2.7,yc+.4,1.3,.5); if(o.band) W.bx('solid',s+(s+2.7>L-.6?-2.6:2.7),yc+.8,.1,1.5,.08,.2,o.band); } }
  else if(e==='c') { const m=Math.max(2,Math.round(L/4)), mid=L/2; for(let k=0;k<m;k++) { const s=L*(k+.5)/m; if(Math.abs(s-mid)<1.8) continue; win(W,s,yc,1.9,1.3,{awn:o.awn&&R(k,f)<.25?o.awn:0}); } if(f) { win(W,mid,b+.15,1.5,1.1,{f:o.stair??'#8f3b3f',gl:'#4f6a72'}); } } }
// 벽에서 둥글게 나온 창
function bay(W,s,b,o) { const [x,z]=W.at(s,0), g=(r,h,y,mat,c)=>bake(mat,new THREE.CylinderGeometry(r,r,h,18,1,true,-Math.PI/2*.98,Math.PI*.98),M(x,y,z,W.ry,0,0,1.25,1,.62),c); g(1.12,.95,b+.42,o.mat??'plast',o.col); g(1.08,1.45,b+1.6,'glass','#8a7f70'); g(1.12,.5,b+2.55,o.mat??'plast',o.col); for(const k of [-.9,0,.9]) { const a=k; const [px,pz]=W.at(s+Math.sin(a)*1.4,Math.cos(a)*.7); box('solid',px,b+1.6,pz,.07,1.45,.07,FR,W.ry); } for(const e of [-1,1]) win(W,s+e*1.75,b+1.6,.55,1.4,{n:1}); }
// 세로·가로 이름 글자
const vert=(t,c,size=58)=>signArt(76,size*1.22*[...t].length,(g,w,h)=>{g.fillStyle=c;g.font=`900 ${size}px ${F_}`;g.textAlign='center';g.textBaseline='middle';[...t].forEach((q,i)=>g.fillText(q,w/2,h*(i+.5)/[...t].length+3));});
const flatText=(t,c,size=60)=>signArt(size*1.15*t.length,size*1.3,(g,w,h)=>{g.fillStyle=c;g.font=`900 ${size}px ${F_}`;g.textAlign='center';g.textBaseline='middle';g.fillText(t,w/2,h/2+3);});

function streetTown() {
  /* 기원아트빌: 하얀 골판 벽, 가운데 붉은 창틀 계단, 1층 가게 */
  { const B=raise('giwonart',{col:'#e9e6dc',rib:1,roof:'#b9bfc6',win:1,awn:'#2f7f6d',rail:'#b9bfbd',e:['x','-','-','w','w','n','w','x'],g:['s','s','s','s','w','w','w','x'],box:[.3,-6],tank:.75});
    for (const i of [0,7]) { const W=B.W[i],L=W.L,m=L*.47; for(let f=1;f<5;f++) { const b=B.y+B.g0+(f-1)*B.fh; if(i===0) { for(const s of [L*.09,L*.27]) win(W,s,b+1.5,s<2?.9:1.9,s<2?.8:1.35,{awn:s>2&&f===3?'#2f7f6d':0}); for(const s of [L*.68,L*.88]) win(W,s,b+1.5,s>L*.8?1.9:2.9,1.35,{n:s>L*.8?2:3,awn:f===1?'#2f7f6d':0}); if(f===3){ rail(W,L*.27,b+.85,2.3,'#e9e9e4',.9); } } else { balc(W,L*.2,b,L*.3,2.9,{col:'#e9e6dc',awn:'#3f93a6'}); balc(W,L*.8,b,L*.3,2.9,{col:'#e9e6dc',awn:'#2f8f77'}); }
        W.face('solid',m,b+.2,2.1,1.75,.05,'#8f2f3c'); W.face('glass',m,b+.42,1.9,1,.07,'#5f757c'); W.face('glass',m,b-.42,1.9,.3,.07,'#8a6f72'); W.face('solid',m,b-.42,.07,.36,.09,'#8f2f3c'); }
      // 현관 지붕
      W.bx('solid',m,B.y+2.75,.7,2.6,.14,1.4,'#dedbd0'); for(const e of [-1,1]) { const [x,z]=W.at(m+e*.62,.7); box('solid',x,B.y+3.05,z,1.5,.12,1.45,'#cfcbbf',W.ry,0,-e*.42); } W.face('solid',m,B.y+1.3,2.2,2.5,.09,'#a8b0ae'); W.face('glass',m,B.y+1.25,2,2.3,.11,'#3f6e62'); }
    const w0=B.W[0]; const L=w0.L; w0.bx('solid',L*.76,B.y+3.02,.16,L*.42,.85,.16,'#dfe6e0'); w0.text(signArt(420,64,label('꽃집','#f3f0ee','#a3427f',46)),L*.76,B.y+3.02,L*.42,.82,.26); w0.bx('solid',L*.2,B.y+2.9,.6,L*.36,.06,1.1,'#d9d6cb'); for(const i of [1,2]) { const W=B.W[i]; W.bx('solid',W.L/2,B.y+3,.16,W.L-.3,.8,.14,'#3a2326'); W.bx('solid',W.L/2,B.y+2.5,.6,W.L-.2,.05,1,'#efe6cf'); } B.W[2].text(signArt(300,60,label('떡볶이','#3a2326','#f3d9a0',44)),B.W[2].L/2,B.y+3,3.6,.74,.25);
    B.W[1].text(vert('기원아트빌','#4a4642'),B.W[1].L/2,B.y+9.4,.95,5.6,.06); w0.text(vert('기원아트빌','#4a4642'),1.1,B.y+10,.8,4.6,.07); }

  /* 편의점 건물: 돌벽 4층. 학원 간판과 초록 차양 */
  { const B=raise('store',{col:'#c3b8a6',gh:3.6,roof:'#8f9788',e:['x','-','x','x','x','x'],g:['s','-','-','w','s','s'],wc:{2:'#d8d1c1',3:'#d8d1c1'},box:[.62,-4.5],tankc:'#4d8fc4'}), G='#2f6f62';
    for(const i of [0,4,5]) { const W=B.W[i],L=W.L; for(let f=1;f<4;f++) { const b=B.y+B.g0+(f-1)*B.fh; W.face('solid',L/2,b+1.75,L-.3,1.85,.04,G); W.face('glass',L/2,b+1.75,L-.5,1.65,.07,'#6fa394'); for(let k=1,m=Math.round(L/1.5);k<m;k++) W.face('solid',.25+(L-.5)*k/m,b+1.75,.08,1.7,.09,G); W.face('solid',L/2,b+.35,L,.08,.03,'#a89d8b'); } }
    { const W=B.W[1],L=W.L; bake('glass',new THREE.CylinderGeometry(1,1,B.fh*3-.4,16),M(...(([x,z])=>[x,B.y+B.g0+B.fh*1.5,z])(W.at(L*.72,.25))),'#2f5f5c'); W.bx('solid',L*.5,B.y+3.3,.5,L*.86,.8,1.3,'#b3a896'); W.face('solid',L*.5,B.y+1.35,1.9,2.6,.06,'#8b8f8b'); W.face('glass',L*.5,B.y+1.3,1.7,2.4,.09,'#3f7a68'); W.text(vert('도원음악학원','#f2f4f0',44),L*.72,B.y+8.6,.8,5.2,1.32); }
    { const W=B.W[2],L=W.L; for(let f=0;f<4;f++) { const b=B.y+(f?B.g0+(f-1)*B.fh:0); for(const [s,w] of [[L*.28,1.6],[L*.62,1.6],[L*.86,.6]]) win(W,s,b+1.8,w,w>1?1.4:.7,{f:'#4d5a55',gl:'#4f7a78'}); } for(const [s,h] of [[L*.93,2.6],[L*.8,2.5],[L*.7,5.8]]) acUnit(W,s,B.y+h,.35); }
    { const W=B.W[3],L=W.L; for(let f=1;f<4;f++) for(const t of [.18,.42,.66,.88]) win(W,L*t,B.y+B.g0+(f-1)*B.fh+1.6,1.7,1.3); }
    const W=B.W[5],L=W.L, F=k=>B.y+B.g0+k*B.fh; W.bx('solid',L/2,F(2)+.95,.16,L-.5,1.5,.12,'#f4f4f0'); W.text(signArt(560,100,label('부부태권도','#f7f7f4','#23408e',74)),L/2,F(2)+.95,L-.7,1.4,.24); W.bx('solid',L*.32,F(1)+.6,.14,L*.55,1.25,.1,'#d59a35'); W.text(signArt(420,90,label('도원음악학원','#d59a35','#ffffff',58)),L*.32,F(1)+.6,L*.54,1.15,.21); W.bx('solid',L*.8,F(1)+.6,.14,L*.36,1.25,.1,'#a9c84a'); W.text(signArt(300,90,label('도원학원','#a9c84a','#ffffff',62)),L*.8,F(1)+.6,L*.35,1.15,.21);
    const W0=B.W[0]; W0.text(signArt(72,330,label('점핑줄넘기','#ffffff','#c8323a',52,1)),.7,F(1)+1.8,.85,3.9,.2);
    // 초록 차양과 파라솔 탁자
    for(const i of [5,4,0]) { const V=B.W[i]; const [x,z]=V.at(V.L/2,.75); box('solid',x,B.y+2.78,z,V.L-.2,.07,1.6,'#0b7f52',V.ry,.32); }
    for(const [t,o] of [[.16,3.4],[.45,3.8],[.75,3.3]]) { const [x,z]=W.at(L*t,o),y=baseH(x,z); box('solid',x,y+.74,z,1.7,.07,.75,'#8a6a4a',W.ry); for(const e of [-.72,.72]) { const [a,b]=W.at(L*t,o+e); box('solid',a,y+.42,b,1.7,.06,.3,'#8a6a4a',W.ry); } for(const e of [-.6,.6]) { const [a,b]=W.at(L*t+e,o); box('solid',a,y+.38,b,.08,.76,1.3,'#5b4638',W.ry); } if(t!==.45) { rod('solid',[x,y,z],[x,y+2.5,z],.035,'#d9dcda',6); bake('solid',new THREE.ConeGeometry(1.45,.55,8),M(x,y+2.45,z,.3),'#f1f3ef'); bake('solid',new THREE.ConeGeometry(1.0,.38,8),M(x,y+2.56,z,.3),'#0b7f52'); } POSTS.push([x,z,.9]); } }

  /* 조립식 건물: 1층은 차고, 바깥 계단, 파란 지붕 */
  { const F=FRONTS.prefab,P=F.p,y=baseH(72,-10),W=wallOf(P[1],P[2],true),V=wallOf(P[0],P[1],true),dir=1; const [cx,cz]=[(P[0][0]+P[2][0])/2,(P[0][1]+P[2][1])/2], L=W.L, D=V.L+1.6, ry=W.ry, at=(s,o)=>{const [x,z]=W.at(s,o);return [x,z];};
    for(const s of [.2,L/2,L-.2]) for(const o of [-.2,-D+.2]) { const [x,z]=at(s,o); rod('solid',[x,y-.3,z],[x,y+2.6,z],.09,'#8f9497',6); } { const [x,z]=at(L/2,-D/2); box('solid',x,y+2.65,z,L,.2,D,'#7d8286',ry); box('solid',x,y+4,z,L-.1,2.5,D-.1,'#e2e2d2',ry); box('solid',x,y+5.45,z,L+1.1,.12,D+1.2,'#2f6fa8',ry,-.07); }
    W.face('solid',L*.62,y+3.75,1,2.05,.02,'#8c2f33'); win(W,L*.82,y+4.1,1.1,1.1); win(W,L*.26,y+4.1,2.4,1.2,{gl:'#54666c'}); W.bx('solid',L/2,y+2.72,.5,L,.1,1,'#9aa0a2'); rail(W,L*.45,y+2.75,L*.8,'#c4c9ca',1,.95);
    W.bx('solid',L*.26,y+3.25,1,3.4,.9,.04,'#f4f3ee'); W.text(signArt(420,100,label('부부태권도','#f4f3ee','#c23b46',66)),L*.26,y+3.25,3.3,.8,1.04);
    for(let k=0;k<10;k++) W.bx('solid',L*.95+.1-k*.02,y+.27*k+.1,3.6-k*.28,.95,.07,.3,k%2?'#3a3a38':'#d9a93a'); for(const e of [-.5,.5]) { const a=at(L*.95+e,3.7),b=at(L*.95+e,.9); rod('solid',[a[0],y+.1,a[1]],[b[0],y+2.7,b[1]],.05,'#8f9497',5); rod('solid',[a[0],y+1.1,a[1]],[b[0],y+3.7,b[1]],.04,'#c4c9ca',5); }
    // 노란 승합차 두 대
    const van=(s,o,r)=>{ const [x,z]=at(s,o),g=baseH(x,z),m=M(x,g,z,ry+r),p=(a,b,c,d,e,f,k,mt='solid')=>bake(mt,new THREE.BoxGeometry(d,e,f),m.clone().multiply(M(a,b,c)),k),Y='#f3b91f'; p(0,.85,0,1.85,.95,4.7,Y); p(0,1.6,-.35,1.75,.75,3.8,Y); p(0,1.62,-.35,1.79,.5,3.3,'#33424a'); p(0,1.6,1.58,1.5,.6,.1,'#33424a'); p(0,2.05,1.2,1.1,.14,.2,'#e2842b'); p(0,.55,2.36,1.7,.25,.06,'#c9cbc8'); for(const e of [-.65,.65]) p(e,.85,2.37,.35,.2,.05,'#f7f6ee'); for(const a of [-.9,.9]) for(const c of [-1.5,1.5]) bake('solid',new THREE.CylinderGeometry(.34,.34,.2,12),m.clone().multiply(M(a,.34,c,0,0,Math.PI/2)),'#1f2326'); const t=signArt(300,64,label('부부태권도',null,'#1f4fa0',50)); for(const e of [-1,1]) { const q=m.clone().multiply(M(e*.94,.95,-.2,e*Math.PI/2)); const gg=new THREE.PlaneGeometry(2.6,.55),u=gg.attributes.uv; for(let k=0;k<4;k++) u.setXY(k,u.getX(k)?t[2]:t[0],u.getY(k)?t[3]:t[1]); bake('sign',gg,q,'#ffffff'); } POSTS.push([x,z,1.6]); };
    van(L*.28,3.4,.15); van(L*.45,-1.6,.1); }

  /* 거성빌리지: 연두색 벽, 붉은 층 띠, 둥근 내민창, 초록 아치 줄무늬 */
  { const B=raise('geoseong',{col:'#aebb9e',band:'#a5685c',bandH:.24,roof:'#3f8a76',e:['x','s','w','y','w','w'],g:['p','p','p','y','w','w'],core:.6,beam:'#a5685c',inner:'#8f9d80',awn:'#2f7a62',cap:'#6d5f4c',box:[.6,-4]});
    const W=B.W[0],L=W.L,m=L*.42; for(const r of [1.5,.95]) { const pts=[[m-r,B.y+B.g0+.15],[m-r,B.top-1.6],[m-r*.72,B.top-.9],[m,B.top-.55],[m+r*.72,B.top-.9],[m+r,B.top-1.6],[m+r,B.y+B.g0+.15]]; tube('solid',pts.map(([s,y])=>{const [x,z]=W.at(s,.05);return [x,y,z];}),.1,'#4f9a78',40,5); }
    W.text(vert('거성빌리지','#eef1ee'),m,B.y+B.g0+5.6,1,6.2,.12); for(let f=1;f<5;f++) win(W,L-1.1,B.y+B.g0+(f-1)*B.fh+1.6,1.5,1.25,{bar:f===2}); }

  /* 근영탑스빌 두 동: 붉은 벽돌, 계단처럼 물러난 앞면, 난간 발코니 */
  { const o={col:'#b8623f',mat:'brick',roof:'#5d9a66',rail:'#aeb4b2',slab:'#a85a3c',dark:.05,awn:'#2f7a62',cap:'#7a6a4c',inner:'#a05538',beam:'#b8623f'};
    const A=raise('geunyeongA',{...o,e:['b','w','w','w','b','-'],g:['p','p','w','w','p','p'],core:.62,box:[.55,-4]});
    const B=raise('geunyeongB',{...o,e:['b','s','b','s','b','s','b','b','-','x','w','-'],g:['p','p','p','p','p','p','p','p','p','p','w','w'],core:.6,box:[.3,-4]});
    const t=vert('근영탑스빌','#2c3f72'); const Wa=A.W[5]; Wa.text(t,Wa.L/2,A.y+9.2,.95,5.4,.06); const Wb=B.W[8]; Wb.text(t,Wb.L/2,B.y+9.2,.95,5.4,.06);
    const W=B.W[9]; for(let f=1;f<5;f++) win(W,W.L/2,B.y+B.g0+(f-1)*B.fh+1.2,2.2,1.5,{f:'#8a4a34',gl:'#54747a'}); W.face('glass',W.L/2,B.y+1.35,2,2.4,.06,'#2f6a52'); for(const e of [-1,1]) { const [x,z]=W.at(W.L/2+e*.6,.5); box('solid',x,B.y+2.95,z,1.5,.12,1.1,'#a5452f',W.ry,0,-e*.4); } }

  /* 대림빌라와 옆 빌라들: 베이지 벽에 밤색 층 띠 */
  { const o={col:'#c9bda4',band:'#7a3b38',bandH:.24,rail:'#d9dad2',cap:'#7a3b38',awn:'#2f8f77',dark:.3};
    raise('daerimN',{...o,roof:'#3f9a72',e:['n','w','w','w','b'],box:[.55,-3.5]}); raise('daerimS',{...o,roof:'#4a9a84',e:['c','w','w','c'],box:[.35,-3.5]});
    const V=raise('villaGa',{...o,col:'#c4b79c',roof:'#8b9094',e:['w','w','c','c'],box:[.4,-3.5]});
    const N=raise('villaNa',{...o,col:'#dcdad2',roof:'#4f9a78',e:['s','w','-','w','w'],box:[.7,-4]}); { const W=N.W[0]; W.face('solid',W.L*.3,N.y+1.3,1.3,2.5,.08,'#b9bcb8'); W.face('glass',W.L*.3,N.y+1.25,1.1,2.3,.1,'#3f5f5c'); W.bx('solid',W.L*.3,N.y+2.7,.45,1.9,.16,.9,'#cfcdc4'); }
    { const W=V.W[1]; for(let f=1;f<5;f++) win(W,W.L*.5,V.y+V.g0+(f-1)*V.fh-.1,1.1,2,{f:'#4a4f52',gl:'#33505c'}); W.face('glass',W.L*.5,V.y+1.3,2,2.3,.1,'#4f6e68'); W.bx('solid',W.L*.5,V.y+2.7,.5,2.8,.2,1,'#8a7d6c'); }
    raise('villa78',{...o,roof:'#6fa36c',e:['c','w','w','w']}); }

  /* 제성아파트 가·나동: 미색 5층, 살구색 계단통 */
  for (const [k,t,ends] of [['jeseongNa','나',1],['jeseongGa','가',1]]) { const B=raise(k,{col:'#ddd3bf',roof:'#4a9c74',rail:'#c3cac6',dark:.42,awn:'#2f8f8a',cap:'#9a4a3c',e:['-','w','-','x'],boxes:[[.22,-4],[.8,-4]],tank:.6}), W=B.W[3], L=W.L, m=Math.max(1,Math.round(L/13)), w=L/m;
    for(let j=0;j<m;j++) { const c=w*(j+.5); W.bx('plast',c,(B.y+B.top)/2+.2,.5,2.5,B.top-B.y+.4,1,'#e3a988'); { const F={...W,face:(mt,s,y,a,h,o,q)=>W.face(mt,s,y,a,h,o+1,q),bx:(mt,s,y,o,a,h,d,q)=>W.bx(mt,s,y,o+1,a,h,d,q)}; for(let f=1;f<5;f++) win(F,c,B.y+f*B.fh+.3,1.15,1,{f:'#6d6a66',gl:'#4b5f78'}); F.bx('solid',c,B.y+2.55,.3,2.5,.12,.7,'#7a2f33'); F.face('solid',c,B.y+1.15,1.8,2.2,.03,'#6d5a44'); F.face('glass',c+.4,B.y+1.1,.8,2,.05,'#2f3434'); }
      for(const e of [-1,1]) { const bw=w/2-1.5, s=c+e*(1.3+bw/2+.05); for(let f=0;f<5;f++) balc(W,s,B.y+f*B.fh+.1,Math.min(bw,4.6),2.75,{col:'#ddd3bf',dark:.42,rail:'#c3cac6',awn:'#2f8f8a'}); } }
    for(const i of [0,2]) { const E=B.W[i]; for(const [q,s] of [['제',.3],['성',.7]]) E.text(flatText(q,'#5a5f66',90),E.L*s,B.top-1.9,1.9,2.1,.05); E.text(flatText(t,'#5a5f66',90),E.L*.5,B.top-4.6,1.7,1.9,.05); } }

  streetFurniture();
}

/* 길가 물건: 담장, 벽화, 놀이터, 볼라드, 주차된 차, 횡단보도 */
function streetFurniture() {
  const line=(pts,step,fn)=>{ for(let i=1;i<pts.length;i++){ const [a,b]=[pts[i-1],pts[i]],L=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.max(1,Math.round(L/step)); for(let k=0;k<n;k++){ const t=(k+.5)/n; fn(a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,L/n,Math.atan2(-(b[1]-a[1]),b[0]-a[0]),k,n); } } };
  const wall=(pts,h,col,cap,th=.2)=>line(pts,2.4,(x,z,L,ry)=>{ const y=baseH(x,z); box('plast',x,y+h/2-.2,z,L+.03,h+.4,th,col,ry); box('solid',x,y+h+.04,z,L+.04,.1,th+.1,cap,ry); POSTS.push([x,z,.5],[x+Math.cos(ry)*.8,z-Math.sin(ry)*.8,.5],[x-Math.cos(ry)*.8,z+Math.sin(ry)*.8,.5]); });
  // 제성아파트 앞마당: 낮은 담, 경비실, 미끄럼틀과 정글짐, 소나무
  wall([[64.9,-89.6],[64.7,-75.4]],1.25,'#a9a395','#8f8a7e'); wall([[64.7,-75.4],[79.5,-80.5]],1,'#a39d90','#8f8a7e');
  { const y=baseH(66,-91); box('solid',66,y+1.2,-91.6,2,2.6,1.7,'#e9e6db',.65); box('glass',65.2,y+1.6,-91.2,.9,.9,1,'#4a5a60',.65); box('solid',66,y+2.6,-91.6,2.5,.16,2.2,'#d5d0c2',.65); POSTS.push([66,-91.6,1.4]); }
  { const y=baseH(69,-83),R='#c7443a',Y='#e0b23a',G='#3f8a5c'; for(const [x,z] of [[68.2,-84.6],[69.8,-84.6],[68.2,-83],[69.8,-83]]) rod('solid',[x,y,z],[x,y+2.9,z],.05,R,6); box('solid',69,y+1.5,-83.8,1.6,.08,1.6,Y); bake('solid',new THREE.ConeGeometry(1.4,.8,4),M(69,y+3.2,-83.8,.785),G); box('solid',69,y+.8,-81.7,.7,.06,2.9,'#d9dcdb',0,.5); for(const e of [-.36,.36]) box('solid',69+e,y+.9,-81.7,.05,.25,2.9,R,0,.5); for(let k=0;k<5;k++) rod('solid',[68.4,y+.3*k+.2,-84.65],[69.6,y+.3*k+.2,-84.65],.03,R,5); POSTS.push([69,-83.3,1.5]);
    for(let i=0;i<4;i++) for(let j=0;j<3;j++) { const x=71.6+i*.7,z=-81.6+j*.7; rod('solid',[x,y,z],[x,y+1.9,z],.03,i%2?Y:G,5); if(i<3) for(const h of [.65,1.25,1.85]) rod('solid',[x,y+h,z],[x+.7,y+h,z],.025,h>1?Y:G,4); if(j<2) for(const h of [.65,1.25,1.85]) rod('solid',[x,y+h,z],[x,y+h,z+.7],.025,h>1?Y:G,4); } POSTS.push([72.6,-80.9,1.5]);
    box('solid',75.6,y+.45,-84.6,4.6,.07,.4,'#7a3a2c',.86); for(const e of [-1.8,0,1.8]) box('solid',75.6+Math.cos(.86)*e,y+.2,-84.6-Math.sin(.86)*e,.12,.45,.35,'#5a3a30',.86); }
  for(const [x,z,s,k] of [[67.2,-86.6,1.15,'p'],[67.6,-78.6,1,'p'],[74,-87.6,.9,'p'],[78.6,-82.4,.8,'g'],[79,-3.2,.85,'g'],[81.2,18.4,1,'g'],[84,20.4,1.1,'g']]) tree(x,z,s,k);
  // 거성빌리지와 근영탑스빌 사이: 회색 블록 담
  wall([[66.4,15.4],[79.4,25.4]],1.2,'#b3aea2','#9b968a'); wall([[69.2,1.4],[77,-4.6]],1,'#93a58c','#c9b98f');
  // 하늘색 담장
  wall([[66.6,49.4],[66.6,54.2]],1.05,'#69a9d6','#5a9ccc',.24); wall([[66.6,49.4],[73.4,51.4]],1,'#d6d2c8','#bdb8ad');
  // 벽화 담장: 꽃·나무·나비를 새로 그렸다
  const mural=signArt(1400,130,(g,W,H)=>{ const r=(()=>{let s=77;return()=>(s=(s*16807)%2147483647)/2147483647;})(); const sky=['#d9c7dc','#cfe0d2','#9ccfc4','#a9cf72','#d6c6e0']; sky.forEach((c,i)=>{g.fillStyle=c;g.fillRect(i*W/5,0,W/5+1,H);}); for(let i=0;i<9;i++){g.fillStyle=['#e59a7c','#e7d160','#8fbf6a','#c9a0c8'][i%4];g.beginPath();g.ellipse(70+i*160,H+8,75+r()*30,48+r()*22,0,0,7);g.fill();}
      for(let i=0;i<17;i++){ const x=40+i*82+r()*20,h=66+r()*34; g.fillStyle=['#df7a3f','#3f9aa0','#d8658f','#7a5a9c','#5c9a4a'][i%5]; g.beginPath(); g.ellipse(x,H-h*.62,17+r()*7,h*.52,0,0,7); g.fill(); g.strokeStyle='#fff6e6'; g.lineWidth=2.6; g.beginPath(); g.moveTo(x,H); g.lineTo(x,H-h*.9); for(const k of [.35,.52,.68]) { g.moveTo(x,H-h*k); g.lineTo(x-10,H-h*k-12); g.moveTo(x,H-h*k-4); g.lineTo(x+10,H-h*k-16); } g.stroke(); }
      for(let i=0;i<34;i++){ const x=r()*W,h=20+r()*26; g.strokeStyle='#4a7a3a'; g.lineWidth=2; g.beginPath(); g.moveTo(x,H); g.lineTo(x+2,H-h); g.stroke(); g.fillStyle=['#c93a46','#f0c23a','#e77aa0'][i%3]; g.beginPath(); g.arc(x+2,H-h,5.5,0,7); g.fill(); g.fillStyle='#3a2a2c'; g.beginPath(); g.arc(x+2,H-h,1.8,0,7); g.fill(); }
      for(let i=0;i<9;i++){ const x=60+i*150+r()*60,y=16+r()*26; g.fillStyle=['#5a8fd0','#e59a3c','#b06ac0'][i%3]; for(const e of [-1,1]) { g.beginPath(); g.ellipse(x+e*7,y-3,7,5,e*.5,0,7); g.ellipse(x+e*5,y+5,5,4,-e*.5,0,7); g.fill(); } g.fillStyle='#333'; g.fillRect(x-1,y-6,2,13); }
      g.strokeStyle='rgba(60,50,60,.13)'; g.lineWidth=1.5; for(let y=22;y<H;y+=22){g.beginPath();g.moveTo(0,y);g.lineTo(W,y);g.stroke();for(let x=(y/22%2)*24;x<W;x+=48){g.beginPath();g.moveTo(x,y);g.lineTo(x,y+22);g.stroke();}} });
  for(const [a,b,u0,u1] of [[[66.8,63.6],[66.9,77.4],0,.5],[[67,81],[68.4,94],.5,1]]) { const L=Math.hypot(b[0]-a[0],b[1]-a[1]); wall([a,b],1.15,'#8fbfdc','#5a9ccc',.24); const n=6; for(let k=0;k<n;k++) { const t=(k+.5)/n,x=a[0]+(b[0]-a[0])*t,z=a[1]+(b[1]-a[1])*t,ry=Math.atan2(-(b[1]-a[1]),b[0]-a[0]), f=q=>mural[0]+(mural[2]-mural[0])*(u0+(u1-u0)*q); signAt([f(k/n),mural[1],f((k+1)/n),mural[3]],L/n,1.08,x+Math.sin(ry)*.14,baseH(x,z)+.56,z+Math.cos(ry)*.14,ry); } for(const p of [a,b]) box('solid',p[0],baseH(...p)+.6,p[1],.36,1.5,.36,'#69a9d6'); }
  // 보도 난간: 둥근 스테인리스
  for(let z=62;z<90;z+=2.15) { if(z>76.6&&z<81) continue; const x=63.75,y=baseH(x+.2,z),S='#c4c9cb'; tube('solid',[[x,y,z],[x,y+.82,z+.1],[x,y+1,z+.5],[x,y+.93,z+1.5],[x,y+.8,z+2]],.045,S,14,6); rod('solid',[x,y,z+2],[x,y+.95,z+2],.045,S,6); for(const h of [.28,.5,.7]) rod('solid',[x,y+h,z+.05],[x,y+h,z+2],.022,S,5); bake('solid',new THREE.CylinderGeometry(.13,.13,.05,14),M(x,y+.8,z+.34,0,0,Math.PI/2),'#3f7fb8'); POSTS.push([x,z+.5,.55],[x,z+1.5,.55]); }
  // 모퉁이 볼라드(초록·주황)와 낮은 난간
  for(const [x,z] of [[64.4,-46.4],[65.6,-44.6],[67.3,-43.4],[69.2,-43],[64.2,-33.4],[64.2,-30.6],[64.2,-27.8],[64.3,-25],[66.4,-36.2],[68.4,-36.4],[70.4,-35.9]]) { const y=baseH(x,z); [['#2f5f4a',.15],['#e0892f',.42],['#2f5f4a',.68],['#e0892f',.9]].forEach(([c,h])=>bake('solid',new THREE.CylinderGeometry(.13,.13,.28,10),M(x,y+h,z),c)); bake('solid',new THREE.SphereGeometry(.13,10,6),M(x,y+1.04,z),'#2f5f4a'); POSTS.push([x,z,.2]); }
  // 편의점 앞 전봇대와 변압기, 방범 카메라 기둥
  { const [x,z]=[66.9,-35.4],y=baseH(x,z); rod('solid',[x,y,z],[x,y+10.5,z],.17,'#a7a49d',9); for(const h of [9.6,8.8]) box('solid',x,y+h,z,2.3,.12,.12,'#6d7073',.7); for(const e of [-.55,.55]) bake('solid',new THREE.CylinderGeometry(.3,.3,.95,12),M(x+e,y+7.7,z+.1),'#9ba0a2'); for(const h of [.6,1.2]) bake('solid',new THREE.CylinderGeometry(.185,.185,.35,9),M(x,y+h,z),h>1?'#2b2d30':'#e9b52a'); POSTS.push([x,z,.3]);
    const [p,q]=[65.2,-48.6],w=baseH(p,q); rod('solid',[p,w,q],[p,w+7,q],.1,'#8f9497',8); rod('solid',[p,w+6.6,q],[p+.3,w+7,q+6],.06,'#8f9497',6); bake('solid',new THREE.SphereGeometry(.2,12,8),M(p+.3,w+6.75,q+5.9),'#2b2d30'); box('solid',p+.25,w+3.6,q,.4,.9,.7,'#c9ccca'); POSTS.push([p,q,.2]); }
  // 신천1길 어귀 횡단보도(노랑·하양)와 편의점 옆 횡단보도
  const cross=(x,z,ry,w,len,cols)=>{ const n=Math.round(w/.62); for(let k=0;k<n;k++) { const s=-w/2+w*(k+.5)/n,cx=x+Math.cos(ry)*s,cz=z-Math.sin(ry)*s; box('solid',cx,baseH(cx,cz)+.03,cz,.38,.05,len,cols[k%cols.length],ry); } };
  cross(67,-42.2,-.62,6.2,3,['#eab92f','#f1efe8']); cross(74.4,-35,.9,5.6,3,['#f1efe8']);
  // 길가와 마당에 선 차
  const cs=['#f2f3f2','#e9ebec','#3b4046','#9aa3a9','#23282d','#7a1f22','#1f3f6a','#c9ccca']; const P=(k,x,y)=>{ const [s,x0,y0]={C:[4,1040,440],p:[4.719,980,260],G:[4,820,640],r:[5.135,580,640],q:[5.2,760,440]}[k],E=61.96+(x/s+x0-1002)/4.007,N=-57.49-(y/s+y0-496.5)/4.007,a=E-93,b=N+15; return [56+1.123*(a*.6147-b*.7888),-80+1.123*(-a*.7888-b*.6147)]; };
  const EW=Math.atan2(.6147,-.7888), NS=EW+Math.PI/2; [['p',1165,410,NS],['p',1235,410,NS],['p',1300,405,NS],['p',1465,410,NS],['p',1165,575,NS],['p',1105,590,NS],['p',1280,590,NS],['p',1560,575,NS+.3],['C',145,95,EW],['C',195,137,EW],['C',270,275,NS],['C',265,385,NS],['C',500,395,NS],['C',735,215,NS],['C',150,493,EW],['C',480,530,EW],['C',305,588,EW],['q',555,765,NS+.6],['q',1130,900,EW],['q',1245,950,EW],['G',120,265,EW],['G',115,540,EW],['G',330,695,NS],['G',180,810,NS+.7],['G',235,810,NS+.7],['G',295,808,NS+.7],['G',450,498,EW],['G',560,497,EW],['G',590,540,EW],['G',555,812,NS+.7],['G',610,812,NS+.7],['r',890,240,NS+.6],['r',955,945,NS],['r',385,655,NS+.4]].forEach(([k,x,y,r],i)=>{ const [a,b]=P(k,x,y); car(a,b,r+(rnd()-.5)*.06,cs[(i*5+(i>>2))%cs.length]); });
  [[64.7,-64],[64.7,-58],[64.8,20.5],[64.8,28],[64.8,37]].forEach(([x,z],i)=>car(x,z+rnd(),0,cs[[1,4,0,3,5][i]]));
}
