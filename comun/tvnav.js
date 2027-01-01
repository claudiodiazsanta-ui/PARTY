/* ===== Mando de la tele: navegación con flechas, OK y Atrás (vale para cualquier juego) ===== */
(function(){
 if(window.TVNAV)return;
 const q=new URLSearchParams(location.search),UA=navigator.userAgent;
 let saved=null;try{saved=localStorage.getItem('fam_tv')}catch(e){}
 if(q.has('tv')){saved=q.get('tv')==='0'?'0':'1';try{localStorage.setItem('fam_tv',saved)}catch(e){}}
 const uaTV=/FamiliaTV|Android ?TV|Google ?TV|GoogleTV|SMART-TV|SmartTV|MiTV|MiBOX|BRAVIA|AFT[A-Z]|Web0S|Tizen|TV Bro|CrKey/i.test(UA);
 const N=window.TVNAV={tv:saved?saved==='1':uaTV,on:false,scope:null,prefer:null,back:null,lock:0};
 const SEL='button,a[href],input:not([type=hidden]):not([type=file]),select,textarea,[role=button],[onclick],[tabindex]:not([tabindex="-1"]),[data-hn],summary';
 let cur=null,sig='',rect=null,root0=null,lastP='',manual=false;
 const st=document.createElement('style');
 st.textContent='.tvf{outline:4px solid #00f0ff!important;outline-offset:3px;box-shadow:0 0 0 3px #0b0620,0 0 18px 6px rgba(0,240,255,.75)!important}'+
 '#tvkb{position:fixed;left:0;top:0;right:0;bottom:0;z-index:99999;background:rgba(8,4,24,.96);color:#fff;display:flex;flex-direction:column;align-items:center;justify-content:center;font-family:system-ui,Roboto,sans-serif}'+
 '#tvkb .v{min-width:50vw;min-height:1.5em;background:#fff;color:#222;border-radius:12px;padding:6px 16px;font-size:5.5vh;font-weight:800;text-align:center;margin-bottom:2vh;white-space:pre}'+
 '#tvkb .r{display:flex;justify-content:center}#tvkb button{min-width:7vw;margin:.7vh .4vw;padding:1.4vh 1vw;border:0;border-radius:10px;background:#3a2c75;color:#fff;font:800 4.2vh system-ui,Roboto,sans-serif}#tvkb button.g{background:#22c55e;color:#04210d}#tvkb button.b{background:#ef4444}';
 (document.head||document.documentElement).appendChild(st);
 const sigOf=e=>e.id?'#'+e.id:e.tagName+JSON.stringify(Object.assign({},e.dataset))+(Object.keys(e.dataset||{}).length?'':(e.textContent||'').trim().slice(0,30));
 function fixedRoot(e){while(e&&e!==document.body&&e.nodeType===1){if(getComputedStyle(e).position==='fixed')return e;e=e.parentElement}return document.body}
 function scope(){
  const kb=document.getElementById('tvkb');if(kb)return kb;
  if(N.scope)return N.scope();
  return null;
 }
 function list(){
  const sc=scope(),W=innerWidth,Hh=innerHeight;
  let els=[...(sc||document).querySelectorAll(N.sel&&sc&&sc.id!=='tvkb'?N.sel:SEL)];
  if(!sc)document.querySelectorAll('div,span,li,img,label,g,td').forEach(e=>{if(getComputedStyle(e).cursor==='pointer'&&!e.closest(SEL)&&(!e.parentElement||getComputedStyle(e.parentElement).cursor!=='pointer'))els.push(e)});
  let top=null;if(!sc){const m=document.elementFromPoint(W/2,Hh/2);top=m?fixedRoot(m):document.body}
  return els.filter(e=>{
   if(e.disabled)return false;const r=e.getBoundingClientRect();if(r.width<4||r.height<4)return false;
   const cs=getComputedStyle(e);if(cs.visibility==='hidden'||cs.display==='none')return false;
   if(sc)return true;
   const x=r.left+r.width/2,y=r.top+r.height/2;
   if(x>=0&&y>=0&&x<W&&y<Hh){const h=document.elementFromPoint(x,y);return !!h&&(e===h||e.contains(h)||h.contains(e)&&fixedRoot(h)===fixedRoot(e)&&h!==document.body&&h.tagName!=='HTML')}
   return fixedRoot(e)===top;
  });
 }
 function paint(e){document.querySelectorAll('.tvf').forEach(x=>{if(x!==e)x.classList.remove('tvf')});if(e)e.classList.add('tvf')}
 function set(e,scroll){
  cur=e;if(!e){paint(null);return}
  sig=sigOf(e);paint(e);root0=scope();
  if(scroll!==false&&e.scrollIntoView&&!(e instanceof SVGElement)){try{e.scrollIntoView({block:'center',inline:'nearest'})}catch(_){}}
  rect=e.getBoundingClientRect();if(N.onset)N.onset(e);
 }
 function ensure(){
  /* si aparece una acción principal nueva (tirar, elegir casilla…), el foco salta a ella */
  if(N.prefer&&!document.getElementById('tvkb')){const pl=list(),pf=pl.length?N.prefer(pl):null,ps=pf?sigOf(pf):'';if(ps!==lastP){lastP=ps;if(pf&&pf!==cur){N.lock=Date.now()+300;set(pf);return pf}}}
  /* nada que hacer ahora mismo: sin foco, para que un OK perdido no abra nada */
  if(N.idle&&N.idle()){if(!manual){cur=null;paint(null);return null}}else manual=false;
  if(cur&&cur.isConnected&&(!scope()||scope().contains(cur))&&!cur.disabled&&(cur.getClientRects().length||cur instanceof SVGElement)&&(scope()||list().includes(cur))){if(!cur.classList.contains('tvf'))paint(cur);return cur}
  const l=list();if(!l.length){cur=null;paint(null);return null}
  const sameLayer=root0===scope();
  let e=null;
  const pf=N.prefer&&!document.getElementById('tvkb')?N.prefer(l):null;
  if(sameLayer)e=l.find(x=>sigOf(x)===sig)||null;
  if(!e)e=pf;
  if(!e)e=l.find(x=>x.matches('.on')&&x.closest('#tvkb'))||l[0];
  if(!sameLayer||sigOf(e)!==sig)N.lock=Date.now()+300;   /* evita un doble OK sin querer al cambiar de pantalla */
  set(e);return e;
 }
 function move(d){
  if(N.idle&&N.idle()&&!manual){manual=true;ensure();return true}
  const was=cur;const c=ensure();if(!c)return scrollBy(d);
  if(was!==c)return true;
  if(N.pick&&!document.getElementById('tvkb')){const e=N.pick(d,c);if(e){set(e);return true}}
  const a=c.getBoundingClientRect(),v=d==='up'||d==='down',s=d==='down'||d==='right'?1:-1;let best=null,bs=1e9;
  for(const e of list()){
   if(e===c)continue;const b=e.getBoundingClientRect();
   const ac=v?a.top+a.height/2:a.left+a.width/2,bc=v?b.top+b.height/2:b.left+b.width/2;
   if((bc-ac)*s<=3)continue;
   const gap=Math.max(0,v?(s>0?b.top-a.bottom:a.top-b.bottom):(s>0?b.left-a.right:a.left-b.right));
   const ov=v?Math.max(0,Math.max(a.left,b.left)-Math.min(a.right,b.right)):Math.max(0,Math.max(a.top,b.top)-Math.min(a.bottom,b.bottom));
   const off=v?Math.abs(a.left+a.width/2-b.left-b.width/2):Math.abs(a.top+a.height/2-b.top-b.height/2);
   if(!v&&ov>a.height&&!c.dataset.hn)continue;
   const sc=gap+ov*2.5+off*.15+(bc-ac)*s*.3+(!v&&ov>0&&!c.dataset.hn?2000:0);if(sc<bs){bs=sc;best=e}
  }
  if(best){set(best);return true}
  return scrollBy(d);
 }
 function scrollBy(d){
  if(d!=='up'&&d!=='down')return true;
  let e=scope()||document.scrollingElement;while(e&&e!==document.body&&e.scrollHeight<=e.clientHeight+2)e=e.parentElement;
  (e||document.scrollingElement).scrollTop+=(d==='down'?1:-1)*innerHeight*.45;return true;
 }
 function fire(e){
  const r=e.getBoundingClientRect(),o={bubbles:true,cancelable:true,view:window,clientX:r.left+r.width/2,clientY:r.top+r.height/2};
  try{e.dispatchEvent(new PointerEvent('pointerdown',o));e.dispatchEvent(new MouseEvent('mousedown',o));e.dispatchEvent(new PointerEvent('pointerup',o));e.dispatchEvent(new MouseEvent('mouseup',o))}catch(_){}
  e.dispatchEvent(new MouseEvent('click',o));
 }
 function ok(){
  if(Date.now()<N.lock)return true;
  const was=cur,c=ensure();if(!c)return true;if(was!==c)return true;
  if(Date.now()<N.lock)return true;
  if((c.tagName==='INPUT'&&!/^(checkbox|radio|button|submit|range|color)$/.test(c.type))||c.tagName==='TEXTAREA'){
   if(N.tv&&!c.readOnly)kbd(c);else c.focus();return true}
  if(c.tagName==='SELECT'){c.selectedIndex=(c.selectedIndex+1)%c.options.length;c.dispatchEvent(new Event('input',{bubbles:true}));c.dispatchEvent(new Event('change',{bubbles:true}));return true}
  fire(c);setTimeout(ensure,30);return true;
 }
 function kbd(inp){
  const caps=/characters/.test(inp.getAttribute('autocapitalize')||''),max=inp.maxLength>0?inp.maxLength:200;let v=inp.value,fresh=true;
  const k=document.createElement('div');k.id='tvkb';
  const rows=['1234567890','QWERTYUIOP','ASDFGHJKLÑ','ZXCVBNMÇ-','ÁÉÍÓÚÜÀÈÒ'];if(caps)rows.length=4;
  k.innerHTML='<div class="v"></div>'+rows.map(r=>'<div class="r">'+[...r].map(c=>`<button data-k="${c}">${c}</button>`).join('')+'</div>').join('')+
   '<div class="r"><button data-k="sp">Espacio</button><button data-k="del">⌫ Borrar</button><button class="b" data-k="clr">Vaciar</button><button class="g" data-k="done">✔ Listo</button></div>';
  document.body.appendChild(k);
  const show=()=>{k.querySelector('.v').textContent=v||' '};show();
  const done=()=>{k.remove();inp.value=v;inp.dispatchEvent(new Event('input',{bubbles:true}));inp.dispatchEvent(new Event('change',{bubbles:true}));cur=null;setTimeout(()=>{const l=list();const e=l.find(x=>x===inp);if(e)set(e);else ensure()},0)};
  N._kbBack=done;
  k.addEventListener('click',e=>{const b=e.target.closest('[data-k]');if(!b)return;e.stopPropagation();const c=b.dataset.k;
   if(c==='done')return done();
   if(c==='del')v=[...v].slice(0,-1).join('');else if(c==='clr')v='';
   else{if(fresh&&/^(Equipo|Jugador)( |$)/.test(v))v='';const ch=c==='sp'?' ':c;if(v.length<max)v+=caps||!v||/ $/.test(v)?ch:ch.toLowerCase()}
   fresh=false;show()});
  cur=null;set(k.querySelector('[data-k="Q"]'));
 }
 function back(){
  if(document.getElementById('tvkb')){N._kbBack();return true}
  const r=N.back?N.back():false;setTimeout(ensure,30);return !!r;
 }
 /* la app de la tele llama a esto directamente */
 window.tvKey=function(k){if(N.tv||k!=='back')N.on=true;if(N.tap&&N.tap(k))return true;return k==='ok'?ok():k==='back'?back():move(k)};
 const MAP={ArrowUp:'up',ArrowDown:'down',ArrowLeft:'left',ArrowRight:'right',Up:'up',Down:'down',Left:'left',Right:'right',Enter:'ok',Select:'ok',Accept:'ok',NumpadEnter:'ok',' ':'ok',Escape:'back',GoBack:'back',BrowserBack:'back'};
 const KC={37:'left',38:'up',39:'right',40:'down',13:'ok',23:'ok',19:'up',20:'down',21:'left',22:'right',461:'back',10009:'back'};
 document.addEventListener('keydown',e=>{
  let k=MAP[e.key];if(!k&&(!e.key||e.key==='Unidentified'))k=KC[e.keyCode];if(!k||e.ctrlKey||e.altKey||e.metaKey)return;
  const a=document.activeElement,typing=a&&(a.tagName==='TEXTAREA'||a.tagName==='INPUT'&&!/^(checkbox|radio|button|submit)$/.test(a.type));
  if(typing){if(k==='up'||k==='down'||k==='back')a.blur();else return}
  if(!N.on&&!N.tv&&k==='ok')return;            /* teclado normal: Intro hace lo suyo hasta usar flechas */
  if(k==='back'&&!N.on&&!N.tv)return;
  if(e.repeat&&(k==='ok'||k==='back')){e.preventDefault();return}
  N.on=true;if(N.tap&&N.tap(k)){e.preventDefault();e.stopPropagation();return}const r=k==='ok'?ok():k==='back'?back():move(k);
  if(r!==false){e.preventDefault();e.stopPropagation()}
 },true);
 setInterval(()=>{if(N.on)ensure()},200);
 if(N.tv){N.on=true;
  const go=()=>{setTimeout(ensure,100);if(!/FamiliaTV/.test(UA)){try{history.pushState({tv:1},'');addEventListener('popstate',()=>{if(back())history.pushState({tv:1},'');else history.back()})}catch(e){}}};
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',go);else go()}
})();
