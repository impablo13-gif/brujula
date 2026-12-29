import {$,$$,status} from './ui.js';

const ramps=[
  {id:'suave',label:'Suave',deg:15,drop:.35},
  {id:'media',label:'Media',deg:30,drop:.6},
  {id:'alta',label:'Alta',deg:45,drop:.85}
];
const floors=[
  {id:'liso',label:'Suelo liso',emoji:'🧊',grip:.1,fill:'#bfe8ff'},
  {id:'madera',label:'Madera',emoji:'🪵',grip:.25,fill:'#c98b52'},
  {id:'alfombra',label:'Alfombra',emoji:'🧶',grip:.5,fill:'#e0405f'},
  {id:'arena',label:'Arena',emoji:'🏖️',grip:.8,fill:'#f2d27a'}
];
const colors=['#ff7a45','#2fb6a3','#7c5cff','#f2b705','#e8498a','#3f8cff'];
const FLOOR_X=190, FLOOR_Y=229, RAMP_LEN=170, PX_PER_CM=2, MAX_TRIALS=6, START_S=22, WHEEL=7;

// Distancia en cm: más altura, más recorrido; más agarre del suelo, menos.
export const travel=(ramp,floor)=>Math.round(ramp.drop/(floor.grip+.1)*85/PX_PER_CM/5)*5;

const art={
  liso:()=>Array.from({length:7},(_,i)=>'<path d="M'+(FLOOR_X+30+i*62)+' 252l14-22" stroke="#fff" stroke-width="5" opacity=".7"/>').join(''),
  madera:()=>Array.from({length:5},(_,i)=>'<path d="M'+(FLOOR_X+i*88)+' 230v22" stroke="#8d5a2e" stroke-width="2"/>').join('')+'<path d="M'+FLOOR_X+' 238h440M'+FLOOR_X+' 245h440" stroke="#a8683a" stroke-width="1.5" opacity=".7"/>',
  alfombra:()=>'<path d="M'+FLOOR_X+' 237h440M'+FLOOR_X+' 245h440" stroke="#ff9fb2" stroke-width="3" stroke-dasharray="8 7"/>',
  arena:()=>Array.from({length:34},(_,i)=>'<circle cx="'+(FLOOR_X+8+i*13)+'" cy="'+(234+(i*7)%16)+'" r="1.7" fill="#c9a24a"/>').join('')
};

const sceneStatic='<defs><linearGradient id="lab-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7cc8ff"/><stop offset="1" stop-color="#e6f6ff"/></linearGradient></defs>'+
  '<rect width="640" height="300" fill="url(#lab-sky)"/><circle cx="560" cy="52" r="36" fill="#ffd54a" opacity=".3"/><circle cx="560" cy="52" r="26" fill="#ffd54a"/>'+
  '<g fill="#fff" opacity=".9"><ellipse cx="330" cy="60" rx="38" ry="13"/><ellipse cx="354" cy="50" rx="24" ry="13"/><ellipse cx="120" cy="40" rx="30" ry="10"/><ellipse cx="138" cy="32" rx="18" ry="10"/></g>'+
  '<path d="M0 205q90-70 190-20t210 5 240-30v92H0z" fill="#9fdc8f" opacity=".75"/>'+
  '<rect y="252" width="640" height="48" fill="#79c46a"/><rect y="252" width="640" height="6" fill="#5fae52"/>';

const wheel=(name,x)=>'<g data-wheel="'+name+'"><circle cx="'+x+'" cy="-7" r="'+WHEEL+'" fill="#2b2f4a"/><circle cx="'+x+'" cy="-7" r="2.5" fill="#cfd6ff"/><path d="M'+x+' -13v12" stroke="#cfd6ff" stroke-width="1.5"/></g>';
const cart='<g data-cart>'+wheel('a',-13)+wheel('b',13)+
  '<rect x="-23" y="-27" width="46" height="18" rx="6" fill="#ff7a45" stroke="#b9461f" stroke-width="2"/><rect x="-6" y="-35" width="22" height="10" rx="4" fill="#ffb347" stroke="#b9461f" stroke-width="2"/>'+
  '<circle cx="-7" cy="-19" r="3" fill="#fff"/><circle cx="3" cy="-19" r="3" fill="#fff"/><circle cx="-6" cy="-19" r="1.4" fill="#222"/><circle cx="4" cy="-19" r="1.4" fill="#222"/></g>';

const ruler=Array.from({length:5},(_,i)=>'<path d="M'+(FLOOR_X+i*100)+' 258v8" stroke="#2b3a67" stroke-width="2"/><text x="'+(FLOOR_X+i*100)+'" y="282" font-size="12" font-weight="700" fill="#2b3a67" text-anchor="middle">'+i*50+' cm</text>').join('');

export function labScene(host,{level=0}={}) {
  let ramp=ramps[level===0?1:0], floor=floors[0], busy=false, trials=[], count=0, frame=0;
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
  const pick=(name,key,items,value)=>'<div class="lab-group" role="group" aria-label="'+name+'"><span class="lab-label">'+name+'</span><div class="lab-choices">'+
    items.map(item=>'<button type="button" class="lab-choice" data-'+key+'="'+item.id+'" aria-pressed="'+(item===value)+'">'+(item.emoji?'<span aria-hidden="true">'+item.emoji+'</span> ':'')+item.label+'</button>').join('')+'</div></div>';
  host.innerHTML='<section class="lab" aria-labelledby="lab-title"><h3 id="lab-title">Prueba el carrito</h3>'+
    '<p class="lab-intro">Elige la rampa y el suelo, suelta el carrito y mira hasta dónde llega. Cambia una sola cosa y repite para comparar.</p>'+
    '<svg class="lab-scene" viewBox="0 0 640 300" role="img" aria-label="Rampa con un carrito que rueda sobre el suelo">'+sceneStatic+
    '<g data-ramp-art></g><rect data-floor-fill x="'+FLOOR_X+'" y="230" width="440" height="22" rx="4"/><g data-floor-art></g><g data-flags></g>'+ruler+cart+'</svg>'+
    '<div class="lab-controls">'+pick('Rampa','ramp',ramps,ramp)+pick('Suelo','floor',floors,floor)+'<button type="button" class="primary lab-go" data-go>▶ ¡Soltar el carrito!</button></div>'+
    '<p class="lab-result" data-result role="status"></p>'+
    '<div class="lab-log" data-log hidden><div class="row spread"><h4>Tus pruebas</h4><button type="button" class="quiet" data-clear>Borrar pruebas</button></div><ol data-trials></ol></div></section>';
  const svg=$('svg',host), cartEl=$('[data-cart]',svg), wheels=$$('[data-wheel]',svg), controls=$('.lab-controls',host);
  const a=()=>ramp.deg*Math.PI/180;
  const top=()=>[FLOOR_X-RAMP_LEN*Math.cos(a()),FLOOR_Y+1-RAMP_LEN*Math.sin(a())];
  function place(x,y,deg,spin) {
    cartEl.setAttribute('transform','translate('+x.toFixed(1)+' '+y.toFixed(1)+') rotate('+deg+')');
    wheels.forEach((w,i)=>w.setAttribute('transform','rotate('+spin.toFixed(1)+' '+(i?13:-13)+' -7)'));
  }
  const onRamp=(s,spin)=>{const [tx,ty]=top();place(tx+s*Math.cos(a())+3*Math.sin(a()),ty+s*Math.sin(a())-3*Math.cos(a()),ramp.deg,spin);};
  const spinOf=distance=>distance/WHEEL*180/Math.PI;
  function drawRamp() {
    const [tx,ty]=top();
    $('[data-ramp-art]',svg).innerHTML='<polygon points="'+tx.toFixed(1)+','+ty.toFixed(1)+' '+FLOOR_X+',230 '+tx.toFixed(1)+',230" fill="#d9dfff"/>'+
      '<line x1="'+tx.toFixed(1)+'" y1="'+ty.toFixed(1)+'" x2="'+FLOOR_X+'" y2="'+(FLOOR_Y+1)+'" stroke="#5b6bd6" stroke-width="6" stroke-linecap="round"/>'+
      '<path d="M'+tx.toFixed(1)+' '+ty.toFixed(1)+'v-34" stroke="#2b3a67" stroke-width="3"/><path d="M'+tx.toFixed(1)+' '+(ty-34).toFixed(1)+'l22 8-22 8z" fill="#e8498a"/>'+
      '<text x="'+(FLOOR_X-28)+'" y="224" font-size="13" font-weight="800" fill="#2b3a67" text-anchor="end">'+ramp.deg+'°</text>';
    onRamp(START_S,0);
  }
  function drawFloor() {
    $('[data-floor-fill]',svg).setAttribute('fill',floor.fill);
    $('[data-floor-art]',svg).innerHTML=art[floor.id]();
  }
  function drawLog() {
    $('[data-flags]',svg).innerHTML=trials.map(t=>{
      const x=FLOOR_X+t.cm*PX_PER_CM;
      return '<path d="M'+x+' 230v-58" stroke="#2b3a67" stroke-width="2.5"/><circle cx="'+x+'" cy="170" r="10" fill="'+t.color+'" stroke="#fff" stroke-width="2"/><text x="'+x+'" y="174" font-size="11" font-weight="800" fill="#fff" text-anchor="middle">'+t.n+'</text>';
    }).join('');
    $('[data-log]',host).hidden=!trials.length;
    $('[data-trials]',host).innerHTML=trials.map(t=>'<li><span class="lab-dot" style="background:'+t.color+'">'+t.n+'</span><span class="lab-what">Rampa '+t.ramp.label.toLowerCase()+' · '+t.floor.label.toLowerCase()+'</span><span class="lab-bar"><span style="width:'+Math.max(4,t.cm/180*100)+'%;background:'+t.color+'"></span></span><strong>'+t.cm+' cm</strong></li>').join('');
  }
  function describe(t,prev) {
    const base='Rampa '+t.ramp.label.toLowerCase()+' y '+t.floor.label.toLowerCase()+': el carrito recorrió '+t.cm+' cm.';
    if(!prev) return base+' Ahora cambia solo una cosa y vuelve a probar.';
    const rampChanged=prev.ramp!==t.ramp, floorChanged=prev.floor!==t.floor;
    if(rampChanged&&floorChanged) return base+' Has cambiado la rampa y el suelo a la vez. ¿Cuál de los dos explica la diferencia? Prueba a cambiar solo uno.';
    if(!rampChanged&&!floorChanged) return base+' Es la misma prueba y el resultado se repite.';
    const diff=t.cm-prev.cm, what=rampChanged?'la rampa':'el suelo';
    return base+' Cambiaste solo '+what+(diff?' y llegó '+Math.abs(diff)+' cm '+(diff>0?'más lejos':'menos lejos')+' que antes.':' y no cambió la distancia.');
  }
  function setBusy(value) {
    busy=value;
    for(const button of $$('button',controls)) button.disabled=value;
  }
  function run() {
    setBusy(true);
    const cm=travel(ramp,floor), dist=cm*PX_PER_CM, path=RAMP_LEN-START_S, t0=performance.now();
    const rampMs=reduced?0:900, floorMs=reduced?0:600+1000*Math.sqrt(cm/180), total=rampMs+floorMs;
    const finish=()=>{
      const prev=trials.at(-1), t={n:++count,ramp,floor,cm,color:colors[count%colors.length]};
      trials=[...trials,t].slice(-MAX_TRIALS);
      place(FLOOR_X+dist,FLOOR_Y,0,spinOf(path+dist));
      drawLog();
      $('[data-result]',host).textContent=describe(t,prev);
      setBusy(false);
    };
    if(!total) {finish();return;}
    const step=now=>{
      if(!svg.isConnected) return;
      const e=now-t0;
      if(e>=total) {finish();return;}
      if(e<rampMs) {const s=path*(e/rampMs)**2;onRamp(START_S+s,spinOf(s));}
      else {const k=(e-rampMs)/floorMs, x=dist*(1-(1-k)**3);place(FLOOR_X+x,FLOOR_Y,0,spinOf(path+x));}
      frame=requestAnimationFrame(step);
    };
    frame=requestAnimationFrame(step);
  }
  host.onclick=event=>{
    const button=event.target.closest('button');
    if(!button||busy) return;
    if('go' in button.dataset) {run();return;}
    if('clear' in button.dataset) {trials=[];drawLog();$('[data-result]',host).textContent='';status('Pruebas borradas.');return;}
    if(button.dataset.ramp) {ramp=ramps.find(r=>r.id===button.dataset.ramp);drawRamp();}
    else if(button.dataset.floor) {floor=floors.find(f=>f.id===button.dataset.floor);drawFloor();onRamp(START_S,0);}
    else return;
    for(const b of $$('.lab-choice',host)) b.setAttribute('aria-pressed',String(b.dataset.ramp?b.dataset.ramp===ramp.id:b.dataset.floor===floor.id));
  };
  drawRamp(); drawFloor();
  return ()=>cancelAnimationFrame(frame);
}
