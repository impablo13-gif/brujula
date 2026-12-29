import {same,moveLabels,walk} from './core.js';

export const $ = (selector, root=document) => root.querySelector(selector);
export const $$ = (selector, root=document) => [...root.querySelectorAll(selector)];
export const esc = value => String(value ?? '').replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[char]);
export const link = (href,label,classes='button') => '<a class="'+classes+'" href="'+href+'">'+esc(label)+'</a>';
export const heading = (eyebrow,title,description='') => '<header class="page-head"><p class="eyebrow">'+esc(eyebrow)+'</p><h1>'+esc(title)+'</h1>'+(description?'<p class="lede">'+esc(description)+'</p>':'')+'</header>';
export const status = message => { $('#announce').textContent=message; };
export const coordinate = ([x,y]) => 'ABCDE'[x]+(y+1);

export function board(grid, trail=[], selected=null, interactive=false, at=null) {
  return '<div class="board" aria-label="Cuadrícula de coordenadas">'+Array.from({length:25},(_,i)=>{
    const point=[i%5,Math.floor(i/5)];
    const where=coordinate(point);
    const start=same(point,grid.start), goal=grid.goal && same(point,grid.goal);
    const wall=(grid.walls??[]).some(w=>same(w,point));
    const mark=wall?'Obstáculo':goal?'Meta':start?'Salida':'';
    const visited=trail.some(p=>same(point,p));
    const here=at?same(point,at):start&&!trail.length&&!interactive;
    const classes='cell'+(here?' robot':'')+(wall?' wall':start?' marker':goal?' goal':'')+(visited?' trail':'');
    const label=where+(mark?' · '+mark:'');
    const emoji=here?'🤖':wall?'🧱':goal?'📡':start?'🏠':'';
    const content=(emoji?'<span class="em" aria-hidden="true">'+emoji+'</span>':'')+'<small>'+where+'</small>';
    return interactive?'<button type="button" class="'+classes+'" data-cell="'+i+'" aria-label="'+label+'" aria-pressed="'+(selected===i)+'">'+content+'</button>':'<div class="'+classes+'">'+content+'</div>';
  }).join('')+'</div>';
}

export function robotEditor(host,grid,initial,onChange,onRun=()=>{},repeat=true) {
  const commands=[...initial];
  host.innerHTML='<div class="stack"><div data-board></div><div><h3>Bloques disponibles</h3><div class="row">'+Object.entries(moveLabels).flatMap(([code,label])=>[code,...(repeat?[code+'2']:[])].map(move=>'<button type="button" data-move="'+move+'">'+label+(move.endsWith('2')?' ×2':'')+'</button>')).join('')+'</div></div><div><h3>Tu programa <small data-budget></small></h3><ol class="move-list" data-sequence></ol></div><div class="row"><button type="button" class="primary" data-run>Ejecutar</button><button type="button" data-reset>Vaciar programa</button></div><p data-result role="status"></p></div>';
  const list=$('[data-sequence]',host), gridHost=$('[data-board]',host), result=$('[data-result]',host);
  function show() {
    clearTimeout(timer);
    gridHost.innerHTML=board(grid);
    $('[data-budget]',host).textContent=commands.length+' de '+grid.budget;
    list.innerHTML=commands.map((move,i)=>'<li><div class="sort-item"><span>'+moveLabels[move[0]]+(move.endsWith('2')?' ×2':'')+'</span><div class="row"><button type="button" data-up="'+i+'" aria-label="Subir bloque '+(i+1)+'" '+(i===0?'disabled':'')+'>↑</button><button type="button" data-remove="'+i+'" aria-label="Quitar bloque '+(i+1)+'">Quitar</button></div></div></li>').join('');
    for(const button of $$('[data-move]',host)) button.disabled=commands.length>=grid.budget;
    $('[data-run]',host).disabled=commands.length===0;
    $('[data-reset]',host).disabled=commands.length===0;
    result.textContent='';
  }
  let timer;
  function animate(path) {
    if(matchMedia('(prefers-reduced-motion: reduce)').matches) {gridHost.innerHTML=board(grid,path,null,false,path.at(-1));return;}
    let i=0;
    const tick=()=>{
      if(!gridHost.isConnected) return;
      gridHost.innerHTML=board(grid,path.slice(0,i+1),null,false,path[i]);
      if(++i<path.length) timer=setTimeout(tick,260);
    };
    tick();
  }
  function changed(focus) {
    onChange([...commands]);
    show();
    if(focus) (list.querySelector(focus) ?? $('[data-run]:enabled',host) ?? $('[data-move]',host)).focus();
  }
  host.onclick=event=>{
    const button=event.target.closest('button');
    if(!button) return;
    if(button.dataset.move && commands.length<grid.budget){
      commands.push(button.dataset.move); changed(); if(button.disabled) $('[data-run]',host).focus();
    } else if (button.dataset.up!==undefined) {
      const i=Number(button.dataset.up);
      if(i>0) { [commands[i-1],commands[i]]=[commands[i],commands[i-1]]; changed('[data-up="'+Math.max(1,i-1)+'"]:enabled'); }
    } else if(button.dataset.remove!==undefined) {
      const i=Number(button.dataset.remove); commands.splice(i,1); changed('[data-remove="'+Math.min(i,commands.length-1)+'"]');
    } else if('reset' in button.dataset) {
      commands.length=0; changed(); $('[data-move]',host).focus();
    } else if('run' in button.dataset) {
      const output=walk(grid,commands);
      clearTimeout(timer);
      animate(output.path);
      const finish=coordinate(output.path.at(-1));
      result.textContent=output.reached?'El robot llegó a '+finish+'.':output.blocked?'El bloque '+output.blocked+' encontró un obstáculo o salió del tablero. Última casilla: '+finish+'.':'El robot termina en '+finish+'. La baliza está en '+coordinate(grid.goal)+'.';
      onRun(output);
    }
  };
  show();
}

let audioContext;
let nextMusic=0;
function speaker() {
  const Audio=window.AudioContext||window.webkitAudioContext;
  if(!Audio) return null;
  audioContext??=new Audio();
  audioContext.resume().catch(()=>{});
  return audioContext;
}

// Efectos cortos de los minijuegos: a diferencia de tones, se pueden solapar.
export function sfx(frequencies,step=.08,type='triangle',volume=.09) {
  const context=speaker();
  if(!context) return;
  frequencies.forEach((frequency,i)=>{
    const oscillator=context.createOscillator(), gain=context.createGain(), at=context.currentTime+.01+i*step;
    oscillator.type=type;
    oscillator.frequency.value=frequency;
    gain.gain.setValueAtTime(volume,at);
    gain.gain.exponentialRampToValueAtTime(.001,at+step*1.6);
    oscillator.connect(gain).connect(context.destination);
    oscillator.start(at);
    oscillator.stop(at+step*1.7);
  });
}

export function tones(notes,step=.27,volume=.07) {
  const context=speaker();
  if(!context) return false;
  if(context.currentTime<nextMusic) return true;
  const start=context.currentTime+.03;
  nextMusic=start+notes.length*step;
  for(const [index,note] of notes.entries()) {
    if(note<0) continue;
    const oscillator=context.createOscillator(), gain=context.createGain();
    const at=start+index*step;
    oscillator.type='sine';
    oscillator.frequency.value=[261.63,293.66,329.63,392,440,523.25][note];
    gain.gain.setValueAtTime(.001,at);
    gain.gain.exponentialRampToValueAtTime(volume,at+.035);
    gain.gain.exponentialRampToValueAtTime(.001,at+step*.9);
    oscillator.connect(gain).connect(context.destination);
    oscillator.start(at);
    oscillator.stop(at+step);
  }
  return true;
}

export function narrate(message,onEnd) {
  const synth=window.speechSynthesis;
  const voices=synth?.getVoices().filter(voice=>voice.localService)??[];
  const voice=voices.find(voice=>voice.lang.toLowerCase()==='es-es')??voices.find(voice=>voice.lang.toLowerCase().startsWith('es'));
  if(!voice) return false;
  synth.cancel();
  const speech=new SpeechSynthesisUtterance(message);
  speech.voice=voice;
  speech.lang=voice.lang;
  speech.rate=1.04;
  speech.onend=speech.onerror=onEnd;
  synth.speak(speech);
  return true;
}

export function confetti(host) {
  if(matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const colors=['#ff7a45','#ffd23f','#2fb6a3','#7c5cff','#e8498a','#3f8cff'];
  for(let i=0;i<28;i++) {
    const piece=document.createElement('span');
    piece.className='confetti';
    piece.setAttribute('aria-hidden','true');
    piece.style.cssText='left:'+Math.round(Math.random()*100)+'%;background:'+colors[i%colors.length]+';animation-delay:'+(Math.random()*.35).toFixed(2)+'s';
    host.append(piece);
  }
}
