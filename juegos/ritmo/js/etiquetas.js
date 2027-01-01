/* Título, cantante y género de un archivo de música: primero sus etiquetas (mp3, m4a, flac, ogg) y, si no las tiene, el nombre «Cantante - Título» */
(function(g){
const GEN='Blues|Rock clásico|Country|Dance|Disco|Funk|Grunge|Hip-Hop|Jazz|Metal|New Age|Clásicos|Otros|Pop|R&B|Rap|Reggae|Rock|Techno|Industrial|Alternativa|Ska|Death Metal|Bromas|Banda sonora|Euro-Techno|Ambient|Trip-Hop|Vocal|Jazz+Funk|Fusión|Trance|Clásica|Instrumental|Acid|House|Videojuegos|Sonidos|Gospel|Noise|Rock alternativo|Bajo|Soul|Punk|Espacial|Meditación|Pop instrumental|Rock instrumental|Étnica|Gótica|Darkwave|Techno-Industrial|Electrónica|Pop-Folk|Eurodance|Dream|Rock sureño|Comedia|Cult|Gangsta|Top 40|Rap cristiano|Pop/Funk|Jungle|Nativa|Cabaret|New Wave|Psicodélica|Rave|Musical|Tráiler|Lo-Fi|Tribal|Acid Punk|Acid Jazz|Polka|Retro|Musical|Rock & Roll|Hard Rock'.split('|');
const ES={classical:'Clásica',electronic:'Electrónica',electronica:'Electrónica',soundtrack:'Banda sonora',latin:'Latina','latin music':'Latina',children:'Infantil',"children's music":'Infantil','kids':'Infantil',christmas:'Navidad',holiday:'Navidad',world:'Del mundo',other:'',unknown:'',music:'','hip hop':'Hip-Hop'};
const txt=(b,c)=>{try{return new TextDecoder(c).decode(b)}catch(e){return''}},lim=s=>String(s||'').split('\u0000').filter(x=>x.trim())[0]||'';
const u32=(b,i)=>((b[i]<<24)|(b[i+1]<<16)|(b[i+2]<<8)|b[i+3])>>>0,asc=(b,i,n)=>{let s='';for(let k=0;k<n&&i+k<b.length;k++)s+=String.fromCharCode(b[i+k]);return s},sy=(b,i)=>(b[i]&127)<<21|(b[i+1]&127)<<14|(b[i+2]&127)<<7|(b[i+3]&127);
function latin(b){const s=txt(b,'utf-8');return s.indexOf('\ufffd')<0?s:txt(b,'windows-1252')}   /* muchas etiquetas «latin1» llevan en realidad utf-8 */
function cuadro(b){const c=b[0],r=b.subarray(1);return lim(c===0?latin(r):c===3?txt(r,'utf-8'):c===2?txt(r,'utf-16be'):r[0]===254&&r[1]===255?txt(r.subarray(2),'utf-16be'):txt(r[0]===255?r.subarray(2):r,'utf-16le'))}
function id3(b,o){const v=b[3],fl=b[5];let p=10;const fin=Math.min(b.length,10+sy(b,6));let d=b;
 if(fl&128&&v<4){const y=[];for(let i=10;i<fin&&i<400000;i++){y.push(b[i]);if(b[i]===255&&b[i+1]===0)i++}d=new Uint8Array(y);p=0}
 if(fl&64&&v>2)p+=v===4?sy(d,p):u32(d,p)+4;const F=d===b?fin:d.length,q=v===2?{TT2:'t',TP1:'c',TCO:'g'}:{TIT2:'t',TPE1:'c',TCON:'g'},hc=v===2?6:10;
 while(p+hc<F){const k=asc(d,p,v===2?3:4);if(!/^[A-Z0-9]+$/.test(k))break;const n=v===2?d[p+3]<<16|d[p+4]<<8|d[p+5]:v===4?sy(d,p+4):u32(d,p+4);if(n<1||p+hc+n>F+1)break;if(q[k]&&n<4000&&!o[q[k]]){let z=d.subarray(p+hc,p+hc+n);if(v===4&&d[p+9]&1)z=z.subarray(4);o[q[k]]=cuadro(z)}p+=hc+n}}
function mp4(b,o){const anda=(i,f,hijos)=>{for(let c=0;i+8<=f&&c<5000;c++){let n=u32(b,i),h=8;const k=asc(b,i+4,4);if(n===1){n=u32(b,i+8)*4294967296+u32(b,i+12);h=16}if(n===0)n=f-i;if(n<h||i+n>f)break;hijos(k,i+h,i+n);i+=n}};
 anda(0,b.length,(k,i,f)=>{if(k==='moov')anda(i,f,(k,i,f)=>{if(k==='udta')anda(i,f,(k,i,f)=>{if(k==='meta')anda(i+4,f,(k,i,f)=>{if(k==='ilst')anda(i,f,(k,i,f)=>{const q={'\u00a9nam':'t','\u00a9ART':'c','\u00a9gen':'g','gnre':'n','aART':'a'}[k];if(q)anda(i,f,(k,i,f)=>{if(k!=='data'||f-i>4000)return;if(q==='n')o.g=o.g||GEN[(b[i+8]<<8|b[i+9])-1]||'';else o[q]=txt(b.subarray(i+8,f),'utf-8')})})})})})})}
function vorbis(b,i,o){const l=i=>(b[i]|b[i+1]<<8|b[i+2]<<16|b[i+3]<<24)>>>0;i+=4+l(i);let n=Math.min(l(i),200);i+=4;while(n-->0&&i+4<b.length){const m=l(i);i+=4;if(i+m>b.length)break;if(m<4000){const s=txt(b.subarray(i,i+m),'utf-8'),e=s.indexOf('='),q={TITLE:'t',ARTIST:'c',GENRE:'g'}[s.slice(0,e).toUpperCase()];if(q&&!o[q])o[q]=s.slice(e+1)}i+=m}}
function lee(b){const o={};try{
 if(asc(b,0,3)==='ID3')id3(b,o);else if(asc(b,4,4)==='ftyp')mp4(b,o);
 else if(asc(b,0,4)==='fLaC'){for(let i=4,u=0;!u&&i+4<b.length;){u=b[i]&128;const n=b[i+1]<<16|b[i+2]<<8|b[i+3];if((b[i]&127)===4)vorbis(b,i+4,o);i+=4+n}}
 else if(asc(b,0,4)==='OggS'){const s=asc(b,0,Math.min(b.length,8000)),a=s.indexOf('\u0003vorbis'),c=s.indexOf('OpusTags');if(a>0)vorbis(b,a+7,o);else if(c>0)vorbis(b,c+8,o)}
 const f=b.length-128;if(f>0&&asc(b,f,3)==='TAG'){const q=(i,n)=>lim(latin(b.subarray(f+i,f+i+n)));o.t=o.t||q(3,30);o.c=o.c||q(33,30);if(!o.g&&b[f+127]<255)o.g=GEN[b[f+127]]||''}
}catch(e){}return o}
const limpio=(s,n)=>String(s||'').normalize('NFC').replace(/[\u0000-\u001f<>]/g,'').replace(/\s+/g,' ').trim().slice(0,n).trim();
/* quita los añadidos típicos de los vídeos: (Video Oficial), [Lyrics], (Audio)… */
const poda=s=>s.replace(/\s+[-–—]\s+(?:letra|lyrics?|(?:audio|v[ií]deo)(?:\s+oficial)?|official\s+\w+)\s*$/i,'').replace(/^\s*(.*?\S)\s+(?:official|oficial)\s+(?:(?:lyrics?|music|hd|4k)\s+)*(?:video|v[ií]deo|audio|visuali[sz]er)\s*$/i,'$1').replace(/\s*[([](?:[^)\]]*\b(?:official|oficial|lyrics?|letra|audio|video|v[ií]deo|visuali[sz]er|hd|4k|hq)\b[^)\]]*)[)\]]/gi,'').replace(/(\S)\s+(?:letra\s*\/\s*lyrics?|lyrics?)\s*$/i,'$1').trim();
/* «Uno - Otro», también «Uno- Otro»; los guiones de dentro de una palabra no cortan */
const corte=s=>{const m=/^(.*?\S)\s*[-–—]\s+(\S.*)$/.exec(s);return m?[m[1],m[2]]:null};
function genero(s){s=lim(s).trim();const m=/^\(?(\d{1,3})\)?$/.exec(s),p=/^\(\d+\)(.+)$/.exec(s);if(m)return GEN[+m[1]]||'';if(p)s=p[1];s=s.split(/[;/,]/)[0].trim();const e=ES[s.toLowerCase()];return e!==undefined?e:s.charAt(0).toUpperCase()+s.slice(1)}
/* b: bytes del archivo · archivo: su nombre · carpeta: el género que le ha puesto la familia, si lo hay */
/* otros: nombres de los demás archivos de la carpeta, para reconocer «Título - Cantante» cuando ese cantante ya sale en otra canción */
g.Etiquetas=function(b,archivo,carpeta,otros){const o=lee(b);let n=poda(String(archivo).replace(/\.[^.]+$/,'').replace(/_/g,' ')).replace(/^\d{1,3}\s*[.)-]\s+/,''),c='';const i=corte(n);if(i){c=i[0];n=i[1]}
 /* en lo bajado de internet el cantante de la etiqueta suele ser el canal. Si el título es «Cantante - Título», manda él */
 let t=poda(o.t||''),ct=limpio(o.c||o.a,40);if(/^(unknown|desconocido|various|varios)/i.test(ct))ct='';
 const ig=s=>String(s||'').normalize('NFD').toLowerCase().replace(/[^a-z0-9ñ]/g,''),k=corte(t);
 if(k){const a=k[0].trim(),z=k[1].trim(),f=ig(archivo),version=/^(?:\d{4}\s+)?(?:remaster|live|en vivo|en directo|remix|radio edit|acoustic|ac[uú]stic|instrumental|karaoke|versi[oó]n|parte?\b|extended|mono|stereo|single|demo|bonus)/i.test(z);
  if(ct&&ig(ct)===ig(z)){t=a}
  else if(c&&ig(c)===ig(z)){t=a;ct=limpio(z,40)}   /* el nombre del archivo lo dice al revés: manda el archivo */
  else if(ct&&ig(ct)===ig(a))t=z;
  else if(!version&&(!ct||(f.indexOf(ig(a))===0&&f.indexOf(ig(ct))<0)||ig(ct).indexOf(ig(a))===0||/official|oficial|vevo|topic|lyrics?|letras?|music\b|records|channel|canal|\btv\b|karaoke/i.test(ct))){t=z;ct=limpio(a,40)}}
 else if(c&&t&&ig(n)===ig(t))ct=limpio(c,40);   /* archivo «Cantante - Título» con ese mismo título */
 const lado=s=>{const k=corte(String(s));return k?ig(poda(k[0])):''},veces=s=>{const x=ig(s);return x?(otros||[]).filter(f=>f!==archivo&&lado(f)===x).length:0};
 if(!ct)ct=limpio(c,40);if(!t)t=n;if(veces(t)>veces(ct)){const x=t;t=ct;ct=limpio(x,40)}
 ct=ct.replace(/\s*(?:-\s*topic|vevo|official|oficial)$/i,'').trim();
 return{titulo:limpio(t,40)||limpio(n,40)||'Canción',cantante:ct||limpio(c,40),tema:limpio(carpeta,24)||limpio(genero(o.g),24)||'De casa'}};
if(typeof module==='object')module.exports=g.Etiquetas;
})(typeof window==='object'?window:globalThis);
