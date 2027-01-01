// Reparto de pantalla de 1 a 8, a 960x540 y 1920x1080: nada cortado ni encimado
const {monta,es,total,sleep}=require('./comun.js'),OUT=process.argv[2]||'/tmp';
(async()=>{const m=await monta(8340);await Promise.all([[960,540],[1920,1080]].map(async([w,h])=>{const tv=await m.tele({viewport:{width:w,height:h}});await sleep(700);
 for(const n of [1,2,3,4,5,6,7,8]){const r=await tv.evaluate(async n=>{const q=document.querySelector.bind(document);document.querySelector('[data-a="demo"]').click();while(!RITMO.J)await new Promise(r=>setTimeout(r,60));
   const J=RITMO.J,b=J.js[0];while(J.js.length>n){const x=J.js.pop();RITMO.P.js=RITMO.P.js.filter(p=>p.id!==x.id)}const N=['Maximiliano G.','Abuela Rosario','Ana','Bartolomé','Tío Paco','Mª Ángeles','Iker','Guadalupe W.'];
   while(J.js.length<n){const k=J.js.length,o=Object.assign({},b,{id:'z'+k,c:k,v:{},luz:[0,0,0],ab:[false,false,false],fx:[]});J.js.push(o);J.por[o.id]=o;RITMO.P.js.push({id:o.id,n:'',a:'e:🤖',nv:'m',bot:'m',c:k,eq:k%2})}J.js.forEach((p,i)=>{p.n=N[i];p.c=i;RITMO.P.js[i].n=N[i];RITMO.P.js[i].c=i});dispatchEvent(new Event('resize'));
   J.ini-=12;await new Promise(r=>setTimeout(r,1200));
   const V=[...document.querySelectorAll('.vj')],mal=[],R=e=>e.getBoundingClientRect(),cl=R(q('#cla'));V.forEach((v,i)=>{const a=R(v.querySelector('.n')),d=R(v.querySelector('.d'));if(a.right>d.left+1&&a.bottom>d.top+1)mal.push('nombre pisa % '+i);if(d.right>cl.left+1||a.left<0)mal.push('fuera '+i);const c=v.querySelector('.n b');if(c.scrollWidth>c.clientWidth+1)mal.push('cortado '+c.textContent)});
   const C=[...document.querySelectorAll('.cl')],u=R(C[C.length-1]),md=R(q('#med'));if([...document.querySelectorAll('.vj .d')].some(d=>!d.textContent))mal.push('falta un porcentaje');if(C.length!==n)mal.push('faltan en la lista');if(u.bottom>md.top+1)mal.push('lista llega abajo');C.forEach(c=>{const s=c.querySelector('small');if(s.scrollWidth>s.parentElement.clientWidth+1)mal.push('lista cortada: '+s.textContent)});
   const fs=parseFloat(getComputedStyle(q('.vj .n b')).fontSize)/innerHeight;return{mal,fs,fps:RITMO.fps,pz:RITMO.PI.piezas}},n);
  if([1,2,4,8].includes(n)&&(w===1920||n===8))await tv.screenshot({path:OUT+'/r'+n+'_'+w+'.png'});es(!r.mal.length,w+'×'+h+' con '+n,r.mal.join(', ')||r.pz+' piezas');
  await tv.evaluate("tvKey('ok')");await sleep(200);await tv.evaluate("document.querySelector('[data-a=dejar]').click()");await sleep(150)}}));
 es(!m.err.length,'sin errores',m.err.slice(0,3).join('|'));await m.fin();total();process.exit()})().catch(e=>{console.log(e);process.exit(1)});
