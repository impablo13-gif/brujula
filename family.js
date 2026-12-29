import {$,esc,heading,status} from './ui.js';
import {completed,derivePin,fresh,makeBackup,readBackup,stars} from './core.js';
import {activityById} from './catalog.js';
import {stages} from './quest.js';

const pinKey='brujula.pin.v1';
let unlockedUntil=0, failed=0, retryAt=0;

// Segundo toque en lugar de window.confirm, que algunos visores bloquean sin avisar.
function confirmed(button,question) {
  if(button.dataset.armed) {delete button.dataset.armed;return true;}
  const label=button.textContent;
  button.dataset.armed='1';
  button.textContent=question;
  status(question);
  window.setTimeout(()=>{delete button.dataset.armed;button.textContent=label;},6000);
  return false;
}

export function lockFamily() {unlockedUntil=0;}

function storedPin() {
  const raw=localStorage.getItem(pinKey);
  if(!raw) return null;
  const pin=JSON.parse(raw);
  if(!Array.isArray(pin.salt)||pin.salt.length!==16||!pin.salt.every(n=>Number.isInteger(n)&&n>=0&&n<=255)||!/^[a-f0-9]{64}$/.test(pin.hash)) throw Error('PIN incompatible');
  return pin;
}

export function familyPage(host,state,setState,refresh) {
  host.innerHTML='<div class="narrow">'+heading('Privacidad','Zona familiar','Gestiona una partida local de Brújula.')+'<section class="panel parent vstack"></section></div>';
  const content=$('.parent',host);
  let pin;
  try {pin=storedPin();} catch {content.innerHTML='<p class="notice">El PIN guardado no está disponible. Si tienes una copia válida, puedes abrir Brújula en otro perfil de navegador y restaurarla allí.</p>';return;}
  if(Date.now()>unlockedUntil || !pin) {
    content.innerHTML='<h2>'+(pin?'Introduce el PIN':'Configura un PIN familiar')+'</h2><p>El PIN protege estos controles en el uso cotidiano del dispositivo. Una persona con acceso al perfil del navegador puede gestionar sus datos directamente.</p><form class="vstack"><label>PIN de 4 a 8 cifras<input name="pin" inputmode="numeric" autocomplete="off" type="password" pattern="[0-9]{4,8}" maxlength="8" required></label>'+
      (pin?'':'<label>Repite el PIN<input name="confirm" inputmode="numeric" autocomplete="off" type="password" pattern="[0-9]{4,8}" maxlength="8" required></label>')+
      '<div><button class="primary">'+(pin?'Abrir zona familiar':'Guardar PIN')+'</button></div><p data-message class="feedback" aria-live="polite"></p></form>';
    const form=$('form',content), message=$('[data-message]',content), submit=$('button',form);
    form.onsubmit=async event=>{
      event.preventDefault();
      if(Date.now()<retryAt){message.textContent='Espera unos segundos antes de volver a probar.';return;}
      const value=form.elements.pin.value;
      if(!pin && value!==form.elements.confirm.value){message.textContent='Los dos PIN deben coincidir.';return;}
      submit.disabled=true;
      try {
        const salt=pin?.salt??Array.from(crypto.getRandomValues(new Uint8Array(16)));
        const hash=await derivePin(value,salt);
        if(!form.isConnected) return;
        if(pin && pin.hash!==hash){
          failed++;
          if(failed>=4) retryAt=Date.now()+15000;
          message.textContent='El PIN no coincide.';
          return;
        }
        if(!pin) localStorage.setItem(pinKey,JSON.stringify({salt,hash}));
        failed=0;retryAt=0;unlockedUntil=Date.now()+10*60*1000;
        refresh();
      } catch {
        message.textContent='Usa un navegador con almacenamiento local y acceso por localhost o HTTPS.';
      } finally {submit.disabled=false;}
    };
    return;
  }
  const practice=Object.entries(state.progress).map(([id,levels])=>{
    const rounds=Object.values(levels);
    return {title:activityById[id].title,hints:rounds.reduce((sum,r)=>sum+(r.hints??0),0),retries:rounds.reduce((sum,r)=>sum+(r.retries??0),0)};
  }).filter(activity=>activity.retries>=2||activity.hints>=2).sort((a,b)=>(b.retries+b.hints)-(a.retries+a.hints)).slice(0,4);
  content.innerHTML='<div class="row spread"><h2>Datos de la partida</h2><button type="button" data-lock>Cerrar zona familiar</button></div>'+
    '<p>'+completed(state)+' actividades jugadas · '+stars(state)+' niveles completados · '+state.projects.length+' proyectos.</p>'+
    (practice.length?'<h3>Ideas para repasar juntos</h3><ul class="info-list">'+practice.map(activity=>'<li>'+esc(activity.title)+' · '+activity.retries+' reintentos y '+activity.hints+' rondas con pista. Preguntad qué estrategia le ayudó.</li>').join('')+'</ul>':'')+
    '<h2>Aventura</h2><p>'+state.game.stages.length+' de '+stages.length+' etapas superadas en '+state.game.days+(state.game.days===1?' día':' días')+' de juego.</p>'+
    '<label>Etapas nuevas por día de juego<select data-pace>'+[[5,'5 al día (unos 30 días)'],[10,'10 al día (unos 15 días)'],[stages.length,'Todas abiertas']].map(([n,label])=>'<option value="'+n+'" '+(n===state.game.pace?'selected':'')+'>'+label+'</option>').join('')+'</select></label><p>Los juegos libres, los retos y el taller están siempre abiertos. Faltar un día no quita nada.</p>'+
    '<h2>Copia y privacidad</h2><p>Se guardan las preferencias, el progreso, las misiones y las creaciones en el navegador. La copia contiene esos datos y puede conservarse fuera del navegador.</p>'+
    (window.claude?'':'<div class="row"><button type="button" class="primary" data-export>Exportar copia</button></div>')+ // claude.ai bloquea las descargas
    '<div class="vstack"><label>Selecciona una copia de Brújula<input type="file" accept=".json,application/json" data-import></label><div><button type="button" data-restore disabled>Restaurar copia</button></div></div>'+
    '<div><button type="button" data-delete class="danger">Borrar partida de este dispositivo</button></div>'+
    '<p data-message class="feedback" aria-live="polite"></p>';
  const notice=$('[data-message]',content), file=$('[data-import]',content), restore=$('[data-restore]',content);
  const stillOpen=()=>{if(Date.now()<=unlockedUntil)return true;refresh();return false;};
  $('[data-pace]',content).onchange=event=>{
    if(!stillOpen()) return;
    const next=structuredClone(state);
    next.game.pace=Number(event.target.value);
    const error=setState(next);
    if(error) notice.textContent=error;
    else {status('Ritmo cambiado.');refresh();}
  };
  $('[data-lock]',content).onclick=()=>{lockFamily();refresh();};
  const exporter=$('[data-export]',content);
  if(exporter) exporter.onclick=()=>{
    if(!stillOpen()) return;
    const url=URL.createObjectURL(new Blob([makeBackup(state)],{type:'application/json'}));
    const a=document.createElement('a');
    a.href=url;a.download='brujula-copia.json';a.click();window.setTimeout(()=>URL.revokeObjectURL(url),2000);
    notice.textContent='Copia preparada para descargar.';
  };
  file.onchange=()=>{restore.disabled=!file.files.length;};
  restore.onclick=async ()=>{
    if(!stillOpen()||!file.files.length||!confirmed(restore,'¿Sustituir la partida actual? Pulsa otra vez')) return;
    restore.disabled=true;
    try {
      if(file.files[0].size>16000000) throw Error('La copia supera el límite de tamaño.');
      const incoming=readBackup(await file.files[0].text());
      if(!content.isConnected||!stillOpen()) return;
      const error=setState(incoming);
      if(error){notice.textContent=error;return;}
      status('Copia restaurada.');
      refresh();
    } catch (error) {notice.textContent='No se pudo restaurar. '+error.message;}
    finally {restore.disabled=!file.files.length;}
  };
  $('[data-delete]',content).onclick=event=>{
    if(!stillOpen()||!confirmed(event.currentTarget,'¿Borrar todo? Pulsa otra vez')) return;
    const error=setState(fresh());
    if(error){notice.textContent=error;return;}
    status('Partida eliminada de este dispositivo.');
    refresh();
  };
}
