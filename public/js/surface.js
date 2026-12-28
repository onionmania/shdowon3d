/* ── 겉면 질감: 벽·지붕·길에 알갱이와 요철, 얼룩을 입힌다 ──
   그림 한 장(네 가지 무늬를 색 칸마다 나눠 담음)을 실제 길이(m)에 맞춰 여러 크기로 겹쳐 쓴다.
   R 고운 알갱이, G 갈라진 금, B 큰 얼룩, A 세로로 흘러내린 때 */
const SURF = (() => {
  const N=512; let s=20261228; const r=()=>(s=(s*48271)%2147483647)/2147483647;
  // 이어 붙여도 티가 안 나는 잡음
  const vnoise=(px,py)=>{ const g=new Float32Array(px*py).map(r), f=t=>t*t*(3-2*t); return (x,y)=>{ const u=x/N*px,v=y/N*py,i=Math.floor(u),j=Math.floor(v),a=f(u-i),b=f(v-j),I=(i+1)%px,J=(j+1)%py; return (g[j*px+i]*(1-a)+g[j*px+I]*a)*(1-b)+(g[J*px+i]*(1-a)+g[J*px+I]*a)*b; }; };
  let T; function detail() { if(T) return T;
    const cv=document.createElement('canvas'); cv.width=cv.height=N; const g=cv.getContext('2d',{willReadFrequently:true}); g.fillStyle='#000'; g.fillRect(0,0,N,N); g.lineCap='round';
    const crack=(x,y,a,n,w)=>{ const p=[[x,y]]; for(let i=0;i<n;i++){a+=(r()-.5)*1.1;x+=Math.cos(a)*13;y+=Math.sin(a)*13;p.push([x,y]); if(w>1&&r()<.16) crack(x,y,a+(r()>.5?1:-1)*(.7+r()*.6),4+Math.floor(r()*7),w*.6);} g.lineWidth=w; g.strokeStyle=`rgba(255,255,255,${.5+w*.2})`; for(const ox of[-N,0,N])for(const oy of[-N,0,N]){g.beginPath();p.forEach(([u,v],i)=>i?g.lineTo(u+ox,v+oy):g.moveTo(u+ox,v+oy));g.stroke();} };
    for(let i=0;i<7;i++) crack(r()*N,r()*N,r()*6.28,16+Math.floor(r()*16),1.9);
    const C=g.getImageData(0,0,N,N).data, d=new Uint8Array(N*N*4), f1=vnoise(256,256),f2=vnoise(96,96), b1=vnoise(5,5),b2=vnoise(11,11),b3=vnoise(27,27),b4=vnoise(70,70), a1=vnoise(80,3),a2=vnoise(33,2),a3=vnoise(170,6);
    for(let y=0,i=0;y<N;y++) for(let x=0;x<N;x++,i+=4) { const k=r(); d[i]=255*Math.min(1,Math.max(0,.5+(f1(x,y)-.5)*.75+(f2(x,y)-.5)*.35+(k>.93?.3:k<.08?-.3:(k-.5)*.3))); d[i+1]=C[i]; d[i+2]=255*Math.min(1,Math.max(0,.5+((b1(x,y)-.5)*.5+(b2(x,y)-.5)*.3+(b3(x,y)-.5)*.2+(b4(x,y)-.5)*.12)*1.35)); d[i+3]=255*Math.min(1,Math.max(0,(a1(x,y)*.45+a2(x,y)*.35+a3(x,y)*.2)*1.9-.55)); }
    T=new THREE.DataTexture(d,N,N,THREE.RGBAFormat); T.wrapS=T.wrapT=THREE.RepeatWrapping; T.minFilter=THREE.LinearMipmapLinearFilter; T.magFilter=THREE.LinearFilter; T.generateMipmaps=true; T.anisotropy=8; T.needsUpdate=true; return T; }

  const HEAD=`uniform sampler2D uDet; varying vec3 vW;
vec3 bumpN(vec3 N,float h){ vec3 p=-vViewPosition,sx=dFdx(p),sy=dFdy(p),a=cross(sy,N),b=cross(N,sx); float dt=dot(sx,a); vec3 g=sign(dt)*(dFdx(h)*a+dFdy(h)*b); return normalize(abs(dt)*N-g); }
// 동네 골목 방향에 맞춘 바닥 좌표
vec2 lane(vec3 w){ return vec2(w.x*.6147-w.z*.7888,-w.x*.7888-w.z*.6147); }
`;
  const V='float vd=length(vViewPosition), near=1.-smoothstep(25.,95.,vd), mid_=1.-smoothstep(120.,420.,vd);\n';
  const BODY={
    // 벽: 그림의 밝기로 줄눈·창틀 요철, 회벽 알갱이, 세로 때, 땅 가까이 묵은 때, 유리 반사
    wall:V+`if(vUp<.3){ vec2 q=vec2(vT.x*6.4,vW.y); vec4 d1=texture2D(uDet,q/2.3), d2=texture2D(uDet,q/vec2(17.,13.)+vT.z*.13); float gl=smoothstep(.72,.88,1.-fc.a), wl=1.-gl;
 float lum=dot(fc.rgb,vec3(.3,.59,.11)); diffuseColor.rgb*=1.+(d1.r-.5)*.34*near*wl; diffuseColor.rgb*=mix(1.,.80+.36*d2.b,wl); diffuseColor.rgb*=1.-d2.a*.26*wl*smoothstep(.35,.6,d2.b+.1);
 diffuseColor.rgb*=mix(vec3(1.),vec3(.70,.67,.62),wl*(1.-smoothstep(.1,2.3+d2.b*1.6,vW.y+1.))*.7); normal=bumpN(normal,(lum*.05+d1.r*.007*wl)*near);
 vec3 Nw=inverseTransformDirection(normalize(vNormal),viewMatrix), E=normalize(cameraPosition-vW), Rf=reflect(-E,Nw); float fr=.16+.84*pow(1.-max(dot(E,Nw),0.),3.); sheen=gl*fr*(1.-uGlow)*mix(vec3(.30,.34,.36),vec3(.62,.78,.93),smoothstep(-.12,.45,Rf.y+(d2.b-.5)*.25))*.62; }
else { vec4 d1=texture2D(uDet,vW.xz/2.9), d2=texture2D(uDet,vW.xz/31.), d3=texture2D(uDet,vW.zx/11.+.37); diffuseColor.rgb*=1.+(d1.r-.5)*.4*near; diffuseColor.rgb*=mix(1.,.62+.76*d2.b,.8); diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.66,.62,.55),smoothstep(.52,.78,d3.b)*.55*mid_+d3.g*.35*mid_);
 diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.86,.89,.93),uSnow*smoothstep(.4,.8,vUp)*(.62+.38*smoothstep(.35,.55,d2.b)));
 normal=bumpN(normal,(dot(fc.rgb,vec3(.3,.59,.11))*.09+d1.r*.012)*(1.-smoothstep(50.,170.,vd))); }
`,
    // 아스팔트: 자갈 알갱이, 금, 닳아서 밝아진 자리
    road:V+`{ vec2 q=lane(vW); vec4 d1=texture2D(uDet,q/1.7), d2=texture2D(uDet,q/19.), d3=texture2D(uDet,q.yx/47.+.21), d4=texture2D(uDet,q/5.3+.4); float cr=d2.g*smoothstep(.42,.6,d3.b); diffuseColor.rgb*=1.+(d1.r-.5)*.85*near+(d4.r-.5)*.3*mid_; diffuseColor.rgb*=.66+.42*d2.b+.26*d3.b; diffuseColor.rgb*=1.-cr*.55*mid_; normal=bumpN(normal,(d1.r*.02+d4.r*.012-cr*.03)*near); }
`,
    // 보도블록(가운데 띠의 풀은 풀대로)
    pave:V+`{ vec2 q=lane(vW); vec4 d1=texture2D(uDet,q/1.9), d2=texture2D(uDet,q/23.); float gs=step(vColor.r,vColor.g); vec3 pv=texture2D(uPave,q/2.4).rgb; float pl=dot(pv,vec3(.33)); diffuseColor.rgb*=mix(mix(vec3(.9),pv,1.-smoothstep(45.,150.,vd)),vec3(.6+.8*d1.r),gs); diffuseColor.rgb*=(1.+(d1.r-.5)*.4*near)*(.74+.5*d2.b); normal=bumpN(normal,(mix(pl*.03,d1.r*.05,gs)+d1.r*.006)*near); }
`,
    // 땅: 풀은 결이 보이게, 맨땅·시멘트는 알갱이와 얼룩
    ground:V+`{ vec2 q=lane(vW); vec4 d1=texture2D(uDet,q/2.1), d2=texture2D(uDet,q/29.), d3=texture2D(uDet,q.yx/8.3+.3); float gs=smoothstep(.02,.09,diffuseColor.g-diffuseColor.r); diffuseColor.rgb*=1.+(d1.r-.5)*mix(.42,.95,gs)*near; diffuseColor.rgb*=mix(.87+.26*d2.b,.82+.36*d2.b,gs); diffuseColor.rgb*=1.+(d3.b-.5)*mix(.16,.34,gs)*mid_; YARD float cr=d3.g*(1.-gs)*smoothstep(.45,.62,d2.b)*CRK; diffuseColor.rgb*=1.-cr*.4*mid_; normal=bumpN(normal,(d1.r*mix(.012,.05,gs)-cr*.012+yh)*near); }
`,
    // 회벽
    plast:V+`{ vec2 q=vec2(vW.x+vW.z,vW.y); vec4 d1=texture2D(uDet,q/2.1), d2=texture2D(uDet,q/vec2(15.,12.)); diffuseColor.rgb*=1.+(d1.r-.5)*.36*near; diffuseColor.rgb*=.84+.32*d2.b; diffuseColor.rgb*=1.-d2.a*.24*smoothstep(.4,.6,d2.b); diffuseColor.rgb*=1.-d2.g*.3*mid_; normal=bumpN(normal,d1.r*.012*near); }
`,
    // 학교 벽돌
    brick:V+`{ vec2 q=vec2(abs(normal.x)+1.,1.)*0.+vec2(vW.x+vW.z,vW.y); vec4 d1=texture2D(uDet,q/1.9), d2=texture2D(uDet,q/vec2(15.,12.)); float lum=dot(sampledDiffuseColor.rgb,vec3(.33)); diffuseColor.rgb*=1.+(d1.r-.5)*.42*near; diffuseColor.rgb*=.8+.4*d2.b; diffuseColor.rgb*=1.-d2.a*.2*smoothstep(.4,.6,d2.b); normal=bumpN(normal,(lum*.05+d1.r*.01)*near); }
`,
    // 평지붕 방수칠
    roof:V+`{ vec4 d1=texture2D(uDet,vW.xz/2.3), d2=texture2D(uDet,vW.xz/21.), d3=texture2D(uDet,vW.zx/8.+.37); diffuseColor.rgb*=1.+(d1.r-.5)*.45*near; diffuseColor.rgb*=.66+.68*d2.b; diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.68,.64,.57),smoothstep(.52,.76,d3.b)*.6+d3.g*.4*mid_); normal=bumpN(normal,(d1.r*.016-d3.g*.02)*near); }
`};
  // 학교 마당: 본관 앞은 보도블록을 깐다
  const YARD=`float yp=(1.-gs)*max(step(-30.,vW.x)*step(vW.x,56.)*step(-24.,vW.z)*step(vW.z,-11.),step(4.8,vW.x)*step(vW.x,33.)*step(-30.,vW.z)*step(vW.z,-24.)); vec3 pv=texture2D(uPave,vW.xz/2.4).rgb; diffuseColor.rgb*=mix(vec3(1.),mix(vec3(.96),pv*1.08,1.-smoothstep(40.,130.,vd)),yp); yh=dot(pv,vec3(.33))*.03*yp;`;
  BODY.yard=BODY.ground.replace('float gs=','float yh=0.; float gs=').replace('YARD',YARD); BODY.ground=BODY.ground.replace('float gs=','float yh=0.; float gs=').replace('YARD','');
  let pave; function paveTex() { return pave??=tex(canvas(512,512,(g,w)=>{ g.fillStyle='#8a837a'; g.fillRect(0,0,w,w); const bw=w/12,bh=w/24,c=['#f0ebe2','#e2dbd0','#f7f2ea','#d6cbbd','#e9d5c6','#dcd9d2']; for(let y=0;y<24;y++)for(let x=-1;x<12;x++){ const X=x*bw+(y%2)*bw/2, k=((x+12)%12*7+y*13+((x+12)%12)*y)%c.length; g.fillStyle=c[k]; for(const o of[0,w]){ g.fillRect(X+o+1.6,y*bh+1.6,bw-3.2,bh-3.2); } g.fillStyle='rgba(255,255,255,.3)'; for(const o of[0,w]) g.fillRect(X+o+1.6,y*bh+1.6,bw-3.2,1.6); } }),1); }
  // 재료에 질감을 덧씌운다. 이미 고친 셰이더(눈·계절)가 있으면 그 앞에 끼운다
  let lite=false; const ALL=[];
  // 느린 기기: 질감 계산을 빼고 그림만 남긴다(지붕의 눈은 남긴다)
  const LITE={wall:'if(vUp>.3) diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.86,.89,.93),uSnow);\n'};
  function simple() { if(lite) return false; lite=true; for(const m of ALL) m.needsUpdate=true; return true; }
  function on(m,kind,crk=0) { ALL.push(m); const f=m.onBeforeCompile, key=m.customProgramCacheKey?.()??''; m.onBeforeCompile=q=>{ f?.call(m,q); q.uniforms.uDet={value:detail()}; if(kind==='pave'||kind==='yard') q.uniforms.uPave={value:paveTex()};
      q.vertexShader='varying vec3 vW;\n'+q.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n vW=(modelMatrix*vec4(transformed,1.)).xyz;');
      let F=q.fragmentShader.replace('void main() {',HEAD+(kind==='pave'||kind==='yard'?'uniform sampler2D uPave;\n':'')+'void main() {\n'+(kind==='wall'?'vec3 sheen=vec3(0.);\n':'')).replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\n'+(lite?LITE[kind]??'':BODY[kind].replace('CRK',crk.toFixed(1))));
      if(kind==='wall') F=F.replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\n totalEmissiveRadiance+=sheen;'); q.fragmentShader=F; }; m.customProgramCacheKey=()=>key+'surf'+kind+crk+lite; return m; }
  return {on,detail,simple};
})();
