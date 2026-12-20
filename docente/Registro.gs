/**
 * Código Millón | Google Apps Script vinculado a una hoja de cálculo.
 * Ejecuta prepararRegistro una vez desde el editor y autoriza. Después
 * implementa como aplicación web. Consulta LEEME.txt antes de una clase.
 * Este proyecto no requiere claves de IA y nunca devuelve la lista de alumnos.
 */
const NOMBRE_HOJA = 'Intentos';
const ENCABEZADOS = ['ID de intento','Nombre o código','Curso','Paralelo','Actividad','Inicio del equipo',
  'Primer registro','Última recepción','Estado','Respondidas','Aciertos','Nota / 10','Premio',
  'Comodines','Bloqueos','Último bloqueo','Respuestas por pregunta','Revisión','Permiso docente'];
const PREMIOS = [0,1000,2000,5000,10000,25000,50000,100000,250000,500000,1000000];

function prepararRegistro() {
  const libro = SpreadsheetApp.getActiveSpreadsheet();
  if (!libro) throw new Error('Abre Extensiones > Apps Script desde tu hoja.');
  let hoja = libro.getSheetByName(NOMBRE_HOJA);
  if (hoja && hoja.getLastRow() > 0) {
    const fila = hoja.getRange(1,1,1,ENCABEZADOS.length).getValues()[0];
    if (fila.join('|') !== ENCABEZADOS.join('|')) {
      throw new Error('Ya existe una pestaña Intentos con otras columnas. Usa un libro nuevo.');
    }
  } else {
    if (!hoja) hoja = libro.insertSheet(NOMBRE_HOJA);
    hoja.getRange(1,1,1,ENCABEZADOS.length).setValues([ENCABEZADOS]);
  }
  hoja.getRange(1,1,1,ENCABEZADOS.length).setBackground('#25174c').setFontColor('#ffffff').setFontWeight('bold');
  hoja.getRange('S1').setBackground('#805306').setNote('Solo con estado BLOQUEADO. Selecciona REANUDAR o CERRAR. Pide al estudiante pulsar Comprobar permiso.');
  hoja.setFrozenRows(1);
  hoja.setRowHeight(1,32);
  [285,210,94,90,185,158,158,158,135,110,86,88,110,160,86,158,340,84,165].forEach((ancho,i)=>hoja.setColumnWidth(i+1,ancho));
  formatear_(hoja,2,hoja.getMaxRows()-1);
  PropertiesService.getScriptProperties().setProperty('LIBRO_CODIGO_MILLON',libro.getId());
  SpreadsheetApp.flush();
  libro.setActiveSheet(hoja);
}
function formatear_(hoja,fila,n) {
  if(n < 1)return;
  const lista = SpreadsheetApp.newDataValidation().requireValueInList(['REANUDAR','CERRAR'],true).setAllowInvalid(false).build();
  hoja.getRange(fila,19,n,1).setDataValidation(lista);
  hoja.getRange(fila,6,n,3).setNumberFormat('dd/MM/yyyy HH:mm:ss');
  hoja.getRange(fila,16,n,1).setNumberFormat('dd/MM/yyyy HH:mm:ss');
  hoja.getRange(fila,13,n,1).setNumberFormat('#,##0');
  hoja.getRange(fila,2,n,4).setNumberFormat('@');
}
function json_(obj){
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
function doGet(){
  return json_({servicio:'Código Millón',preparado:!!PropertiesService.getScriptProperties().getProperty('LIBRO_CODIGO_MILLON')});
}
function validar_(condicion){
  if(!condicion)throw new Error('Solicitud no válida.');
}
function texto_(valor,limite) {
  validar_(typeof valor==='string' && valor.trim().length && valor.length<=limite);
  const limpio=valor.replace(/[\u0000-\u001f\u007f]/g,' ').trim();
  validar_(limpio.length>0);
  // Los datos escritos por visitantes siempre deben tratarse como texto.
  return /^[=+@\-]/.test(limpio) ? "'"+limpio : limpio;
}
function validarRegistro_(d) {
  validar_(['EN CURSO','BLOQUEADO','FINALIZADO','CERRADO'].includes(d.estado));
  validar_(Number.isInteger(d.bloqueos) && d.bloqueos>=0 && d.bloqueos<=1000);
  validar_(Number.isSafeInteger(d.inicio) && d.inicio>0 && d.inicio<4102444800000);
  validar_(d.bloqueos===0 || (Number.isSafeInteger(d.ultimoBloqueo) && d.ultimoBloqueo>0 && d.ultimoBloqueo<4102444800000));
  validar_(!['BLOQUEADO','CERRADO'].includes(d.estado) || d.bloqueos>0);
  validar_(Array.isArray(d.ayudas) && d.ayudas.length<=3 && d.ayudas.every(a=>['mitad','pista','cambio'].includes(a)));
  validar_(Array.isArray(d.respuestas) && d.respuestas.length<=10);
  validar_(d.respuestas.every(r=>Array.isArray(r) && r.length===2 && r.every(i=>Number.isInteger(i)&&i>=1&&i<=4)));
  validar_((d.estado==='FINALIZADO')===(d.respuestas.length===10));
  validar_(['8.º EGB','9.º EGB','10.º EGB','1.º BGU','2.º BGU','3.º BGU'].includes(d.curso));
  validar_(/^(?:[A-H]|Único)$/.test(d.paralelo));
  texto_(d.nombre,70);texto_(d.actividad,70);
}
function doPost(e) {
  let bloqueo;
  try {
    validar_(e && e.postData && e.postData.contents && e.postData.contents.length<=4096);
    const d=JSON.parse(e.postData.contents);
    validar_(typeof d.id==='string' && /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(d.id));
    validar_(Number.isInteger(d.revision) && d.revision>0 && d.revision<10000);
    validar_(d.accion==='guardar' || d.accion==='permiso');
    if(d.accion==='guardar')validarRegistro_(d);
    const libroId=PropertiesService.getScriptProperties().getProperty('LIBRO_CODIGO_MILLON');
    validar_(libroId);
    const hoja=SpreadsheetApp.openById(libroId).getSheetByName(NOMBRE_HOJA);
    validar_(hoja);
    bloqueo=LockService.getScriptLock();
    if(!bloqueo.tryLock(15000))return json_({ok:false});
    const ultima=hoja.getLastRow();
    const coincidencia=ultima>1 ? hoja.getRange(2,1,ultima-1,1).createTextFinder(d.id).matchEntireCell(true).matchCase(true).findNext():null;
    const fila=coincidencia ? coincidencia.getRow():ultima+1;
    const anterior=coincidencia ? hoja.getRange(fila,1,1,ENCABEZADOS.length).getValues()[0]:null;
    const respuesta={ok:true,id:d.id,revision:d.revision};
    if(d.accion==='permiso') {
      validar_(anterior && anterior[8]==='BLOQUEADO' && anterior[17]===d.revision);
      respuesta.permiso=['REANUDAR','CERRAR'].includes(anterior[18])?anterior[18]:'';
      return json_(respuesta);
    }
    // La misma revisión no duplica filas ni borra un permiso ya concedido.
    if(anterior && anterior[17]>=d.revision)return json_(respuesta);
    if(anterior) {
      validar_(!['FINALIZADO','CERRADO'].includes(anterior[8]));
      validar_(d.bloqueos>=anterior[14] && d.respuestas.length>=anterior[9]);
      if(anterior[8]==='BLOQUEADO') {
        validar_(anterior[18]===(d.estado==='CERRADO'?'CERRAR':'REANUDAR'));
      }
    }
    if(fila>hoja.getMaxRows()){
      const limite=hoja.getMaxRows();
      hoja.insertRowsAfter(limite,200);
      formatear_(hoja,limite+1,200);
    }
    const ahora=new Date();
    const aciertos=d.respuestas.filter(r=>r[1]===1).length;
    const detalle=d.respuestas.map((r,i)=>'P'+(i+1)+'.'+r[0]+(r[1]===1?' ✓':' ✗ ('+r[1]+')')).join(' | ');
    const ayudas=d.ayudas.map(a=>({mitad:'50/50',pista:'Pista',cambio:'Cambio'})[a]).join(', ');
    const filaNueva=[d.id,texto_(d.nombre,70),d.curso,d.paralelo,texto_(d.actividad,70),new Date(d.inicio),
      anterior ? anterior[6] : ahora,ahora,d.estado,d.respuestas.length,aciertos,d.estado==='FINALIZADO'?aciertos:'',
      PREMIOS[aciertos],ayudas,d.bloqueos,d.bloqueos?new Date(d.ultimoBloqueo):'',detalle,d.revision,''];
    hoja.getRange(fila,1,1,ENCABEZADOS.length).setValues([filaNueva]);
    SpreadsheetApp.flush();
    return json_(respuesta);
  } catch (err) {
    // Nada de nombres, notas, mensajes internos ni direcciones privadas en la respuesta.
    return json_({ok:false});
  } finally {
    if(bloqueo && bloqueo.hasLock())bloqueo.releaseLock();
  }
}
