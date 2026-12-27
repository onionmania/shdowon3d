/* 학교 둘레 길 — 2026년 6월 로드뷰를 보고 맞춘 모습.
   정문 앞길(x≈58~63), 후문 골목(운동장 아래쪽), 뒤편 장미 울타리 길(z≈-80 바깥).
   가게 이름은 글자로만 적고 상표 그림은 쓰지 않는다. */
'use strict';

/* 길가 글자판은 한 장의 그림에 모아 한 번에 그린다 */
const SIGN = { cv:document.createElement('canvas'), x:0, y:0, h:0 }; SIGN.cv.width=2048; SIGN.cv.height=1024;
function signArt(w,h,fn) { if(SIGN.x+w>2048){SIGN.x=0;SIGN.y+=SIGN.h+4;SIGN.h=0;} const g=SIGN.cv.getContext('2d'),x=SIGN.x,y=SIGN.y; SIGN.x+=w+4; SIGN.h=Math.max(SIGN.h,h); g.save(); g.translate(x,y); g.beginPath(); g.rect(0,0,w,h); g.clip(); fn(g,w,h); g.restore(); return [(x+.5)/2048,1-(y+h-.5)/1024,(x+w-.5)/2048,1-(y+.5)/1024]; }
// 글자판 하나 세우기. ry: 0이면 +z, π/2면 +x, -π/2면 -x 쪽을 본다
function signAt(uv,w,h,x,y,z,ry) { const g=new THREE.PlaneGeometry(w,h),u=g.attributes.uv; for(let k=0;k<4;k++) u.setXY(k,u.getX(k)?uv[2]:uv[0],u.getY(k)?uv[3]:uv[1]); bake('sign',g,M(x,y,z,ry),'#ffffff'); }
const F_='"Noto Sans KR","Pretendard",sans-serif';
const label=(t,bg,fg,size,vertical)=>(g,w,h)=>{ if(bg){g.fillStyle=bg;g.fillRect(0,0,w,h);} g.fillStyle=fg;g.font=`900 ${size}px ${F_}`;g.textAlign='center';g.textBaseline='middle'; if(vertical) [...t].forEach((c,i)=>g.fillText(c,w/2,h*(i+.5)/t.length+2)); else g.fillText(t,w/2,h/2+2); };

/* 정문 앞길: 빨간 어린이보호구역 포장, 노란 횡단보도, 길바닥 글씨 */
const ROAD_X=[57.75,63.1], CROSS_Z=-28.6;
function streetRoad(G) {
  const L=90,PW=256,PH=4096,ky=PH/L,kx=PW/(ROAD_X[1]-ROAD_X[0]);
  for (const z0 of [-88,2]) {
    const c=canvas(PW,PH,(g,w,h)=>{
      const Y=z=>(z-z0)*ky, bar=(a,b,x0,x1,col)=>{g.fillStyle=col;g.fillRect(x0*kx,Y(a),(x1-x0)*kx,(b-a)*ky);}, W=ROAD_X[1]-ROAD_X[0];
      g.fillStyle='#8b8a88'; g.fillRect(0,0,w,h);
      for (const [a,b] of [[-74,18],[25,37],[44,48],[55,68],[74,78]]) bar(a,b,0,W,'#a8544f');
      for (let i=0;i<5200;i++) { g.fillStyle=rnd()>.5?'rgba(255,240,230,.07)':'rgba(30,20,20,.09)'; g.fillRect(rnd()*w,rnd()*h,2+rnd()*5,2+rnd()*7); }
      for (let i=0;i<9;i++) { g.strokeStyle='rgba(40,25,25,.22)'; g.lineWidth=1.5; g.beginPath(); let x=rnd()*w,y=rnd()*h; g.moveTo(x,y); for(let k=0;k<7;k++) g.lineTo(x+=(rnd()-.5)*50,y+=rnd()*60); g.stroke(); }
      for (const x of [.32,W-.32]) bar(-88,94,x-.07,x+.07,'#e9b93a');
      // 횡단보도와 과속방지턱: 노랑·하양 줄
      const zebra=(a,b,step)=>{ bar(a-.25,b+.25,0,W,'#8b8a88'); for(let x=.15,i=0;x<W-.3;x+=step,i++) bar(a,b,x,Math.min(W-.1,x+step*.62),i%2?'#f1efe8':'#eab92f'); };
      zebra(CROSS_Z-2,CROSS_Z+2,.62); for (const z of [9,70]) { bar(z-1.3,z+1.3,0,W,'#a8544f'); g.save(); g.beginPath(); g.rect(0,Y(z-1.2),w,2.4*ky); g.clip(); for(let i=-3;i<14;i++){ g.fillStyle=i%2?'#f1efe8':'#eab92f'; g.beginPath(); g.moveTo(i*.55*kx,Y(z-1.2)); g.lineTo((i+.8)*.55*kx,Y(z-1.2)); g.lineTo((i+2.8)*.55*kx,Y(z+1.2)); g.lineTo((i+2)*.55*kx,Y(z+1.2)); g.fill(); } g.restore(); }
      bar(CROSS_Z+3.6,CROSS_Z+4,.6,W-.6,'#f1efe8'); bar(CROSS_Z-4,CROSS_Z-3.6,.6,W-.6,'#f1efe8');
      const word=(t,z,len,flip)=>{ g.save(); g.translate(w/2,Y(z)); if(flip) g.rotate(Math.PI); g.scale(1,len*ky/100); g.fillStyle='rgba(245,241,234,.92)'; g.font=`900 ${Math.min(100,205/t.length)}px ${F_}`; g.textAlign='center'; g.textBaseline='middle'; const s=100/Math.min(100,205/t.length); g.scale(1,s*.95); g.fillText(t,0,4); g.restore(); };
      const thirty=(z)=>{ g.save(); g.translate(w/2,Y(z)); g.fillStyle='#f5f1ea'; g.beginPath(); g.ellipse(0,0,46,64,0,0,7); g.fill(); g.strokeStyle='#c03a32'; g.lineWidth=9; g.beginPath(); g.ellipse(0,0,40,57,0,0,7); g.stroke(); g.scale(1,1.5); g.rotate(Math.PI); g.fillStyle='#222'; g.font=`900 46px ${F_}`; g.textAlign='center'; g.textBaseline='middle'; g.fillText('30',0,3); g.restore(); };
      word('천천히',-40,3,false); word('천천히',-60,3,false);
      word('어린이',-12,2.6,true); word('보호구역',-7.6,2.6,true); thirty(-3.2);
      word('어린이',28,2.6,true); word('보호구역',32,2.6,true); thirty(35.5); word('어린이',66,2.6,false); word('보호구역',62,2.6,false);
    });
    const p=[],u=[],ix=[],N=60; for(let j=0;j<=N;j++){const z=z0+L*j/N; for(const x of ROAD_X){p.push(x,roadY(z)+.045,z);u.push(x===ROAD_X[0]?0:1,1-j/N);} if(j<N){const a=j*2;ix.push(a,a+2,a+1,a+1,a+2,a+3);}}
    const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(p,3)); g.setAttribute('uv',new THREE.Float32BufferAttribute(u,2)); g.setIndex(ix); g.computeVertexNormals();
    const m=new THREE.Mesh(g,new THREE.MeshLambertMaterial({map:tex(c)})); m.receiveShadow=true; G.add(m);
  }
  // 건너편 보도와 연석
  for (let z=-88;z<92;z+=3) { const a=roadY(z),b=roadY(z+3),t=Math.atan2(a-b,3),y=(a+b)/2; box('solid',57.62,y+.02,z+1.5,.26,.26,3.02,'#b9b9b6',0,t); if(z<-33||z>=-25) box('solid',63.23,y+.02,z+1.5,.26,.26,3.02,'#b9b9b6',0,t); }
}

/* 신호등: 노란 기둥에 차량 신호 두 개, 보행 신호 */
function signalPole(x,z,dir) { const y=roadY(z),Y='#f0b01e',D='#22262a';
  rod('solid',[x,y,z],[x,y+7,z],.13,Y,10); const px=x-dir*.02;
  // 보행 신호: 길 건너 사람을 본다
  box('solid',px+dir*.02,y+3,z+.42,.3,1.1,.42,Y); box('solid',px+dir*.18,y+3.25,z+.42,.04,.36,.32,D); box('solid',px+dir*.18,y+2.78,z+.42,.04,.36,.32,D); box('solid',px+dir*.21,y+2.78,z+.42,.02,.22,.14,'#38c98a');
  if (dir<0) return;
  rod('solid',[x,y+6.2,z],[x+4.1,y+6.2,z],.08,Y,8);
  for (const [cx,s] of [[x+1.7,1],[x+3.4,-1]]) { box('solid',cx,y+6.05,z+s*.12,1.45,.5,.34,Y); for(let k=0;k<3;k++) bake('solid',new THREE.CylinderGeometry(.17,.17,.05,14),M(cx-.45+k*.45,y+6.05,z+s*.3,0,Math.PI/2),(s>0?k===0:k===2)?'#e23b30':D); }
  box('solid',x-.36,y+1.05,z,.45,1.25,.75,'#ef9a2e'); // 제어함
}
// 전봇대와 전깃줄
function poles(list,h,wireTo) { list.forEach(([x,z],i)=>{ const y=baseH(x,z); rod('solid',[x,y,z],[x,y+h,z],.13,'#a7a49d',8); const n=list[i+1]??list[i-1], a=Math.atan2(n[0]-x,n[1]-z); box('solid',x,y+h-.7,z,1.7,.1,.1,'#6d7073',a); box('solid',x,y+h-1.5,z,1.2,.1,.1,'#6d7073',a); if(i%2) bake('solid',new THREE.CylinderGeometry(.24,.24,.7,10),M(x+.35,y+h-2.6,z),'#9ba0a2');
    for(const [c,lo] of [['#e9b52a',.6],['#2b2d30',.95],['#e9b52a',1.3]]) bake('solid',new THREE.CylinderGeometry(.145,.145,.33,8),M(x,y+lo,z),c);
    if(i<list.length-1){ const [x1,z1]=list[i+1],y1=baseH(x1,z1); for(const [o,d] of [[-.75,.62],[0,.62],[.75,.62],[.2,1.5]]) { const ox=Math.cos(a)*o,oz=-Math.sin(a)*o; tube('wire',[0,.25,.5,.75,1].map(t=>[x+(x1-x)*t+ox,y+(y1-y)*t+h-d-Math.sin(Math.PI*t)*.7,z+(z1-z)*t+oz]),.018,'#2a2c2e',10,3); } } }); }

/* 길 건너 건물. 앞면은 학교 쪽(-x) */
function house(x0,z0,x1,z1,h,col,o={}) {
  const y=roadY((z0+z1)/2)-.3, fl=o.fl??Math.round(h/3), fh=h/fl, mat=o.mat??'brick', open=o.piloti?fh:0;
  span(mat,x0,y+open,z0,x1,y+h,z1,col); if(open){ span('solid',x0+2.6,y,z0+.3,x1,y+open,z1-.3,'#6f7168'); const n=3; for(let k=0;k<=n;k++){const z=z0+(z1-z0-.4)*k/n; span(mat,x0,y,z,x0+2.6,y+open,z+.4,col);} }
  if(o.roof){ const w=(x1-x0)/2+.4,g=new THREE.CylinderGeometry(w*.62*1.414,w*1.414,1.7,4,1),cx=(x0+x1)/2,cz=(z0+z1)/2; bake('solid',g,new THREE.Matrix4().makeTranslation(cx,y+h+.85,cz).multiply(new THREE.Matrix4().makeScale(1,1,(z1-z0+.8)/(x1-x0+.8))).multiply(new THREE.Matrix4().makeRotationY(Math.PI/4)),o.roof); }
  else { span('solid',x0-.15,y+h,z0-.15,x1+.15,y+h+.55,z1+.15,'#cfcac0'); span('solid',x0+2,y+h+.5,z0+2,x0+5.5,y+h+2.9,z0+5.5,col); }
  const n=o.n??3, win=o.win??'#7fa9a4';
  for (let f=open?1:(o.shop?1:0);f<fl;f++) { const b=y+f*fh+fh*.34;
    if(o.band) { span('glass',x0-.05,b,z0+.5,x0+.05,b+1.5,z1-.5,win); span('glass',x0+.8,b,z0-.05,x1-.8,b+1.5,z0+.05,win); for(let z=z0+.5;z<z1-.3;z+=1.4) span('solid',x0-.09,b,z,x0,b+1.5,z+.09,'#e9eaea'); }
    else { for(let k=0;k<n;k++){ if(o.skip?.includes(k)) continue; const z=z0+(z1-z0)*(k+.5)/n; span('glass',x0-.05,b,z-.95,x0+.05,b+1.35,z+.95,win); span('solid',x0-.09,b-.1,z-1.05,x0+.02,b,z+1.05,'#f0eee8'); span('solid',x0-.08,b,z-.04,x0,b+1.35,z+.04,'#f4f4f2'); if(o.rail){ span('solid',x0-.5,b-.35,z-1.1,x0-.44,b+.35,z+1.1,'#5d6468'); span('solid',x0-.5,b-.42,z-1.15,x0,b-.34,z+1.15,'#d9d6cc'); } }
      for (const [zz,s] of [[z0,-1],[z1,1]]) for(const q of [.3,.7]) { const x=x0+(x1-x0)*q; span('glass',x-.8,b,zz-.05,x+.8,b+1.3,zz+.05,win); span('solid',x-.9,b-.1,zz+s*.02,x+.9,b,zz+s*.09,'#f0eee8'); } }
    if(o.stripe) span('solid',x0-.04,y+f*fh-.12,z0-.04,x1+.04,y+f*fh+.14,z1+.04,o.stripe); }
  return y;
}
function streetTown() {
  // 신흥마을1길 모퉁이: 편의점이 있는 4층 건물
  let y=house(67.6,-24,79,-12.6,13.6,'#bdb3a5',{fl:4,mat:'solid',band:1,shop:1,win:'#4f8580'});
  span('glass',67.52,y+.3,-23.4,67.62,y+2.6,-15.4,'#8fb6c0'); span('glass',68.4,y+.3,-24.08,76,y+2.6,-23.98,'#8fb6c0'); box('solid',66.9,y+2.85,-19.2,1.7,.08,9.2,'#1f7a55',0,0,.32); box('solid',72.4,y+2.85,-24.7,9.4,.08,1.7,'#1f7a55',0,-.32);
  signAt(signArt(420,64,label('세븐일레븐','#f4f7f2','#1f7a55',46)),7.6,1.1,67.44,y+3.75,-19.4,-Math.PI/2); signAt(signArt(300,64,label('세븐일레븐','#f4f7f2','#1f7a55',46)),5.4,1.1,71.6,y+3.75,-24.16,Math.PI);
  signAt(signArt(420,84,label('부부태권도','#ffffff','#23408e',60)),7,1.35,67.4,y+9.9,-18.6,-Math.PI/2); signAt(signArt(300,72,label('도원음악학원','#f3f0fa','#7a3fa0',44)),4.8,1.15,67.4,y+6.6,-20.2,-Math.PI/2); signAt(signArt(64,300,label('점핑줄넘기','#ffffff','#c8323a',48,1)),.8,3.6,67.42,y+8.2,-13.6,-Math.PI/2);
  for (const [x,z] of [[65.6,-21.6],[65.4,-18]]) { const g=roadY(z); span('solid',x-.45,g+.72,z-.9,x+.45,g+.8,z+.9,'#5b4638'); for(const s of [-.85,.85]) span('solid',x+s-.14,g+.4,z-.9,x+s+.14,g+.47,z+.9,'#5b4638'); for(const s of [-.6,.6]) box('solid',x,g+.38,z+s,1.7,.08,.1,'#4a3930'); }
  // 하얀 5층 빌라와 노란 차양 가게
  y=house(68,-47,79,-34.4,14.6,'#ecebe6',{fl:5,mat:'solid',win:'#6f9e95',rail:1,shop:1,roof:'#4b4d52'}); span('glass',67.94,y+.3,-46,68.04,y+2.4,-35.4,'#5e6f73'); box('solid',67.4,y+2.75,-40.7,1.5,.07,11,'#efc32f',0,0,.3); signAt(signArt(200,56,label('분식','#efc32f','#8a2f22',42)),3.4,.8,67.9,y+3.3,-37.5,-Math.PI/2);
  // 바깥 계단이 달린 조립식 건물과 노란 승합차
  y=roadY(-6)-.3; for(const [x,z] of [[68.4,-10.8],[68.4,-2.4],[75.8,-10.8],[75.8,-2.4]]) rod('solid',[x,y,z],[x,y+2.6,z],.1,'#8b9094',6); span('solid',68,y+2.5,-11.2,76.2,y+5.4,-2,'#e8e6da'); box('solid',72.1,y+5.6,-6.6,8.8,.2,9.8,'#3b78b0',0,0,.04); span('solid',67.94,y+2.7,-8.6,68.02,y+4.8,-7.6,'#1f6a58'); span('glass',67.94,y+3.4,-6,68.02,y+4.6,-4.2,'#7fa9ba'); for(let k=0;k<9;k++) span('solid',66.7,y+.28*k,-3.4-k*.45,67.9,y+.28*k+.08,-3-k*.45,'#8a6a4a'); rod('solid',[66.7,y+1,-3],[66.7,y+3.5,-7.2],.04,'#c9cdd0',5); 
  { const g=roadY(-9),yv='#f3b91f'; span('solid',64.1,g+.35,-11.2,66,g+1.2,-6.6,yv); span('solid',64.2,g+1.2,-11.1,65.9,g+2,-7.6,yv); span('glass',64.14,g+1.25,-10.8,65.96,g+1.85,-7.9,'#3a4a52'); for(const z of [-10.2,-7.7]) for(const x of [64.12,65.98]) bake('solid',new THREE.CylinderGeometry(.34,.34,.16,12),M(x,g+.34,z,0,0,Math.PI/2),'#1f2326'); }
  // 연두색 벽에 둥근 줄무늬가 있는 빌라
  y=house(68,1,80,12.4,14,'#cdd5b2',{fl:4,mat:'solid',piloti:1,stripe:'#c08a78',win:'#6f8f8a',roof:'#4d6a58',n:3,skip:[1]});
  for (const r of [1.75,1.15]) tube('solid',[[67.9,y+3.7,6.7-r],[67.9,y+9.2,6.7-r],[67.9,y+11.2+r*.55,6.7-r*.62],[67.9,y+11.6+r*.75,6.7],[67.9,y+11.2+r*.55,6.7+r*.62],[67.9,y+9.2,6.7+r],[67.9,y+3.7,6.7+r]],.13,'#6fae9c',26,5);
  // 붉은 벽돌 빌라
  house(68,44.5,80,56,14.4,'#c07d55',{fl:4,piloti:1,rail:1,win:'#54777a',roof:'#454a4e'});
}

/* 정문 둘레 */
function streetSchoolSide(G) {
  const P0=PLAZA, Y='#f4cf1c';
  // 옐로카펫: 벽에 세운 노란 세모와 노란 바닥
  { const sh=new THREE.Shape(); sh.moveTo(-2.1,0); sh.lineTo(2.1,0); sh.lineTo(0,3.2); sh.lineTo(-2.1,0); bake('solid',new THREE.ExtrudeGeometry(sh,{depth:.16,bevelEnabled:false}),M(56.35,roadY(CROSS_Z)-.05,CROSS_Z,Math.PI/2,-.1),Y);
    const y=roadY(CROSS_Z); span('solid',56.4,y-.1,CROSS_Z-2.1,57.5,y+.05,CROSS_Z+2.1,Y); signAt(signArt(128,150,(g,w,h)=>{g.fillStyle='#fff';g.fillRect(0,0,w,h);g.fillStyle='#23292e';g.fillRect(0,0,w,52);g.fillStyle='#f4cf1c';g.font=`900 25px ${F_}`;g.textAlign='center';g.fillText('옐로카펫',w/2,35);g.fillStyle='#23292e';g.font=`700 20px ${F_}`;g.fillText('여기서',w/2,84);g.fillText('기다려요',w/2,112);}),.62,.74,56.44,y+1.55,CROSS_Z,Math.PI/2); }
  signalPole(57.62,-25.6,1); signalPole(63.7,-25.6,-1);
  // 어린이보호구역 표지와 도로 이름판
  const zone=signArt(150,230,(g,w,h)=>{g.fillStyle='#f4bd1a';g.fillRect(0,0,w,h);g.strokeStyle='#fff';g.lineWidth=4;g.strokeRect(5,5,w-10,h-10);g.fillStyle='#1d1d1d';g.font=`900 21px ${F_}`;g.textAlign='center';g.fillText('어린이보호구역',w/2,34);g.fillStyle='#1f57b0';g.beginPath();g.moveTo(w/2,46);g.lineTo(w/2+42,118);g.lineTo(w/2-42,118);g.fill();g.fillStyle='#fff';for(const x of [-10,10]){g.beginPath();g.arc(w/2+x,84,5,0,7);g.fill();g.fillRect(w/2+x-4,90,8,18);}g.beginPath();g.arc(w/2,170,42,0,7);g.fill();g.strokeStyle='#d02f2a';g.lineWidth=10;g.beginPath();g.arc(w/2,170,37,0,7);g.stroke();g.fillStyle='#1d1d1d';g.font=`900 40px ${F_}`;g.fillText('30',w/2,184);});
  const zy=roadY(-32.6); signAt(zone,1.05,1.6,58.3,zy+4.1,-32.42,0); box('solid',58.3,zy+4.1,-32.5,1.1,1.65,.08,'#c9971a'); signAt(zone,1.05,1.6,58.3,zy+4.1,-32.58,Math.PI);
  const nm=signArt(330,64,(g,w,h)=>{g.fillStyle='#24489a';g.fillRect(0,0,w,h);g.strokeStyle='#fff';g.lineWidth=3;g.strokeRect(3,3,w-6,h-6);g.fillStyle='#fff';g.textAlign='center';g.font=`900 32px ${F_}`;g.fillText('수인로3413번길',w/2,43);}); signAt(nm,2,.39,57.78,zy+2.9,-31.3,Math.PI/2); box('solid',57.72,zy+2.9,-31.3,.05,.42,2.05,'#24489a');
  // 길 위로 뻗은 30km 안내판
  { const z=24,y=roadY(z); rod('solid',[57.6,y,z],[57.6,y+5.6,z],.09,'#9ea3a5',8); rod('solid',[57.6,y+5.4,z],[60.6,y+5.4,z],.06,'#9ea3a5',6); box('solid',60.2,y+5.2,z,2,.8,.14,'#f0b01e'); const s=signArt(256,100,(g,w,h)=>{g.fillStyle='#f0b01e';g.fillRect(0,0,w,h);g.fillStyle='#1d1d1d';g.font=`900 24px ${F_}`;g.textAlign='center';g.fillText('어린이보호구역',w*.36,44);g.fillText('천천히',w*.36,76);g.fillStyle='#fff';g.beginPath();g.arc(w*.83,50,36,0,7);g.fill();g.strokeStyle='#d02f2a';g.lineWidth=8;g.beginPath();g.arc(w*.83,50,31,0,7);g.stroke();g.fillStyle='#1d1d1d';g.font=`900 34px ${F_}`;g.fillText('30',w*.83,62);}); signAt(s,1.94,.76,60.2,y+5.2,z-.08,Math.PI); signAt(s,1.94,.76,60.2,y+5.2,z+.08,0); }
  // 하얀 담장에 쓴 글씨
  const ink=t=>signArt(500,60,(g,w,h)=>{g.clearRect(0,0,w,h);g.fillStyle='#2b3034';g.font=`700 44px ${F_}`;g.textAlign='center';g.textBaseline='middle';g.fillText(t,w/2,h/2);});
  for (const [t,z] of [['이제 시작해 봐!',2],['너는 참 용감한 아이야',42],['정말 착한 아이야',62]]) signAt(ink(t),5.6,.67,56.4,roadY(z)+.42,z,Math.PI/2);
  // 교문 위 둘째 현수막
  const bn=signArt(900,76,label('어린이가 안전한 시흥도원초등학교','#3f9a5f','#ffffff',52)); signAt(bn,13,1.05,56.07,P0+6.05,-18.2,Math.PI/2); signAt(bn,13,1.05,55.93,P0+6.05,-18.2,-Math.PI/2);
  poles([[57.7,-62],[57.7,-32.5],[57.7,6],[57.7,34],[57.7,62],[57.7,86]],9);
}

/* 후문 골목과 뒤편 장미 울타리 */
function streetBackSide() {
  // 운동장 아래쪽 하얀 무늬 담장
  const A=[-34,54.9],B=[56,88],n=24,len=Math.hypot(B[0]-A[0],B[1]-A[1]),nx=-(B[1]-A[1])/len,nz=(B[0]-A[0])/len,ry=Math.atan2(nx,nz);
  for (let k=0;k<n;k++) { const t=(k+.5)/n,x=A[0]+(B[0]-A[0])*t+nx*.35,z=A[1]+(B[1]-A[1])*t+nz*.35,y=baseH(x,z),L=len/n; box('solid',x,y+.55,z,L+.02,1.7,.3,'#e8e7e1',ry); box('solid',x,y+1.46,z,L+.02,.14,.42,'#d8d7d0',ry);
    const g=new THREE.PlaneGeometry(L,1.6),u=g.attributes.uv; for(let q=0;q<4;q++) u.setXY(q,(k+u.getX(q))*L/4,u.getY(q)*.72+.28); bake('mural',g,M(x+nx*.16,y+.58,z+nz*.16,ry),'#ffffff');
    for(let q=0;q<2;q++){ const r=.62+rnd()*.25,a=(q-.5)*L*.5; bake('solid',new THREE.IcosahedronGeometry(1,1),M(x-nx*1.25+nz*a,baseH(x,z)+1.25,z-nz*1.25-nx*a,rnd()*6,0,0,r,r,r),rnd()>.5?'#3f7a3c':'#4c8a45'); } }
  // 후문: 돌기둥과 빨간 철문
  { const y=baseH(-36,55); span('solid',-35.4,y-.2,53.9,-34.2,y+2.2,55.1,'#d9d8d2'); span('solid',-35.55,y+2.2,53.75,-34.05,y+2.4,55.25,'#e6e4de'); const R='#d63a34',gx=-40.4; for(const [a,b] of [[53.4,56.4]]) { for(const z of [a,b]) rod('solid',[gx,y,z],[gx,y+2.1,z],.07,R,6); for(const h of [.3,1.1,1.95]) rod('solid',[gx,y+h,a],[gx,y+h,b],.045,R,5); for(let z=a+.3;z<b;z+=.3) rod('solid',[gx,y+.3,z],[gx,y+1.95,z],.025,R,4); }
    for(const x of [-39,-37.2]) { bake('solid',new THREE.CylinderGeometry(.09,.12,.85,8),M(x,y+.42,56.6),'#e2542c'); bake('solid',new THREE.CylinderGeometry(.108,.112,.14,8),M(x,y+.5,56.6),'#f4f1ea'); } }
  // 골목 건너 회색 철판 울타리
  for (const [a,b] of [[[-70,64.5],[-41,66.5]],[[-41,66.5],[24,90]]]) { const L=Math.hypot(b[0]-a[0],b[1]-a[1]),m=Math.round(L/1.1),r=Math.atan2(-(b[1]-a[1]),b[0]-a[0]); for(let k=0;k<m;k++){const t=(k+.5)/m,x=a[0]+(b[0]-a[0])*t,z=a[1]+(b[1]-a[1])*t,y=baseH(x,z); box('solid',x,y+1,z,L/m-.04,2.1,.05,['#8d9397','#868c90','#959b9e'][k%3],r); } }
  // 뒤편 길: 장미 덩굴 울타리
  for (let x=-31;x<44;x+=1.5) { const y=baseH(x,-80.4),r=.5+rnd()*.3; bake('solid',new THREE.IcosahedronGeometry(1,1),M(x,y+.75+rnd()*.5,-80.35,rnd()*6,0,0,r*1.25,r,.42),rnd()>.5?'#457f3b':'#548f45'); for(let q=0;q<4;q++) bake('solid',new THREE.IcosahedronGeometry(.085+rnd()*.05,0),M(x+(rnd()-.5)*1.5,y+.6+rnd()*1.1,-80.82-rnd()*.12),rnd()>.35?'#d8264a':'#e8557a'); }
  poles([[-40,-85.6],[-14,-85.2],[12,-84.9],[38,-84.6],[56,-84.4]],8.4);
  // 길 건너 흙 주차장
  const cs=['#f2f3f2','#e9ebec','#3b4046','#9aa3a9','#23282d','#c23b33','#f2f3f2']; for(let k=0;k<21;k++) if(k%7!==4) car(-8+k*2.75,-97.6,Math.PI+(rnd()-.5)*.08,cs[Math.floor(rnd()*cs.length)]);
}
function buildStreet(G) { streetRoad(G); streetTown(); streetSchoolSide(G); streetBackSide(); }
