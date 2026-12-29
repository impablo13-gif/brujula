import {$,$$,esc,link,heading,robotEditor,status,tones} from './ui.js';
import {colors,kinds,newProject,robotBoard,validProject} from './core.js';

const artKinds=['dibujo','comic','mapa','diseno'];
const dateFormat=new Intl.DateTimeFormat('es-ES',{dateStyle:'medium'});
const notes=['Silencio','Do','Re','Mi','Sol','La'];

export function projectsPage(host,state) {
  const projects=[...state.projects].sort((a,b)=>b.updated.localeCompare(a.updated));
  host.innerHTML=heading('Taller','Tus proyectos','Empieza algo nuevo o vuelve a lo que dejaste a medias.')+
    '<section class="panel"><h2>Crear un proyecto</h2><div class="row">'+Object.entries(kinds).map(([id,title])=>link('#/crear/'+id,title)).join('')+'</div></section>'+
    '<h2 class="section-title">Tus creaciones</h2>'+
    (projects.length?'<div class="row project-filters"><label>Buscar<input type="search" data-project-search placeholder="Nombre o descripción"></label><label>Tipo<select data-project-kind><option value="">Todos los tipos</option>'+
      Object.entries(kinds).map(([id,title])=>'<option value="'+id+'">'+title+'</option>').join('')+'</select></label><label>Estado<select data-project-state><option value="">Todos los estados</option><option value="borrador">Borrador</option><option value="terminado">Terminado</option></select></label></div><p data-project-count role="status"></p>':'')+
    '<div class="cards" data-projects></div>';
  const grid=$('[data-projects]',host);
  if(!projects.length){
    grid.innerHTML='<p>Aquí aparecerán las creaciones que guardes.</p>';
    return;
  }
  const search=$('[data-project-search]',host);
  const kind=$('[data-project-kind]',host);
  const projectState=$('[data-project-state]',host);
  const count=$('[data-project-count]',host);
  const normalize=value=>value.normalize('NFD').replace(/\p{Diacritic}/gu,'').toLowerCase();
  function filter(){
    const query=normalize(search.value.trim());
    const matches=projects.filter(p=>
      (!kind.value||p.kind===kind.value) && (!projectState.value||p.status===projectState.value) &&
      normalize(p.title+' '+p.description).includes(query)
    );
    count.textContent=matches.length===1?'1 proyecto':matches.length+' proyectos';
    grid.innerHTML=matches.map(p=>'<article class="card"><p class="eyebrow">'+kinds[p.kind]+'</p><h3>'+esc(p.title)+'</h3><p>'+esc(p.description || dateFormat.format(new Date(p.updated)))+'</p><p>'+esc(p.status==='borrador'?'Borrador':'Terminado')+'</p>'+
      link('#/proyecto/'+p.id,'Continuar editando')+'</article>').join('')||'<p>No hay proyectos que coincidan con los filtros.</p>';
  }
  search.oninput=kind.onchange=projectState.onchange=filter;
  filter();
}

export function projectPage(host,project,save) {
  host.innerHTML='<div class="narrow">'+link('#/proyectos','← Taller','back')+heading(kinds[project.kind],project.title || 'Nuevo proyecto')+'<section class="panel editor"></section></div>';
  showEditor($('.editor',host),project,save);
}

export function showEditor(host,original,onSave,goal='') {
  const draft=structuredClone(original);
  draft.title ||= goal;
  host.innerHTML='<form class="vstack"><div class="split"><label>Nombre<input name="title" maxlength="70" required value="'+esc(draft.title)+'"></label><label>Estado<select name="status"><option value="borrador">Borrador</option><option value="terminado" '+(draft.status==='terminado'?'selected':'')+'>Terminado</option></select></label></div><label>Descripción<textarea maxlength="220" name="description">'+esc(draft.description)+'</textarea></label><div class="stack" data-tool></div><div class="row"><button type="submit" class="primary">'+(goal?'Guardar y completar':'Guardar proyecto')+'</button></div><p data-save-message class="feedback" aria-live="polite"></p></form>';
  const tool=$('[data-tool]',host), form=$('form',host), feedback=$('[data-save-message]',host);
  if(artKinds.includes(draft.kind)) drawing(tool,draft.kind,draft.content);
  else if(draft.kind==='programa') robotEditor(tool,robotBoard,draft.content,commands=>draft.content=commands);
  else if(draft.kind==='musica') music(tool,draft.content);
  else {
    const guidance=draft.kind==='historia'?'Imagina quién inicia la aventura, qué problema encuentra y qué cambia al resolverlo.':'Anota tu pregunta, predicción, observaciones y conclusión.';
    tool.innerHTML='<p>'+guidance+'</p><label>'+kinds[draft.kind]+'<textarea class="text-work" name="text" maxlength="12000">'+esc(draft.content)+'</textarea></label>';
    $('[name=text]',tool).oninput=event=>{draft.content=event.target.value;};
  }
  form.onsubmit=event=>{
    event.preventDefault();
    draft.title=form.elements.title.value.trim();
    draft.description=form.elements.description.value.trim();
    draft.status=form.elements.status.value;
    draft.updated=new Date().toISOString();
    if(goal && (artKinds.includes(draft.kind)?!draft.content.length:draft.kind==='musica'?draft.content.every(n=>n<0):typeof draft.content==='string'&&!draft.content.trim())) {
      feedback.textContent='Haz una primera prueba en el editor para completar la actividad.';
      return;
    }
    if(!validProject(draft)) {feedback.textContent='Revisa el nombre y el contenido del proyecto.';return;}
    const issue=onSave(structuredClone(draft));
    if(issue) {feedback.classList.remove('good');feedback.textContent=issue;return;}
    feedback.classList.add('good');
    feedback.textContent='Proyecto guardado en este dispositivo.';
  };
}

export function activityProject(host,kind,title,onSave){
  showEditor(host,newProject(kind),onSave,title);
}

function music(host,sequence) {
  host.innerHTML='<div class="music">'+sequence.map((note,index)=>'<label>Paso '+(index+1)+'<select data-note="'+index+'">'+notes.map((name,i)=>'<option value="'+(i-1)+'" '+(i-1===note?'selected':'')+'>'+name+'</option>').join('')+'</select></label>').join('')+'</div><div class="row"><button type="button" data-play>Escuchar composición</button><button type="button" data-clear>Silenciar todos los pasos</button></div><p data-audio-result aria-live="polite"></p>';
  const selects=$$('[data-note]',host);
  for(const select of selects) select.onchange=()=>{sequence[Number(select.dataset.note)]=Number(select.value);};
  $('[data-play]',host).onclick=()=>{$('[data-audio-result]',host).textContent=sequence.every(note=>note<0)?'Añade alguna nota para escuchar el motivo.':tones(sequence)?'Reproduciendo los ocho pasos.':'El audio no está disponible en este navegador.';};
  $('[data-clear]',host).onclick=()=>{sequence.fill(-1);for(const select of selects) select.value='-1';status('Todos los pasos están en silencio.');};
}

function drawing(host,kind,strokes) {
  const instructions={dibujo:'Dibuja libremente.',comic:'Tres viñetas para contar una escena de principio a fin.',mapa:'La cuadrícula y la rosa de los vientos te ayudan a planear una ruta.',diseno:'Usa la cuadrícula para alinear y repetir formas.'};
  host.innerHTML='<p>'+instructions[kind]+'</p><div class="row" aria-label="Colores">'+colors.slice(0,10).map((color,i)=>'<button type="button" class="swatch" data-color="'+i+'" aria-pressed="'+(i===0)+'" aria-label="'+['Rojo','Naranja','Amarillo','Verde','Azul','Violeta','Rosa','Marrón','Negro','Blanco'][i]+'"><span style="background:'+color+'"></span></button>').join('')+'</div><div class="row"><button type="button" data-width>Trazo fino</button><button type="button" data-undo>Deshacer trazo</button></div><canvas class="paint" width="800" height="480" tabindex="0" aria-label="Lienzo. Flechas para mover el pincel, espacio para activar o levantar el trazo."></canvas><p>También puedes usar las flechas y la barra espaciadora para dibujar.</p>';
  const canvas=$('canvas',host), ctx=canvas.getContext('2d');
  let active=null, color=colors[0], width=6, cursor=[.5,.5], keyboardStroke=false, pointer=null;
  function paint() {
    ctx.fillStyle=kind==='comic'?'#ffe9a8':'#fffdf5';
    ctx.fillRect(0,0,800,480);
    ctx.strokeStyle=kind==='comic'?'#111827':'#c9c3e8';
    ctx.lineWidth=kind==='comic'?5:1;
    ctx.beginPath();
    if(kind==='comic') {
      for(let i=0;i<3;i++) {
        ctx.fillStyle='#fff';ctx.fillRect(12+i*264,14,248,452);
        ctx.fillStyle='#111827';ctx.fillRect(12+i*264,14,248,30);
        ctx.fillStyle='#ffd23f';ctx.font='bold 17px system-ui';ctx.fillText(['1 · Principio','2 · Nudo','3 · Final'][i],22+i*264,36);
        ctx.rect(12+i*264,14,248,452);
      }
    } else if (kind==='mapa' || kind==='diseno') {
      for(let x=0;x<=800;x+=40){ctx.moveTo(x,0);ctx.lineTo(x,480);}
      for(let y=0;y<=480;y+=40){ctx.moveTo(0,y);ctx.lineTo(800,y);}
    }
    ctx.stroke();
    if(kind==='mapa') {
      ctx.fillStyle='#364555';ctx.font='22px system-ui';ctx.fillText('↑ N',725,40);
    }
    for(const stroke of strokes) {
      ctx.strokeStyle=ctx.fillStyle=stroke.color;
      ctx.lineWidth=stroke.width;
      ctx.lineCap=ctx.lineJoin='round';
      ctx.beginPath();
      const [[x,y],...rest]=stroke.points;
      if(!rest.length) {ctx.arc(x*800,y*480,stroke.width/2,0,Math.PI*2);ctx.fill();continue;}
      ctx.moveTo(x*800,y*480);
      for(const [a,b] of rest) ctx.lineTo(a*800,b*480);
      ctx.stroke();
    }
    if(document.activeElement===canvas && pointer===null) {
      ctx.strokeStyle='#17233d';ctx.lineWidth=2;ctx.strokeRect(cursor[0]*800-6,cursor[1]*480-6,12,12);
    }
  }
  const clamp=n=>Math.min(1,Math.max(0,n));
  function point(event){
    const rect=canvas.getBoundingClientRect();
    return [clamp((event.clientX-rect.left)/rect.width),clamp((event.clientY-rect.top)/rect.height)];
  }
  function start(pointValue){
    if(strokes.length>=160) {status('El lienzo alcanzó el límite de trazos. Puedes deshacer el último.');return null;}
    const stroke={color,width,points:[pointValue]};
    strokes.push(stroke);
    return stroke;
  }
  function extend(pointValue){
    if(!active) return;
    if(active.points.length>=200) active=start(active.points.at(-1));
    active?.points.push(pointValue);
  }
  canvas.onpointerdown=event=>{
    if(pointer!==null || event.button!==0) return;
    pointer=event.pointerId;canvas.setPointerCapture(pointer);
    keyboardStroke=false;active=start(point(event));paint();
  };
  canvas.onpointermove=event=>{if(pointer===event.pointerId){extend(point(event));paint();}};
  canvas.onlostpointercapture=()=>{pointer=null;active=null;paint();};
  canvas.onkeydown=event=>{
    const deltas={ArrowLeft:[-.025,0],ArrowRight:[.025,0],ArrowUp:[0,-.04],ArrowDown:[0,.04]};
    if(event.key===' ') {
      event.preventDefault();
      keyboardStroke=!keyboardStroke;
      active=keyboardStroke?start(cursor):null;
      status(keyboardStroke?'Pincel sobre el lienzo.':'Pincel levantado.');
    } else if(deltas[event.key]) {
      event.preventDefault();
      cursor=cursor.map((n,i)=>clamp(n+deltas[event.key][i]));
      if(keyboardStroke) extend(cursor);
    }
    paint();
  };
  canvas.onfocus=paint;
  canvas.onblur=()=>{keyboardStroke=false;active=null;paint();};
  for(const button of $$('[data-color]',host)) button.onclick=()=>{
    color=colors[Number(button.dataset.color)];
    for(const other of $$('[data-color]',host)) other.setAttribute('aria-pressed',String(other===button));
  };
  $('[data-width]',host).onclick=event=>{width=width===6?15:6;event.currentTarget.textContent=width===6?'Trazo fino':'Trazo grueso';};
  $('[data-undo]',host).onclick=()=>{strokes.pop();paint();status('Último trazo deshecho.');};
  paint();
}
