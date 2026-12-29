import {activities,activityById,levels,missions,missionById,worlds,worldById} from './catalog.js';
import {avatars,completed,fresh,loadState,newProject,nextActivity,record,stars,storageKey,suggested,validateSave,kinds} from './core.js';
import {$,$$,esc,heading,link,status,tones} from './ui.js';
import {projectPage,projectsPage} from './projects.js';
import {renderPlay} from './play.js';
import {familyPage,lockFamily} from './family.js';
import {playRecording,stopNarration} from './narration.js';
import {adventureHome,campPage,gamesPage,regionInfo,regionPage,stagePage,trail} from './adventure.js';
import {creditActivity,tickDay,today} from './quest.js';

const root=$('#main');
let state, bootError, memoryOnly=false;
try {({state,error:bootError}=loadState(localStorage));}
catch {
  memoryOnly=true;
  state=fresh();
  bootError='Puedes jugar, pero este navegador no permite guardar tu progreso.';
}
let lastSection='';
let installEvent;
let titleAudio;

function setState(next) {
  if(!validateSave(next)) return 'La partida supera el espacio previsto. Exporta una copia y revisa tus proyectos.';
  if(memoryOnly) {state=next;return '';}
  try {
    localStorage.setItem(storageKey,JSON.stringify(next));
    state=next;
    bootError='';
    return '';
  } catch {return 'El navegador no pudo guardar los cambios. Revisa si bloquea el almacenamiento local o si está lleno.';}
}

function withChanges(update) {
  const next=structuredClone(state);
  update(next);
  const error=setState(next);
  showPlayer();
  return error;
}
const adventure={get state(){return state;},change:withChanges};

function storeProject(next,project) {
  const previous=next.projects.findIndex(item=>item.id===project.id);
  if(previous<0) next.projects.push(project);
  else next.projects[previous]=project;
}

function play(activity,level,mission) {
  const step=mission?(state.missions[mission.id]??0):null;
  renderPlay(root,activity,level,{
    mission,brief:mission?.briefs[step],settings:state.profile,
    onFinish({independent,project,retries,hinted}){
      if(project && state.projects.length>=40) return {error:'El taller admite hasta 40 proyectos en esta versión.'};
      let coins=0;
      const error=withChanges(next=>{const first=!next.progress[activity.id]?.[level];record(next,activity.id,level,independent,mission?.id,{retries,hinted});if(project) storeProject(next,project);coins=creditActivity(next.game,activity.world,first);});
      return {error,coins,next:mission?'#/mision/'+mission.id:'#/mundo/'+activity.world};
    }
  });
}

function showPlayer() {
  $('[data-avatar]').textContent=state.profile.badge;
  $('[data-player]').textContent=state.profile.name||'Tu perfil';
  $('[data-coins]').textContent=state.game.coins;
}

function missionCards(list) {
  return '<div class="cards">'+list.map(mission=>{
    const count=state.missions[mission.id]??0;
    return '<article class="card mission-card" style="--world:'+mission.color+'"><span class="symbol" aria-hidden="true">'+mission.icon+'</span><h3>'+esc(mission.title)+'</h3><p>'+esc(mission.intro)+'</p><p class="meter-text">'+count+' de '+mission.steps.length+' etapas</p>'+link('#/mision/'+mission.id,count===mission.steps.length?'Ver misión completada':count?'Continuar misión':'Abrir misión')+'</article>';
  }).join('')+'</div>';
}

function home() {
  const next=nextActivity(state);
  const resumed=missions.find(m=>state.missions[m.id]>0&&state.missions[m.id]<m.steps.length);
  const featured=resumed??missions.find(m=>!state.missions[m.id])??missions[0];
  const count=completed(state);
  const missionUrl='#/mision/'+featured.id;
  const markers=worlds.map(world=>{
    const route='#/mundo/'+world.id;
    const tasks=activities.filter(a=>a.world===world.id);
    const visited=tasks.filter(a=>state.progress[a.id]).length;
    const {cleared,open}=regionInfo(state.game,world.id);
    return '<a class="map-world'+(cleared===15?' free':open?'':' foggy')+'" href="'+route+'" style="--world:'+world.color+'" aria-label="'+esc(world.label)+', '+cleared+' de 15 etapas y '+visited+' de '+tasks.length+' actividades">'+
      '<span class="world-pin" aria-hidden="true">'+world.icon+'</span><span class="world-label"><span class="world-name">'+esc(world.label)+'</span><span class="world-count">'+(cleared===15?'🔥':cleared+'/15')+'</span></span></a>';
  }).join('');
  root.innerHTML='<header class="hero"><div><p class="eyebrow">Atlas de Brújula</p><h1>Islas de la aventura</h1><p>'+(state.profile.name?'¡Hola, '+esc(state.profile.name)+'! ':'')+'La Niebla Gris ha apagado las islas. ¡Devuélveles la luz!</p></div></header>'+adventureHome(state)+
    '<div class="dashboard"><section class="atlas" aria-label="Atlas interactivo de los nueve mundos">'+markers+'</section>'+
    '<aside class="side" aria-label="Tu centro de operaciones"><a href="#/perfil" class="card pilot"><span class="avatar" aria-hidden="true">'+state.profile.badge+'</span><div><h2>'+esc(state.profile.name||'¿Quién juega?')+'</h2><p>'+(state.profile.name?'Perfil y sonido':'Pon tu nombre y elige personaje')+'</p></div></a>'+
    '<section class="card featured-card"><p class="eyebrow">'+(resumed?'Expedición en curso':'Expedición destacada')+'</p><h2>'+esc(featured.title)+'</h2><p>'+esc(featured.intro)+'</p>'+link(missionUrl,'Ver la expedición','atlas-link')+link('#/misiones','Todas las misiones','atlas-link')+'</section>'+
    '<section class="card"><h2>Tu progreso</h2><p class="atlas-progress"><strong>'+count+'</strong> de '+activities.length+' actividades</p><progress max="'+activities.length+'" value="'+count+'" aria-label="Actividades descubiertas"></progress>'+link('#/bitacora','Abrir la bitácora','atlas-link')+'</section></aside></div>'+
    '<h2 class="section-title">Un reto para empezar</h2><article class="card row spread"><div><h3>'+esc(next.title)+'</h3><p>'+esc(worldById[next.world].label)+' · '+esc(levels[suggested(state,next.id)])+'</p></div>'+link('#/jugar/'+next.id+'/'+suggested(state,next.id),'Jugar')+'</article>';
}

function worldPage(world) {
  const options=activities.filter(activity=>activity.world===world.id);
  root.innerHTML=link('#/','← Atlas','back')+heading('Isla',world.title,world.blurb)+trail(state,world.id)+
    '<h2 class="section-title">Retos de la isla</h2><div class="cards">'+options.map(a=>{
      const level=suggested(state,a.id), done=Object.keys(state.progress[a.id]??{}).length;
      return '<article class="card mission-card" style="--world:'+world.color+'"><span class="symbol" aria-hidden="true">'+world.icon+'</span><h2>'+esc(a.title)+'</h2><p>'+esc(a.skill)+'</p><p class="stars" role="img" aria-label="'+done+' de 3 estrellas">'+'★'.repeat(done)+'<span>'+'★'.repeat(3-done)+'</span></p><p class="meter-text">Nivel '+levels[level]+'</p>'+link('#/jugar/'+a.id+'/'+level,'Jugar','button primary')+'</article>';
    }).join('')+'</div>';
}

function missionPage(mission) {
  const step=state.missions[mission.id]??0;
  const current=activityById[mission.steps[step]];
  root.innerHTML=link('#/misiones','← Misiones','back')+heading('Expedición multidisciplinar',mission.title,mission.intro)+
    '<section class="panel narrow stack"><div class="row spread"><h2>'+ (current?'Plan de expedición':'Misión completada')+'</h2><span class="chip">'+step+' de '+mission.steps.length+' etapas</span></div>'+
    '<ol class="sort-list">'+mission.steps.map((id,i)=>'<li><div class="sort-item"><span>'+esc(activityById[id].title)+'</span><span class="chip">'+(i<step?'Completada':i===step?'Actual':'Pendiente')+'</span></div></li>').join('')+'</ol>'+
    (current?'<div>'+link('#/mision/'+mission.id+'/jugar/'+suggested(state,current.id),step?'Jugar siguiente etapa':'Empezar misión','button primary')+'</div>':'<p>Tu descubrimiento se ha guardado en la bitácora.</p>')+'</section>';
}

function logbook() {
  const discoveries=missions.filter(m=>state.missions[m.id]===m.steps.length);
  root.innerHTML=heading('Progreso','Bitácora','Consulta las actividades y descubrimientos que vas registrando.')+
    '<div class="cards"><section class="card"><h2>Actividades</h2><p>'+completed(state)+' de '+activities.length+' exploradas</p></section><section class="card"><h2>Niveles</h2><p>'+stars(state)+' de '+activities.length*3+' completados</p></section><section class="card"><h2>Misiones</h2><p>'+discoveries.length+' de '+missions.length+' completadas</p></section></div>'+
    '<h2 class="section-title">Colección de descubrimientos</h2>'+(discoveries.length?missionCards(discoveries):'<p>Completa una misión para añadir el primer descubrimiento.</p>')+
    '<h2 class="section-title">Práctica por habilidad</h2><div class="cards">'+activities.map(a=>{
      const entries=Object.values(state.progress[a.id]??{});
      const independent=entries.filter(entry=>entry.independent).length;
      const level=suggested(state,a.id);
      return '<article class="card"><h3>'+esc(a.skill)+'</h3><p>'+esc(a.title)+' · '+(entries.length?independent+' logros sin pista en '+entries.length+' niveles jugados':'Por explorar')+'</p>'+
        link('#/jugar/'+a.id+'/'+level,entries.length?'Seguir practicando':'Empezar')+'</article>';
    }).join('')+'</div>';
}

function profile() {
  const p=state.profile;
  root.innerHTML=heading('Personalización','Tu perfil')+'<div class="split narrow profile-layout"><section class="panel profile-portrait"><span class="avatar avatar-large" data-avatar-large aria-hidden="true">'+p.badge+'</span></section>'+
    '<section class="panel stack"><label>¿Cómo te llamas?<input data-pref="name" maxlength="20" autocomplete="off" placeholder="Tu nombre o un apodo" value="'+esc(p.name)+'"></label>'+
    '<fieldset><legend>Elige tu personaje</legend><div class="avatar-choices">'+Object.entries(avatars).map(([emoji,label])=>'<label class="option"><input type="radio" name="badge" class="sr" data-pref="badge" value="'+emoji+'" '+(p.badge===emoji?'checked':'')+' aria-label="'+label+'"><span aria-hidden="true">'+emoji+'</span></label>').join('')+'</div></fieldset>'+
    '<label>Color de la interfaz<select data-pref="accent">'+['menta','ámbar','lila'].map(a=>'<option '+(p.accent===a?'selected':'')+'>'+a+'</option>').join('')+'</select></label>'+
    '<fieldset class="vstack audio-settings"><legend>Sonido y voz</legend>'+Object.entries({voice:'Voz de la guía y lectura de consignas',sound:'Sonidos de confirmación',music:'Música de expedición en el atlas'}).map(([key,title])=>'<label class="option"><input type="checkbox" data-pref="'+key+'" '+(p[key]?'checked':'')+'>'+title+'</label>').join('')+'</fieldset>'+
    '<div class="row"><button type="button" data-voice-preview>Escuchar a la guía</button><button type="button" data-music-preview>Probar música</button></div><p class="feedback" data-message aria-live="polite"></p></section></div>';
  const message=$('[data-message]',root);
  for(const input of $$('[data-pref]',root)) input.onchange=()=>{
    const error=withChanges(next=>{next.profile[input.dataset.pref]=input.type==='checkbox'?input.checked:input.value.trim();});
    if(error) profile();
    document.body.dataset.accent=state.profile.accent;
    $('[data-avatar-large]',root).textContent=state.profile.badge;
    showPlayer();
    $('[data-message]',root).textContent=error||'¡Guardado!';
  };
  $('[data-voice-preview]',root).onclick=async()=>{
    message.textContent=await playRecording('muestra')?'Reproduciendo la voz grabada con ElevenLabs.':'El audio no se pudo reproducir.';
  };
  $('[data-music-preview]',root).onclick=()=>{message.textContent=atlasTheme()?'Reproduciendo la música de expedición.':'El audio no está disponible.';};
}

function atlasTheme(){return tones([0,-1,2,4,3,-1,2,1,0,-1,3,4,2,-1,1,0],.25,.04);}

// Devuelve true solo si ha empezado un día nuevo y se ha guardado.
function withDay() {
  return today()>state.game.last&&!withChanges(next=>tickDay(next.game));
}

function render(moveFocus=false) {
  const [route='',id,action,detail]=location.hash.slice(2).split('/');
  if(withDay()) return render(moveFocus);
  const section=route==='juegos'?'juegos':route==='isla'?'isla':route==='proyectos'||route==='crear'||route==='proyecto'?'proyectos':route==='bitacora'?'bitacora':!route||['mundo','jugar','misiones','mision','etapa','niebla'].includes(route)?'mapa':route;
  if(lastSection==='familia' && route!=='familia') lockFamily();
  lastSection=section;
  for(const tab of $$('[data-section]')) {
    if(tab.dataset.section===section) tab.setAttribute('aria-current','page');
    else tab.removeAttribute('aria-current');
  }
  stopNarration();
  showPlayer();
  document.body.dataset.accent=state.profile.accent;
  if(!route) home();
  else if(route==='mundo' && Object.hasOwn(worldById,id)) worldPage(worldById[id]);
  else if(route==='niebla') regionPage(root,state);
  else if(route==='etapa' && /^\d{1,3}$/.test(id)) stagePage(root,adventure,Number(id));
  else if(route==='juegos') gamesPage(root,adventure,id);
  else if(route==='isla') campPage(root,adventure);
  else if(route==='misiones') root.innerHTML=heading('Sala de expediciones','Misiones','Cada historia reúne cuatro etapas en distintos mundos.')+missionCards(missions);
  else if(route==='mision' && Object.hasOwn(missionById,id)) {
    const mission=missionById[id], stage=state.missions[id]??0;
    if(action==='jugar' && stage<mission.steps.length && /^[012]$/.test(detail)) play(activityById[mission.steps[stage]],Number(detail),mission);
    else missionPage(mission);
  } else if(route==='jugar' && Object.hasOwn(activityById,id) && /^[012]$/.test(action)) play(activityById[id],Number(action));
  else if(route==='proyectos') projectsPage(root,state);
  else if(route==='crear' && Object.hasOwn(kinds,id)) projectPage(root,newProject(id),project=>withChanges(next=>storeProject(next,project)));
  else if(route==='proyecto' && state.projects.some(p=>p.id===id)) projectPage(root,state.projects.find(p=>p.id===id),project=>withChanges(next=>storeProject(next,project)));
  else if(route==='bitacora') logbook();
  else if(route==='perfil') profile();
  else if(route==='familia') familyPage(root,state,setState,()=>render());
  else root.innerHTML=heading('Atlas','No encontramos esa página')+link('#/','Volver al atlas','button primary');
  if(bootError) root.insertAdjacentHTML('afterbegin','<p class="notice" role="status">'+esc(bootError)+'</p>');
  if(moveFocus){root.focus();window.scrollTo(0,0);}
}

$('.skip').onclick=event=>{event.preventDefault();root.focus();};
document.addEventListener('click',event=>{
  const atlas=event.target.closest('a[href="#/"]');
  if(atlas&&state.profile.music){window.clearTimeout(titleAudio);titleAudio=window.setTimeout(atlasTheme,50);}
});
window.addEventListener('hashchange',()=>render(true));
window.addEventListener('beforeinstallprompt',event=>{event.preventDefault();installEvent=event;$('#install').hidden=false;});
window.addEventListener('appinstalled',()=>{$('#install').hidden=true;installEvent=null;});
$('#install').onclick=async()=>{if(installEvent){await installEvent.prompt();installEvent=null;$('#install').hidden=true;}};
if('serviceWorker' in navigator) navigator.serviceWorker.register('./sw.js',{type:'module'}).catch(()=>status('El modo sin conexión no pudo activarse.'));
render();
