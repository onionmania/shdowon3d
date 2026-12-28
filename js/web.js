/* 정식 웹 주소에서 쓰는 연결: 방과 선생님 저장을 우리 서버(src/server.js)에 잇는다.
   클로드 안에서 열면 클로드의 기능을 그대로 쓰므로 아무 일도 하지 않는다. */
'use strict';
// GitHub Pages에는 서버가 없다. 함께하기와 선생님 도구를 빼고 둘러보기만 연다.
window.SOLO = location.hostname.endsWith('.github.io');
if (!window.SOLO && !window.claude?.use) window.WEB = (() => {
  const W={key:'', login}; try { W.key=sessionStorage.getItem('dowon3d-t')||''; } catch {}
  const api=async(path,opt={})=>{ const r=await fetch(path,{...opt,headers:{'x-teacher':encodeURIComponent(W.key),...opt.headers}}); const o=await r.json().catch(()=>({})); if(!r.ok) throw Object.assign(new Error(o.error||'x'),{code:o.error||'x'}); return o; };
  async function login(k) { W.key=k; try { await api('/api/login',{method:'POST'}); try{sessionStorage.setItem('dowon3d-t',k);}catch{} return 'ok'; } catch(e) { W.key=''; return e.code||'x'; } }
  const freeze=o=>{ if(o&&typeof o==='object'&&!Object.isFrozen(o)) { Object.freeze(o); Object.values(o).forEach(freeze); } return o; };
  function join(name) { return new Promise((ok,no)=>{
    const token=[...crypto.getRandomValues(new Uint8Array(16))].map(v=>v.toString(16).padStart(2,'0')).join(''), P=new Map(), subs=new Set(); let ws, me='', mine={}, wait=null, tm=0, last=0, up=false, bye=false, tries=0, beat=0;
    const put=(id,s,all)=>{ const o={...(all?{}:P.get(id)?.presence),...s}; for(const k in o) if(o[k]===null) delete o[k]; P.set(id,{peer:id,kind:'viewer',sameTab:id===me,isMe:id===me,presence:freeze(o)}); };
    const flush=()=>{ tm=0; if(!wait||!up) return; last=performance.now(); ws.send(JSON.stringify(wait)); wait=null; };
    const state=v=>{ if(up===v) return; up=v; subs.forEach(f=>f(v)); };
    function open() { const s=ws=new WebSocket(`${location.protocol==='https:'?'wss':'ws'}://${location.host}/room/${name}?t=${token}`), late=setTimeout(()=>s.close(),9000);
      s.onmessage=e=>{ if(e.data==='pong') return; const d=JSON.parse(e.data); if(d.full) { bye=true; clearTimeout(late); no({code:'full'}); return; }
        if(d.me) { clearTimeout(late); const first=!me; me=d.me; P.clear(); for(const id in d.all) put(id,d.all[id],true); put(me,mine,true); tries=0; state(true); if(Object.keys(mine).length) { wait={...mine}; flush(); } clearInterval(beat); beat=setInterval(()=>{ if(s.readyState===1) s.send('ping'); },25000); if(first) ok(ch); return; }
        for(const id in d.u||{}) if(id!==me) put(id,d.u[id]); for(const id of d.x||[]) if(id!==me) P.delete(id); };
      s.onclose=()=>{ clearTimeout(late); clearInterval(beat); if(bye||s!==ws) return; state(false); if(!me&&tries>=2) { bye=true; no({code:'offline'}); return; } setTimeout(()=>{ if(!bye) open(); },Math.min(5000,600*2**tries++)); }; }
    const ch={ name, peers:()=>[...P.values()], connected:()=>up, onConnection:f=>{subs.add(f);return()=>subs.delete(f);}, leave:async()=>{ bye=true; clearInterval(beat); ws.close(); },
      presence:async p=>{ const p2=JSON.parse(JSON.stringify(p)); mine={...mine,...p2}; for(const k in mine) if(mine[k]===null) delete mine[k]; put(me,mine,true); wait={...wait,...p2}; if(!tm) tm=setTimeout(flush,Math.max(0,200-(performance.now()-last))); } };   // 1초에 다섯 번까지만 보낸다
    open(); }); }
  const db={ doc:()=>({ onSnapshot(f) { let stop=false, n=0; const go=()=>fetch('/api/config').then(r=>{ if(!r.ok) throw 0; return r.json(); }).then(o=>{ if(!stop) f({exists:!!o.config,data:()=>freeze(o.config),metadata:{fromCache:false}}); }).catch(()=>{ if(!stop&&n++<5) setTimeout(go,3000*n); }); go(); return ()=>{stop=true;}; }, set:v=>api('/api/config',{method:'PUT',body:JSON.stringify(v)}) }) };
  const assets={ upload:b=>api('/api/art',{method:'POST',body:b}), delete:async()=>{} };
  window.claude={ use:async n=>({room:{join},db,assets,user:{canEdit:async()=>true}})[n]??null };
  return W;
})();
