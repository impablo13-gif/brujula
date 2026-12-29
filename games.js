// Pantallas de los minijuegos. Las reglas y los generadores están en quest.js.
import {$,$$,confetti,esc,sfx,status} from './ui.js';
import {readInstruction,stopNarration} from './narration.js';
import {games,regions} from './quest-data.js';
import * as q from './quest.js';
import {arcade} from './arcade-games.js';

const sounds={good:[523,784],bad:[196,147],pop:[660],tick:[440],win:[523,659,784,1047],lose:[330,262,196],hit:[300,500,900],hurt:[160,110]};
const hearts=(n,max)=>'<span role="img" aria-label="'+n+' de '+max+' corazones">'+'❤️'.repeat(n)+'🤍'.repeat(max-n)+'</span>';

// onWin(stars) guarda y devuelve el HTML del premio; exit es adónde se vuelve al salir.
export function playGame(host,id,level,{sound,badge,subtitle,boss,exit,onWin,after}) {
  const info=games[id];
  let losses=0, stop=()=>{};
  const noise=name=>{if(sound) sfx(sounds[name]);};
  function intro() {
    host.innerHTML='<div class="arena"><header class="arena-top"><a class="back" href="'+exit+'">← Salir</a><h1 class="arena-title"><span aria-hidden="true">'+(boss?.icon??info.icon)+'</span> '+esc(boss?.name??info.title)+'</h1><p class="chip">'+esc(subtitle)+'</p></header>'+
      '<div class="arena-hud" data-hud hidden></div><section class="panel arena-body" data-stage><div class="arena-intro"><p class="arena-icon" aria-hidden="true">'+(boss?.icon??info.icon)+'</p><p class="arena-how">'+esc(info.how)+'</p>'+
      '<div class="row center"><button type="button" class="primary big" data-go>¡Jugar!</button><button type="button" data-say>🔊 Escuchar</button></div></div></section><p class="feedback" data-note role="status"></p></div>';
    $('[data-go]',host).onclick=()=>start(false);
    $('[data-say]',host).onclick=async()=>{
      if(!await readInstruction('juego-'+id,info.how)) $('[data-note]',host).textContent='Este dispositivo no tiene voz en español.';
    };
  }
  function start(easy) {
    stop();stopNarration();
    const stage=$('[data-stage]',host), hud=$('[data-hud]',host), note=$('[data-note]',host);
    let running=true;
    const timers=new Set();
    stop=()=>{running=false;for(const t of timers) clearTimeout(t);};
    stage.innerHTML='';note.textContent='';hud.hidden=false;hud.innerHTML='';
    stage.className='panel arena-body game-'+id;
    const api={
      k:easy?Math.max(1,level-4):level, easy, noise, sound, boss, badge, hearts, shake,
      alive:()=>running&&stage.isConnected,
      say:text=>{if(running) note.textContent=text;},
      hud:html=>{hud.innerHTML=html;},
      wait(fn,ms){const t=setTimeout(()=>{timers.delete(t);if(api.alive()) fn();},ms);timers.add(t);},
      // El tiempo solo corre con la pantalla visible: al salir de la aplicación el juego queda en pausa.
      frame(fn){
        let last=performance.now();
        const loop=now=>{
          if(!api.alive()) return;
          const dt=Math.min(.05,(now-last)/1000);last=now;
          fn(dt);
          requestAnimationFrame(loop);
        };
        requestAnimationFrame(loop);
      },
      win(stars){
        if(!api.alive()) return;
        stop();noise('win');
        stars=Math.max(1,Math.min(easy?2:3,stars));
        const reward=onWin(stars);
        note.textContent='';
        setTimeout(()=>{
          if(!stage.isConnected) return;
          hud.hidden=true;
          stage.className='panel arena-body';
          stage.innerHTML='<div class="arena-result win"><h2 tabindex="-1">'+['¡Conseguido!','¡Muy bien!','¡Perfecto!'][stars-1]+'</h2><p class="big-stars" role="img" aria-label="'+stars+' de 3 estrellas">'+[1,2,3].map(n=>'<span class="'+(n<=stars?'on':'')+'" style="animation-delay:'+n*.18+'s">★</span>').join('')+'</p>'+reward+'</div>';
          confetti(stage);
          $('[data-again]',stage)?.addEventListener('click',()=>start(false));
          after?.(stage);
          $('h2',stage).focus({preventScroll:true});
          host.scrollIntoView({block:'start'});
        },650);
      },
      lose(text){
        if(!api.alive()) return;
        stop();losses++;noise('lose');note.textContent='';
        setTimeout(()=>{
          if(!stage.isConnected) return;
          hud.hidden=true;
          stage.className='panel arena-body';
          stage.innerHTML='<div class="arena-result"><p class="arena-icon" aria-hidden="true">💫</p><h2 tabindex="-1">¡Casi!</h2><p>'+esc(text)+'</p><div class="row center"><button type="button" class="primary big" data-again>Otra vez</button>'+(losses>1?'<button type="button" data-easy>Probar más fácil</button>':'')+'</div>'+(losses>1?'<p class="meter-text">En el modo fácil puedes ganar hasta dos estrellas.</p>':'')+'</div>';
          $('[data-again]',stage).onclick=()=>start(false);
          const softer=$('[data-easy]',stage);
          if(softer) softer.onclick=()=>start(true);
          $('h2',stage).focus({preventScroll:true});
        },650);
      }
    };
    play[id](stage,api);
    host.scrollIntoView({block:'start'});
  }
  intro();
}

function clock(api,seconds,onEnd) {
  let left=seconds;
  const total=seconds;
  return {
    get left(){return left;},
    reset(){left=total;},
    tick(dt){left-=dt;const bar=$('[data-clock]');if(bar) bar.style.transform='scaleX('+Math.max(0,left/total)+')';if(left<=0) onEnd();},
    html:'<span class="clock" aria-hidden="true"><span data-clock></span></span>'
  };
}
const shake=element=>{element.classList.remove('shake');void element.offsetWidth;element.classList.add('shake');};

const play={
  ...arcade,

  burbujas(host,api) {
    const rule=q.bubbles(api.k), spots=12;
    let values=Array.from({length:spots},rule.make), chosen=new Set(), done=0, target;
    host.innerHTML='<p class="target" role="status"></p><div class="bubbles">'+values.map((_,i)=>'<button type="button" class="bubble b'+i%6+'" data-i="'+i+'" style="animation-delay:-'+(i*.37).toFixed(2)+'s"></button>').join('')+'</div>';
    const timer=clock(api,rule.seconds,()=>api.lose('Se acabó el tiempo con '+done+' de '+rule.goals+'. ¡La próxima cae!'));
    api.hud('<span data-done></span>'+timer.html);
    const total=()=>[...chosen].reduce((sum,i)=>rule.times?sum*values[i]:sum+values[i],rule.times?1:0);
    function draw() {
      $('.target',host).innerHTML=(rule.times?'Multiplica hasta ':'Suma hasta ')+'<strong>'+target+'</strong><small>'+(chosen.size?'Llevas '+total():'Toca '+rule.picks+' burbujas o más')+'</small>';
      $('[data-done]').textContent='🫧 '+done+' de '+rule.goals;
      for(const b of $$('.bubble',host)) {b.textContent=values[b.dataset.i];b.setAttribute('aria-pressed',String(chosen.has(Number(b.dataset.i))));}
    }
    function next() {
      let tries=20;
      do target=rule.target(values); while(values.includes(target)&&--tries);
      chosen.clear();draw();
    }
    $('.bubbles',host).onclick=event=>{
      const button=event.target.closest('.bubble');
      if(!button||!api.alive()) return;
      const i=Number(button.dataset.i);
      if(chosen.has(i)) chosen.delete(i);else chosen.add(i);
      const now=chosen.size?total():0;
      if(now===target) {
        api.noise('good');done++;
        for(const j of chosen) {values[j]=rule.make();const b=$('[data-i="'+j+'"]',host);b.classList.remove('popped');void b.offsetWidth;b.classList.add('popped');}
        if(done===rule.goals) {draw();return api.win(timer.left>30?3:timer.left>12?2:1);}
        next();
      } else if(now>target) {api.noise('bad');shake(host);chosen.clear();draw();}
      else {api.noise('pop');draw();}
    };
    next();api.frame(timer.tick);
  },

  pociones(host,api) {
    const game=q.potions(api.k), marks=['●','▲','■','★','♥','✚','◆','☾'], names=['roja','azul','amarilla','verde','rosa','naranja','morada','turquesa'];
    let tubes=game.tubes, past=[], from=null, extra=false, undone=0;
    host.innerHTML='<div class="tubes"></div><div class="row center tools"><button type="button" data-undo>↩ Deshacer</button><button type="button" data-restart>⟲ Reiniciar</button><button type="button" data-extra>＋ Tubo extra</button></div>';
    function draw() {
      api.hud('<span>🧪 '+tubes.filter(t=>t.length===q.tubeSize&&q.topRun(t)===q.tubeSize).length+' de '+game.colors+'</span><span>'+past.length+' movimientos</span>');
      $('.tubes',host).innerHTML=tubes.map((tube,i)=>'<button type="button" class="tube'+(tube.length===q.tubeSize&&q.topRun(tube)===q.tubeSize?' full':'')+'" data-tube="'+i+'" aria-pressed="'+(from===i)+'" aria-label="Tubo '+(i+1)+': '+(tube.length?tube.map(c=>names[c]).reverse().join(', ')+', de arriba abajo':'vacío')+'">'+tube.map(c=>'<span class="liquid l'+c+'">'+marks[c]+'</span>').join('')+'</button>').join('');
      $('[data-undo]',host).disabled=!past.length;
      $('[data-extra]',host).disabled=extra;
    }
    $('.tubes',host).onclick=event=>{
      const button=event.target.closest('[data-tube]');
      if(!button||!api.alive()) return;
      const i=Number(button.dataset.tube);
      if(from===null) {if(tubes[i].length) {from=i;api.noise('tick');}}
      else if(from===i) from=null;
      else if(q.canPour(tubes[from],tubes[i])) {past.push(tubes);tubes=q.pour(tubes,from,i);from=null;api.noise('pop');}
      else {from=tubes[i].length?i:null;api.noise('tick');}
      draw();
      $('[data-tube="'+i+'"]',host).focus({preventScroll:true});
      if(q.sorted(tubes)) api.win(extra?1:undone>6?2:3);
      else if(!tubes.some((a,x)=>tubes.some((b,y)=>x!==y&&q.canPour(a,b)))) api.say('Te has quedado sin movimientos. Deshaz alguno o pide un tubo extra.');
      else api.say('');
    };
    $('[data-undo]',host).onclick=()=>{tubes=past.pop();from=null;undone++;api.say('');draw();};
    $('[data-restart]',host).onclick=()=>{if(past.length) tubes=extra?[...past[0].slice(0,game.tubes.length),[]]:game.tubes;past=[];from=null;api.say('');draw();};
    $('[data-extra]',host).onclick=()=>{extra=true;tubes=[...tubes,[]];past=past.map(t=>t.length<tubes.length?[...t,[]]:t);api.say('Tubo extra listo. Con él ganarás una estrella.');draw();};
    draw();
  },

  excavacion(host,api) {
    const field=q.dig(api.k), cells=field.cols*field.rows;
    let traps=null, open=new Set(), flags=new Set(), bitten=new Set(), lives=3, flagging=false;
    host.innerHTML='<div class="row center tools"><button type="button" data-mode aria-pressed="false">🚩 Poner banderas</button></div><div class="dig" style="--cols:'+field.cols+'">'+Array.from({length:cells},(_,i)=>'<button type="button" data-cell="'+i+'"></button>').join('')+'</div>';
    function draw() {
      api.hud(hearts(lives,3)+'<span>🦂 '+field.traps+'</span><span>Quedan '+(cells-field.traps-open.size)+'</span>');
      for(const b of $$('[data-cell]',host)) {
        const i=Number(b.dataset.cell), near=open.has(i)?q.around(field,i).filter(c=>traps.has(c)).length:0;
        b.className=open.has(i)?'open n'+near:bitten.has(i)?'bitten':'';
        b.textContent=open.has(i)?near||'':bitten.has(i)?'🦂':flags.has(i)?'🚩':'';
        b.setAttribute('aria-label','Fila '+(Math.floor(i/field.cols)+1)+', columna '+(i%field.cols+1)+': '+(open.has(i)?near+' escorpiones cerca':bitten.has(i)?'escorpión':flags.has(i)?'bandera':'sin excavar'));
      }
    }
    $('[data-mode]',host).onclick=event=>{flagging=!flagging;event.currentTarget.setAttribute('aria-pressed',String(flagging));event.currentTarget.textContent=flagging?'⛏️ Volver a excavar':'🚩 Poner banderas';};
    const mark=i=>{if(open.has(i)||bitten.has(i)) return;if(flags.has(i)) flags.delete(i);else flags.add(i);api.noise('tick');draw();};
    const grid=$('.dig',host);
    grid.oncontextmenu=event=>{event.preventDefault();const b=event.target.closest('[data-cell]');if(b&&api.alive()) mark(Number(b.dataset.cell));};
    grid.onclick=event=>{
      const button=event.target.closest('[data-cell]');
      if(!button||!api.alive()) return;
      const i=Number(button.dataset.cell);
      if(flagging) return mark(i);
      if(open.has(i)||bitten.has(i)||flags.has(i)) return;
      traps??=q.bury(field,i);
      if(traps.has(i)) {bitten.add(i);lives--;api.noise('hurt');shake(host);draw();if(!lives) api.lose('Los escorpiones te han hecho correr. Fíjate en los números: te dicen dónde están.');return;}
      q.reveal(field,traps,open,i);
      for(const o of open) flags.delete(o);
      api.noise('pop');draw();
      if(open.size===cells-field.traps) api.win(lives);
    };
    draw();
  },

  barco(host,api) {
    const trip=q.voyage(api.k), total=trip.rows.length;
    let lane=2, shown=2, time=-1.2, lives=3, stars=0, hurt=0;
    const passed=new Set();
    host.innerHTML='<canvas class="sea" width="500" height="560" role="img" aria-label="Mar con cinco carriles. Mueve el barco con las flechas izquierda y derecha."></canvas><div class="steer"><button type="button" data-move-boat="-1" aria-label="Izquierda">◀</button><button type="button" data-move-boat="1" aria-label="Derecha">▶</button></div>';
    const canvas=$('canvas',host), pen=canvas.getContext('2d'), width=500, height=560, boatY=470, spacing=170;
    const steer=to=>{lane=Math.max(0,Math.min(q.lanes-1,to));};
    for(const b of $$('[data-move-boat]',host)) b.onpointerdown=event=>{event.preventDefault();steer(lane+Number(b.dataset.moveBoat));};
    // Con teclado el botón emite click sin pointerdown (detail 0).
    for(const b of $$('[data-move-boat]',host)) b.onclick=event=>{if(!event.detail) steer(lane+Number(b.dataset.moveBoat));};
    canvas.onpointerdown=event=>{const box=canvas.getBoundingClientRect();steer(Math.floor((event.clientX-box.left)/box.width*q.lanes));};
    canvas.onpointermove=event=>{if(event.buttons) canvas.onpointerdown(event);};
    const keys=event=>{
      if(!api.alive()) {window.removeEventListener('keydown',keys);return;}
      if(event.key==='ArrowLeft'||event.key==='ArrowRight') {event.preventDefault();steer(lane+(event.key==='ArrowLeft'?-1:1));}
    };
    window.addEventListener('keydown',keys);
    const hud=()=>api.hud(hearts(lives,3)+'<span>⭐ '+stars+'</span><span class="clock" aria-hidden="true"><span style="transform:scaleX('+Math.max(0,passed.size/total)+')"></span></span>');
    hud();
    api.frame(dt=>{
      time+=dt;hurt=Math.max(0,hurt-dt);
      shown+=(lane-shown)*Math.min(1,dt*18);
      const center=l=>(l+.5)*width/q.lanes;
      const sea=pen.createLinearGradient(0,0,0,height);
      sea.addColorStop(0,'#3fb7e8');sea.addColorStop(1,'#1c6fc0');
      pen.fillStyle=sea;pen.fillRect(0,0,width,height);
      pen.strokeStyle='#ffffff55';pen.lineWidth=4;pen.lineCap='round';
      for(let i=0;i<14;i++) {
        const y=(i*47+time*spacing/trip.gap)%(height+40)-20, x=i*137%width;
        pen.beginPath();pen.moveTo(x,y);pen.quadraticCurveTo(x+14,y-9,x+28,y);pen.stroke();
      }
      pen.textAlign='center';pen.textBaseline='middle';
      trip.rows.forEach((row,i)=>{
        const y=boatY-((i+2)*trip.gap-time)*spacing/trip.gap;
        if(y>-60&&y<height+60) {
          pen.font='66px sans-serif';
          for(const rock of row.rocks) pen.fillText('🪨',center(rock),y);
          pen.font='48px sans-serif';
          if(row.star) pen.fillText('⭐',center(row.free),y);
        }
        if(y>=boatY&&!passed.has(i)) {
          passed.add(i);
          if(row.rocks.includes(lane)) {lives--;hurt=.6;api.noise('hurt');}
          else if(row.star&&row.free===lane) {row.star=false;stars++;api.noise('good');}
          hud();
        }
      });
      pen.save();
      pen.translate(center(shown),boatY+(hurt?Math.sin(time*60)*6:0));
      pen.rotate((lane-shown)*.25);
      if(hurt) pen.globalAlpha=.6;
      pen.font='82px sans-serif';pen.fillText('⛵',0,0);
      pen.restore();
      if(lives<=0) api.lose('¡Choque! El barco necesita un arreglo rápido.');
      else if(passed.size===total) api.win(lives);
    });
  },

  tuberias(host,api) {
    const board=q.circuit(api.k);
    let turns=0;
    const arms=[[1,'50,50 50,0'],[2,'50,50 100,50'],[4,'50,50 50,100'],[8,'50,50 0,50']];
    host.innerHTML='<div class="pipes" style="--cols:'+board.cols+'">'+board.tiles.map((_,i)=>'<button type="button" data-tile="'+i+'"></button>').join('')+'</div>';
    // El giro se acumula para que la pieza siempre dé la vuelta en el mismo sentido.
    const angle=board.tiles.map(()=>0), first=[...board.tiles];
    $$('[data-tile]',host).forEach((b,i)=>{
      const single=[1,2,4,8].includes(first[i]);
      b.innerHTML='<svg viewBox="0 0 100 100" aria-hidden="true">'+arms.filter(([side])=>first[i]&side).map(([,points])=>'<polyline points="'+points+'"/>').join('')+'<circle cx="50" cy="50" r="'+(single||i===board.start?22:9)+'"/></svg>'+(i===board.start?'<span aria-hidden="true">⚡</span>':single?'<span aria-hidden="true">💡</span>':'');
    });
    function draw() {
      const lit=q.powered(board);
      api.hud('<span>💡 '+lit.size+' de '+board.tiles.length+'</span><span>'+turns+' giros</span>');
      $$('[data-tile]',host).forEach((b,i)=>{
        b.classList.toggle('lit',lit.has(i));
        $('svg',b).style.transform='rotate('+angle[i]*90+'deg)';
        const sides=['arriba','derecha','abajo','izquierda'].filter((_,s)=>board.tiles[i]&1<<s).join(' y ');
        b.setAttribute('aria-label','Fila '+(Math.floor(i/board.cols)+1)+', columna '+(i%board.cols+1)+': '+(lit.has(i)?'con':'sin')+' energía, une '+sides);
      });
      return lit.size===board.tiles.length;
    }
    $('.pipes',host).onclick=event=>{
      const b=event.target.closest('[data-tile]');
      if(!b||!api.alive()) return;
      const i=Number(b.dataset.tile);
      board.tiles[i]=q.turn(board.tiles[i]);angle[i]++;turns++;api.noise('tick');
      if(draw()) api.win(turns<=board.par*1.5+4?3:turns<=board.par*2.4+8?2:1);
    };
    draw();
  },

  melodia(host,api) {
    const tune=q.melody(api.k), pitch=[262,330,392,523,587,698], marks=['●','▲','■','★','♥','◆'], names=['rojo','azul','amarillo','verde','rosa','morado'];
    let length=2, position=0, lives=3, listening=false;
    host.innerHTML='<p class="target" role="status"></p><div class="pads">'+Array.from({length:tune.pads},(_,i)=>'<button type="button" class="pad p'+i+'" data-pad="'+i+'" aria-label="Botón '+names[i]+'">'+marks[i]+'</button>').join('')+'</div><div class="row center tools"><button type="button" data-repeat>🔁 Repetir melodía</button></div>';
    const say=text=>{$('.target',host).textContent=text;};
    const hud=()=>api.hud(hearts(lives,3)+'<span>🎵 '+(length-1)+' de '+tune.notes.length+'</span>');
    function flash(i,ms=tune.beat*.7) {
      const pad=$('[data-pad="'+i+'"]',host);
      pad.classList.add('on');
      if(api.sound) sfx([pitch[i]],.22,'triangle',.14);
      api.wait(()=>pad.classList.remove('on'),ms);
    }
    function show() {
      listening=false;position=0;hud();say('Mira y escucha…');
      for(let i=0;i<length;i++) api.wait(()=>flash(tune.notes[i]),600+i*tune.beat);
      api.wait(()=>{listening=true;say(tune.reverse?'¡Ahora tú, pero AL REVÉS!':'¡Ahora tú!');},600+length*tune.beat);
    }
    $('[data-repeat]',host).onclick=()=>{if(listening) show();};
    $('.pads',host).onclick=event=>{
      const pad=event.target.closest('[data-pad]');
      if(!pad||!listening||!api.alive()) return;
      const i=Number(pad.dataset.pad), wanted=tune.notes[tune.reverse?length-1-position:position];
      flash(i,180);
      if(i!==wanted) {
        lives--;api.noise('bad');shake(host);listening=false;hud();
        if(!lives) return api.lose('La melodía se ha escapado. Prueba a cantarla mientras la escuchas.');
        say('Uy, esa no era. Escucha otra vez.');api.wait(show,900);
        return;
      }
      if(++position<length) return;
      listening=false;
      if(length===tune.notes.length) return api.win(lives);
      length++;say('¡Bien! Una nota más.');api.wait(show,900);
    };
    show();
  },

  caja(host,api) {
    const box=q.safe(api.k), symbols=['🍎','⭐','🌙','🔥','🍀','💧','🎈'].slice(0,box.symbols), names=['manzana','estrella','luna','fuego','trébol','gota','globo'];
    let guess=[], used=0;
    host.innerHTML='<ol class="guesses"></ol><div class="code" aria-label="Tu código"></div><div class="keys">'+symbols.map((s,i)=>'<button type="button" data-key="'+i+'" aria-label="'+names[i]+'">'+s+'</button>').join('')+'</div><div class="row center tools"><button type="button" data-back>⌫ Borrar</button><button type="button" class="primary" data-try>Probar código</button></div>';
    function draw() {
      api.hud('<span>🔐 Código de '+box.size+' símbolos</span><span>Quedan '+(box.tries-used)+' intentos</span>');
      $('.code',host).innerHTML=Array.from({length:box.size},(_,i)=>'<span>'+(guess[i]===undefined?'':symbols[guess[i]])+'</span>').join('');
      $('[data-try]',host).disabled=guess.length<box.size;
      $('[data-back]',host).disabled=!guess.length;
    }
    $('.keys',host).onclick=event=>{
      const key=event.target.closest('[data-key]');
      if(!key||guess.length>=box.size||!api.alive()) return;
      guess.push(Number(key.dataset.key));api.noise('tick');draw();
    };
    $('[data-back]',host).onclick=()=>{guess.pop();draw();};
    $('[data-try]',host).onclick=()=>{
      if(!api.alive()) return;
      const result=q.clues(box.code,guess), text={ok:'en su sitio',near:'en otro sitio',no:'no está'}, mark={ok:'✓',near:'↔',no:'✕'};
      $('.guesses',host).insertAdjacentHTML('beforeend','<li>'+guess.map((s,i)=>'<span class="'+result[i]+'" role="img" aria-label="'+names[s]+', '+text[result[i]]+'">'+symbols[s]+'<small>'+mark[result[i]]+'</small></span>').join('')+'</li>');
      used++;guess=[];draw();
      const left=box.tries-used;
      if(result.every(r=>r==='ok')) api.win(left>=3?3:left>=1?2:1);
      else if(!left) api.lose('El código era '+box.code.map(s=>symbols[s]).join(' ')+'. Ahora se ha cambiado. ¡A por el siguiente!');
      else {api.noise('bad');api.say(result.filter(r=>r==='ok').length+' en su sitio y '+result.filter(r=>r==='near').length+' en otro sitio.');}
    };
    draw();
  },

  penaltis(host,api) {
    const rule=q.penalty(api.k);
    let time=0, taken=0, goals=0, flying=null;
    const log=[];
    host.innerHTML='<div class="pitch"><div class="goal"><span class="keeper" aria-hidden="true">🦍</span></div><span class="arrow" aria-hidden="true">▲</span><span class="ball" aria-hidden="true">⚽</span><p class="shout" role="status"></p></div><button type="button" class="primary big shoot" data-shoot>¡Chutar!</button>';
    const pitch=$('.pitch',host), keeper=$('.keeper',host), arrow=$('.arrow',host), ball=$('.ball',host), shout=$('.shout',host);
    const place=(element,x,y)=>{element.style.left=(8+x*84)+'%';element.style.top=y+'%';};
    const hud=()=>api.hud('<span>'+Array.from({length:rule.shots},(_,i)=>log[i]==='gol'?'⚽':log[i]?'❌':'⚪').join(' ')+'</span><span>Necesitas '+rule.need+' goles</span>');
    keeper.style.width=rule.reach*2*84+'%';
    hud();
    const kick=()=>{
      if(flying||!api.alive()) return;
      flying={...q.shoot(rule,time),t:0};shout.textContent='';api.noise('pop');
    };
    $('[data-shoot]',host).onclick=kick;
    pitch.onclick=kick;
    api.frame(dt=>{
      if(!flying||flying.t<rule.flight) time+=dt;
      place(keeper,flying&&flying.t>=rule.flight?flying.keeper:q.keeperAt(rule,time),26);
      if(!flying) {place(arrow,q.aimAt(rule,time),58);place(ball,.5,86);return;}
      const before=flying.t;
      flying.t+=dt;
      const p=Math.min(1,flying.t/rule.flight);
      place(ball,.5+(flying.x-.5)*p,86-60*p);
      ball.style.scale=String(1-.35*p);
      if(before<rule.flight&&flying.t>=rule.flight) {
        taken++;log.push(flying.result);
        if(flying.result==='gol') {goals++;api.noise('good');} else {api.noise('bad');shake(pitch);}
        shout.textContent={gol:'¡GOOOL!',parada:'¡Paradón!',fuera:'¡Fuera!'}[flying.result];
        hud();
      }
      if(flying.t>rule.flight+.9) {
        flying=null;ball.style.scale='1';
        if(taken===rule.shots) {if(goals>=rule.need) api.win(goals-2);else api.lose('Has marcado '+goals+'. Espera a que el portero se aleje de la flecha.');}
        else shout.textContent='';
      }
    });
  },

  sopa(host,api) {
    const game=q.soup(api.k), found=new Set(), solved=new Set();
    let first=null, hints=0, dragged=false;
    host.innerHTML='<ul class="words" aria-label="Palabras de '+game.topic+'"></ul><div class="soup" style="--cols:'+game.size+'">'+game.letters.map((l,i)=>'<button type="button" data-letter="'+i+'">'+l+'</button>').join('')+'</div><div class="row center tools"><button type="button" data-clue>💡 Pista</button></div>';
    const letter=i=>$('[data-letter="'+i+'"]',host);
    function draw() {
      api.hud('<span>🔎 '+game.topic+'</span><span>'+found.size+' de '+game.words.length+'</span>');
      $('.words',host).innerHTML=game.words.map(w=>'<li class="'+(found.has(w)?'done':'')+'">'+w+'</li>').join('');
      for(const b of $$('[data-letter]',host)) {const i=Number(b.dataset.letter);b.classList.toggle('found',solved.has(i));b.setAttribute('aria-pressed',String(first===i));}
    }
    const spell=cells=>cells.map(i=>game.letters[i]).join('');
    function choose(a,b) {
      const cells=q.lineCells(game.size,a,b), text=spell(cells), word=game.words.find(w=>!found.has(w)&&(w===text||w===[...text].reverse().join('')));
      if(!word) return false;
      found.add(word);cells.forEach(i=>solved.add(i));api.noise('good');status('Encontrada: '+word);
      return true;
    }
    function touch(i) {
      if(first===null) {first=i;api.noise('tick');}
      else if(first===i) first=null;
      else {if(!choose(first,i)) {api.noise('bad');first=i;} else first=null;}
      for(const b of $$('.clue',host)) b.classList.remove('clue');
      draw();
      if(found.size===game.words.length) api.win(hints?hints>2?1:2:3);
    }
    const grid=$('.soup',host);
    const at=event=>document.elementFromPoint(event.clientX,event.clientY)?.closest('[data-letter]');
    let down=null;
    grid.onpointerdown=event=>{down=at(event);dragged=false;if(down?.hasPointerCapture?.(event.pointerId)) down.releasePointerCapture(event.pointerId);};
    grid.onpointermove=event=>{
      if(!down||!event.buttons) return;
      const over=at(event);
      if(!over||over===down&&!dragged) return;
      dragged=true;
      const cells=q.lineCells(game.size,Number(down.dataset.letter),Number(over.dataset.letter));
      for(const b of $$('[data-letter]',grid)) b.classList.toggle('path',cells.includes(Number(b.dataset.letter)));
    };
    grid.onpointerup=event=>{
      const up=at(event);
      for(const b of $$('.path',grid)) b.classList.remove('path');
      if(dragged&&down&&up&&api.alive()) {first=null;touch(Number(down.dataset.letter));if(up!==down) touch(Number(up.dataset.letter));if(first!==null) {first=null;draw();}}
      down=null;
    };
    grid.onpointercancel=()=>{down=null;for(const b of $$('.path',grid)) b.classList.remove('path');};
    grid.onclick=event=>{
      if(dragged) {dragged=false;return;}
      const b=event.target.closest('[data-letter]');
      if(b&&api.alive()) touch(Number(b.dataset.letter));
    };
    $('[data-clue]',host).onclick=()=>{
      if(!api.alive()) return;
      const word=game.words.find(w=>!found.has(w));
      for(let i=0;i<game.letters.length;i++) for(const [dx,dy] of [[1,0],[0,1],[1,1],[-1,0],[0,-1],[1,-1]]) {
        const n=word.length-1, x=i%game.size+dx*n, y=Math.floor(i/game.size)+dy*n;
        if(x<0||x>=game.size||y<0||y>=game.size||spell(q.lineCells(game.size,i,y*game.size+x))!==word) continue;
        hints++;letter(i).classList.add('clue');api.say('Busca '+word+': empieza en la letra que brilla.');
        return;
      }
    };
    draw();
  },

  parejas(host,api) {
    const game=q.pairs(api.k), matched=new Set();
    let open=[], tries=0, busy=false;
    host.innerHTML='<div class="cards-grid'+(game.translated?' words-in':'')+'">'+game.cards.map((_,i)=>'<button type="button" data-card="'+i+'"></button>').join('')+'</div>';
    function draw() {
      api.hud('<span>🃏 '+matched.size+' de '+game.count+'</span><span>'+tries+' intentos</span>');
      for(const b of $$('[data-card]',host)) {
        const i=Number(b.dataset.card), card=game.cards[i], up=open.includes(i)||matched.has(card.id);
        b.className=(up?'up':'')+(matched.has(card.id)?' matched':'');
        b.textContent=up?card.face:'';
        b.setAttribute('aria-label','Carta '+(i+1)+': '+(up?card.face:'boca abajo'));
      }
    }
    host.onclick=event=>{
      const b=event.target.closest('[data-card]');
      if(!b||busy||!api.alive()) return;
      const i=Number(b.dataset.card);
      if(open.includes(i)||matched.has(game.cards[i].id)) return;
      open.push(i);api.noise('tick');
      if(open.length===2) {
        tries++;
        const [x,y]=open.map(n=>game.cards[n]);
        if(x.id===y.id) {
          matched.add(x.id);open=[];api.noise('good');
          if(game.translated) api.say([x.face,y.face].sort((a,b)=>b.length-a.length).join(' = '));
        } else {busy=true;api.wait(()=>{open=[];busy=false;draw();},900);}
      }
      draw();
      if(matched.size===game.count) api.win(tries<=game.count*2?3:tries<=game.count*2.8?2:1);
    };
    draw();
  },

  cazaniebla(host,api) {
    const rule=q.hunt(api.k), faces=['👾','👻','👹','🤡','👽'];
    let hits=0, lives=3, wait=.4;
    const live=new Map();
    host.innerHTML='<p class="target">Toca: <strong class="rule">'+esc(rule.text)+'</strong></p><div class="holes">'+Array.from({length:9},(_,i)=>'<button type="button" data-hole="'+i+'" aria-label="Agujero vacío"></button>').join('')+'</div>';
    const timer=clock(api,rule.seconds,()=>api.lose('Has cazado '+hits+' de '+rule.goal+'. ¡Casi los tienes!'));
    const hud=()=>{api.hud(hearts(lives,3)+'<span>👾 '+hits+' de '+rule.goal+'</span>'+timer.html);};
    hud();
    const hole=i=>$('[data-hole="'+i+'"]',host);
    const clear=i=>{live.delete(i);const b=hole(i);b.className='';b.textContent='';b.setAttribute('aria-label','Agujero vacío');};
    $('.holes',host).onclick=event=>{
      const b=event.target.closest('[data-hole]');
      const i=Number(b?.dataset.hole), monster=live.get(i);
      if(!monster||monster.gone||!api.alive()) return;
      monster.gone=true;monster.left=.3;
      if(rule.test(monster.n)) {hits++;b.classList.add('caught');api.noise('good');} else {lives--;b.classList.add('wrong');api.noise('hurt');shake(host);api.say(monster.n+' no cumple la regla.');}
      hud();
      if(!lives) api.lose('Se han escapado. Lee la regla y respira antes de tocar.');
      else if(hits===rule.goal) api.win(lives);
    };
    api.frame(dt=>{
      timer.tick(dt);
      for(const [i,m] of live) {m.left-=dt;if(m.left<=0) clear(i);}
      wait-=dt;
      if(wait>0||live.size>5) return;
      wait=rule.every;
      const free=[...Array(9).keys()].filter(i=>!live.has(i)), i=free[Math.floor(Math.random()*free.length)], n=rule.next();
      live.set(i,{n,left:rule.stay});
      hole(i).className='up';
      hole(i).innerHTML='<span aria-hidden="true">'+faces[n%faces.length]+'</span><b>'+n+'</b>';
      hole(i).setAttribute('aria-label','Monstruo '+n);
    });
  },

  duelo(host,api) {
    const region=regions.findIndex(r=>r.boss===api.boss), fight=q.duel(region);
    const maxHearts=fight.hearts+(api.easy?3:0);
    let hp=fight.hp, lives=maxHearts, streak=0, turn=0, waiting=false;
    host.innerHTML='<div class="boss"><span class="boss-face" aria-hidden="true">'+api.boss.icon+'</span><div class="boss-life" role="img"><span></span></div><p class="shout" role="status"></p></div><p class="prompt"></p><div class="answers"></div>';
    const timer=clock(api,fight.seconds,()=>answer(null));
    const face=$('.boss-face',host), shout=$('.shout',host);
    function hud() {
      api.hud(hearts(lives,maxHearts)+(streak?'<span>🔥 '+streak+'</span>':'')+timer.html);
      $('.boss-life',host).setAttribute('aria-label','Vida del jefe: '+Math.max(0,hp)+' de '+fight.hp);
      $('.boss-life span',host).style.width=Math.max(0,hp/fight.hp*100)+'%';
    }
    function ask() {
      waiting=false;timer.reset();
      const {prompt,options}=fight.deck[turn%fight.deck.length];
      $('.prompt',host).textContent=prompt;
      $('.answers',host).innerHTML=q.mix(Math.random,options.map((text,i)=>({text,i}))).map(o=>'<button type="button" class="option" data-answer="'+o.i+'">'+esc(o.text)+'</button>').join('');
      shout.textContent='';hud();
    }
    function answer(i) {
      if(waiting||!api.alive()) return;
      waiting=true;turn++;
      const right=$('[data-answer="0"]',host);
      right.classList.add('right');
      if(i===0) {
        streak++;
        const power=streak%3===0?2:1;
        hp-=power;api.noise('hit');shake(face);
        shout.textContent=power===2?'💥 ¡GOLPE DOBLE!':'⚔️ ¡Zas!';
      } else {
        streak=0;lives--;api.noise('hurt');shake(host);
        shout.textContent=(i===null?'⏰ ¡Tarde! ':'🛡️ ¡Ay! ')+'Era: '+right.textContent;
        if(i!==null) $('[data-answer="'+i+'"]',host).classList.add('wrong');
      }
      hud();
      if(hp<=0) {face.classList.add('defeated');return api.win(lives>=maxHearts-1?3:lives>=2?2:1);}
      if(!lives) return api.lose(api.boss.name+' gana esta vez, pero ya conoces sus trucos.');
      api.wait(ask,i===0?900:2400);
    }
    $('.answers',host).onclick=event=>{const b=event.target.closest('[data-answer]');if(b) answer(Number(b.dataset.answer));};
    ask();
    api.frame(dt=>{if(!waiting) timer.tick(dt);});
  }
};
