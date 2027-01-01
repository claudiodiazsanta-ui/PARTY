/* Cómo se llama cada bola. Recogidos de listas populares españolas; cambian según la zona. El 77 es el de esta casa. Los que no son para peques llevan otro nombre. */
(function(G){
const L=['El galán','El patito','San Cono','La cama','El gato','El corazón','El revólver','La dama','El arroyo','La rosa',
'Las banderillas','Los soldados','La mala pata','El borracho','La niña bonita','El anillo','El barco de vela','La mayoría de edad','San José','La fiesta',
'La primavera','Los dos patitos','El cocinero','Nochebuena','Navidad','La misa','El peine','El cerro','San Pedro','Santa Rosa',
'La luz','El dinero','La edad de Cristo','La cabeza','El pajarito','La castaña','Los eucaliptos','Las piedras','La lluvia','El cura',
'El cuchillo','Las zapatillas','El balcón','Los tacones','El vino','Los tomates','El muerto','El borrego','La carne','El pan',
'El serrucho','Madre e hijo','El barco','La vaca','Los civiles','La caída','El jorobado','El ahogado','Las plantas','La virgen',
'La escopeta','La inundación','El casamiento','El llanto','El cazador','La lombriz','La mordida','Los sobrinos','La vuelta y media','El sueño',
'El maestro','La sorpresa','El hospital','La escalera','Los besos','Las llamas','Las piernas de mujer','La buena moza','El ladrón','La bocha',
'Las flores','La pelea','El mal tiempo','La iglesia','La linterna','El humo','Los piojos','Las calabazas','La gamba','El abuelo'];
const E=['🤵','🦆','😇','🛏️','🐱','❤️','🔫','👸','🏞️','🌹','🐂','💂','🖤','🍺','👧','💍','⛵','🎓','🔨','🎉','🌸','🦆','👨‍🍳','🌟','🎄','⛪','💇','⛰️','🗝️','🌺','💡','💰','✝️','🗣️','🐦','🌰','🌳','🗿','🌧️','⛪','🔪','👟','🌇','👠','🍷','🍅','💀','🐑','🥩','🍞','🔧','👩‍👦','🚢','🐄','👮','🤕','🏰','🌊','🌱','🙏','🎯','💦','💒','😭','🏹','🐛','😬','🧒','🔄','😴','👩‍🏫','🎁','🏥','🏗️','💋','🔥','💃','💁','🕵️','🎳','💐','🥊','⛈️','⛪','🔦','💨','🐜','🎃','🦐','👴'];
const A={de:n=>L[n-1]||'',icono:n=>E[n-1]||'🎱',total:L.length};
if(typeof module!=='undefined')module.exports=A;else G.APODOS=A;
})(typeof window!=='undefined'?window:this);
