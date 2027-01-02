/* Minijuegos de Ritmo: textos, reparto de turnos, ataques del jefe y niebla. Lo usan la tele y los móviles, y con los mismos datos les sale lo mismo */
(function(g){
/* t: formas de jugar · r: reglas que se pueden elegir · f: lo que hay que saber, en una frase */
const MINI={
 bomba:{n:'Crazy Bomb',i:'💣',f:'Si ves una calavera, ¡no la toques!'},
 patata:{n:'Patata caliente',i:'🥔',d:'Una bomba va de mano en mano. Acierta para pasarla antes de que explote',f:'Encadena aciertos para pasar la patata antes de que explote.',t:{versus:'Una sola pista para todos, por turnos. Con los aciertos que toquen se la pasas al siguiente. Si explota en tus manos, pierdes.'},r:['pas','vid','nvc','exp']},
 jefe:{n:'Jefe final',i:'👾',d:'Un robot gigante con barra de vida. Tus aciertos le hacen daño',f:'Acierta para quitarle vida al jefe. Cuando ataque, ¡no toques las calaveras!',t:{solo:'Tú contra el jefe. Hay que vencerlo antes de que acabe la canción.',versus:'Todos contra el jefe, pero gana quien más daño le haga.',coop:'Todos contra el jefe. Esquivar cura a los compañeros y rescata a quien cae.'},r:['dur','vidas','bom','nc']},
 relevos:{n:'Relevos',i:'🏃',d:'Cada frase de la canción la toca una persona. ¡Atentos al cambio!',f:'Una sola pista para todos. Espera tu turno, ¡y a por tu frase!',t:{versus:'Una sola pista, por turnos. Gana quien mejor toque sus frases.',coop:'Una sola pista, por turnos, y los fallos son de todo el equipo. 10 aciertos seguidos quitan uno.'},r:['tur','nc','vidas']},
 ciegas:{n:'Blind Memory',i:'🧠',d:'Las notas se esconden antes de llegar. ¿Te acuerdas de dónde iban?',f:'Memoriza la columna: al entrar en la niebla solo verás CUÁNDO tocar, no DÓNDE.',t:{solo:'Tú contra tu memoria. La niebla crece poco a poco.',versus:'El último en pie gana. Con 10 seguidas y sin fallos, le mandas más niebla a un rival.',coop:'Hay que llegar juntos. Con 10 seguidas le quitas un fallo a un compañero o rescatas a quien cae.'},r:['nie','vidas','nc']}};
const JEFES=[['Chatarrón','#8fa3c7'],['Bombo Loco','#ff7a3c'],['Doña Voltio','#ffd02e'],['Doctor Ruido','#b06bff'],['El Gran Metrónomo','#ff3d5e']],AH={f:2.3,m:2,d:1.7,x:1.4};
/* relevos: dónde cambia el turno. Se busca el final de una frase y, si no hay, el «1» de un compás */
function Turnos(m,ids,largo,t0,fin){
 const L={c:5.5,n:9,l:15}[largo]||9,pa=(m.pa||[]).map(t=>t+.06),un=(m.unos||[]).map(t=>t-.09),S=[[0,ids[0]]];let u=Math.max(0,t0),k=0;
 const cerca=(C,a,b,q)=>{let x=null;C.forEach(t=>{if(t>a&&t<b&&(x===null||Math.abs(t-q)<Math.abs(x-q)))x=t});return x};
 for(;;){const q=u+L;if(q>fin-L*.55)break;let t=cerca(pa,u+L*.6,u+L*1.45,q);if(t===null)t=cerca(un,u+L*.6,u+L*1.45,q);if(t===null)t=q;k++;S.push([+t.toFixed(3),ids[k%ids.length]]);u=t}
 return S}
const turnoDe=(S,t)=>{let i=0;while(i+1<S.length&&S[i+1][0]<=t)i++;return i};
/* jefe: tandas de calaveras. En los momentos en que la canción se viene arriba y, si hay pocos, repartidas */
function Ataques(av,fin){const A=[],mete=t=>{if(t>9&&t<fin-14&&!A.some(a=>Math.abs(a[0]-t)<17))A.push([t,t+9])};(av||[]).forEach(mete);for(let t=16;t<fin-14;t+=6)if(!A.some(a=>Math.abs(a[0]-t)<26))mete(t);return A.sort((a,b)=>a[0]-b[0])}
/* las notas de cada jugador en cada minijuego. o:{m,tr,sd,tu,id} co: canción ya recortada */
function NotasMini(L,beats,nv,o,co){
 if(o.m==='relevos'){const S=o.tu,R=[];L.forEach(n=>{const i=turnoDe(S,n[0]);if(S[i][1]!==o.id)return;const f=i+1<S.length?S[i+1][0]:1e9;if(n[1]===2&&n[0]+n[3]>f-.15){const d=f-.15-n[0];R.push(d<.45?[n[0],0,n[2]]:[n[0],2,n[2],+d.toFixed(3)])}else R.push(n)});return R}
 if(o.m==='patata'||o.m==='ciegas'||!o.tr)return L;const T=g.Trampas(L,beats,nv,o.tr,o.sd,co.corte,o.m==='bomba'&&o.v>=2?o.v:0);if(o.m!=='jefe')return T;const A=Ataques(co.av,co.fin);return T.filter(n=>n[1]!==4||A.some(a=>n[0]>=a[0]&&n[0]<=a[1]))}
/* a ciegas: a cuántos segundos de la línea se tapa la columna. Crece en cinco pasos a lo largo de la canción */
const AHK=1.25,paso=(s,dur)=>Math.max(0,Math.min(4,Math.floor(5*s/Math.max(1,dur))));
const Niebla=(s,dur,g0,nv,ex)=>{const r=[0,[.15,.36],[.2,.5],[.3,.66]][g0]||[.2,.5];return Math.min(.8,r[0]+(r[1]-r[0])*paso(s,dur)/4+(ex?.16:0))*AH[nv]*AHK};
const O={MINI,JEFES,Turnos,turnoDe,Ataques,NotasMini,Niebla,AHK,paso};Object.assign(g,O);if(typeof module!=='undefined'){g.Trampas=require('./juez.js').Trampas;module.exports=O}
})(typeof window!=='undefined'?window:globalThis);
