/* Registro de aula. Cada intento genera una sola fila, identificada por un UUID.
   La cola se conserva hasta recibir confirmación de la misma revisión. */
window.Registro = (() => {
  'use strict';
  const config = window.CONFIGURACION || {};
  const url = String(config.urlRegistro || '').trim();
  const remoto = !!url;
  const valido = !remoto || /^https:\/\/script\.google\.com\/macros\/s\/[A-Za-z0-9_-]+\/exec$/.test(url);
  const actividad = String(config.actividad || 'Desarrollo web con IA').trim().slice(0,70);
  const base = 'cm1:' + location.pathname.replace(/index\.html$/i,'') + ':' + actividad + ':';
  const activa = base + 'activa';
  // Las entregas de una dirección anterior nunca se mandan a un destino nuevo.
  const prefijo = base + (remoto ? 'cola:'+url+':' : 'historial:');
  const premios = [0,1000,2000,5000,10000,25000,50000,100000,250000,500000,1000000];
  let operativo = true, ultimoError = false;
  const enviando = new Map();
  let temporizador = 0, demora = 6000;
  try { localStorage.setItem(base+'prueba','1'); localStorage.removeItem(base+'prueba'); }
  catch { operativo = false; }
  const leer = key => {
    try { return JSON.parse(localStorage.getItem(key) || 'null'); } catch { return null; }
  };
  function escribir(key, dato) {
    try { localStorage.setItem(key, JSON.stringify(dato)); return true; }
    catch { operativo = false; avisar(); return false; }
  }
  function claves(){
    if(!operativo)return [];
    const listado = [];
    for(let i=0; i<localStorage.length; i++){
      const k=localStorage.key(i);
      if(k && k.startsWith(prefijo))listado.push(k);
    }
    return listado;
  }
  function avisar(){
    window.dispatchEvent(new Event('registroactualizado'));
  }
  function estado(){
    if(!operativo)return 'sin-almacenamiento';
    if(!valido)return 'mal-configurado';
    if(!remoto)return 'local';
    if(!claves().length)return 'listo';
    return ultimoError || !navigator.onLine ? 'pendiente' : 'enviando';
  }
  function idNuevo(){
    if(crypto.randomUUID)return crypto.randomUUID();
    const bytes = crypto.getRandomValues(new Uint8Array(16));
    bytes[6]=(bytes[6]&15)|64; bytes[8]=(bytes[8]&63)|128;
    return [...bytes].map((b,i)=>([4,6,8,10].includes(i)?'-':'')+b.toString(16).padStart(2,'0')).join('');
  }
  function resumir(j){
    return {
      accion:'guardar', id:j.id, revision:j.revision, actividad,
      nombre:j.nombre, curso:j.curso, paralelo:j.paralelo, inicio:j.inicio,
      estado:j.estado, bloqueos:j.bloqueos, ultimoBloqueo:j.ultimoBloqueo,
      actualizado:Date.now(), ayudas:Object.keys(j.ayudas).filter(k=>j.ayudas[k]),
      respuestas:j.respuestas.map(r=>[r.caso+1,r.elegida+1])
    };
  }
  function limpiarLocal(){
    if(remoto || !operativo)return;
    const lista=claves().map(key=>[key,leer(key)?.actualizado||0]).sort((a,b)=>b[1]-a[1]);
    lista.forEach(([key,fecha],i)=>{
      if(i>=100 || Date.now()-fecha>7*86400000)localStorage.removeItem(key);
    });
  }
  async function post(dato){
    const abortar=new AbortController();
    const limite=setTimeout(()=>abortar.abort(),25000);
    try {
      // Petición sencilla sin cabeceras personalizadas. Apps Script responde vía redirección.
      const resp=await fetch(url,{method:'POST',mode:'cors',credentials:'omit',redirect:'follow',
        referrerPolicy:'no-referrer',headers:{'Content-Type':'text/plain;charset=UTF-8'},
        body:JSON.stringify(dato),keepalive:true,signal:abortar.signal});
      if(!resp.ok)throw Error('HTTP');
      const r=await resp.json();
      if(r.ok!==true || r.id!==dato.id || r.revision!==dato.revision)throw Error('Sin confirmación');
      return r;
    } finally { clearTimeout(limite); }
  }
  function reprogramar(){
    if(temporizador || !navigator.onLine)return;
    temporizador=setTimeout(()=>{temporizador=0; reenviar();},demora+Math.random()*2500);
    demora=Math.min(90000,demora*2);
  }
  function enviar(dato){
    const key=prefijo+dato.id;
    const token=dato.id+':'+dato.revision;
    if(enviando.has(token))return enviando.get(token);
    const tarea=post(dato).then(()=>{
      // Una respuesta lenta jamás borra un estado posterior, como un bloqueo.
      if(leer(key)?.revision===dato.revision)localStorage.removeItem(key);
      if(!claves().length){ultimoError=false;demora=6000;}
      return true;
    }).catch(()=>{
      if(leer(key)?.revision===dato.revision){ultimoError=true;reprogramar();}
      return false;
    }).finally(()=>{enviando.delete(token);avisar();});
    enviando.set(token,tarea);
    return tarea;
  }
  async function reenviar(){
    if(!remoto || !valido || !operativo)return;
    for(const key of claves()){
      const dato=leer(key);
      if(dato)await enviar(dato);
    }
    avisar();
  }
  function registrar(j){
    j.revision++;
    const ok=escribir(activa,j);
    const dato=resumir(j);
    const almacenado=escribir(prefijo+j.id,dato);
    if(remoto && valido)enviar(dato);
    else limpiarLocal();
    avisar();
    return ok && almacenado;
  }
  async function permiso(j){
    const dato=leer(prefijo+j.id);
    if(dato && !(await enviar(dato)))throw Error('Sin conexión');
    const r=await post({accion:'permiso',id:j.id,revision:j.revision});
    return r.permiso;
  }
  function retirar(id){
    if(leer(activa)?.id===id)localStorage.removeItem(activa);
  }
  function iniciar(){
    limpiarLocal();
    if(remoto){window.addEventListener('online',reenviar);reenviar();}
    avisar();
  }
  return {remoto,valido,actividad,premios,activa,estado,registrar,reenviar,permiso,idNuevo,iniciar,retirar,
    actual:()=>leer(activa),guardar:j=>escribir(activa,j),pendientes:()=>remoto?claves().length:0};
})();
