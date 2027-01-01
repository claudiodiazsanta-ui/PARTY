// Título y cantante de canciones bajadas de internet y de discos normales
const E=require('../juegos/ritmo/js/etiquetas.js');let mal=0;
const tag=(t,c,enc)=>{const q=(k,s)=>{if(!s)return Buffer.alloc(0);const d=Buffer.concat([Buffer.from([3]),Buffer.from(s)]),h=Buffer.alloc(10);h.write(k);h.writeUInt32BE(d.length,4);return Buffer.concat([h,d])},f=Buffer.concat([q('TIT2',t),q('TPE1',c)]),n=f.length,h=Buffer.from([73,68,51,3,0,0,n>>21&127,n>>14&127,n>>7&127,n&127]);return new Uint8Array(Buffer.concat([h,f,Buffer.alloc(200)]))};
[['AC/DC - Thunderstruck (Official Video)','AC/DC','ACDC - Thunderstruck Official Video.mp3','Thunderstruck','AC/DC'],
 ['Queen - Don\'t Stop Me Now (Official Lyric Video)','Queen Official','Queen - Dont Stop Me Now Official Lyric Video.mp3','Don\'t Stop Me Now','Queen'],
 ['Queen - We Will Rock You (Lyrics)','British Pop Bangers','Queen - We Will Rock You Lyrics.mp3','We Will Rock You','Queen'],
 ['Shakira - La Tortura (Letra/Lyrics) feat. Alejandro Sanz','Watermelon Music','Shakira - La Tortura LetraLyrics feat. Alejandro Sanz.mp3','La Tortura feat. Alejandro Sanz','Shakira'],
 ['Hey Jude - Remastered 2015','The Beatles','01 Hey Jude.mp3','Hey Jude - Remastered 2015','The Beatles'],
 ['Carnaval - Parte 2','Celia Cruz','Carnaval - Parte 2.mp3','Carnaval - Parte 2','Celia Cruz'],
 ['Roxanne - Live','The Police','Roxanne - Live.mp3','Roxanne - Live','The Police'],
 ['Vivir mi vida - Marc Anthony','Marc Anthony','x.mp3','Vivir mi vida','Marc Anthony'],
 ['Amor - Odio','Pepa Ruiz','Pepa Ruiz - Amor - Odio.mp3','Amor - Odio','Pepa Ruiz'],
 ['Corazón','ShakiraVEVO','a.mp3','Corazón','Shakira'],['Corazón','Shakira - Topic','a.mp3','Corazón','Shakira'],['Creep','Radiohead','Creep.mp3','Creep','Radiohead'],
 ['','','Queen - Radio Ga Ga Official Video.mp3','Radio Ga Ga','Queen'],['','','Mi canción.mp3','Mi canción',''],
 ['Sneaky Snitch','Kevin MacLeod','Kevin MacLeod - Sneaky Snitch (Official Audio).mp3','Sneaky Snitch','Kevin MacLeod'],
 ['Beat It - Michael Jackson (Lyrics)','Canal Music','Beat It - Michael Jackson Lyrics.mp3','Beat It','Michael Jackson'],
 ['Por la raja de tu falda - Estopa (letra)','Canal Letras','Por la raja de tu falda - Estopa letra.mp3','Por la raja de tu falda','Estopa'],
 ['La Unión - Lobo-Hombre en París - Letra','Otro canal','La Unión - Lobo-Hombre en París - Letra.mp3','Lobo-Hombre en París','La Unión'],
 ['Michael Jackson - Thriller (Lyrics)','Canal Music','Michael Jackson - Thriller Lyrics.mp3','Thriller','Michael Jackson'],
 ['','','Estopa - Vino Tinto.mp3','Vino Tinto','Estopa'],
 ['Cruz de navajas- Mecano (Letra)','jirafonaz','Cruz de navajas- Mecano Letra.mp3','Cruz de navajas','Mecano'],
 ['Mecano - Hijo de la luna (Letra/Lyrics)','Mecano','Mecano - Hijo de la luna LetraLyrics.mp3','Hijo de la luna','Mecano'],
 ['Hijo de la luna Letra/Lyrics','Mecano','Mecano - Hijo de la luna LetraLyrics.mp3','Hijo de la luna','Mecano'],
 ['20 de Enero - La Oreja De Van Gogh (letra)','Un canal','La Oreja de Van Gogh - 20 de Enero.mp3','20 de Enero','La Oreja De Van Gogh'],
 ['Looking For Paradise Lyrics','peubatista896','Alejandro Sanz - Looking For Paradise.mp3','Looking For Paradise','Alejandro Sanz']
].forEach(x=>{const r=E(tag(x[0],x[1]),x[2],'',['Michael Jackson - Thriller Lyrics.mp3','Estopa - Vino Tinto.mp3','Mecano - Hijo de la luna LetraLyrics.mp3','Beat It - Michael Jackson Lyrics.mp3','Por la raja de tu falda - Estopa letra.mp3']),ok=r.titulo===x[3]&&r.cantante===x[4];if(!ok)mal++;console.log((ok?'  ✔ ':'  ✘ ')+x[2]+' → '+r.titulo+' | '+r.cantante)});
console.log(mal?'FALLAN '+mal:'TODO BIEN (25)');process.exit(mal?1:0);
