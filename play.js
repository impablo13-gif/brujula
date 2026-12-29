import {$,$$,board,confetti,coordinate,esc,link,robotEditor,status,tones} from './ui.js';
import {sameSet,shuffled} from './core.js';
import {levels,worldById,missionVariants} from './catalog.js';
import {activityProject} from './projects.js';
import {playRecording,readInstruction,stopNarration} from './narration.js';
import {gameGuide,places} from './game-guide.js';
import {labScene} from './lab.js';

export function renderPlay(host,activity,level,context) {
  const {mission,brief,settings,onFinish}=context;
  const variant=(missionVariants[mission?.id]?.[activity.id]??activity.variants)[level];
  const base=mission?'#/mision/'+mission.id+'/jugar/':'#/jugar/'+activity.id+'/';
  const fallback=mission?'#/mision/'+mission.id:'#/mundo/'+activity.world;
  let hinted=false, retries=0, done=false;
  const world=worldById[activity.world];
  const guide=gameGuide(activity);
  const title='Cómo jugar';
  const soundIcon='<span aria-hidden="true" class="guide-sound">♫</span>';
  host.innerHTML='<div class="game-shell" data-world="'+world.id+'" style="--game-accent:'+world.color+'">'+
    link(fallback,mission?'Volver a '+mission.title:'Volver a '+world.label,'back')+
    '<header class="game-stage'+(activity.id==='humedal'?' wetland-stage':'')+'">'+
      '<div class="game-stage-copy"><p class="eyebrow">'+esc(world.label)+'</p><h1 class="play-title">'+esc(activity.title)+'</h1><p>'+esc(guide.objective)+'</p>'+
      '<div class="row"><button type="button" class="primary" data-start>Empezar el reto</button><button type="button" class="guide-voice" data-voice>'+soundIcon+' Escuchar cómo jugar</button></div><p class="guide-audio-status" data-voice-status role="status" hidden></p></div></header>'+
    '<div class="game-layout"><section class="panel play stack" aria-labelledby="round-heading">'+
      '<div class="round-top"><h2 id="round-heading" tabindex="-1">Tu reto</h2><label class="round-level">Nivel <select aria-label="Dificultad" data-level>'+levels.map((name,i)=>'<option value="'+i+'" '+(i===level?'selected':'')+'>'+name+'</option>').join('')+'</select></label></div>'+
      (brief?'<p class="notice">'+esc(brief)+'</p>':'')+
      '<p class="prompt">'+esc(variant.prompt)+'</p><div class="round-tools"><button type="button" class="quiet" data-read-task>Escuchar el enunciado</button><button type="button" class="quiet" data-hint aria-expanded="false">Dame una pista</button></div>'+
      (activity.id==='humedal'?'<section class="panel field-notes" aria-labelledby="field-notes-title"><h2 id="field-notes-title">Notas de campo</h2><p>Elige un lugar para observar.</p><div class="field-points">'+
        places.map(place=>'<button type="button" data-place="'+place.id+'" aria-pressed="false">'+esc(place.name)+'</button>').join('')+'</div><p class="field-observation" data-field-note aria-live="polite" hidden></p></section>':'')+
      '<p data-hint-message class="notice" role="status" hidden></p><div data-interaction></div><div class="feedback" data-feedback aria-live="polite"></div><div data-actions class="row"></div>'+
    '</section><aside class="game-support"><section class="panel game-guide"><h2>'+title+'</h2><ol>'+
      guide.steps.map(step=>'<li>'+esc(step)+'</li>').join('')+'</ol></section>'+
    '</aside></div></div>';
  const plate=$('[data-interaction]',host), feedback=$('[data-feedback]',host);
  $('[data-level]',host).onchange=event=>{location.hash=base+event.target.value;};
  $('[data-hint]',host).onclick=event=>{
    hinted=true;
    const hint=$('[data-hint-message]',host);
    hint.hidden=!hint.hidden;
    hint.textContent=variant.hint;
    event.currentTarget.setAttribute('aria-expanded',String(!hint.hidden));
  };
  $('[data-start]',host).onclick=()=>$('#round-heading',host).focus();
  let activeGuide=false;
  const guideButton=$('[data-voice]',host);
  const voiceStatus=$('[data-voice-status]',host);
  function guideEnded() {
    activeGuide=false;
    guideButton.innerHTML=soundIcon+' Escuchar cómo jugar';
  }
  guideButton.onclick=async()=>{
    if(activeGuide){stopNarration();guideEnded();return;}
    activeGuide=true;
    guideButton.textContent='Detener explicación';
    voiceStatus.hidden=true;
    const played=await readInstruction('guia-'+activity.id,guide.text,guideEnded);
    if(!played&&activeGuide){
      guideEnded();
      voiceStatus.textContent='Puedes leer los pasos en Cómo jugar.';
      voiceStatus.hidden=false;
    }
  };
  $('[data-read-task]',host).onclick=async event=>{
    const button=event.currentTarget;
    const id=mission?mission.id+'-'+activity.id+'-'+level:activity.id+'-'+level;
    if(!await readInstruction(id,[brief,variant.prompt].filter(Boolean).join(' '))&&button.isConnected) feedback.textContent='Este dispositivo no tiene voz en español. Puedes leer el enunciado aquí arriba.';
  };
  for(const button of $$('[data-place]',host)) button.onclick=()=>{
    for(const point of $$('[data-place]',host)) point.setAttribute('aria-pressed',String(point===button));
    const place=places.find(item=>item.id===button.dataset.place);
    const note=$('[data-field-note]',host);
    note.textContent=place.notes[level];
    note.hidden=false;
  };

  function finish(ok, message, project) {
    if(done) return '';
    if(!ok) {
      retries++;
      feedback.textContent=message;
      if(settings.voice&&retries===1) void playRecording('intento');
      return '';
    }
    const result=onFinish({independent:!hinted&&retries===0, retries, hinted, project});
    if(result.error) {
      feedback.textContent=result.error;
      return result.error;
    }
    done=true;
    feedback.classList.add('good');
    feedback.innerHTML='<strong>Actividad completada</strong><p class="stars" role="img" aria-label="Nivel '+(level+1)+' superado">'+'★'.repeat(level+1)+'<span>'+'★'.repeat(2-level)+'</span></p><p>'+esc(variant.feedback)+'</p>'+(result.coins?'<p>✨ +'+result.coins+' chispas</p>':'');
    confetti(feedback);
    for(const element of $$('button,input,select,textarea',plate)) element.disabled=true;
    $('#main [data-hint]').disabled=true;
    const actions=$('[data-actions]',host);
    actions.innerHTML=link(result.next,mission?'Volver a la misión':'Volver al mundo','button primary')+
      (!mission && level<2?link(base+(level+1),'Probar '+levels[level+1]):'');
    $('.primary',actions).focus();
    if(settings.voice) void playRecording('acierto');
    else if(settings.sound) tones([2,4,5],.15);
    return '';
  }

  switch(activity.type) {
    case 'choice':
      if(activity.id==='laboratorio-fuerzas') {
        plate.innerHTML='<div data-lab></div><div data-quiz></div>';
        labScene($('[data-lab]',plate),{level});
        options($('[data-quiz]',plate),variant,false,finish);
      } else options(plate,variant,false,finish);
      break;
    case 'chart': chart(plate,variant,finish);break;
    case 'pairs': match(plate,variant,finish);break;
    case 'evidence': options(plate,variant,true,finish);break;
    case 'order': sequence(plate,variant,finish);break;
    case 'fraction': fraction(plate,variant,finish);break;
    case 'grid': gridChoice(plate,variant,finish);break;
    case 'robot':
      robotEditor(plate,variant,variant.initial??[],()=>{},result=>{if(result.reached) finish(true);else retries++;},level>0);
      break;
    case 'experiment': experiment(plate,variant,finish);break;
    case 'maker': activityProject(plate,variant.kind,activity.title,project=>finish(true,'',project));break;
  }
}

function options(host,variant,multi,finish) {
  const order=shuffled(variant.options.map((_,i)=>i));
  host.innerHTML='<form class="vstack"><fieldset><legend>'+ (multi?'Selecciona exactamente dos evidencias':'Elige una respuesta')+'</legend><div class="answers">'+order.map(i=>'<label class="option"><input type="'+(multi?'checkbox':'radio')+'" name="answer" value="'+i+'" '+(multi?'':'required')+'>'+esc(variant.options[i])+'</label>').join('')+'</div></fieldset><div><button class="primary">Comprobar</button></div></form>';
  $('form',host).onsubmit=event=>{
    event.preventDefault();
    const selected=new FormData(event.currentTarget).getAll('answer').map(Number);
    if(multi&&selected.length!==variant.answer.length){$('[data-feedback]').textContent='Tienes '+selected.length+(selected.length===1?' pista marcada':' pistas marcadas')+'. Marca exactamente dos.';return;}
    const valid=multi?sameSet(selected,variant.answer):selected[0]===variant.answer;
    finish(valid,multi?'La combinación aún no sostiene la conclusión. Relee la escena y compara el papel de cada pista.':'Prueba otra vez. Puedes abrir una pista y revisar los datos de la consigna.');
  };
}

function sequence(host,variant,finish){
  let items=shuffled(variant.items);
  host.innerHTML='<div class="vstack"><ol class="sort-list"></ol><div class="row"><button type="button" class="primary" data-check>Comprobar orden</button><button type="button" data-shuffle>Mezclar de nuevo</button></div></div>';
  const list=$('ol',host);
  function show() {
    list.innerHTML=items.map((label,i)=>'<li><div class="sort-item"><span>'+(i+1)+'. '+esc(label)+'</span><div class="row"><button type="button" data-index="'+i+'" data-dir="-1" aria-label="Subir '+esc(label)+'" '+(i===0?'disabled':'')+'>↑</button><button type="button" data-index="'+i+'" data-dir="1" aria-label="Bajar '+esc(label)+'" '+(i===items.length-1?'disabled':'')+'>↓</button></div></div></li>').join('');
  }
  list.onclick=event=>{
    const button=event.target.closest('button');
    if(!button) return;
    const i=Number(button.dataset.index), dir=Number(button.dataset.dir), next=i+dir;
    [items[i],items[next]]=[items[next],items[i]];
    show();
    const selector='[data-index="'+next+'"]';
    (list.querySelector(selector+'[data-dir="'+dir+'"]:enabled')??list.querySelector(selector+':enabled')).focus();
    status(items[next]+' ocupa la posición '+(next+1)+'.');
  };
  $('[data-check]',host).onclick=()=>finish(items.every((item,i)=>item===variant.items[i]),'Revisa el orden. Busca primero las dos pistas cuya relación sea más clara.');
  $('[data-shuffle]',host).onclick=()=>{items=shuffled(variant.items);show();};
  show();
}

function fraction(host,variant,finish){
  host.innerHTML='<form class="vstack"><fieldset><legend>Piezas iguales del puente</legend><div class="bridge"><span class="cliff" aria-hidden="true">🏰</span><div class="fraction planks">'+Array.from({length:variant.parts},(_,i)=>'<label class="option"><input type="checkbox" name="piece" aria-label="Pieza '+(i+1)+'">'+(i+1)+'</label>').join('')+'</div><span class="cliff" aria-hidden="true">⛺</span></div></fieldset><p data-count role="status">0 de '+variant.parts+' piezas activas.</p><div><button class="primary">Comprobar puente</button></div></form>';
  const form=$('form',host);
  const count=()=>new FormData(form).getAll('piece').length;
  form.onchange=()=>{$('[data-count]',host).textContent=count()+' de '+variant.parts+' piezas activas.';};
  form.onsubmit=event=>{event.preventDefault();finish(count()===variant.answer,'Esa cantidad representa '+count()+'/'+variant.parts+'. Puedes cambiar las piezas activas.');};
}

function gridChoice(host,variant,finish){
  host.innerHTML='<div class="vstack"><div data-select-board>'+board(variant,[],null,true)+'</div><p data-destination role="status">Marca una casilla de llegada.</p><div><button class="primary" disabled>Comprobar destino</button></div></div>';
  const check=$('.primary',host);
  let point;
  $('[data-select-board]',host).onclick=event=>{
    const cell=event.target.closest('[data-cell]');
    if(!cell) return;
    const i=Number(cell.dataset.cell);
    point=[i%5,Math.floor(i/5)];
    for(const button of $$('[data-cell]',host)) button.setAttribute('aria-pressed',String(button===cell));
    $('[data-destination]',host).textContent='Has marcado '+coordinate(point)+'.';
    check.disabled=false;
  };
  check.onclick=()=>finish(point.every((n,i)=>n===variant.answer[i]),'La ruta no termina ahí. Vuelve a la salida y sigue la consigna paso a paso.');
}

function experiment(host,variant,finish){
  host.innerHTML='<form class="vstack"><div class="answers">'+variant.items.map((item,i)=>'<fieldset><legend>'+esc(item)+'</legend><label class="option"><input type="radio" name="item'+i+'" value="1" required> Flotará</label><label class="option"><input type="radio" name="item'+i+'" value="0" required> Se hundirá</label></fieldset>').join('')+'</div><div><button class="primary">Probar en agua</button></div></form><div class="stack" data-observation></div>';
  const form=$('form',host);
  form.onsubmit=event=>{
    event.preventDefault();
    const data=new FormData(form);
    const predictions=variant.items.map((_,i)=>data.get('item'+i)==='1');
    const changes=predictions.filter((value,i)=>value!==variant.answer[i]).length;
    for(const control of $$('button,input',form)) control.disabled=true;
    const block=$('[data-observation]',host);
    block.innerHTML='<div class="panel"><h3>Observación del modelo</h3><ul class="info-list">'+variant.items.map((item,i)=>'<li>'+esc(item)+' · '+(variant.answer[i]?'flota':'se hunde')+'</li>').join('')+'</ul><p>'+(changes?'Hay '+changes+' diferencia'+(changes===1?'':'s')+' con tu predicción.':'Tus predicciones coinciden con la observación.')+' '+esc(variant.feedback)+'</p></div><form class="vstack"><label>¿Cuántas predicciones cambiarías tras observar?<select required><option value="">Elige una cantidad</option><option>0</option><option>1</option><option>2</option></select></label><div><button class="primary">Registrar observación</button></div></form>';
    const observation=$('form',block);
    $('select',block).focus();
    observation.onsubmit=e=>{e.preventDefault();finish(Number($('select',block).value)===changes,'Compara cada predicción marcada con el resultado del modelo.');};
  };
}

function chart(host,variant,finish) {
  const peak=Math.max(...variant.values);
  host.innerHTML='<ul class="data-chart" aria-label="Datos de observación">'+variant.labels.map((label,i)=>
    '<li><span>'+esc(label)+'</span><span class="data-track" aria-hidden="true"><span style="width:'+(100*variant.values[i]/peak)+'%"></span></span><strong>'+variant.values[i]+'</strong></li>'
  ).join('')+'</ul><div data-chart-choices></div>';
  options($('[data-chart-choices]',host),variant,false,finish);
}

function match(host,variant,finish) {
  const choices=shuffled(variant.pairs.map((_,i)=>i));
  host.innerHTML='<form class="vstack"><fieldset class="vstack"><legend>Relaciona cada pista con una opción</legend>'+
    variant.pairs.map(([label],i)=>'<label class="pair-row"><span>'+esc(label)+'</span><select name="pair'+i+'" required><option value="">Elige una opción</option>'+
      choices.map(j=>'<option value="'+j+'">'+esc(variant.pairs[j][1])+'</option>').join('')+'</select></label>').join('')+
    '</fieldset><div><button class="primary">Comprobar relaciones</button></div></form>';
  const form=$('form',host);
  form.onsubmit=event=>{
    event.preventDefault();
    const wrong=$$('select',form).filter((select,i)=>Number(select.value)!==i);
    for(const select of $$('select',form)) {
      if(wrong.includes(select)) select.setAttribute('aria-invalid','true');
      else select.removeAttribute('aria-invalid');
    }
    finish(!wrong.length,wrong.length===1?'Queda una relación por revisar.':'Quedan '+wrong.length+' relaciones por revisar.');
    wrong[0]?.focus();
  };
  form.onchange=event=>event.target.removeAttribute('aria-invalid');
}