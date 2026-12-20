(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const R = window.Registro, banco = window.BANCO;
  const avatares = {zorrito:'Zorro',robot:'Robot',pulpo:'Pulpo',rana:'Rana',ninja:'Ninja',pollito:'Pollito'};
  const trazos = {
    help:'<circle cx="12" cy="12" r="9.5"/><path d="M9.2 9a2.9 2.9 0 1 1 4.4 2.5c-1.2.7-1.6 1.1-1.6 2.3m0 3h.01"/>',
    mute:'<path d="M11 4 5.5 8.5H2.4v7h3.1L11 20zM16 9l6 6m0-6-6 6"/>',
    sound:'<path d="M11 4 5.5 8.5H2.4v7h3.1L11 20zM15 8a5.6 5.6 0 0 1 0 8m3-11a9.7 9.7 0 0 1 0 14"/>',
    user:'<circle cx="12" cy="7.5" r="4"/><path d="M4.5 21v-1A6 6 0 0 1 11 14h2a6 6 0 0 1 6.5 6v1"/>',
    down:'<path d="m6 9 6 6 6-6"/>',
    lock:'<rect x="4.5" y="10" width="15" height="11" rx="2.5"/><path d="M7.5 10V7a4.5 4.5 0 1 1 9 0v3M12 14.6v2"/>',
    play:'<path fill="currentColor" stroke-width="2.8" d="M5.8 4.6q0-2 1.8-1l12.3 7.4q1.6 1 0 2L7.6 20.4q-1.8 1-1.8-1z"/>',
    database:'<ellipse cx="12" cy="5.5" rx="8" ry="3.3"/><path d="M4 5.5v13c0 1.9 3.6 3.3 8 3.3s8-1.4 8-3.3v-13M4 12c0 1.9 3.6 3.3 8 3.3s8-1.4 8-3.3"/>',
    teacher:'<path d="m2 9 10-5 10 5-10 5zM6 11v6q6 5 12 0v-6M22 9v7"/>',
    check:'<path d="m4 12 5 5L20 6"/>',close:'<path d="m5.5 5.5 13 13m0-13-13 13"/>',
    bulb:'<path d="M9.5 18h5M10.5 21h3M9 15c0-2-3.5-3.3-3.5-7a6.5 6.5 0 0 1 13 0c0 3.7-3.5 5-3.5 7z"/>',
    switch:'<path d="M3 6h3c5 0 7 12 12 12h3m-3-3 3 3-3 3M3 18h3c2 0 3-2 4-3.5M14 9.5C15.2 7.7 16.4 6 18 6h3m-3-3 3 3-3 3"/>',
    cup:'<path d="M6.5 3h11v6a5.5 5.5 0 0 1-11 0zM6.5 5H2v2c0 3 2 5 5 5m10-7h5v2c0 3-2 5-5 5m-5 3v5m-4 1h8"/>',
    star:'<path d="m12 2 3.2 6.4 7 1-5.1 5 1.2 7L12 18l-6.3 3.4 1.2-7-5.1-5 7-1z"/>',
    cloud:'<path d="M6 18.5a4.5 4.5 0 0 1-.2-9 6.5 6.5 0 0 1 12.8 1 4 4 0 1 1-.4 8z"/>',
    file:'<path d="M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4"/>',
    retry:'<path d="M4 10a8.4 8.4 0 1 1 1 7M4 4v6h6"/>'
  };
  const icon = key => '<svg class="ic" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">'+trazos[key]+'</svg>';
  const esc = s => String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const puntos = n => String(R.premios[n]).replace(/\B(?=(\d{3})+(?!\d))/g,'.');
  const dos = n => String(n).padStart(2,'0');
  const avatar = nombre => '<img src="assets/'+(Object.hasOwn(avatares,nombre)?nombre:'robot')+'.svg" alt="">';
  const propietario = R.idNuevo();
  let partida = null, sonido = false, audio, observador=false;
  const activo = () => partida?.estado==='EN CURSO' && !observador;
  const editable = () => activo() && !partida.revelada && !$('dialog').open && !document.hidden;
  const aciertos = () => partida.respuestas.filter(r=>r.elegida===0).length;
  const actual = () => partida.rondas[partida.turno];
  const caso = () => banco[partida.turno].casos[actual().caso];
  const elegir = ar => ar[Math.floor(Math.random()*ar.length)];
  function mezclar(origen){
    const a=origen.slice();
    for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]];}
    return a;
  }
  function ronda(bloque,anterior=-1){
    const disponibles=bloque.casos.map((_,i)=>i).filter(i=>i!==anterior);
    return {caso:elegir(disponibles),orden:mezclar([0,1,2,3]),retiradas:[],pista:false};
  }
  function tono(tipo){
    if(!sonido)return;
    try{
      audio ||= new (window.AudioContext||window.webkitAudioContext)();
      if(audio.state==='suspended')audio.resume().catch(()=>{});
      const notas={inicio:[392,523,659,784],bien:[523,659,880],mal:[311,233],final:[392,523,659,784,1047],elegir:[580],ayuda:[659,880],bloqueo:[330,220,165]};
      (notas[tipo]||notas.elegir).forEach((freq,i)=>{
        const os=audio.createOscillator(),gain=audio.createGain(),t=audio.currentTime+i*.105;
        os.type='triangle';os.frequency.value=freq;os.connect(gain);gain.connect(audio.destination);
        gain.gain.setValueAtTime(.001,t); gain.gain.exponentialRampToValueAtTime(.12,t+.015);
        gain.gain.exponentialRampToValueAtTime(.001,t+.26);os.start(t);os.stop(t+.29);
      });
    }catch{sonido=false;actualizarSonido();}
  }
  function actualizarSonido(){
    const b=$('sound');
    b.innerHTML=icon(sonido?'sound':'mute');
    b.setAttribute('aria-pressed',String(sonido));
    b.title=sonido?'Silenciar sonido':'Activar sonido'; b.setAttribute('aria-label',b.title);
  }
  $('sound').onclick=()=>{sonido=!sonido;actualizarSonido();tono('ayuda');};
  function modal(titulo,contenido){
    $('dialogTitle').textContent=titulo;$('dialogBody').innerHTML=contenido;
    if(!$('dialog').open)$('dialog').showModal();
    $('dialog').scrollTop=0;
  }
  $('close').onclick=()=>$('dialog').close();
  $('dialog').onclick=e=>{if(e.target.closest('[data-dismiss]'))$('dialog').close();};
  $('rules').onclick=()=>modal('Cómo jugar',
    '<p>Resuelve <strong>10 preguntas</strong> sobre desarrollo web con ChatGPT, Gemini y Google AI Studio. No necesitas abrir esas plataformas.</p>'+
    '<p>Elige una alternativa y pulsa <strong>Confirmar respuesta</strong>. También puedes elegir con A, B, C o D. Si fallas, revisa la explicación y sigue jugando.</p>'+
    '<p>Cada acierto suma un punto a tu nota sobre 10 y te permite subir un nivel. Con los diez aciertos consigues <strong>1.000.000 de puntos</strong> de juego.</p>'+
    '<p><strong>Tienes tres comodines de un solo uso.</strong> 50/50 elimina dos opciones incorrectas. Pista ofrece una clave. Cambio trae otra pregunta del mismo tema. Los comodines usados no se recuperan al cambiar.</p>'+
    '<p class="notice">'+icon('lock')+'Cambiar de pestaña, minimizar, salir de la aplicación o recargar durante la partida puede bloquearla.</p>'+
    '<p>'+(R.remoto?'Solo tu docente puede autorizar que continúes un intento bloqueado.':'En el modo local, un intento bloqueado termina y no se puede reanudar.')+'</p>'+
    '<button class="cta" data-dismiss>Entendido</button>');
  $('teacher').onclick=()=>modal('Guía docente',
    '<p><strong>Antes de jugar</strong></p><p>Comparte la página con la clase. Pide un nombre o un código de aula, el curso y el paralelo. Cada partida selecciona 10 de 40 casos y mezcla las opciones.</p>'+
    '<p><strong>Registro de clase</strong></p><p>Para centralizar los intentos, sigue la guía del ZIP. Pega el contenido de Registro.gs en el editor de Apps Script de una hoja nueva, ejecuta prepararRegistro e implementa la aplicación web. Copia su URL terminada en /exec en config.js.</p>'+
    '<p><strong>Si se bloquea una partida</strong></p><p>En la hoja Intentos, busca el ID del estudiante. En la columna S elige REANUDAR o CERRAR. Pídele que pulse Comprobar permiso. En modo local el intento bloqueado solo puede cerrarse.</p>'+
    '<p>Esta actividad es de práctica. Los nombres los declara cada participante y el navegador puede ocultarse por distintos motivos. Revisa cada incidencia con el estudiante.</p>'+
    '<button class="cta" data-dismiss>Entendido</button>');
  const estados={
    local:['Registro local','El nombre, curso, paralelo, ingreso y resultado se guardan solo en este navegador. Puedes descargar tu comprobante al terminar. El registro local conserva hasta 100 intentos durante un máximo de siete días de uso.'],
    'sin-almacenamiento':['Sin almacenamiento','El navegador no permite guardar el intento. Activa el almacenamiento del sitio y vuelve a cargar la página.'],
    'mal-configurado':['Revisar conexión','La URL de registro de config.js debe ser la de la aplicación web de Apps Script, terminada en /exec.'],
    listo:['Google Sheets','Los intentos se envían al registro de tu docente. No quedan envíos pendientes en este navegador.'],
    enviando:['Enviando registro','Esperando que Google Sheets confirme el registro.'],
    pendiente:['Registro pendiente','El intento sigue guardado en este navegador. Comprueba la conexión y vuelve a intentar el envío.']
  };
  function estadoRegistro(){
    const s=R.estado(), b=$('status');
    b.classList.toggle('warn',['pendiente','mal-configurado','sin-almacenamiento'].includes(s));
    b.classList.toggle('good',s==='listo');
    b.innerHTML=icon(R.remoto?'cloud':'database')+'<span>'+estados[s][0]+'</span>';
    if($('syncInfo'))$('syncInfo').textContent=R.remoto && s==='listo'?'Registro confirmado por Google Sheets.':estados[s][0]+'.';
    if($('syncDialog'))$('syncDialog').textContent=estados[s][1];
    if($('syncRetry'))$('syncRetry').hidden=R.pendientes()===0;
  }
  window.addEventListener('registroactualizado',estadoRegistro);
  $('status').onclick=()=>{
    const s=R.estado();
    modal('Estado del registro','<p id="syncDialog">'+estados[s][1]+'</p>'+
      '<p>Se registran el inicio de la partida, las respuestas, los comodines, los bloqueos y el resultado. Puedes usar el código de aula que te indique tu docente.</p>'+
      (R.remoto?'<button class="cta" id="syncRetry" '+(R.pendientes()?'':'hidden')+'>'+icon('retry')+'Reintentar envío</button>':''));
    if($('syncRetry'))$('syncRetry').onclick=async e=>{
      const btn=e.currentTarget;btn.disabled=true;btn.textContent='Enviando…';
      await R.reenviar();btn.disabled=false;btn.textContent='Reintentar envío';estadoRegistro();
    };
  };
  function inicio(){
    partida=null;observador=false;$('live').textContent='';
    $('stage').innerHTML='';$('stage').hidden=true;$('inicio').hidden=false;
    $('register').reset();$('problem').hidden=true;$('teacher').hidden=false;
    document.body.classList.remove('playing');
    if(R.remoto)$('consent').textContent='Tu docente recibirá el registro, los bloqueos y el resultado.';
    if(!R.valido || R.estado()==='sin-almacenamiento'){
      $('problem').hidden=false;$('problem').textContent=estados[R.estado()][1];$('start').disabled=true;
    }
    estadoRegistro();
  }
  function abrirEscenario(){
    $('live').textContent='';
    $('inicio').hidden=true;$('stage').hidden=false;$('teacher').hidden=true;
    document.body.classList.add('playing');
    if($('dialog').open)$('dialog').close();
  }
  function enfocar(){
    $('main').focus({preventScroll:true});
    window.scrollTo({top:0,left:0,behavior:'instant'});
  }
  $('name').oninput=()=>$('name').setCustomValidity('');
  $('register').onsubmit=e=>{
    e.preventDefault();
    if(partida || document.hidden || !R.valido || R.estado()==='sin-almacenamiento')return;
    if(R.actual()){restaurar();return;}
    const nombre=$('name').value.trim().replace(/\s+/g,' ');
    if(nombre.length<2 || !/[\p{L}\p{N}]/u.test(nombre)){
      $('name').setCustomValidity('Escribe tu nombre o el código de aula.');$('name').reportValidity();return;
    }
    partida={id:R.idNuevo(),propietario,nombre,curso:$('course').value,paralelo:$('group').value,
      avatar:new FormData(e.target).get('avatar'),rondas:banco.map(b=>ronda(b)),turno:0,elegida:null,
      respuestas:[],ayudas:{mitad:false,pista:false,cambio:false},revelada:false,
      estado:'EN CURSO',bloqueos:0,ultimoBloqueo:null,inicio:Date.now(),revision:0};
    if(!R.registrar(partida)){
      partida=null;
      $('problem').textContent='No se pudo guardar la partida. Revisa el espacio del navegador.';$('problem').hidden=false;return;
    }
    e.target.reset();abrirEscenario();pregunta();tono('inicio');enfocar();
  };
  function escalera(){
    const n=aciertos();
    return '<div class="ladder-head">'+icon('cup')+'Escala de premios</div><ol class="ladder" reversed>'+
      R.premios.slice(1).map((_,i)=>{
        const paso=i+1,obtenido=paso<=n,siguiente=paso===n+1 && partida.estado!=='FINALIZADO';
        return '<li class="'+(obtenido?'won':siguiente?'current':'')+'" '+(siguiente?'aria-current="step"':'')+'><span>'+dos(paso)+'</span>'+
          (obtenido?icon('check'):paso===10?icon('star'):'<b></b>')+'<strong>'+puntos(paso)+'</strong></li>';
      }).reverse().join('')+'</ol><div class="ladder-note">Cada acierto te sube un nivel.</div>';
  }
  function etiquetaAyuda(tipo,etiqueta,ico,extra){
    const gastada=partida.ayudas[tipo];
    return '<button type="button" title="'+extra+'" data-help="'+tipo+'" class="soft-btn helper" '+
      (gastada?'disabled aria-label="'+etiqueta+', ya utilizado"':'')+'>'+ (gastada?icon('check'):ico?icon(ico):'')+etiqueta+'</button>';
  }
  function pregunta(){
    const j=partida,r=actual(),[texto,opciones,pista,explicacion]=caso(),n=aciertos(),buena=j.elegida===0;
    const elegida=j.elegida,rev=j.revelada;
    const respuestas=r.orden.map((valor,i)=>{
      const retirada=r.retiradas.includes(valor);
      const elegidaAqui=elegida===valor,marca=rev && (elegidaAqui||valor===0);
      const clase=retirada?'out':marca?(valor===0?'right':'wrong'):elegidaAqui?'chosen':'';
      return '<button type="button" class="answer '+clase+'" data-answer="'+i+'" aria-pressed="'+elegidaAqui+'" '+
        ((rev||retirada)?'disabled':'')+'><span class="letter">'+
        (marca?icon(valor===0?'check':'close')+'<span class="sr">'+(valor===0?'Correcta':'Incorrecta')+'</span>':'ABCD'[i])+
        '</span><span>'+(retirada?'Descartada':esc(opciones[valor]))+'</span></button>';
    }).join('');
    const progreso=banco.map((_,i)=>'<span class="'+(i<j.respuestas.length?(j.respuestas[i].elegida===0?'ok':'fail'):i===j.turno?'now':'')+'"></span>').join('');
    const ayuda='<div class="joker-row"><strong>Comodines</strong><div class="jokers">'+
      etiquetaAyuda('mitad','50/50','','Descartar dos opciones incorrectas')+
      etiquetaAyuda('pista','Pista','bulb','Mostrar una pista')+
      etiquetaAyuda('cambio','Cambio','switch','Recibir otra pregunta del mismo tema')+'</div></div>';
    const feedback='<div role="status" class="feedback '+(buena?'ok':'fail')+'"><strong>'+
      (buena?'¡Respuesta correcta!':'Respuesta incorrecta')+'</strong><p>'+esc(explicacion)+'</p></div>';
    $('stage').innerHTML='<div class="board"><div class="game-column">'+
      '<div class="player"><div class="portrait">'+avatar(j.avatar)+'</div><div class="identity"><strong>'+esc(j.nombre)+'</strong><span>'+esc(j.curso)+' · '+esc(j.paralelo)+'</span></div>'+
      '<button id="prizeBtn" aria-label="Ver premios. Acumulado '+puntos(n)+' puntos">'+icon('cup')+puntos(n)+' pts</button></div>'+
      '<article class="panel question"><div class="meta"><b>Pregunta '+dos(j.turno+1)+' / 10</b><span>'+esc(banco[j.turno].tema)+'</span></div>'+
      '<div class="progress">'+progreso+'</div><h2 id="prompt">'+esc(texto)+'</h2>'+
      (!rev && r.pista?'<div role="status" class="clue">'+icon('bulb')+'<p>'+esc(pista)+'</p></div>':'')+
      '<div class="answers" role="group" aria-labelledby="prompt">'+respuestas+'</div>'+
      (rev?feedback:ayuda)+
      '<div class="actions"><div class="earned"><b>'+n+' / 10</b> aciertos</div><button id="confirm" type="button" class="cta" '+(elegida===null?'disabled':'')+'>'+
      (rev?(j.turno===9?'Ver resultado':'Siguiente pregunta'):'Confirmar respuesta')+'</button></div></article></div>'+
      '<aside class="panel ladder-card">'+escalera()+'</aside></div>';
    $('prizeBtn').onclick=()=>modal('Tus premios',escalera());
    $('confirm').onclick=rev?siguiente:confirmar;
    document.querySelectorAll('[data-answer]').forEach(b=>b.onclick=()=>seleccionar(Number(b.dataset.answer)));
    document.querySelectorAll('[data-help]').forEach(b=>b.onclick=()=>ayudar(b.dataset.help));
    if(rev)$('confirm').focus({preventScroll:true});
  }
  function seleccionar(i){
    if(!editable())return;
    const r=actual(),valor=r.orden[i];
    if(valor===undefined || r.retiradas.includes(valor))return;
    partida.elegida=valor;R.guardar(partida);
    document.querySelectorAll('[data-answer]').forEach((b,n)=>{
      b.setAttribute('aria-pressed',String(n===i));b.classList.toggle('chosen',n===i);
    });
    $('confirm').disabled=false;tono('elegir');
  }
  document.addEventListener('keydown',e=>{
    if(!editable() || e.ctrlKey||e.altKey||e.metaKey||e.repeat)return;
    const i='abcd'.indexOf(e.key.toLowerCase());
    if(i>=0){seleccionar(i);document.querySelector('[data-answer="'+i+'"]')?.focus({preventScroll:true});}
  });
  function ayudar(tipo){
    if(!editable() || partida.ayudas[tipo]!==false)return;
    partida.ayudas[tipo]=true;
    if(tipo==='mitad'){
      actual().retiradas=mezclar([1,2,3]).slice(0,2);
      if(actual().retiradas.includes(partida.elegida))partida.elegida=null;
    }else if(tipo==='pista')actual().pista=true;
    else if(tipo==='cambio'){
      partida.rondas[partida.turno]=ronda(banco[partida.turno],actual().caso);
      partida.elegida=null;
    }
    R.guardar(partida);pregunta();tono('ayuda');
    $('live').textContent=tipo==='cambio'?'Nueva pregunta. '+caso()[0]:tipo==='mitad'?'Dos alternativas descartadas.':caso()[2];
    if(tipo!=='mitad' && window.innerWidth<800)$('prompt').scrollIntoView({block:'nearest'});
  }
  function confirmar(){
    if(!editable() || partida.elegida===null)return;
    partida.respuestas.push({caso:actual().caso,elegida:partida.elegida});
    partida.revelada=true;
    if(partida.respuestas.length===banco.length){
      partida.estado='FINALIZADO';partida.fin=Date.now();R.registrar(partida);
    }else R.guardar(partida);
    pregunta();tono(partida.elegida===0?'bien':'mal');
    document.querySelector('.feedback').scrollIntoView({block:'nearest'});
  }
  function siguiente(){
    if(!partida?.revelada || observador)return;
    if(partida.estado==='FINALIZADO'){resultado();tono('final');enfocar();return;}
    if(!activo())return;
    partida.turno++;partida.revelada=false;partida.elegida=null;
    R.guardar(partida);pregunta();enfocar();
    $('live').textContent='Pregunta '+(partida.turno+1)+'. '+caso()[0];
  }
  function ficha(){
    return '<p class="student">'+esc(partida.nombre)+' · '+esc(partida.curso)+' '+esc(partida.paralelo)+'</p>'+
    '<p class="ref">Intento '+esc(partida.id.slice(0,8).toUpperCase())+'</p>';
  }
  function descargar(){
    const j=partida;
    const datos=['CÓDIGO MILLÓN — Comprobante de participación',R.actividad,'',j.nombre,j.curso+' '+j.paralelo,
      'ID de intento  '+j.id,'Inicio  '+new Date(j.inicio).toLocaleString('es-EC'),'Estado  '+j.estado,
      'Respondidas  '+j.respuestas.length+' de 10','Aciertos  '+aciertos(),
      'Nota  '+(j.estado==='FINALIZADO'?aciertos()+'/10':'Sin nota final'),'Premio  '+puntos(aciertos())+' puntos',
      'Bloqueos  '+j.bloqueos,'Comodines  '+(Object.keys(j.ayudas).filter(k=>j.ayudas[k]).map(k=>k==='mitad'?'50/50':k).join(', ')||'Ninguno'),
      '','Detalle de las respuestas confirmadas',''];
    j.respuestas.forEach(({caso:k,elegida},i)=>{
      const [texto,opciones,,razon]=banco[i].casos[k];
      datos.push((i+1)+'. '+texto,'Respuesta elegida  '+opciones[elegida],elegida===0?'Correcta':'Incorrecta');
      if(j.estado==='FINALIZADO')datos.push('Solución  '+opciones[0],razon);
      datos.push('');
    });
    const a=document.createElement('a');
    a.href=URL.createObjectURL(new Blob(['\ufeff'+datos.join('\r\n')],{type:'text/plain;charset=utf-8'}));
    a.download='Codigo-Millon-'+j.id.slice(0,8)+'.txt';document.body.append(a);a.click();a.remove();
    setTimeout(()=>URL.revokeObjectURL(a.href),3000);
  }
  function salir(){
    if(!partida || activo() || (partida.estado==='BLOQUEADO' && R.remoto))return;
    R.retirar(partida.id);inicio();enfocar();
  }
  function resultado(){
    abrirEscenario();
    const n=aciertos(),final=partida.estado==='FINALIZADO';
    const titulo=final?(n===10?'¡Llegaste al millón!':'Partida finalizada'):'Intento cerrado';
    const fiesta=n===10 ? '<div class="celebration" aria-hidden="true">'+Array.from({length:36},(_,i)=>
      '<i style="left:'+((i*37)%100)+'%;animation-delay:'+((i*61)%110)/100+'s;animation-duration:'+(2.1+(i%6)*.27)+'s"></i>').join('')+'</div>' : '';
    const repaso=partida.respuestas.map(({caso:k,elegida},i)=>{
      const [q,ops,,exp]=banco[i].casos[k];
      return '<article><h3>'+ (i+1)+'. '+esc(q)+'</h3><p class="'+(elegida===0?'yes':'no')+'">'+
        icon(elegida===0?'check':'close')+esc(ops[elegida])+'</p>'+
        (elegida===0?'':'<p><strong>Respuesta correcta</strong> · '+esc(ops[0])+'</p>')+
        '<p>'+esc(exp)+'</p></article>';
    }).join('');
    $('stage').innerHTML=fiesta+'<div class="panel finish"><img class="mini-cup" alt="" src="assets/trofeo.svg"><h2>'+titulo+'</h2>'+
      ficha()+(final?'<div class="scores"><div><strong>'+n+' / 10</strong><span>Nota final</span></div><div><strong>'+puntos(n)+'</strong><span>Puntos de juego</span></div></div>':
      '<p>El docente cerró este intento. Se conservaron las respuestas confirmadas sin asignar una nota.</p>')+
      '<p id="syncInfo"></p>'+(final?'<details><summary>Revisar respuestas '+icon('down')+'</summary>'+repaso+'</details>':'')+
      '<div class="finish-btns"><button class="soft-btn" id="receipt">'+icon('file')+'Comprobante</button><button id="home" class="cta">Volver al inicio</button></div></div>';
    $('receipt').onclick=descargar;$('home').onclick=salir;estadoRegistro();
  }
  function mostrarBloqueo(){
    abrirEscenario();
    const j=partida;
    $('stage').innerHTML='<div class="panel finish blocked"><span class="big-lock">'+icon('lock')+'</span>'+
      '<h2>Partida bloqueada</h2>'+ficha()+
      '<p>La página dejó de estar visible durante la pregunta '+(j.turno+1)+'. Tu avance se guardó con '+j.respuestas.length+' de 10 respuestas.</p>'+
      (R.remoto?'<p>Indica a tu docente el número de intento. Cuando te autorice en Google Sheets, comprueba el permiso aquí.</p>':
      '<p>En modo local el bloqueo termina este intento. Descarga el comprobante y avisa a tu docente antes de iniciar otro.</p>')+
      '<p id="syncInfo"></p><p role="status" id="permissionText" hidden></p>'+
      '<div class="finish-btns"><button id="receipt" class="soft-btn">'+icon('file')+'Comprobante</button>'+
      (R.remoto?'<button id="ask" class="cta">Comprobar permiso</button>':'<button id="home" class="cta">Cerrar intento</button>')+'</div></div>';
    $('receipt').onclick=descargar;
    if(R.remoto)$('ask').onclick=consultar;
    else $('home').onclick=salir;
    estadoRegistro();enfocar();
  }
  async function consultar(){
    if(partida?.estado!=='BLOQUEADO' || document.hidden)return;
    const j=partida,btn=$('ask'),texto=$('permissionText');
    btn.disabled=true;btn.textContent='Consultando…';texto.hidden=true;
    try{
      const permiso=await R.permiso(j);
      if(partida!==j || document.hidden || R.actual()?.revision!==j.revision)return;
      if(permiso==='REANUDAR' || permiso==='CERRAR'){
        j.estado=permiso==='REANUDAR'?'EN CURSO':'CERRADO';
        j.propietario=propietario;observador=false;
        R.registrar(j);
        if(activo()){pregunta();enfocar();tono('inicio');}
        else resultado();
      }else{
        texto.textContent='Aún no hay permiso. Espera a que tu docente lo autorice y vuelve a comprobar.';texto.hidden=false;
      }
    }catch{
      texto.textContent='No se pudo consultar la hoja. Revisa la conexión y el registro con tu docente.';texto.hidden=false;
    }finally{btn.disabled=false;btn.textContent='Comprobar permiso';}
  }
  function bloquear(){
    if(!activo())return;
    const guardada=R.actual();
    if(guardada && (guardada.id!==partida.id || guardada.propietario!==propietario || guardada.estado!=='EN CURSO'))return;
    partida.estado='BLOQUEADO';partida.bloqueos++;partida.ultimoBloqueo=Date.now();
    // Persistir primero. El navegador puede suspender el envío apenas se oculta.
    R.registrar(partida);mostrarBloqueo();tono('bloqueo');
  }
  function soloOtraPestana(){
    abrirEscenario();observador=true;
    $('stage').innerHTML='<div class="panel finish"><h2>Partida en otra pestaña</h2><p>Ya hay un intento en este navegador. Utiliza una sola pestaña para jugar.</p></div>';
  }
  function reflejar(){
    const j=R.actual();
    if(!j){if(partida)inicio();return;}
    if(j.estado==='EN CURSO' && j.propietario===propietario && activo())return;
    partida=j;observador=false;
    if(j.estado==='BLOQUEADO')mostrarBloqueo();
    else if(j.estado==='EN CURSO')soloOtraPestana();
    else resultado();
  }
  function restaurar(){
    const j=R.actual();
    if(!j){inicio();return;}
    partida=j;
    if(j.estado==='EN CURSO'){
      // Cubre una recarga o un cierre abrupto sin evento previo de ocultación.
      j.propietario=propietario;j.estado='BLOQUEADO';j.bloqueos++;j.ultimoBloqueo=Date.now();
      R.registrar(j);mostrarBloqueo();
    }else if(j.estado==='BLOQUEADO')mostrarBloqueo();
    else resultado();
  }
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden || document.visibilityState==='hidden')bloquear();
    else {reflejar();if(R.remoto)R.reenviar();}
  });
  window.addEventListener('pagehide',bloquear);
  window.addEventListener('pageshow',ev=>{if(ev.persisted)reflejar();});
  window.addEventListener('storage',ev=>{
    if(ev.key===R.activa)reflejar();
    estadoRegistro();
  });
  document.querySelectorAll('[data-icon]').forEach(el=>el.innerHTML=icon(el.dataset.icon));
  $('avatars').innerHTML=Object.entries(avatares).map(([clave,nombre],i)=>
    '<label class="avatar" title="'+nombre+'"><input type="radio" name="avatar" value="'+clave+'" aria-label="'+nombre+'" '+(i===0?'checked':'')+'>'+
    '<span>'+avatar(clave)+icon('check')+'</span></label>').join('');
  R.iniciar();restaurar();
})();
