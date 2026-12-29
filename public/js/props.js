/* 자동차·나무 모형 — 멀리서는 가벼운 모형, 다가가면 자세한 모형으로 바꿔 그린다.
   차종과 나무 종류마다 모형을 하나만 만들고 여러 대(그루)를 한 번에 찍어 낸다. */
'use strict';
const PROPS=(()=>{
  const time={value:0}, sway={value:1}, small=matchMedia('(pointer:coarse)').matches;
  const v3=(x,y,z)=>new THREE.Vector3(x,y,z), WHITE='#ffffff', DARK='#15181a';

  /* ── 도형 모으개: 색과 반짝임(sh)을 꼭짓점에 적는다. 새하얀 색(#ffffff)만 차마다 다른 색으로 칠해진다 ── */
  function maker() { const P=[],N=[],C=[],S=[],U=[],I=[],q=new THREE.Color(),v=v3(),n3=new THREE.Matrix3();
    const add=(g,m,c,sh=0)=>{ const o=P.length/3,a=g.attributes,cf=typeof c==='function'; if(!cf) q.set(c); n3.getNormalMatrix(m); for(let i=0;i<a.position.count;i++){ v.fromBufferAttribute(a.position,i); if(cf) q.set(c(v)); v.applyMatrix4(m); P.push(v.x,v.y,v.z); v.fromBufferAttribute(a.normal,i).applyMatrix3(n3).normalize(); N.push(v.x,v.y,v.z); C.push(q.r,q.g,q.b); S.push(sh); if(a.uv) U.push(a.uv.getX(i),a.uv.getY(i)); else U.push(0,0); }
      const flip=m.determinant()<0; if(g.index){const x=g.index.array;for(let i=0;i<x.length;i+=3) flip?I.push(o+x[i],o+x[i+2],o+x[i+1]):I.push(o+x[i],o+x[i+1],o+x[i+2]);} else for(let i=0;i<a.position.count;i+=3) flip?I.push(o+i,o+i+2,o+i+1):I.push(o+i,o+i+1,o+i+2); };
    const box=(x,y,z,a,b,c,col,sh=0,ry=0,rx=0,rz=0)=>add(new THREE.BoxGeometry(a,b,c),M(x,y,z,ry,rx,rz),col,sh);
    const rod=(a,b,r0,r1,col,seg=5,sh=0)=>{ const A=v3(...a),B=v3(...b),d=B.clone().sub(A),L=d.length(); add(new THREE.CylinderGeometry(r1,r0,L,seg,1,true),new THREE.Matrix4().compose(A.add(B).multiplyScalar(.5),new THREE.Quaternion().setFromUnitVectors(v3(0,1,0),d.normalize()),v3(1,1,1)),col,sh); };
    const done=()=>{ const g=new THREE.BufferGeometry(),f=(n,a,k)=>g.setAttribute(n,new THREE.Float32BufferAttribute(a,k)); f('position',P,3);f('normal',N,3);f('color',C,3);f('sh',S,1);f('uv',U,2);g.setIndex(I);return g; };
    return {add,box,rod,done,P,N,C,S,U,I}; }

  /* 앞뒤로 이은 몸통: 자리(z)마다 오른쪽 반 단면을 주면 좌우로 비춰 매끈하게 잇는다 */
  function loft(st) { const k=st[0].p.length,n=2*k-1,P=[],I=[]; for(const s of st){ for(let i=0;i<k;i++)P.push(s.p[i][0],s.p[i][1],s.z+(s.p[i][2]??0)); for(let i=k-2;i>=0;i--)P.push(-s.p[i][0],s.p[i][1],s.z+(s.p[i][2]??0)); } for(let j=0;j<st.length-1;j++) for(let i=0;i<n-1;i++){const a=j*n+i,b=a+1,c=a+n,d=c+1; I.push(a,c,b,b,c,d);} for(const [j,f] of [[0,0],[st.length-1,1]]) for(let i=1;i<n-1;i++){const a=j*n; f?I.push(a,a+i+1,a+i):I.push(a,a+i,a+i+1);} const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(P,3)); g.setIndex(I); g.computeVertexNormals(); return g; }

  /* ── 차종: 몸통 [z, 반폭, 밑, 어깨높이, 가운데높이], 유리칸 [z, 아래반폭, 아래높이, 위반폭, 위높이] ── */
  const CARS={
    sedan:{ L:2.32,w:.92, wz:[1.42,-1.38], r:.33,
      body:[[2.32,.66,.34,.6,.64],[2.2,.82,.24,.7,.75],[1.75,.9,.22,.79,.86],[1.1,.91,.22,.88,.95],[0,.92,.22,.93,.96],[-1.2,.92,.22,.96,1],[-1.85,.9,.24,.98,1.03],[-2.2,.83,.3,.92,.98],[-2.32,.72,.38,.78,.82]],
      cab:[[1.12,.8,.9,.8,.915],[.32,.82,.93,.6,1.4],[-.35,.82,.95,.61,1.45],[-.95,.81,.97,.58,1.4],[-1.75,.76,.99,.72,1.01]], roof:[.3,-.98], pil:[-.33] },
    hatch:{ L:1.82,w:.8, wz:[1.16,-1.16], r:.29,
      body:[[1.82,.58,.34,.66,.7],[1.7,.74,.24,.78,.84],[1.3,.79,.22,.88,.95],[.9,.8,.22,.94,1],[0,.8,.22,.97,1],[-1.2,.8,.24,1.02,1.05],[-1.7,.77,.3,1.04,1.07],[-1.82,.7,.4,.98,1]],
      cab:[[1.02,.7,.96,.7,.97],[.42,.73,.98,.56,1.45],[-.4,.73,1,.58,1.52],[-1.3,.71,1.03,.55,1.46],[-1.76,.66,1.05,.62,1.07]], roof:[.4,-1.34], pil:[-.28] },
    suv:{ L:2.3,w:.95, wz:[1.42,-1.4], r:.37,
      body:[[2.3,.7,.42,.78,.82],[2.18,.86,.32,.9,.95],[1.75,.93,.3,.98,1.05],[1.1,.94,.3,1.04,1.1],[0,.95,.3,1.08,1.1],[-1.3,.95,.3,1.11,1.13],[-2,.92,.34,1.12,1.14],[-2.22,.86,.42,1.08,1.1],[-2.3,.78,.5,.96,1]],
      cab:[[1.14,.84,1.07,.84,1.08],[.5,.86,1.09,.66,1.62],[-.3,.86,1.1,.68,1.7],[-1.55,.84,1.12,.66,1.66],[-2.18,.8,1.13,.76,1.15]], roof:[.48,-1.62], pil:[-.3,-1.25], rails:1 },
    van:{ L:2.45,w:.95, wz:[1.55,-1.45], r:.34,
      body:[[2.45,.72,.4,.74,.78],[2.32,.88,.3,.9,.96],[1.9,.94,.28,1.04,1.12],[1.4,.95,.28,1.1,1.14],[0,.95,.28,1.12,1.14],[-1.6,.95,.28,1.12,1.14],[-2.3,.93,.32,1.12,1.14],[-2.45,.86,.42,1.06,1.08]],
      cab:[[2.02,.82,1.08,.82,1.09],[1.18,.87,1.11,.74,1.86],[0,.88,1.12,.77,1.93],[-1.7,.88,1.12,.77,1.92],[-2.38,.86,1.12,.76,1.8]], roof:[1.16,-2.3], pil:[.55,-.5,-1.6] } };
  const side=(w,yb,ys,yt)=>[[w*.93,yb],[w,yb+.17],[w,ys-.2],[w*.965,ys-.05],[w*.86,ys],[0,yt]];
  function wheels(G,wz,x,r,hi,w=.22) { for(const z of wz) for(const s of[-1,1]) { const X=s*x; if(hi){ G.add(new THREE.CylinderGeometry(r+.075,r+.075,.05,16,1,false,-Math.PI*.62,Math.PI*1.24),M(s*(x+.095),r+.01,z,0,0,s*-Math.PI/2),'#0d0f10'); G.add(new THREE.CylinderGeometry(r,r,w,18),M(X+s*.03,r,z,0,0,Math.PI/2),'#1b1d1f'); G.add(new THREE.CylinderGeometry(r*.68,r*.68,.02,16),M(X+s*(w/2+.035),r,z,0,0,Math.PI/2),'#2c3033',.2); for(let i=0;i<5;i++) G.box(X+s*(w/2+.05),r+Math.sin(i*1.257)*r*.34,z+Math.cos(i*1.257)*r*.34,.03,r*.62,.07,'#c3c8cb',.45,0,-i*1.257+Math.PI/2); G.add(new THREE.CylinderGeometry(r*.16,r*.16,.05,8),M(X+s*(w/2+.045),r,z,0,0,Math.PI/2),'#d5d9db',.4); }
      else { G.add(new THREE.CylinderGeometry(r,r,w+.1,8),M(X+s*.03,r,z,0,0,Math.PI/2),'#1b1d1f'); } } }
  function carGeo(kind,hi) { const c=CARS[kind],G=maker(),pick=(a,keep)=>hi?a:a.filter((_,i)=>keep.includes(i)), nb=c.body.length;
    G.add(loft(pick(c.body,[0,1,3,5,nb-2,nb-1]).map(([z,w,yb,ys,yt])=>({z,p:side(w,yb,ys,yt)}))),M(),WHITE,.55);
    const cab=c.cab; G.add(loft(pick(cab,[0,1,3,4]).map(([z,w,y,w2,y2])=>({z,p:[[w,y],[(w+w2)/2+.015,(y+y2)/2],[w2,y2-.02],[0,y2+.02]]}))),M(),'#232c32',1);
    // 지붕과 기둥
    const at=z=>{ let i=1; while(i<cab.length-1&&cab[i][0]>z)i++; const a=cab[i-1],b=cab[i],t=(z-a[0])/(b[0]-a[0]); return a.map((v,k)=>v+(b[k]-v)*t); }, [r0,r1]=c.roof, zs=hi?[0,.33,.66,1]:[0,1];
    G.add(loft(zs.map(t=>{const z=r0+(r1-r0)*t,a=at(z);return {z,p:[[a[3]+.015,a[4]-.06],[a[3]*.96,a[4]+.012],[0,a[4]+.05]]};})),M(),WHITE,.55);
    for(const s of[-1,1]) { if(hi) { const f=cab[0],e=cab.at(-1),a=at(r0),b=at(r1); G.rod([s*f[1]*.98,f[2],f[0]],[s*a[3],a[4]-.02,r0],.045,.035,WHITE,5,.5); G.rod([s*e[1]*.99,e[2],e[0]],[s*b[3],b[4]-.02,r1],.075,.05,WHITE,5,.5); for(const z of c.pil){const q=at(z);G.rod([s*(q[1]+.005),q[2]-.02,z],[s*(q[3]+.008),q[4]-.05,z],.038,.034,kind==='van'?WHITE:'#101315',4,.2);}
        // 문 틈, 손잡이, 거울, 옆 아래 띠
        const X=c.w+.003; for(const z of[c.cab[0][0]-.18,...c.pil,...(kind==='van'?[]:[r1+.05])]) G.box(s*X,(c.body[3][2]+c.body[4][3])/2+.06,z,.012,c.body[4][3]-c.body[3][2]-.28,.016,'#2a2e31'); for(const z of c.pil.slice(0,2).flatMap(z=>[z+.14,z-(kind==='hatch'?.5:.62)])) G.box(s*(X+.012),c.body[4][3]-.17,z,.03,.035,.17,WHITE,.7); G.box(s*(c.w+.13),c.cab[0][2]+.1,c.cab[0][0]-.24,.2,.13,.09,WHITE,.55); G.box(s*(c.w+.03),c.cab[0][2]+.04,c.cab[0][0]-.24,.1,.04,.05,DARK); G.box(s*(c.w-.005),c.body[3][2]+.08,(c.wz[0]+c.wz[1])/2,.03,.12,c.wz[0]-c.wz[1]-c.r*2-.24,'#2b2f32'); if(c.rails) { const y=Math.max(...cab.map(q=>q[4]))+.03; G.rod([s*.6,y,r0-.15],[s*.6,y,r1+.2],.022,.022,'#b9bfc2',5,.6); } }
      // 등
      const b=c.body[1],t=c.body.at(-2),y0=b[3]-.06,y1=t[3]-.13; if(hi){ G.add(new THREE.SphereGeometry(1,10,6),M(s*(b[1]-.17),y0,b[0]-.07,s*.35,0,0,.2,.075,.17),'#e9f0f2',-1); G.add(new THREE.SphereGeometry(1,8,5),M(s*(b[1]-.19),y0,b[0]+.03,0,0,0,.07,.05,.08),'#fffbe8',-1); G.add(new THREE.SphereGeometry(1,8,5),M(s*(b[1]-.16),b[2]+.14,b[0]+.0,0,0,0,.09,.04,.06),'#dfe6e8',.5); G.box(s*(t[1]-.12),y1,t[0]+.02,.3,kind==='van'?.36:.13,.16,'#a8171a',-2,s*-.3); G.box(s*(t[1]-.13),y1-.01,t[0]-.066,.2,.035,.03,'#ffb0a0',-2,s*-.3); }
      else { G.box(s*(b[1]-.17),y0,b[0]+.02,.32,.12,.14,'#eef2ee',-1); G.box(s*(t[1]-.14),y1,t[0]-.0,.28,.13,.12,'#b01c1e',-2); } }
    const f=c.body[0],e=c.body.at(-1); G.box(0,f[3]-.1,f[0]+.0,f[1]*1.5,.13,.05,'#14181a',.4); if(hi){ for(const k of[-.03,.03])G.box(0,f[3]-.1+k,f[0]+.03,f[1]*1.36,.014,.02,'#aab0b3',.7); G.box(0,f[2]+.05,f[0]-.02,f[1]*1.7,.14,.1,'#1d2123'); G.box(0,e[2]+.02,e[0]+.03,e[1]*1.7,.16,.12,'#1d2123'); G.box(0,f[2]+.13,f[0]+.04,.5,.11,.015,'#eceee9'); G.box(0,kind==='sedan'?e[2]+.16:e[3]-.2,e[0]-.03,.5,.11,.015,'#eceee9'); for(const s of[-.36,.24])G.rod([s-.18,c.cab[0][2]+.015,c.cab[0][0]+.02],[s+.28,c.cab[0][2]+.1,c.cab[0][0]-.16],.012,.012,'#0c0e0f',3); G.box(0,.2,0,c.w*1.5,.06,c.L*1.7,'#101213'); }
    wheels(G,c.wz,c.w-.13,c.r,hi); return G.done(); }
  // 1톤 트럭: 짐칸을 연 것과 상자를 얹은 것
  function truckGeo(cargo,hi) { const G=maker(),W=WHITE,w=.86; const cab=[[2.42,.74,.42,.86],[2.3,.84,.34,.96],[1.9,w,.34,1.06],[.98,w,.34,1.08]].map(([z,a,b,y])=>({z,p:side(a,b,y,y+.03)}));
    G.add(loft(cab),M(),W,.5); G.add(loft([[2.3,.74,1,.74,1.01],[1.86,.8,1.06,.7,1.78],[1.5,.81,1.07,.71,1.86],[1,.81,1.07,.71,1.86]].map(([z,a,y,b,t])=>({z,p:[[a,y],[(a+b)/2+.02,(y+t)/2],[b,t-.02],[0,t+.02]]}))),M(),'#232c32',1);
    G.add(loft([1.86,1.5,.97].map((z,i)=>({z,p:[[.73,[1.72,1.8,1.8][i]],[.69,[1.8,1.88,1.88][i]],[0,[1.83,1.92,1.92][i]]]}))),M(),W,.5); G.box(0,1.42,.985,1.5,.8,.05,W,.3);
    for(const s of[-1,1]) { G.rod([s*.75,1,2.28],[s*.71,1.8,1.86],.05,.04,W,5,.4); G.rod([s*.82,1.05,1.02],[s*.72,1.84,1.02],.06,.05,W,5,.4); G.box(s*.6,.72,2.33,.34,.2,.14,'#e8efef',-1,s*.2); G.box(s*.78,.74,2.27,.1,.14,.14,'#e88b2c',-1,s*.5); G.box(s*.78,.72,-2.46,.16,.2,.06,'#b01c1e',-2); if(hi){ G.box(s*1.0,1.3,1.98,.12,.3,.16,'#1d2123'); G.rod([s*.82,1.25,1.95],[s*1,1.34,1.98],.018,.018,'#1d2123',4); G.box(s*(w+.004),.75,1.0,.012,.6,.016,'#2a2e31'); G.box(s*(w+.004),.75,1.86,.012,.6,.016,'#2a2e31'); G.box(s*(w+.015),.9,1.14,.03,.035,.16,'#23282b'); } }
    G.box(0,.5,2.42,1.5,.18,.08,'#23282b'); if(hi){ G.box(0,.52,2.47,.5,.11,.015,'#eceee9'); G.box(0,.56,-2.5,.5,.11,.015,'#eceee9'); for(const s of[-.32,.28])G.rod([s-.2,1.03,2.29],[s+.26,1.14,2.21],.012,.012,'#0c0e0f',3); }
    G.box(0,.5,-.7,.7,.16,3.3,'#2b3033'); G.box(0,.68,-.78,1.76,.1,3.34,'#8d979c'); if(hi) { for(const s of[-1,1]){G.box(s*.62,.42,.1,.3,.3,.7,'#3a4044');G.box(s*.7,.3,-2.3,.3,.3,.03,'#17191a');} }
    if(cargo==='box') { G.box(0,1.72,-.78,1.84,1.98,3.38,W,.25); if(hi){ for(const s of[-1,1]){ for(let k=0;k<7;k++)G.box(s*.925,1.72,-2.3+k*.51,.012,1.9,.03,'#c9cfd1'); } G.box(0,1.72,-2.475,.03,1.86,.012,'#9aa3a7'); for(const s of[-.3,.3])G.rod([s,.82,-2.49],[s,2.6,-2.49],.018,.018,'#8d979c',4,.4); G.box(0,2.7,.94,1.7,.02,.04,'#c9cfd1'); } }
    else { for(const s of[-1,1]) G.box(s*.88,.92,-.78,.05,.4,3.34,W,.4); G.box(0,.92,-2.44,1.76,.4,.05,W,.4); G.box(0,1.2,.86,1.76,.95,.05,W,.4); if(hi){ for(const s of[-1,1])for(const z of[-2.3,-1.24,-.18,.8])G.box(s*.915,.92,z,.03,.42,.06,'#7d878c'); G.box(0,.745,-.78,1.7,.03,3.28,'#6f5a48'); } }
    wheels(G,[1.6,-1.5],.72,.31,hi,.2); return G.done(); }
  function busGeo(hi) { const G=maker(),W=WHITE,S=(z,w,y0,y1)=>({z,p:[[w*.97,y0],[w,y0+.3],[w,1.25],[w*.985,2.6],[w*.9,y1-.06],[0,y1]]});
    G.add(loft([S(5.35,1.08,.5,2.85),S(5.2,1.2,.4,2.98),S(4.6,1.24,.36,3.04),S(-4.9,1.24,.36,3.04),S(-5.25,1.2,.42,2.96),S(-5.35,1.12,.5,2.86)]),M(),W,.45);
    for(const s of[-1,1]) { G.box(s*1.232,1.95,-.35,.03,1.02,9.3,'#1d262c',1); if(hi) { for(let k=0;k<8;k++)G.box(s*1.25,1.95,-4.6+k*1.2,.012,1.02,.05,'#0d1113'); G.box(s*1.246,.95,0,.012,.12,9.6,'#f2f2ee'); G.box(s*1.35,2.3,5.35,.14,.42,.1,DARK); G.rod([s*1.05,2.75,5.2],[s*1.35,2.55,5.38],.025,.025,DARK,4); } G.box(s*.88,.86,5.34,.36,.2,.08,'#eef3f3',-1); G.box(s*1.0,1.0,-5.35,.2,.42,.06,'#b01c1e',-2); }
    if(hi) for(const z of[3.9,-.4]) { G.box(1.252,1.45,z,.012,2.05,1.1,'#26333a',.9); for(const k of[-.55,0,.55])G.box(1.262,1.45,z+k,.012,2.05,.04,'#c9cfd1'); }
    G.box(0,1.9,5.33,2.02,1.3,.08,'#1d262c',1); G.box(0,2.74,5.3,1.6,.24,.1,'#12181b',.5); if(hi){ G.box(0,2.74,5.36,1.3,.15,.02,'#ffb347',-1); G.box(0,.62,5.38,.52,.12,.015,'#eceee9'); } G.box(0,2.1,-5.35,1.9,.8,.05,'#1d262c',1);
    wheels(G,[3.0,-2.9],1.08,.47,hi,.28); return G.done(); }
  const carCache={}; const KINDS=['sedan','hatch','suv','van','truck','boxtruck','bus'];
  const carModel=(k,hi)=>carCache[k+hi]??=k==='bus'?busGeo(hi):k==='truck'?truckGeo('open',hi):k==='boxtruck'?truckGeo('box',hi):carGeo(k,hi);

  // 칠·유리에 하늘이 비치고, 달리는 차는 밤에 등을 켠다
  function carMat(lit) { const m=new THREE.MeshLambertMaterial({vertexColors:true}); m.onBeforeCompile=q=>{ q.uniforms.uGlow=TOWN.glow; q.uniforms.uLit={value:lit}; q.uniforms.uSnow=SEASON.snow;
      q.vertexShader='attribute float sh; varying float vSh; varying vec3 vWp;\n'+q.vertexShader.replace('#include <color_vertex>','vSh=sh; vColor=color;\n#ifdef USE_INSTANCING_COLOR\n if(min(color.r,min(color.g,color.b))>.985) vColor*=instanceColor;\n#endif').replace('#include <project_vertex>','#include <project_vertex>\n vec4 wq=vec4(transformed,1.);\n#ifdef USE_INSTANCING\n wq=instanceMatrix*wq;\n#endif\n vWp=(modelMatrix*wq).xyz;');
      q.fragmentShader='uniform float uGlow,uLit,uSnow; varying float vSh; varying vec3 vWp;\n'+q.fragmentShader.replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\n vec3 Nw=inverseTransformDirection(normal,viewMatrix); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.88,.91,.95),uSnow*.85*smoothstep(.7,.95,Nw.y)*(1.-uLit*.6));')
        .replace('#include <opaque_fragment>',`if(vSh>0.){ vec3 E=normalize(cameraPosition-vWp),R=reflect(-E,Nw); float fr=mix(.05,.16,step(.9,vSh))+.8*pow(1.-max(dot(E,Nw),0.),4.); vec3 sk=mix(vec3(.20,.21,.21),mix(vec3(.80,.87,.93),vec3(.34,.55,.82),smoothstep(.1,.85,R.y)),smoothstep(-.06,.14,R.y)); outgoingLight+=sk*fr*vSh*(1.-uGlow*.92);
#if NUM_DIR_LIGHTS > 0
 outgoingLight+=pow(max(dot(reflect(-directionalLights[0].direction,normal),normalize(vViewPosition)),0.),70.)*vSh*.5*(1.-uGlow);
#endif
 } else if(vSh<0.) outgoingLight+=diffuseColor.rgb*(vSh<-1.5?1.1:2.2)*uGlow*uLit;
#include <opaque_fragment>`); }; m.customProgramCacheKey=()=>'car'+lit; return m; }
  let matP,matL; const parkedMat=()=>matP??=carMat(0), driveMat=()=>matL??=carMat(1);

  /* ── 나무 ── */
  const leafTex=(kind)=>tex(canvas(256,256,(g,w)=>{ let s=kind.length*991+17; const r=()=>(s=(s*16807)%2147483647)/2147483647; g.translate(w/2,w/2);
      const leaf=(x,y,a,l,b,v)=>{ g.save(); g.translate(x,y); g.rotate(a); g.fillStyle=`rgb(${v},${v},${v})`; g.beginPath(); if(kind==='ginkgo'){ g.moveTo(0,l*.5); g.quadraticCurveTo(-l*.55,l*.1,-l*.6,-l*.3); g.quadraticCurveTo(-l*.2,-l*.62,0,-l*.3); g.quadraticCurveTo(l*.2,-l*.62,l*.6,-l*.3); g.quadraticCurveTo(l*.55,l*.1,0,l*.5); } else if(kind==='maple'){ for(let i=0;i<10;i++){const t=i/10*6.283-1.57,q=i%2?l*.24:l*(.62-(Math.abs(i-0)>5?0:0));g.lineTo(Math.cos(t)*q,Math.sin(t)*q);} } else { g.moveTo(0,-l/2); g.quadraticCurveTo(b,-l*.1,0,l/2); g.quadraticCurveTo(-b,-l*.1,0,-l/2); } g.fill(); g.strokeStyle='rgba(60,60,60,.22)'; g.lineWidth=1.2; if(kind!=='maple'){g.beginPath();g.moveTo(0,-l*.4);g.lineTo(0,l*.45);g.stroke();} g.restore(); };
      if(kind==='needle'){ g.lineCap='round'; for(let k=0;k<26;k++){ const a=r()*6.28,d=Math.sqrt(r())*84,x=Math.cos(a)*d,y=Math.sin(a)*d; for(let i=0;i<22;i++){const t=r()*6.28,l=20+r()*18,v=130+r()*115|0; g.strokeStyle=`rgb(${v},${v},${v})`; g.lineWidth=2.2; g.beginPath(); g.moveTo(x,y); g.lineTo(x+Math.cos(t)*l,y+Math.sin(t)*l); g.stroke();} } }
      else if(kind==='twig'){ g.lineCap='round'; const br=(x,y,a,l,q)=>{ if(q<1) return; const X=x+Math.cos(a)*l,Y=y+Math.sin(a)*l; g.strokeStyle='#cfc8c0'; g.lineWidth=q*1.25; g.beginPath(); g.moveTo(x,y); g.lineTo(X,Y); g.stroke(); const n=q>3?3:2; for(let i=0;i<n;i++) br(X,Y,a+(i-(n-1)/2)*.62+(r()-.5)*.4,l*(.72+r()*.14),q-1); }; for(const a of[-2.1,-1.57,-1.04]) br(0,118,a,46,5); }
      else { if(kind==='solid'){g.fillStyle='#bdbdbd';g.fillRect(-w,-w,w*2,w*2);} for(let k=0;k<(kind==='solid'?230:74);k++){ if(kind==='solid'){const v=172+r()*83|0,x=(r()-.5)*w,y=(r()-.5)*w,a=r()*6.28,l=26+r()*16;for(const o of[-w,0,w])for(const q of[-w,0,w])leaf(x+o,y+q,a,l,11,v);continue;} const a=r()*6.28,d=Math.sqrt(r())*98,v=150+Math.floor(r()*105)*(k>25?1:.6)|0; leaf(Math.cos(a)*d,Math.sin(a)*d,r()*6.28,30+r()*16,12+r()*6,Math.min(255,v)); } } }),kind==='solid'?4:0);
  const mats={}; function leafMat(kind) { return mats[kind]??=(()=>{ const far=kind==='far', m=new THREE.MeshLambertMaterial({vertexColors:true,...(far?{map:leafTex('solid')}:{map:leafTex(kind),alphaTest:.38,side:THREE.DoubleSide})}); snowy(m,false,'if(length(vViewPosition)<5.2) discard;\n#include <map_fragment>'); const f=m.onBeforeCompile; m.onBeforeCompile=q=>{ f(q); q.uniforms.uT=time; q.uniforms.uSw=sway;
        q.vertexShader='uniform float uT,uSw;\n'+q.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
#ifdef USE_INSTANCING
 { float ph=instanceMatrix[3].x*.13+instanceMatrix[3].z*.17, h=max(position.y-1.4,0.); transformed.x+=(sin(uT*1.15+ph)+.4*sin(uT*3.1+ph*3.+position.y*2.))*.014*h*uSw; transformed.z+=(cos(uT*.95+ph*1.7)+.4*sin(uT*2.7+position.x*3.))*.014*h*uSw; }
#endif`);
        if(!far) q.fragmentShader=q.fragmentShader.replace('#include <normal_fragment_begin>','vec3 normal=normalize(vNormal); vec3 nonPerturbedNormal=normal;'); }; m.customProgramCacheKey=()=>'leaf'+far; return m; })(); }
  let _bark; const barkMat=()=>_bark??=new THREE.MeshLambertMaterial({vertexColors:true});
  // 종류: 넓게 퍼지는 활엽수(g) 은행나무(k) 단풍(m) 이팝(w) 소나무(p) 전나무(f)
  const KIND={ g:{h:6.1,leaf:'broad',n:150,size:1.15}, k:{h:7.2,leaf:'ginkgo',n:140,size:.95}, m:{h:4.7,leaf:'maple',n:120,size:1}, w:{h:5.4,leaf:'broad',n:140,size:1}, p:{h:6.6,leaf:'needle',n:120,size:1.15}, f:{h:7,leaf:'needle',n:130,size:1.1} };
  const treeCache={};
  function treeModel(k) { return treeCache[k]??=(()=>{ let s={g:11,k:23,m:37,w:41,p:53,f:67}[k]; const r=()=>(s=(s*16807)%2147483647)/2147483647; for(let i=0;i<5;i++) r();
      const K=KIND[k], T=maker(), tips=[], bark={g:'#6a5443',k:'#7b6a58',m:'#5f4a3e',w:'#77695c',p:'#8a5238',f:'#5c4738'}[k], low=maker();
      const limb=(p,d,l,r0,lv,max,up)=>{ const n=lv?2:3; let a=p,q=d.clone(),ra=r0; for(let i=0;i<n;i++){ q.add(v3((r()-.5)*.3,up*.14,(r()-.5)*.3)).normalize(); const b=a.clone().addScaledVector(q,l/n),rb=r0*(1-(i+1)/n*.42); T.rod(a.toArray(),b.toArray(),ra,rb,c=>lv?bark:c.y<-.2?'#5b4a3d':bark,lv>1?3:lv?4:7); if(lv===0) low.rod(a.toArray(),b.toArray(),ra,rb,bark,5); a=b; ra=rb; } if(lv>=max){ tips.push(a); return; } if(lv>=max-1) tips.push(a.clone().lerp(p,.35)); const c=lv?2+(r()>.45?1:0):0; for(let i=0;i<c;i++){ const t=i/c*6.283+r()*1.6, e=v3(Math.cos(t),.55+up*.3,Math.sin(t)).normalize(); limb(a.clone(),q.clone().multiplyScalar(.85).add(e.multiplyScalar(.72)).normalize(),l*(.66+r()*.12),ra*.72,lv+1,max,up); } return a; };
      let blobs=[];
      if(k==='g'||k==='w'||k==='m') { const h={g:1.5,w:1.7,m:1.15}[k], top=limb(v3(0,-.15,0),v3((r()-.5)*.12,1,(r()-.5)*.12),h+.15,k==='g'?.2:.15,0,9,1), n={g:5,w:5,m:4}[k]; for(let i=0;i<n;i++){ const t=i/n*6.283+r()*.7,o={g:.72,w:.5,m:.85}[k]; limb(top.clone().add(v3(0,-r()*.25,0)),v3(Math.cos(t)*o,1,Math.sin(t)*o).normalize(),{g:1.75,w:1.35,m:1.2}[k],k==='g'?.125:.09,1,3,.6); if(i<3){const d=v3(Math.cos(t)*o,1,Math.sin(t)*o).normalize(),e=top.clone().addScaledVector(d,2.1);low.rod(top.toArray(),e.toArray(),.09,.04,bark,3);} }
        blobs=k==='g'?[[0,4.5,0,1.75,1.45],[1.25,3.9,.4,1.2,1],[-1.05,4.1,.8,1.25,1.05],[-.2,3.8,-1.3,1.2,1],[.6,5.2,-.4,1.1,.9]]:k==='w'?[[0,4,0,1.45,1.4],[.8,3.4,.5,1,.95],[-.8,3.5,.3,1,1],[0,3.4,-.9,1,.95]]:[[0,3.3,0,1.45,.95],[1.05,2.75,.3,1,.7],[-.95,2.8,.5,1,.7],[-.1,2.7,-1.1,1,.7]]; }
      else if(k==='k'||k==='f') { const H=k==='k'?6.7:6.8; T.rod([0,-.1,0],[.03,H*.5,.02],.17,.11,bark,7); T.rod([.03,H*.5,.02],[0,H,0],.11,.02,bark,5); low.rod([0,-.1,0],[0,H*.8,0],.16,.04,bark,5); const R0=k==='k'?1.45:1.75; for(let i=0;i<30;i++){ const t=i/29,y=1.5+t*(H-1.9),a=i*2.4,l=R0*(k==='k'?Math.sin(Math.PI*Math.min(1,.3+t*.72))**.8:(1-t)*.98+.12),e=v3(Math.cos(a)*l,y+l*(k==='k'?.55:-.12),Math.sin(a)*l); T.rod([0,y,0],e.toArray(),.045,.015,bark,3); tips.push(e,e.clone().multiply(v3(.55,1,.55)).add(v3(0,(y-e.y)*.4,0))); }
        blobs=k==='k'?[[0,2.9,0,1.25,1.2],[.15,4.4,0,1.2,1.35],[-.1,5.8,.1,.8,1.15],[.7,3.4,.5,.7,.8],[-.7,3.6,-.4,.7,.8]]:[[0,2,0,1.75,.75],[0,3.1,0,1.4,.75],[0,4.2,0,1.05,.75],[0,5.3,0,.7,.75],[0,6.3,0,.36,.6]]; }
      else { // 소나무: 붉고 굽은 줄기에 구름처럼 층진 솔잎
        const P=[[0,-.1,0],[.18,1.2,.05],[-.05,2.5,.2],[.25,3.8,.05],[.1,5,-.05],[.2,5.9,.05]]; for(let i=1;i<P.length;i++){ T.rod(P[i-1],P[i],.2-.032*(i-1),.2-.032*i,i>2?'#a8603c':bark,6); low.rod(P[i-1],P[i],.18-.03*(i-1),.18-.03*i,bark,4); } const cl=[[1.35,3.3,.5,1.05],[-1.35,3.9,.35,1.1],[.35,4.3,-1.35,1.05],[-.5,4.8,1.15,.95],[1.05,5.1,-.35,.95],[.1,6.05,.05,1.15]]; for(const [x,y,z,q] of cl){ T.rod([.15,y-.65,.05],[x*.7,y-.12,z*.7],.06,.03,'#96573a',4); for(let i=0;i<9;i++){const a=i*.7+r(),d=q*Math.sqrt(r())*.95;tips.push(v3(x+Math.cos(a)*d,y+(r()-.4)*.35,z+Math.sin(a)*d));} blobs.push([x,y,z,q*1.02,.48]); } }
      // 잎: 가지 끝마다 잎 무리 그림을 붙인다. 바깥·위쪽이 밝고 안쪽·아래쪽이 어둡다
      const ys=tips.map(t=>t.y), y0=Math.min(...ys), y1=Math.max(...ys), C=v3(0,(y0+y1)/2-.2,0), L=maker(), W=maker(), flat=k==='p', rr=Math.max(...tips.map(t=>Math.hypot(t.x,t.z))), pg=new THREE.PlaneGeometry(1,1), tmp=new THREE.Color(), dir=v3(), e=new THREE.Euler();
      for(let i=0;i<K.n;i++){ const t=tips[i%tips.length].clone().add(v3((r()-.5)*.75,(r()-.5)*(flat?.22:.6),(r()-.5)*.75)), z=K.size*(.8+r()*.5), g=pg.clone(); dir.copy(t).sub(C); dir.y*=1.25; const out=Math.min(1,dir.length()/Math.max(rr,1.2)); dir.y+=flat?1.1:.35; dir.normalize(); const nn=g.attributes.normal, ao=Math.min(1,.42+.4*out+.3*(t.y-y0)/(y1-y0+.1))*(.86+r()*.14); if(flat) e.set(-Math.PI/2+(r()-.5)*1.1,(r()-.5)*.9,r()*6); else e.set((r()-.5)*2.2,r()*6.28,r()*6.28); const m=new THREE.Matrix4().compose(t,new THREE.Quaternion().setFromEuler(e),v3(z,z,z)), at=L.N.length; L.add(g,m,tmp.setScalar(ao).clone()); for(let j=0;j<4;j++){L.N[at+j*3]=dir.x;L.N[at+j*3+1]=dir.y;L.N[at+j*3+2]=dir.z;} }
      if(!'pf'.includes(k)) tips.forEach((t,i)=>{ if(i%2&&tips.length>60) return; dir.copy(t).sub(v3(0,y0-1.2,0)).normalize(); for(const o of[0,1.57]){ const q=new THREE.Quaternion().setFromUnitVectors(v3(0,1,0),dir).multiply(new THREE.Quaternion().setFromAxisAngle(v3(0,1,0),o+r())); W.add(pg,new THREE.Matrix4().compose(t.clone().addScaledVector(dir,.42),q,v3(1.15,1.15,1.15)),bark); } });
      // 멀리서 볼 잎 덩어리
      const F=maker(); blobs.forEach(([x,y,z,a,b],i)=>{ const g=new THREE.IcosahedronGeometry(1,i&&small?0:1), p=g.attributes.position, h=(X,Y,Z)=>{const q=Math.sin(X*12.7+Y*31.1+Z*17.3+i)*4371.3;return q-Math.floor(q);}; if(k==='f'){ F.add(new THREE.ConeGeometry(1,2,7),M(x,y,z,i,0,0,a,b,a),c=>c.y<0?'#a8aaa4':'#f4f6ee'); return; } for(let j=0;j<p.count;j++){const X=p.getX(j),Y=p.getY(j),Z=p.getZ(j),q=.86+h(X,Y,Z)*.3;p.setXYZ(j,X*q,Y*q,Z*q);} g.computeVertexNormals(); const nn=g.attributes.normal; for(let j=0;j<p.count;j++){dir.set(p.getX(j),p.getY(j),p.getZ(j)).normalize();nn.setXYZ(j,nn.getX(j)*.2+dir.x*.8,nn.getY(j)*.2+dir.y*.8,nn.getZ(j)*.2+dir.z*.8);} F.add(g,M(x,y,z,i*1.3,0,0,a,b,a),c=>tmp.setScalar(Math.min(.98,.8+c.y*.26+((y-blobs[0][1])*.05))).clone()); });
      return {near:L.done(),trunk:T.done(),twig:W.P.length?W.done():null,far:F.done(),low:low.done(),leaf:K.leaf}; })(); }
  // 철마다 잎 색 [봄, 여름, 가을]. 겨울에는 늘푸른나무만 잎을 둔다
  const PAL={ g:[['#f7c9d8','#fbdfe8','#f3b9cc','#cfe0a0'],['#6aa84c','#7ab856','#5c9a44','#88c062'],['#e2933a','#d2742e','#c4562c','#e9b54a']], k:[['#b4d66e','#a4cb62'],['#74ad4c','#82b956'],['#f4c832','#f0bb28','#f8d64e']], m:[['#c4563f','#cf6b4a'],['#5f9f48','#b14a34','#73ac50'],['#d2372f','#e2552f','#b82a2a']], w:[['#a3cc6e','#8fbf62'],['#eef3dc','#8dbb5e','#f7f8ea'],['#dfb548','#d09c3a']], p:[['#5c8f58','#679a5e'],['#4c8250','#578c55'],['#567f4c','#608850'],['#4d7550','#587f58']], f:[['#4c8256','#578c5c'],['#417549','#4c8050'],['#46734a','#507c4e'],['#44704c','#4d7852']] };

  /* ── 가까운 것만 자세한 모형으로 바꾸기 ── */
  const zero=new THREE.Matrix4().makeScale(0,0,0), nears=[];
  function near(G,parts,items,R,max) { const ms=parts.map(p=>{ const m=new THREE.InstancedMesh(p.geo,p.mat,max); m.count=0; m.frustumCulled=false; m.castShadow=m.receiveShadow=true; G.add(m); return m; }), o={items,ms,parts,R,max,now:new Set(),
      put(it,on){ for(const f of it.far){ f.m.setMatrixAt(f.i,on?it.m4:zero); f.m.instanceMatrix.needsUpdate=true; } },
      fill(){ let i=0; for(const it of o.now){ ms.forEach((m,k)=>{m.setMatrixAt(i,it.m4); if(parts[k].tint) m.setColorAt(i,it.c);}); i++; } for(const m of ms){m.count=i;m.instanceMatrix.needsUpdate=true;if(m.instanceColor)m.instanceColor.needsUpdate=true;} },
      update(x,z,on){ let l=on?items.filter(t=>(t.d=(t.x-x)**2+(t.z-z)**2)<R*R):[]; if(l.length>max) l=l.sort((a,b)=>a.d-b.d).slice(0,max); if(l.length===o.now.size&&l.every(t=>o.now.has(t))) return; const s=new Set(l); for(const t of o.now) if(!s.has(t)) o.put(t,true); for(const t of s) if(!o.now.has(t)) o.put(t,false); o.now=s; o.fill(); } }; nears.push(o); return o; }
  const RN=small?34:62, MAXT=small?26:70, MAXC=small?16:44;

  let leafSets=[], woods=[], seasonNow=1;
  // items: {x,z,s,k,a,y}. inst(items,geo,mat,put) 은 멀리 있는 것을 칸별로 나눠 심는다
  function trees(G,items,inst) { for(const k in KIND) { const l=items.filter(t=>t.k===k); if(!l.length) continue; const T=treeModel(k); for(const t of l){ t.far=[]; t.c=new THREE.Color(); t.q??=Math.random(); const j=(t.q*7.3)%1; t.m4=M(t.x,t.y-.05,t.z,t.a,0,0,t.s*(.94+j*.14),t.s*(.92+t.q*.2),t.s*(.94+(1-j)*.14)); }
      const put=(m,t,i)=>{m.setMatrixAt(i,t.m4);t.far.push({m,i});}, ev='pf'.includes(k); const F=inst(l,T.far,leafMat('far'),put,'leaf'); for(const o of F) leafSets.push({...o,k,ev}); inst(l,T.low,barkMat(),put,'wood');
      const parts=[{geo:T.near,mat:leafMat(T.leaf),tint:true,leaf:1},{geo:T.trunk,mat:barkMat()}]; if(T.twig) parts.push({geo:T.twig,mat:leafMat('twig'),twig:1}); const o=near(G,parts,l,RN,Math.min(l.length,MAXT)); o.ev=ev; woods.push(o); } }
  function season(n) { seasonNow=n; for(const {m,l,k,ev} of leafSets){ const p=PAL[k][n]; if(p) l.forEach((t,i)=>{t.c.set(p[Math.floor(t.q*p.length)]).multiplyScalar((n?.93:1.2)+((t.q*31)%1)*.14); m.setColorAt(i,t.c);}); if(m.instanceColor)m.instanceColor.needsUpdate=true; m.userData.off=n===3&&!ev; if(m.userData.solo) m.visible=!m.userData.off; } for(const o of woods){ o.parts.forEach((p,i)=>{ if(p.leaf) o.ms[i].visible=n!==3||o.ev; if(p.twig) o.ms[i].visible=n===3; }); o.fill(); } }
  function parked(G,items,inst) { for(const k of KINDS){ const l=items.filter(t=>t.k===k); if(!l.length) continue; for(const t of l){t.far=[];t.c=new THREE.Color(t.col);t.m4=M(t.x,t.y+.02,t.z,t.a);} inst(l,carModel(k,false),parkedMat(),(m,t,i)=>{m.setMatrixAt(i,t.m4);m.setColorAt(i,t.c);t.far.push({m,i});},'car'); near(G,[{geo:carModel(k,true),mat:parkedMat(),tint:true}],l,RN*.8,Math.min(l.length,MAXC)); } }
  // 학교 안팎에 따로 놓은 것들: 칸을 나누지 않고 한 번에
  const solo=(G,l,geo,mat,put)=>{ const m=new THREE.InstancedMesh(geo,mat,l.length); m.frustumCulled=false; l.forEach((t,i)=>put(m,t,i)); m.castShadow=m.receiveShadow=true; m.userData.solo=1; G.add(m); return [{m,l}]; };
  let tk=0,last='',lx=1e9,lz=0;
  function tick(dt,x,z,on=true) { time.value+=dt; tk-=dt; const k=on?1:0; if(tk>0&&last===k&&Math.hypot(x-lx,z-lz)<9) return; tk=.3; last=k; lx=x; lz=z; for(const o of nears) o.update(x,z,on); }
  // 차종 고르기: 우리나라 골목에서 흔한 비율로
  const kindOf=q=>q<.36?'sedan':q<.5?'hatch':q<.76?'suv':q<.86?'van':q<.95?'truck':'boxtruck';
  const COL=['#f4f5f4','#eceeef','#1d2023','#34393d','#8f979c','#b9bfc3','#565d63','#26405f','#8c2622','#d9dcdb','#4a5a50','#c8b79c'];
  const colOf=(k,q)=>/truck/.test(k)?(q<.72?'#f1f3f2':q<.9?'#27508f':'#b9bfc3'):k==='van'?(q<.5?'#f1f3f2':q<.8?'#24282b':'#9aa2a7'):COL[Math.floor(q*COL.length)];
  return {trees,season,parked,tick,solo,carModel,driveMat,kindOf,colOf,KINDS,near:RN,small,time,sway,maker,loft};
})();
