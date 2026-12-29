// Páginas de la aventura: camino de etapas, juegos libres, criaturas y campamento.
import {$,$$,confetti,esc,heading,link,sfx} from './ui.js';
import {worldById} from './catalog.js';
import {games,regions,shop,themes} from './quest-data.js';
import {buy,buyTheme,campSlots,canPlay,creature,eggs,finishRoom,finishStage,openStages,seenGames,stages,stagesPerRegion,taskText} from './quest.js';
import {playGame} from './games.js';

const titleOf=region=>region.title??worldById[region.id].title;
const homeOf=region=>region.id==='niebla'?'#/niebla':'#/mundo/'+region.id;

export function regionInfo(game,id) {
  const from=regions.findIndex(r=>r.id===id)*stagesPerRegion;
  return {from,cleared:Math.max(0,Math.min(stagesPerRegion,game.stages.length-from)),open:game.stages.length>=from};
}

function waitText(game) {
  return game.stages.length>=stages.length?'¡Has salvado todas las islas! Vuelve a cualquier etapa a por sus tres estrellas.':
    'Mañana el viento abrirá '+game.pace+' etapas más. Hoy puedes ir a los juegos libres, mejorar estrellas o decorar tu isla.';
}

export function adventureHome(state) {
  const {game}=state, n=game.stages.length, ready=canPlay(game,n), stage=stages[n], region=regions[stage?.region??9];
  const waiting=eggs(game);
  return '<section class="card quest" style="--world:'+(region.color??worldById[region.id].color)+'"><div class="quest-main"><p class="eyebrow">Día '+game.days+' de aventura</p>'+
    (ready?'<h2>'+esc(titleOf(region))+' · Etapa '+(stage.place+1)+'</h2><p>'+esc(stage.place?'Ahora toca: '+games[stage.game].title+'.':region.intro)+'</p>'+link('#/etapa/'+n,'▶ ¡A jugar!','button primary big'):
      '<h2>'+(n===stages.length?'¡Islas salvadas!':'¡Etapas de hoy superadas!')+'</h2><p>'+waitText(game)+'</p><div class="row">'+link('#/juegos','Juegos libres','button primary big')+link('#/isla','Ir a mi isla')+'</div>')+
    '<p class="meter-text">'+n+' de '+stages.length+' etapas</p><progress max="'+stages.length+'" value="'+n+'" aria-label="Etapas de la aventura"></progress></div>'+
    '<div class="quest-side"><h3>Encargos de hoy</h3><ul class="tasks">'+game.daily.tasks.map(t=>'<li class="'+(t[3]>=t[2]?'done':'')+'"><span aria-hidden="true">'+(t[3]>=t[2]?'✅':'⬜')+'</span> '+esc(taskText(t,worldById[t[1]]?.label))+' <strong>'+t[3]+'/'+t[2]+'</strong></li>').join('')+'</ul><p class="meter-text">20 ✨ por encargo y 20 más si haces los tres.</p>'+
    (waiting?link('#/isla','🥚 Tienes '+(waiting===1?'un huevo':waiting+' huevos')+' por abrir','button'):'')+
    (n>=135?link('#/niebla','🌫️ El Corazón de la Niebla','button'):'')+'</div></section>';
}

export function trail(state,id) {
  const {game}=state, region=regions.find(r=>r.id===id), {from,cleared,open}=regionInfo(game,id);
  const nodes=stages.slice(from,from+stagesPerRegion).map(stage=>{
    const n=stage.index, stars=game.stages[n]??0, playable=canPlay(game,n), boss=stage.game==='duelo';
    const icon=boss?region.boss.icon:games[stage.game].icon, label='Etapa '+(stage.place+1)+', '+(boss?'jefe '+region.boss.name:games[stage.game].title);
    const body='<span class="node-icon" aria-hidden="true">'+(playable?icon:'🔒')+'</span><span class="node-stars" aria-hidden="true">'+(stars?'★'.repeat(stars)+'<i>'+'★'.repeat(3-stars)+'</i>':stage.place+1)+'</span>';
    const here=n===game.stages.length&&playable;
    return '<li>'+(playable?'<a class="node'+(boss?' boss-node':'')+(here?' here':'')+'" href="#/etapa/'+n+'" aria-label="'+esc(label)+(stars?', '+stars+' estrellas':'')+'">'+(here?'<span class="walker" aria-hidden="true">'+state.profile.badge+'</span>':'')+body+'</a>':
      '<span class="node locked'+(boss?' boss-node':'')+'" role="img" aria-label="'+esc(label)+', cerrada">'+body+'</span>')+'</li>';
  }).join('');
  const story=cleared===stagesPerRegion?region.end:open?region.intro:'La niebla cubre este camino. Primero salva la isla anterior. ¡Los retos de abajo ya están abiertos!';
  return '<section class="panel route"><p class="story"><span aria-hidden="true">'+(cleared===stagesPerRegion?'🔥':region.boss.icon)+'</span> '+esc(story)+'</p><ol class="nodes">'+nodes+'</ol>'+
    (open&&cleared<stagesPerRegion&&openStages(game)<=game.stages.length?'<p class="notice">'+waitText(game)+'</p>':'')+'</section>';
}

export function regionPage(host,state) {
  const region=regions.at(-1);
  host.innerHTML=link('#/','← Atlas','back')+heading('Última región',region.title)+trail(state,region.id);
}

const prize=(coins)=>'<p class="prize">'+(coins?'✨ +'+coins+' chispas':'Ya tenías este premio. ¡Buena práctica!')+'</p>';

export function stagePage(host,ctx,n) {
  const stage=stages[n];
  if(!stage||!canPlay(ctx.state.game,n)) {
    host.innerHTML=link('#/','← Atlas','back')+heading('Aventura','Esta etapa aún está cerrada',stage?waitText(ctx.state.game):'')+link('#/juegos','Juegos libres','button primary');
    return;
  }
  const region=regions[stage.region], boss=stage.game==='duelo'?region.boss:null;
  let result;
  playGame(host,stage.game,stage.level,{
    sound:ctx.state.profile.sound,badge:ctx.state.profile.badge,boss,exit:homeOf(region),subtitle:titleOf(region)+' · Etapa '+(stage.place+1),
    onWin(stars) {
      const error=ctx.change(next=>{result=finishStage(next.game,n,stars);});
      if(error) {result=null;return '<p class="notice">'+esc(error)+'</p><div class="row center">'+link(homeOf(region),'Volver')+'</div>';}
      const game=ctx.state.game, more=canPlay(game,n+1);
      return (boss&&result.first?'<p class="story">'+esc(region.end)+'</p>':'')+prize(result.coins)+(result.egg?'<div data-egg></div>':'')+
        '<div class="row center">'+(more?link('#/etapa/'+(n+1),'Siguiente etapa','button primary big'):link(homeOf(region),'Ver el camino','button primary big'))+(stars<3?'<button type="button" data-again>Mejorar estrellas</button>':'')+link(homeOf(region),'Mapa')+'</div>'+
        (more||n+1<game.stages.length?'':'<p class="meter-text">'+waitText(game)+'</p>');
    },
    after(stageHost) {const nest=$('[data-egg]',stageHost);if(nest&&result?.egg) hatch(nest,ctx);}
  });
}

function hatch(host,ctx,onDone=()=>{}) {
  let taps=0;
  host.innerHTML='<div class="nest"><button type="button" class="egg" aria-label="Romper el huevo">🥚</button><p role="status">¡Un huevo! Tócalo tres veces.</p></div>';
  const button=$('.egg',host);
  button.onclick=()=>{
    taps++;
    if(ctx.state.profile.sound) sfx([300+taps*150]);
    button.className='egg crack'+taps;
    $('p',host).textContent=['¡Se mueve!','¡Se está rompiendo!'][taps-1]??'';
    if(taps<3) return;
    const found=creature(ctx.state.game.hatched);
    const error=ctx.change(next=>{if(eggs(next.game)>0) next.game.hatched++;});
    host.innerHTML='<div class="nest born"><span class="creature-big" aria-hidden="true">'+found.icon+'</span><h3>'+esc(found.name)+'</h3><p>'+esc(error||found.fact)+'</p></div>';
    if(ctx.state.profile.sound) sfx([523,659,784,1047]);
    confetti($('.nest',host));
    onDone();
  };
}

export function gamesPage(host,ctx,id) {
  const {game}=ctx.state, open=seenGames(game);
  if(open.includes(id)) {
    const level=(game.room[id]??0)+1;
    playGame(host,id,level,{sound:ctx.state.profile.sound,badge:ctx.state.profile.badge,exit:'#/juegos',subtitle:'Juego libre · Nivel '+level,
      onWin(stars) {
        let result;
        const error=ctx.change(next=>{result=finishRoom(next.game,id,stars);});
        return (error?'<p class="notice">'+esc(error)+'</p>':'<p class="prize">Nivel '+level+' superado'+(result.coins?' · ✨ +'+result.coins:'')+'</p>')+'<div class="row center"><button type="button" class="primary big" data-next>Nivel siguiente</button>'+link('#/juegos','Otros juegos')+'</div>';
      },
      after(stage) {const next=$('[data-next]',stage);if(next) next.onclick=()=>gamesPage(host,ctx,id);}
    });
    return;
  }
  host.innerHTML=heading('Sala de juegos','Juegos libres','Sin límite de partidas: cada nivel es distinto y un poco más difícil. Los juegos se abren según avanzas en la aventura.')+
    [['Pura diversión',true],['Ingenio y retos',false]].map(([name,fun])=>'<h2 class="section-title">'+name+'</h2><div class="cards">'+Object.entries(games).filter(([key,info])=>key!=='duelo'&&Boolean(info.fun)===fun).map(([key,info])=>{
      const ready=open.includes(key);
      return '<article class="card mission-card game-card'+(ready?'':' closed')+'" style="--world:#7c5cff"><span class="symbol" aria-hidden="true">'+(ready?info.icon:'🔒')+'</span><h2>'+esc(info.title)+'</h2><p class="meter-text">'+(ready?'Récord: nivel '+(game.room[key]??0):'Aparecerá en la aventura')+'</p>'+(ready?link('#/juegos/'+key,'Jugar nivel '+((game.room[key]??0)+1),'button primary'):'')+'</article>';
    }).join('')+'</div>').join('');
}

export function campPage(host,ctx) {
  let held=null;
  const change=update=>{const error=ctx.change(update);if(error) $('[data-camp-note]',host).textContent=error;return !error;};
  function draw(message='') {
    const {game,profile}=ctx.state, slots=Object.fromEntries(Object.entries(game.items).map(([n,slot])=>[slot,Number(n)]));
    const born=Array.from({length:game.hatched},(_,i)=>creature(i));
    // Pasean las doce últimas para que quepan en una pantalla pequeña.
    const walking=born.slice(-12);
    host.innerHTML=heading('Tu refugio','Mi isla','Decórala con tus chispas y llénala de criaturas.')+
      '<div data-nest></div><section class="camp theme'+game.theme+'" aria-label="Tu isla"><div class="camp-grid">'+Array.from({length:campSlots},(_,slot)=>{
        const n=slots[slot];
        return '<button type="button" data-slot="'+slot+'" aria-pressed="'+(held!==null&&held===n)+'" aria-label="Hueco '+(slot+1)+': '+(n===undefined?'vacío':esc(shop[n].name))+'">'+(n===undefined?'':shop[n].icon)+'</button>';
      }).join('')+'</div>'+walking.map((c,i)=>'<button type="button" class="pet" data-pet="'+(born.length-walking.length+i)+'" style="top:'+(12+i*37%74)+'%;animation-duration:'+(14+i*3%11)+'s;animation-delay:-'+i*2.3+'s" aria-label="'+esc(c.name)+'">'+c.icon+'</button>').join('')+
      '<span class="pet you" aria-hidden="true">'+profile.badge+'</span></section>'+
      '<p class="feedback camp-note" role="status" data-camp-note>'+esc(message||(Object.keys(game.items).length?'Toca un objeto y luego un hueco para moverlo. Toca una criatura para saludarla.':'Compra tu primer objeto en la tienda de abajo.'))+'</p>'+
      '<h2 class="section-title">Tienda <span class="chip">✨ '+game.coins+'</span></h2><div class="shop">'+shop.map((item,n)=>{
        const owned=Object.hasOwn(game.items,n);
        return '<button type="button" data-buy="'+n+'" '+(owned||game.coins<item.price?'disabled':'')+'><span class="shop-icon" aria-hidden="true">'+item.icon+'</span><span>'+esc(item.name)+'</span><strong>'+(owned?'✔ Es tuyo':'✨ '+item.price)+'</strong></button>';
      }).join('')+'</div><h2 class="section-title">Paisajes</h2><div class="shop">'+themes.map((theme,n)=>{
        const owned=game.themes.includes(n);
        return '<button type="button" data-theme="'+n+'" '+(game.theme===n||!owned&&game.coins<theme.price?'disabled':'')+'><span class="shop-icon swatch-theme theme'+n+'" aria-hidden="true"></span><span>'+esc(theme.name)+'</span><strong>'+(game.theme===n?'✔ Puesto':owned?'Poner':'✨ '+theme.price)+'</strong></button>';
      }).join('')+'</div><h2 class="section-title">Álbum de criaturas <span class="chip">'+game.hatched+' de '+regions.length*5+'</span></h2><p>Cada tres etapas superadas encuentras un huevo.</p>'+
      '<ul class="album">'+Array.from({length:regions.length*5},(_,i)=>i<game.hatched?'<li><span aria-hidden="true">'+creature(i).icon+'</span><strong>'+esc(creature(i).name)+'</strong><small>'+esc(creature(i).fact)+'</small></li>':'<li class="unknown"><span aria-hidden="true">❔</span><strong>Por descubrir</strong></li>').join('')+'</ul>';
    if(eggs(game)) hatch($('[data-nest]',host),ctx,()=>{
      const nest=$('[data-nest]',host);
      nest.insertAdjacentHTML('beforeend','<div class="row center"><button type="button" class="primary" data-meet>'+(eggs(ctx.state.game)?'Abrir otro huevo':'¡Bienvenida a la isla!')+'</button></div>');
      $('[data-meet]',nest).onclick=()=>draw();
    });
  }
  const greet=i=>{const c=creature(i);$('[data-camp-note]',host).textContent=c.icon+' '+c.name+': '+c.fact;if(ctx.state.profile.sound) sfx([520+i*13,700+i*13]);};
  const refocus=selector=>$(selector,host)?.focus({preventScroll:true});
  host.onclick=event=>{
    const button=event.target.closest('button');
    if(!button||!$('.camp',host)) return;
    const {slot,buy:item,theme,pet}=button.dataset, {game}=ctx.state;
    if(pet!==undefined) return greet(Number(pet));
    if(item!==undefined) {
      const n=Number(item);
      if(change(next=>{buy(next.game,n);})) {if(ctx.state.profile.sound) sfx([523,784]);held=null;draw('¡'+shop[n].name+' ya está en tu isla! Tócalo y luego toca un hueco para moverlo.');refocus('[data-slot="'+ctx.state.game.items[n]+'"]');}
    } else if(theme!==undefined) {
      if(change(next=>{buyTheme(next.game,Number(theme));})) {draw('¡Paisaje nuevo!');host.scrollIntoView({block:'start'});}
    } else if(slot!==undefined) {
      const at=Number(slot), there=Object.keys(game.items).find(n=>game.items[n]===at);
      if(held===null) {if(there!==undefined) held=Number(there);}
      else {
        const from=game.items[held], moving=held;
        held=null;
        if(from!==at) change(next=>{if(there!==undefined) next.game.items[there]=from;next.game.items[moving]=at;});
      }
      draw(held===null?'':'Ahora toca el hueco donde quieres poner: '+shop[held].name+'.');
      refocus('[data-slot="'+at+'"]');
    }
  };
  draw();
}
