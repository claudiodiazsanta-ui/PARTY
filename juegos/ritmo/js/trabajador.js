/* Analiza canciones aparte, para que la tele no se quede parada mientras tanto */
importScripts('mapa.js','analizar.js');
onmessage=async e=>{try{const a=await self.Analizar(new Float32Array(e.data),null),n=self.Mapa.montar(a.golpes,a.beats,a.dur,a.act,a);postMessage({ok:1,cu:self.Mapa.cuadra(n,a.golpes),beats:a.beats.map(b=>+b.toFixed(3)),bpm:a.bpm,dur:a.dur,unos:a.unos,av:n.av,pa:n.pa,n:self.Mapa.solo(n)})}catch(x){postMessage({ok:0})}};
