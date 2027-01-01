/* Los móviles conectados a la tele la siguen: si en la tele se cambia de juego o se vuelve al menú, el móvil va detrás. Solo lo añade el servidor de la tele. */
(function(){
 if(/FamiliaTV|FamiliaApp/.test(navigator.userAgent)||/^(127\.0\.0\.1|localhost)$/.test(location.hostname)&&!window.SEGUIR_PRUEBA)return;
 var yo=(/\/juegos\/([a-z0-9]+)\//.exec(location.pathname)||[])[1],visto=false;if(!yo||/canciones\.html/.test(location.pathname))return;
 setInterval(function(){if(document.hidden)return;
  fetch('/estado',{cache:'no-store'}).then(function(r){return r.json()}).then(function(e){if(e.juego===yo)visto=true;else if(visto)location.replace('/')}).catch(function(){})},2500);
})();
