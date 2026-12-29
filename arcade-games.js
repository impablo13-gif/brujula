// Pantallas de los juegos de pura diversión. La mecánica está en arcade.js.
import {$,$$} from './ui.js';
import * as a from './arcade.js';

const canvas=(host,width,height,label)=>{
  host.insertAdjacentHTML('beforeend','<canvas class="stage" width="'+width+'" height="'+height+'" role="img" aria-label="'+label+'"></canvas>');
  const element=$('canvas',host), pen=element.getContext('2d');
  pen.textAlign='center';pen.textBaseline='middle';
  return [element,pen];
};
// El color opaco evita que el emoji herede la transparencia del último trazo.
const emoji=(pen,text,x,y,size)=>{pen.fillStyle='#000';pen.font=size+'px sans-serif';pen.fillText(text,x,y);};
function box(pen,x,y,w,h,r,color) {pen.fillStyle=color;pen.beginPath();pen.roundRect(x,y,w,h,r);pen.fill();}

// Teclas para un juego: se quitan solas cuando la partida termina.
function onKeys(api,down,up) {
  const listen=(type,fn)=>{
    const handler=event=>{if(!api.alive()) return window.removeEventListener(type,handler);if(fn(event.key)) event.preventDefault();};
    window.addEventListener(type,handler);
  };
  listen('keydown',down);
  if(up) listen('keyup',up);
}
// Cuatro direcciones: deslizar sobre el tablero, flechas del teclado o botones.
function fourWays(host,board,api,go) {
  const arrows={ArrowUp:'arriba',ArrowDown:'abajo',ArrowLeft:'izquierda',ArrowRight:'derecha'}, signs={arriba:'▲',izquierda:'◀',derecha:'▶',abajo:'▼'};
  host.insertAdjacentHTML('beforeend','<div class="dpad">'+Object.entries(signs).map(([name,sign])=>'<button type="button" class="d-'+name+'" data-go-to="'+name+'" aria-label="'+name[0].toUpperCase()+name.slice(1)+'">'+sign+'</button>').join('')+'</div>');
  const move=name=>{if(api.alive()) go(a.dirs[name]);};
  $('.dpad',host).onpointerdown=event=>{const b=event.target.closest('[data-go-to]');if(b) move(b.dataset.goTo);};
  $('.dpad',host).onclick=event=>{const b=event.target.closest('[data-go-to]');if(b&&!event.detail) move(b.dataset.goTo);};
  let from=null;
  board.style.touchAction='none';
  board.onpointerdown=event=>{from=[event.clientX,event.clientY];};
  board.onpointermove=event=>{
    if(!from) return;
    const dx=event.clientX-from[0], dy=event.clientY-from[1];
    if(Math.max(Math.abs(dx),Math.abs(dy))<24) return;
    from=null;
    move(Math.abs(dx)>Math.abs(dy)?dx>0?'derecha':'izquierda':dy>0?'abajo':'arriba');
  };
  // Tras un gesto se puede enlazar otro sin levantar el dedo.
  board.addEventListener('pointermove',event=>{if(event.buttons) from??=[event.clientX,event.clientY];});
  board.onpointerup=board.onpointercancel=()=>{from=null;};
  onKeys(api,key=>arrows[key]?(move(arrows[key]),true):false);
}
// Izquierda y derecha: seguir el dedo o el ratón, flechas o botones. Mantener pulsado mueve sin parar.
function sideways(host,view,api,follow,step) {
  host.insertAdjacentHTML('beforeend','<div class="steer"><button type="button" data-side="-1" aria-label="Izquierda">◀</button><button type="button" data-side="1" aria-label="Derecha">▶</button></div>');
  const state={push:0}, keys={ArrowLeft:-1,ArrowRight:1};
  const track=event=>{const r=view.getBoundingClientRect();follow((event.clientX-r.left)/r.width);};
  view.style.touchAction='none';
  view.onpointerdown=event=>{if(event.isTrusted) view.setPointerCapture(event.pointerId);track(event);};
  view.onpointermove=event=>{if(event.pointerType==='mouse'||event.buttons) track(event);};
  for(const b of $$('[data-side]',host)) {
    b.onpointerdown=event=>{event.preventDefault();state.push=Number(b.dataset.side);};
    b.onpointerup=b.onpointerleave=b.onpointercancel=()=>{state.push=0;};
    b.onclick=event=>{if(!event.detail) step(Number(b.dataset.side));};
  }
  onKeys(api,key=>keys[key]?(state.push=keys[key],true):false,key=>{if(keys[key]===state.push) state.push=0;return false;});
  return state;
}
// Un solo botón: tocar el dibujo, el botón o la barra espaciadora.
function oneButton(host,view,api,label,act) {
  host.insertAdjacentHTML('beforeend','<button type="button" class="primary big" data-act>'+label+'</button>');
  const button=$('[data-act]',host), run=()=>{if(api.alive()) act();};
  view.style.touchAction='none';
  view.onpointerdown=run;
  button.onpointerdown=event=>{event.preventDefault();run();};
  button.onclick=event=>{if(!event.detail) run();};
  onKeys(api,key=>key==='ArrowUp'||key===' '&&document.activeElement!==button?(run(),true):false);
}
const point=(view,event)=>{const r=view.getBoundingClientRect();return [(event.clientX-r.left)/r.width,(event.clientY-r.top)/r.height];};
const meter=share=>'<span class="clock" aria-hidden="true"><span style="transform:scaleX('+Math.max(0,Math.min(1,share))+')"></span></span>';

export const arcade={
  carrera(host,api) {
    const s=a.runner(api.k), [view,pen]=canvas(host,600,400,'Carrera de saltos. Salta con la barra espaciadora o tocando.');
    host.insertAdjacentHTML('beforeend','<button type="button" class="primary big" data-jump>¡Saltar!</button>');
    view.game=s; // permite que la prueba automática lea la partida
    const unit=62, ground=325, me=1.7;
    const jump=()=>{if(api.alive()&&a.jump(s)) api.noise('pop');};
    view.style.touchAction='none';
    view.onpointerdown=jump;
    $('[data-jump]',host).onpointerdown=event=>{event.preventDefault();jump();};
    $('[data-jump]',host).onclick=event=>{if(!event.detail) jump();};
    onKeys(api,key=>key===' '&&document.activeElement?.matches('[data-jump]')?false:key===' '||key==='ArrowUp'?(jump(),true):false);
    let shown='';
    api.frame(dt=>{
      const event=a.stepRunner(s,dt);
      if(event) api.noise(event==='golpe'?'hurt':'good');
      const state=s.lives+' '+s.stars+' '+Math.floor(s.x/s.end*50);
      if(state!==shown) {shown=state;api.hud(api.hearts(s.lives,3)+'<span>⭐ '+s.stars+'</span>'+meter(s.x/s.end));}
      const sky=pen.createLinearGradient(0,0,0,ground);
      sky.addColorStop(0,'#6b4fd8');sky.addColorStop(1,'#ffb37a');
      pen.fillStyle=sky;pen.fillRect(0,0,600,400);
      emoji(pen,'🌞',500,70,60);
      for(let i=0;i<5;i++) emoji(pen,'☁️',((i*190-s.x*14)%950+950)%950-120,60+i*37%90,48);
      for(let i=0;i<7;i++) emoji(pen,'⛰️',((i*150-s.x*28)%1050+1050)%1050-120,ground-30,110);
      box(pen,0,ground,600,90,0,'#e8a656');
      pen.fillStyle='#c98438';
      for(let i=0;i<14;i++) pen.fillRect(((i*60-s.x*unit)%840+840)%840-60,ground+16+i%3*20,26,6);
      for(const o of s.obstacles) {
        const x=(o.x-s.x+me)*unit;
        if(x<-60||x>660) continue;
        emoji(pen,'🌵',x,ground-o.h*unit*.55,o.h*unit*1.15);
        if(o.star) emoji(pen,'⭐',x,ground-2.1*unit,38);
      }
      const left=(s.end-s.x+me)*unit;
      if(left<660) emoji(pen,'🏁',left,ground-45,80);
      pen.save();
      pen.translate(me*unit,ground-s.y*unit-27);
      pen.rotate(s.y?s.vy*-.03:Math.sin(s.x*5)*.12);
      if(s.safe&&Math.floor(s.safe*12)%2) pen.globalAlpha=.35;
      emoji(pen,api.badge,0,0,56);
      pen.restore();
      if(s.lives<=0) api.lose('¡Ay, qué pinchos! Salta un poquito antes.');
      else if(s.x>=s.end) api.win(s.lives);
    });
  },

  torre(host,api) {
    const s=a.tower(api.k), [view,pen]=canvas(host,500,560,'Torre de bloques. Suelta el bloque con la barra espaciadora o tocando.');
    host.insertAdjacentHTML('beforeend','<button type="button" class="primary big" data-drop>¡Soltar!</button>');
    view.game=s;
    const high=38;
    let camera=0, fallen=[], flash='', shine=0;
    const hud=()=>api.hud('<span>🏗️ Piso '+(s.blocks.length-1)+' de '+s.goal+'</span>'+(s.perfect>1?'<span>🔥 '+s.perfect+' perfectos</span>':''));
    hud();
    const drop=()=>{
      if(!api.alive()) return;
      const before=s.blocks.at(-1), x=s.x, result=a.drop(s);
      shine=.7;
      if(result==='fuera') {fallen.push({x,w:before.w,row:s.blocks.length,y:0,v:0});return api.lose('El bloque se ha caído. Llegaste al piso '+(s.blocks.length-1)+'.');}
      const top=s.blocks.at(-1), cut=before.w-top.w;
      if(result==='bien') fallen.push({x:x>before.x?top.x+top.w/2+cut/2:top.x-top.w/2-cut/2,w:cut,row:s.blocks.length-1,y:0,v:0});
      flash=result==='perfecto'?'¡Perfecto!':'';
      api.noise(result==='perfecto'?'good':'pop');hud();
      if(s.blocks.length>s.goal) api.win(top.w>.3?3:top.w>.14?2:1);
    };
    view.style.touchAction='none';
    view.onpointerdown=drop;
    $('[data-drop]',host).onpointerdown=event=>{event.preventDefault();drop();};
    $('[data-drop]',host).onclick=event=>{if(!event.detail) drop();};
    onKeys(api,key=>key===' '&&!document.activeElement?.matches('[data-drop]')?(drop(),true):false);
    const color=row=>'hsl('+(row*23+260)%360+' 78% 60%)';
    api.frame(dt=>{
      a.stepTower(s,dt);shine=Math.max(0,shine-dt);
      camera+=(Math.max(0,s.blocks.length-7)*high-camera)*Math.min(1,dt*6);
      const climb=Math.min(1,s.blocks.length/24), sky=pen.createLinearGradient(0,0,0,560);
      sky.addColorStop(0,'hsl('+(200+climb*50)+' 80% '+(70-climb*48)+'%)');sky.addColorStop(1,'hsl('+(195+climb*40)+' 85% '+(85-climb*35)+'%)');
      pen.fillStyle=sky;pen.fillRect(0,0,500,560);
      emoji(pen,'☁️',90,180+camera*.4,70);emoji(pen,'☁️',400,60+camera*.4,60);emoji(pen,'🌙',380,-330+camera,70);emoji(pen,'🪐',110,-420+camera,70);
      const level=row=>500-row*high+camera;
      box(pen,0,level(0)+high,500,300,0,'#5cb85c');
      const draw=(x,w,y,row)=>{box(pen,(x-w/2)*500,y,w*500,high-3,7,color(row));pen.fillStyle='#ffffff55';pen.fillRect((x-w/2)*500+6,y+5,Math.max(0,w*500-12),5);};
      s.blocks.forEach((b,row)=>draw(b.x,b.w,level(row),row));
      draw(s.x,s.blocks.at(-1).w,level(s.blocks.length),s.blocks.length);
      for(const f of fallen) {f.v+=1500*dt;f.y+=f.v*dt;draw(f.x,f.w,level(f.row)+f.y,f.row);}
      fallen=fallen.filter(f=>f.y<800);
      if(shine&&flash) {pen.font='900 44px sans-serif';pen.fillStyle='#fff';pen.strokeStyle='#3b2a8f';pen.lineWidth=8;pen.strokeText(flash,250,120);pen.fillText(flash,250,120);}
    });
  },

  frutas(host,api) {
    const s=a.fruits(api.k), faces=['🍓','🍋','🫐','🍏','🍊','🍇'], names=['fresa','limón','arándanos','manzana','naranja','uvas'], total=s.moves;
    host.insertAdjacentHTML('beforeend','<div class="fruits">'+s.cells.map((_,i)=>'<button type="button" data-fruit="'+i+'"></button>').join('')+'</div>');
    const grid=$('.fruits',host), cells=$$('[data-fruit]',host);
    grid.game=s;
    let first=null, busy=false, down=null, dragged=false;
    function draw(values=s.cells) {
      api.hud('<span>🎯 '+Math.min(s.got,s.goal)+' de '+s.goal+'</span><span>Quedan '+s.moves+' jugadas</span>');
      cells.forEach((b,i)=>{
        const face=values[i]===a.bomb?'💣':faces[values[i]];
        b.className='';
        if(b.textContent!==face) {b.textContent=face;b.classList.add('new');}
        b.setAttribute('aria-pressed',String(first===i));
        b.setAttribute('aria-label','Fila '+(Math.floor(i/a.side)+1)+', columna '+(i%a.side+1)+': '+(values[i]===a.bomb?'bomba':names[values[i]]));
      });
    }
    function attempt(from,to) {
      first=null;
      const phases=a.swap(s,from,to);
      if(!phases) {api.noise('bad');api.shake(grid);return draw();}
      busy=true;
      const show=n=>{
        if(n===phases.length) {
          busy=false;draw();
          if(s.got>=s.goal) api.win(s.moves>=total*.25?3:s.moves>=total*.1?2:1);
          else if(!s.moves) api.lose('Te faltaban '+(s.goal-s.got)+' frutas. Busca grupos de cuatro: ¡dan bombas!');
          return;
        }
        const {before,gone,after}=phases[n];
        draw(before);
        if(n) api.say('¡Cadena ×'+(n+1)+'!');
        api.wait(()=>{for(const i of gone) cells[i].classList.add('burst');api.noise(gone.length>5?'hit':'good');},n?120:60);
        api.wait(()=>{draw(after);api.wait(()=>show(n+1),160);},330);
      };
      api.say('');show(0);
    }
    const touch=i=>{
      if(busy||!api.alive()) return;
      if(first===null) {first=i;api.noise('tick');draw();}
      else if(first===i) {first=null;draw();}
      else if(a.beside(first,i)) attempt(first,i);
      else {first=i;draw();}
    };
    grid.onpointerdown=event=>{down=event.target.closest('[data-fruit]')?[Number(event.target.closest('[data-fruit]').dataset.fruit),event.clientX,event.clientY]:null;dragged=false;};
    grid.onpointermove=event=>{
      if(!down||busy||!api.alive()) return;
      const dx=event.clientX-down[1], dy=event.clientY-down[2];
      if(Math.max(Math.abs(dx),Math.abs(dy))<20) return;
      const from=down[0], to=from+(Math.abs(dx)>Math.abs(dy)?Math.sign(dx):Math.sign(dy)*a.side);
      down=null;dragged=true;
      if(to>=0&&to<cells.length&&a.beside(from,to)) attempt(from,to);
    };
    grid.onpointerup=grid.onpointercancel=()=>{down=null;};
    grid.onclick=event=>{
      if(dragged) {dragged=false;return;}
      const b=event.target.closest('[data-fruit]');
      if(b) touch(Number(b.dataset.fruit));
    };
    draw();
  },

  comeluces(host,api) {
    const s=a.maze(api.k), size=520, unit=size/s.size, [view,pen]=canvas(host,size,size,'Laberinto. Muévete con las flechas, deslizando o con los botones.');
    view.game=s;
    fourWays(host,view,api,dir=>{s.want=dir;});
    const faces=['👻','👾','👹'];
    let time=0;
    const hud=()=>api.hud(api.hearts(s.lives,3)+'<span>💡 '+(s.total-s.lights.length)+' de '+s.total+'</span>'+(s.scared?'<span>⚡ ¡A por ellos!</span>':''));
    hud();
    let wasScared=false;
    api.frame(dt=>{
      time+=dt;
      const event=a.stepMaze(s,dt);
      if(event) {api.noise({luz:'tick',poder:'good',fantasma:'hit',golpe:'hurt'}[event]);if(event==='golpe') api.shake(view);}
      if(event||wasScared!==s.scared>0) {wasScared=s.scared>0;hud();}
      pen.fillStyle='#1b1746';pen.fillRect(0,0,size,size);
      for(let y=0;y<s.size;y++) for(let x=0;x<s.size;x++) if(!s.open[y][x]) box(pen,x*unit+1,y*unit+1,unit-2,unit-2,9,'#6a55e0');
      const at=v=>(v+.5)*unit;
      for(const l of s.lights) {
        if(l.power) emoji(pen,'⚡',at(l.x),at(l.y),unit*(.75+Math.sin(time*6)*.1));
        else {pen.fillStyle='#ffe066';pen.beginPath();pen.arc(at(l.x),at(l.y),unit*.17,0,7);pen.fill();}
      }
      for(const [i,g] of s.ghosts.entries()) {
        const [x,y]=a.spot(g);
        pen.globalAlpha=s.scared?s.scared<1.5&&Math.floor(time*8)%2?1:.6:1;
        emoji(pen,s.scared?'😱':faces[i%faces.length],at(x),at(y)+Math.sin(time*5+i)*2,unit*.85);
        pen.globalAlpha=1;
      }
      const [x,y]=a.spot(s.me);
      if(!s.safe||Math.floor(s.safe*8)%2) emoji(pen,api.badge,at(x),at(y),unit*.88);
      if(s.lives<=0) api.lose('¡Bu! Te han pillado. Guarda los rayos para cuando estén cerca.');
      else if(!s.lights.length) api.win(s.lives);
    });
  },

  serpiente(host,api) {
    const s=a.snake(api.k), size=520, unit=size/a.field, [view,pen]=canvas(host,size,size,'Serpiente. Muévete con las flechas, deslizando o con los botones.');
    view.game=s;
    fourWays(host,view,api,dir=>{a.steerSnake(s,dir);});
    const foods=['🍎','🍓','🍌','🍉','🍪','🍒'];
    let wait=1;
    const hud=()=>api.hud(api.hearts(s.lives,3)+'<span>🍎 '+s.eaten+' de '+s.goal+'</span>');
    hud();
    api.frame(dt=>{
      wait-=dt;
      if(wait<=0) {
        wait+=s.every;
        const event=a.stepSnake(s);
        if(event==='golpe') {wait=1;api.noise('hurt');api.shake(view);hud();}
        if(event==='comida') {api.noise('good');hud();}
      }
      for(let y=0;y<a.field;y++) for(let x=0;x<a.field;x++) {pen.fillStyle=(x+y)%2?'#a6e08a':'#b6ea9b';pen.fillRect(x*unit,y*unit,unit+1,unit+1);}
      const at=v=>(v+.5)*unit;
      for(const r of s.rocks) emoji(pen,'🪨',at(r.x),at(r.y),unit*.9);
      emoji(pen,foods[s.eaten%foods.length],at(s.food.x),at(s.food.y),unit*.85);
      s.body.forEach((p,i)=>{if(i) box(pen,p.x*unit+3,p.y*unit+3,unit-6,unit-6,14,i%2?'#7c5cff':'#9c84ff');});
      box(pen,s.body[0].x*unit,s.body[0].y*unit,unit,unit,16,'#5b3fd1');
      emoji(pen,api.badge,at(s.body[0].x),at(s.body[0].y),unit*.8);
      if(s.lives<=0) api.lose('La serpiente se ha hecho un nudo. ¡Llevaba '+s.eaten+' bocados!');
      else if(s.eaten>=s.goal) api.win(s.lives);
    });
  },

  bloques(host,api) {
    const s=a.bricks(api.k), unit=50, [view,pen]=canvas(host,500,650,'Rompebloques. Mueve la pala con las flechas o arrastrando.');
    view.game=s;
    const side=sideways(host,view,api,share=>{s.x=share*a.wall.w;},step=>{s.x+=step;});
    const colors=['#ff5d73','#ff9f43','#ffd23f','#4cd37b','#4aa8ff','#a77bff'];
    let shown='';
    api.frame(dt=>{
      s.x+=side.push*9*dt;
      for(const event of a.stepBricks(s,dt)) {
        api.noise({pala:'tick',bloque:'pop',regalo:'good',bum:'hit',golpe:'hurt'}[event]);
        if(event==='golpe') api.shake(view);
      }
      const state=s.lives+' '+s.list.length;
      if(state!==shown) {shown=state;api.hud(api.hearts(s.lives,3)+'<span>🧱 Quedan '+s.list.length+'</span>');}
      pen.fillStyle='#1b1746';pen.fillRect(0,0,500,650);
      for(const b of s.list) {
        box(pen,b.x*unit+2,b.y*unit+2,b.w*unit-4,b.h*unit-4,8,b.hits>1?'#c9cbe0':colors[b.color%colors.length]);
        pen.fillStyle='#ffffff55';pen.fillRect(b.x*unit+8,b.y*unit+7,b.w*unit-16,4);
        if(b.gift) emoji(pen,'🎁',(b.x+b.w/2)*unit,(b.y+b.h/2)*unit+2,22);
      }
      for(const g of s.gifts) emoji(pen,g.kind==='ancha'?'↔️':'🔮',g.x*unit,g.y*unit,36);
      const w=a.paddleWidth(s)*unit;
      box(pen,s.x*unit-w/2,a.wall.paddle*unit,w,20,10,s.wide?'#4cd37b':'#ffd23f');
      for(const b of s.balls) {pen.fillStyle='#fff';pen.beginPath();pen.arc(b.x*unit,b.y*unit,a.wall.radius*unit,0,7);pen.fill();}
      if(s.lives<=0) api.lose('Se han caído todas las bolas. ¡Solo quedaban '+s.list.length+' bloques!');
      else if(!s.list.length) api.win(s.lives);
    });
  },

  fusion(host,api) {
    const s=a.fusion(api.k), chain=['','🥚','🐣','🐥','🐔','🦆','🦢','🦚','🐲'], names=['vacía','huevo','pollito naciendo','pollito','gallina','pato','cisne','pavo real','dragón'];
    let undone=0;
    host.insertAdjacentHTML('beforeend','<p class="chain" aria-label="Orden de las criaturas">'+chain.slice(1,s.goal+1).map((c,i)=>'<span class="'+(i+1===s.goal?'goal-creature':'')+'">'+c+'</span>').join('<i>›</i>')+'</p><div class="merge"></div>');
    const grid=$('.merge',host);
    grid.game=s;
    let old=s.cells;
    function draw() {
      api.hud('<span>Consigue: '+chain[s.goal]+'</span><span>Tienes: '+chain[Math.max(...s.cells)]+'</span>');
      grid.innerHTML=s.cells.map((v,i)=>'<span class="m'+v+(v&&v!==old[i]?' new':'')+'" role="img" aria-label="Fila '+(Math.floor(i/4)+1)+', columna '+(i%4+1)+': '+names[v]+'">'+chain[v]+'</span>').join('');
      $('[data-undo]',host).disabled=!s.past.length||undone>2;
      $('[data-undo]',host).textContent='↩ Deshacer ('+(3-undone)+')';
    }
    fourWays(host,grid,api,dir=>{
      old=s.cells;
      const result=a.slide(s,dir);
      if(!result) return;
      api.noise(result.merged?result.merged>3?'good':'pop':'tick');draw();
      if(Math.max(...s.cells)>=s.goal) api.win(3-Math.min(2,undone));
      else if(a.stuck(s)&&undone>2) api.lose('No queda sitio. Prueba a guardar la criatura más grande en una esquina.');
      else if(a.stuck(s)) api.say('¡Tablero lleno! Deshaz movimientos para seguir.');
      else api.say('');
    });
    host.insertAdjacentHTML('beforeend','<div class="row center tools"><button type="button" data-undo></button><button type="button" data-restart>⟲ Empezar de nuevo</button></div>');
    $('[data-undo]',host).onclick=()=>{if(!api.alive()) return;undone++;s.cells=s.past[0];s.past=[];old=s.cells;api.say('');draw();};
    $('[data-restart]',host).onclick=()=>{if(!api.alive()) return;Object.assign(s,a.fusion(api.k));undone=0;old=s.cells;api.say('');draw();};
    draw();
  },

  cortafrutas(host,api) {
    const s=a.slicer(api.k), [view,pen]=canvas(host,500,600,'Fruta volando. Desliza para cortar, o usa las flechas izquierda, abajo y derecha para cortar cada zona.');
    view.game=s;view.style.touchAction='none';
    const faces=['🍉','🍊','🍎','🥝','🍍','🍑'], juice=['#ff4d5e','#ff9f1c','#ff5d73','#8fd14f','#ffd23f','#ffab91'], unit=50;
    let trail=[], halves=[], drops=[], from=null, combo=0;
    function cut(x1,y1,x2,y2,reach) {
      if(!api.alive()) return;
      for(const i of a.slice(s,x1,y1,x2,y2,reach)) {
        if(i.bomb) {api.noise('hurt');api.shake(view);api.say('¡Bum! Cuidado con las bombas.');combo=0;continue;}
        combo++;api.noise('pop');
        if(combo>2) api.say('¡Combo de '+combo+'!');
        for(const way of [-1,1]) halves.push({...i,vx:i.vx+way*2.2,vy:-3,way,turn:0});
        for(let n=0;n<7;n++) drops.push({x:i.x,y:i.y,vx:(Math.random()-.5)*8,vy:-Math.random()*6,color:juice[i.kind],life:.7});
      }
    }
    const at=event=>point(view,event).map((v,n)=>v*(n?12:10));
    view.onpointerdown=event=>{if(event.isTrusted) view.setPointerCapture(event.pointerId);from=at(event);combo=0;cut(...from,...from);};
    view.onpointermove=event=>{
      if(!from) return;
      const to=at(event);
      cut(...from,...to);trail.push({x:to[0],y:to[1],life:.16});from=to;
    };
    view.onpointerup=view.onpointercancel=()=>{from=null;};
    onKeys(api,key=>{
      const x={ArrowLeft:1.7,ArrowDown:5,ArrowRight:8.3}[key];
      if(!x) return false;
      combo=0;cut(x,2,x,10.5,1.65);for(let y=2;y<11;y++) trail.push({x,y,life:.16});
      return true;
    });
    let shown='';
    api.frame(dt=>{
      a.stepSlicer(s,dt);
      const state=s.lives+' '+s.cut+' '+Math.ceil(s.left*2);
      if(state!==shown) {shown=state;api.hud(api.hearts(Math.max(0,s.lives),3)+'<span>🍉 '+s.cut+' de '+s.goal+'</span>'+meter(s.left/60));}
      const back=pen.createLinearGradient(0,0,0,600);
      back.addColorStop(0,'#3a2a78');back.addColorStop(1,'#8a4fbf');
      pen.fillStyle=back;pen.fillRect(0,0,500,600);
      const fly=(list,grow)=>{for(const p of list) {p.vy+=grow*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;}};
      fly(halves,14);fly(drops,12);
      for(const d of drops) {d.life-=dt;pen.globalAlpha=Math.max(0,d.life/.7);pen.fillStyle=d.color;pen.beginPath();pen.arc(d.x*unit,d.y*unit,7,0,7);pen.fill();}
      pen.globalAlpha=1;
      for(const h of halves) {
        h.turn+=h.way*4*dt;
        pen.save();pen.translate(h.x*unit,h.y*unit);pen.rotate(h.turn);
        pen.beginPath();pen.rect(h.way<0?-45:0,-45,45,90);pen.clip();
        emoji(pen,faces[h.kind],0,0,66);pen.restore();
      }
      for(const i of s.items) {pen.save();pen.translate(i.x*unit,i.y*unit);pen.rotate(i.vy*.12);emoji(pen,i.bomb?'💣':faces[i.kind],0,0,66);pen.restore();}
      for(const t of trail) t.life-=dt;
      trail=trail.filter(t=>t.life>0);halves=halves.filter(h=>h.y<14);drops=drops.filter(d=>d.life>0);
      pen.strokeStyle='#fff';pen.lineCap=pen.lineJoin='round';pen.lineWidth=9;pen.beginPath();
      trail.forEach((t,n)=>pen[n?'lineTo':'moveTo'](t.x*unit,t.y*unit));pen.stroke();
      if(s.lives<=0) api.lose('Demasiadas bombas. Mira bien antes de cortar.');
      else if(s.cut>=s.goal) api.win(s.lives);
      else if(s.left<=0) api.lose('Se acabó el tiempo con '+s.cut+' frutas. ¡Corta varias de una vez!');
    });
  },

  cruce(host,api) {
    const s=a.crossing(api.k), unit=52, {cols,rows}=a.road, [view,pen]=canvas(host,cols*unit,rows*unit,'Carretera. Muévete con las flechas, deslizando, tocando o con los botones.');
    view.game=s;
    const hud=()=>api.hud(api.hearts(s.lives,3)+'<span>🏁 '+s.done+' de '+s.goal+'</span>');
    const go=dir=>{
      const result=a.hop(s,dir);
      if(!result) return;
      api.noise(result==='meta'?'good':'tick');hud();
      if(s.done>=s.goal) api.win(s.lives);
    };
    fourWays(host,view,api,go);
    // Un toque sin deslizar avanza una fila.
    view.onclick=event=>{if(api.alive()&&!moved&&event.isTrusted) go(a.dirs.arriba);moved=false;};
    let moved=false, start=null;
    view.addEventListener('pointerdown',event=>{start=[event.clientX,event.clientY];moved=false;});
    view.addEventListener('pointermove',event=>{if(start&&Math.hypot(event.clientX-start[0],event.clientY-start[1])>20) moved=true;});
    hud();
    const cars=['🚗','🚌','🚕','🚓'];
    api.frame(dt=>{
      if(a.stepCrossing(s,dt)==='golpe') {api.noise('hurt');api.shake(view);hud();}
      s.lanes.forEach((lane,y)=>{
        pen.fillStyle=lane.type==='hierba'?'#8edb7a':lane.type==='agua'?'#3fa9e8':'#555a78';
        pen.fillRect(0,y*unit,cols*unit,unit+1);
        if(lane.type==='coches') {pen.fillStyle='#ffffff55';for(let x=0;x<cols;x++) pen.fillRect(x*unit+12,(y+1)*unit-3,26,4);}
        for(const c of a.traffic(lane,s.time)) {
          const x=(c+.5)*unit, middle=(y+.5)*unit;
          if(lane.type==='agua') {box(pen,x-lane.long*unit/2,middle-18,lane.long*unit,36,17,'#a8713a');pen.fillStyle='#8a5a2b';for(let n=-1;n<2;n++) pen.fillRect(x+n*42-10,middle-4,24,5);}
          else {pen.save();pen.translate(x,middle);if(lane.speed>0) pen.scale(-1,1);emoji(pen,cars[lane.kind],0,0,50);pen.restore();}
        }
      });
      for(let x=0;x<cols;x+=2) emoji(pen,'🌼',(x+.5)*unit,(x%4?.5:5.5)*unit,22);
      emoji(pen,'🏁',4.5*unit,.5*unit,34);
      if(!s.safe||Math.floor(s.safe*10)%2) emoji(pen,api.badge,(s.x+.5)*unit,(s.y+.5)*unit,44);
      if(s.lives<=0) api.lose('¡Uy, qué tráfico! Espera a que haya un hueco grande.');
    });
  },

  nubes(host,api) {
    const s=a.clouds(api.k), unit=48, [view,pen]=canvas(host,480,600,'Nubes. Muévete a izquierda y derecha para caer en ellas.');
    view.game=s;
    let target=null, floor=0, shown='';
    const side=sideways(host,view,api,share=>{target=share*10;},step=>{target=null;s.x+=step;});
    const top=s.list.at(-1).y;
    api.frame(dt=>{
      if(side.push) {target=null;s.x+=side.push*7*dt;}
      else if(target!==null) s.x+=Math.max(-9*dt,Math.min(9*dt,target-s.x));
      const event=a.stepClouds(s,dt);
      if(event) {api.noise({bote:'tick',muelle:'good',golpe:'hurt'}[event]);if(event==='golpe') {target=null;api.shake(view);}}
      const state=s.lives+' '+Math.floor(s.best/top*40);
      if(state!==shown) {shown=state;api.hud(api.hearts(s.lives,3)+meter(s.best/top));}
      floor+=(Math.max(0,s.best-6.5)-floor)*Math.min(1,dt*8);
      const high=Math.min(1,floor/top), sky=pen.createLinearGradient(0,0,0,600);
      sky.addColorStop(0,'hsl('+(205+high*45)+' 75% '+(68-high*45)+'%)');sky.addColorStop(1,'hsl('+(200+high*50)+' 85% '+(86-high*40)+'%)');
      pen.fillStyle=sky;pen.fillRect(0,0,480,600);
      const at=y=>560-(y-floor)*unit;
      box(pen,0,at(0),480,300,0,'#7fd06b');
      for(const c of s.list.slice(1)) {
        const x=a.cloudX(c,s.time)*unit, y=at(c.y), w=c.w*unit;
        if(y<-60||y>660) continue;
        box(pen,x-w/2,y,w,20,10,c.goal?'#ffd23f':c.sway?'#ffd9ec':'#ffffff');
        pen.fillStyle=c.goal?'#ffd23f':c.sway?'#ffd9ec':'#ffffff';pen.beginPath();pen.arc(x-w*.18,y+6,13,0,7);pen.arc(x+w*.16,y+5,16,0,7);pen.fill();
        if(c.goal) emoji(pen,'🏁',x+w*.3,y-30,52);
        if(c.spring) emoji(pen,'🍄',x,y-10,32);
      }
      pen.save();pen.translate(s.x*unit,at(s.y)-25);pen.scale(1-s.vy*.006,1+s.vy*.006);emoji(pen,api.badge,0,0,52);pen.restore();
      if(s.lives<=0) api.lose('¡Aaah! Mira dónde está la siguiente nube antes de caer.');
      else if(s.won) api.win(s.lives);
    });
  },

  tirachinas(host,api) {
    const s=a.slingshot(api.k), unit=40, {w,h,x:sx,y:sy}=a.sling, [view,pen]=canvas(host,w*unit,h*unit,'Tirachinas. Tira de la bola y suelta. Con teclado: flechas para apuntar y espacio para disparar.');
    view.game=s;view.style.touchAction='none';
    host.insertAdjacentHTML('beforeend','<div class="row center tools"><button type="button" data-aim="angle,.06">⤴ Más alto</button><button type="button" data-aim="angle,-.06">⤵ Más bajo</button><button type="button" data-aim="power,.05">＋ Fuerza</button><button type="button" data-aim="power,-.05">－ Fuerza</button><button type="button" class="primary" data-fire>¡Disparar!</button></div>');
    const faces=['👾','👹','🤡','👽'], total=s.shots;
    let pulling=false, pops=[];
    const hud=()=>api.hud('<span>🎯 '+s.targets.filter(t=>!t.alive).length+' de '+s.targets.length+'</span><span>Tiros: '+s.shots+'</span>');
    hud();
    const aim=(key,by)=>{s[key]=key==='angle'?Math.max(-.3,Math.min(1.5,s.angle+by)):Math.max(.3,Math.min(1,s.power+by));};
    const shoot=()=>{if(api.alive()&&a.fire(s)) {api.noise('pop');hud();}};
    for(const b of $$('[data-aim]',host)) b.onclick=()=>{const [key,by]=b.dataset.aim.split(',');aim(key,Number(by));};
    $('[data-fire]',host).onclick=shoot;
    onKeys(api,key=>{
      const move={ArrowUp:['angle',.04],ArrowDown:['angle',-.04],ArrowRight:['power',.03],ArrowLeft:['power',-.03]}[key];
      if(move) {aim(...move);return true;}
      if(key!==' '||document.activeElement?.tagName==='BUTTON') return false;
      shoot();return true;
    });
    // Se puede tirar desde cualquier punto: cuenta lo que se arrastra, no dónde empieza.
    let start=null;
    view.onpointerdown=event=>{if(s.ball) return;if(event.isTrusted) view.setPointerCapture(event.pointerId);start=point(view,event);};
    view.onpointermove=event=>{
      if(!start) return;
      const [px,py]=point(view,event), dx=(start[0]-px)*w, dy=(py-start[1])*h, pull=Math.hypot(dx,dy);
      pulling=pull>.6;
      if(!pulling) return;
      s.angle=Math.max(-.3,Math.min(1.5,Math.atan2(dy,Math.max(.01,dx))));s.power=Math.max(.3,Math.min(1,pull/4.5));
    };
    view.onpointerup=()=>{if(pulling) shoot();start=null;pulling=false;};
    view.onpointercancel=()=>{start=null;pulling=false;};
    const up=y=>(h-y)*unit;
    let after=0;
    api.frame(dt=>{
      const alive=s.targets.map(t=>t.alive), event=a.stepSling(s,dt);
      if(event) {
        api.noise(event==='diana'?'hit':'tick');hud();
        s.targets.forEach((t,i)=>{if(alive[i]&&!t.alive) pops.push({x:t.x,y:a.targetY(t,s.time),life:.5});});
      }
      const sky=pen.createLinearGradient(0,0,0,h*unit);
      sky.addColorStop(0,'#8fd8ff');sky.addColorStop(1,'#e6f6ff');
      pen.fillStyle=sky;pen.fillRect(0,0,w*unit,h*unit);
      emoji(pen,'☁️',180,60,60);emoji(pen,'☁️',480,95,46);
      box(pen,0,up(.6),w*unit,60,0,'#8edb7a');
      for(const wall of s.walls) box(pen,wall.x*unit,up(wall.h),wall.w*unit,wall.h*unit,6,'#b97b45');
      if(!s.ball) {
        // La línea de puntos enseña solo el principio del tiro.
        let x=sx,y=sy,vx=Math.cos(s.angle)*s.power*a.sling.strength,vy=Math.sin(s.angle)*s.power*a.sling.strength;
        pen.fillStyle='#5b3fd1';
        for(let n=0;n<11;n++) {for(let q=0;q<4;q++) {vy-=a.sling.gravity/60;x+=vx/60;y+=vy/60;}pen.globalAlpha=1-n*.07;pen.beginPath();pen.arc(x*unit,up(y),6,0,7);pen.fill();}
        pen.globalAlpha=1;
      }
      const back=s.ball?0:s.power*1.3, bx=sx-Math.cos(s.angle)*back, by=sy-Math.sin(s.angle)*back;
      pen.strokeStyle='#7a4a1e';pen.lineWidth=13;pen.lineCap='round';
      pen.beginPath();pen.moveTo(sx*unit,up(.5));pen.lineTo(sx*unit,up(1.8));pen.lineTo((sx-.4)*unit,up(2.8));pen.moveTo(sx*unit,up(1.8));pen.lineTo((sx+.4)*unit,up(2.8));pen.stroke();
      pen.strokeStyle='#c0392b';pen.lineWidth=6;pen.beginPath();pen.moveTo((sx-.4)*unit,up(2.7));pen.lineTo(bx*unit,up(by));pen.lineTo((sx+.4)*unit,up(2.7));pen.stroke();
      if(s.shots&&!s.ball) emoji(pen,'🪨',bx*unit,up(by),36);
      if(s.ball) emoji(pen,'🪨',s.ball.x*unit,up(s.ball.y),36);
      for(const t of s.targets) if(t.alive) emoji(pen,faces[t.kind],t.x*unit,up(a.targetY(t,s.time)),58);
      for(const p of pops) {p.life-=dt;emoji(pen,'💥',p.x*unit,up(p.y),90-p.life*60);}
      pops=pops.filter(p=>p.life>0);
      if(s.targets.every(t=>!t.alive)) api.win(s.shots>=total-s.targets.length-1?3:s.shots?2:1);
      else if(!s.shots&&!s.ball&&(after+=dt)>.5) api.lose('Te quedaban '+s.targets.filter(t=>t.alive).length+'. Fíjate en la línea de puntos.');
    });
  },

  cohete(host,api) {
    const s=a.rocket(api.k), unit=48, me=2.6, [view,pen]=canvas(host,560,480,'Cohete. Sube con la barra espaciadora o tocando.');
    view.game=s;
    oneButton(host,view,api,'¡Impulso!',()=>{a.boost(s);api.noise('tick');});
    let shown='';
    api.frame(dt=>{
      const event=a.stepRocket(s,dt);
      if(event) {api.noise(event==='golpe'?'hurt':'good');if(event==='golpe') api.shake(view);}
      const state=s.lives+' '+s.stars+' '+Math.floor(s.x/s.end*50);
      if(state!==shown) {shown=state;api.hud(api.hearts(s.lives,3)+'<span>⭐ '+s.stars+'</span>'+meter(s.x/s.end));}
      pen.fillStyle='#17133f';pen.fillRect(0,0,560,480);
      pen.fillStyle='#fff';
      for(let i=0;i<40;i++) {pen.globalAlpha=.3+i%4*.2;pen.fillRect(((i*97-s.x*(6+i%5*4))%600+600)%600,i*53%480,3,3);}
      pen.globalAlpha=1;
      emoji(pen,'🪐',((420-s.x*7)%800+800)%800-60,90,70);
      for(const g of s.gates) {
        const x=(g.x-s.x+me)*unit;
        if(x<-60||x>620) continue;
        const high=(g.y-s.gap/2)*unit, low=(g.y+s.gap/2)*unit;
        for(const [y,tall] of [[-20,high+20],[low,520-low]]) {box(pen,x-30,y,60,tall,14,'#8d7bdc');pen.fillStyle='#ffffff33';pen.fillRect(x-20,y+8,8,Math.max(0,tall-16));}
        box(pen,x-37,high-20,74,20,8,'#ffd23f');box(pen,x-37,low,74,20,8,'#ffd23f');
        if(g.star) emoji(pen,'⭐',x,g.y*unit,34);
      }
      const end=(s.end-s.x+me)*unit;
      if(end<620) emoji(pen,'🌍',end,240,130);
      pen.save();pen.translate(me*unit,s.y*unit);pen.rotate(s.vy*.05);
      if(s.safe&&Math.floor(s.safe*12)%2) pen.globalAlpha=.35;
      if(s.vy<0) emoji(pen,'🔥',-34,6,28);
      box(pen,-30,-20,60,40,20,'#ff7a45');emoji(pen,api.badge,3,0,38);
      pen.restore();
      if(s.lives<=0) api.lose('¡Choque espacial! Mejor toques cortos y seguidos.');
      else if(s.x>=s.end) api.win(s.lives);
    });
  },

  naves(host,api) {
    const s=a.invaders(api.k), unit=48, [view,pen]=canvas(host,480,624,'Batalla espacial. Mueve la nave con las flechas o arrastrando.');
    view.game=s;
    const side=sideways(host,view,api,share=>{s.x=share*10;},step=>{s.x+=step;}), faces=['👹','👾','👽','🤖','👻'];
    let shown='', booms=[], time=0;
    api.frame(dt=>{
      time+=dt;s.x+=side.push*8*dt;
      const old=new Set(s.list), event=a.stepInvaders(s,dt);
      for(const e of old) if(!s.list.includes(e)) booms.push({x:e.x,y:e.y,life:.35});
      if(event) {api.noise(event==='golpe'?'hurt':'pop');if(event==='golpe') api.shake(view);}
      const state=s.lives+' '+s.list.length;
      if(state!==shown) {shown=state;api.hud(api.hearts(s.lives,3)+'<span>👾 Quedan '+s.list.length+'</span>');}
      pen.fillStyle='#120f33';pen.fillRect(0,0,480,624);
      pen.fillStyle='#fff';for(let i=0;i<45;i++) {pen.globalAlpha=.3+i%4*.2;pen.fillRect(i*83%480,(i*61+time*(20+i%3*20))%624,3,3);}
      pen.globalAlpha=1;
      for(const e of s.list) {if(e.hits>1) {pen.fillStyle='#7c5cff77';pen.beginPath();pen.arc(e.x*unit,e.y*unit,29,0,7);pen.fill();}emoji(pen,faces[e.kind%faces.length],e.x*unit,e.y*unit+Math.sin(time*5+e.x)*3,44);}
      for(const b of s.shots) box(pen,b.x*unit-3,b.y*unit-12,6,24,3,'#ffd23f');
      for(const b of s.bolts) box(pen,b.x*unit-5,b.y*unit-12,10,24,5,'#ff5d73');
      for(const b of booms) {b.life-=dt;emoji(pen,'💥',b.x*unit,b.y*unit,50);}
      booms=booms.filter(b=>b.life>0);
      if(!s.safe||Math.floor(s.safe*10)%2) {
        const x=s.x*unit;
        pen.fillStyle='#4aa8ff';pen.beginPath();pen.moveTo(x,535);pen.lineTo(x+36,602);pen.lineTo(x-36,602);pen.fill();
        emoji(pen,api.badge,x,582,34);
      }
      if(s.lives<=0) api.lose('Tu nave necesita reparación. Esquiva primero y apunta después.');
      else if(s.landed) api.lose('¡Han aterrizado! Empieza por los que están más abajo.');
      else if(!s.list.length) api.win(s.lives);
    });
  },

  hockey(host,api) {
    const s=a.hockey(api.k), unit=60, {w,h}=a.rink, [view,pen]=canvas(host,w*unit,h*unit,'Hockey de aire. Mueve tu mazo con el dedo, el ratón o las flechas.');
    view.game=s;view.style.touchAction='none';
    const rival=['👾','👹','🤖','👽'][api.k%4], held=new Set();
    const hud=()=>api.hud('<span>Tú '+s.mine+' · '+s.theirs+' '+rival+'</span><span>Gana quien llegue a '+s.need+'</span>');
    hud();
    // El mazo va un poco por delante del dedo para que se vea en el móvil.
    const track=event=>{const [x,y]=point(view,event);s.aim={x:x*w,y:y*h-(event.pointerType==='touch'?.7:0)};};
    view.onpointerdown=event=>{if(event.isTrusted) view.setPointerCapture(event.pointerId);track(event);};
    view.onpointermove=event=>{if(event.pointerType==='mouse'||event.buttons) track(event);};
    const arrows={ArrowUp:[0,-1],ArrowDown:[0,1],ArrowLeft:[-1,0],ArrowRight:[1,0]};
    onKeys(api,key=>arrows[key]?(held.add(key),true):false,key=>{held.delete(key);return false;});
    let shout='', shine=0, pause=0;
    api.frame(dt=>{
      for(const key of held) {s.aim.x=Math.max(.8,Math.min(w-.8,s.aim.x+arrows[key][0]*11*dt));s.aim.y=Math.max(6.8,Math.min(h-.8,s.aim.y+arrows[key][1]*11*dt));}
      shine=Math.max(0,shine-dt);
      if((pause-=dt)<=0) {
        const event=a.stepHockey(s,dt);
        if(event==='toque') api.noise('tick');
        if(event==='gol'||event==='encajado') {api.noise(event==='gol'?'good':'bad');shout=event==='gol'?'¡GOOOL!':'¡Uy!';shine=1;pause=1;hud();}
      }
      pen.fillStyle='#e8f6ff';pen.fillRect(0,0,w*unit,h*unit);
      pen.strokeStyle='#ff8fa3';pen.lineWidth=5;pen.beginPath();pen.moveTo(0,h*unit/2);pen.lineTo(w*unit,h*unit/2);pen.stroke();
      pen.beginPath();pen.arc(w*unit/2,h*unit/2,75,0,7);pen.stroke();
      const edge=(w-a.rink.goal)/2*unit;
      for(const y of [0,h*unit-12]) {box(pen,0,y,edge,12,0,'#2b2a55');box(pen,w*unit-edge,y,edge,12,0,'#2b2a55');box(pen,edge,y,a.rink.goal*unit,12,0,y?'#4aa8ff':'#ff5d73');}
      const disc=(m,r,color,face)=>{pen.fillStyle=color;pen.beginPath();pen.arc(m.x*unit,m.y*unit,r*unit,0,7);pen.fill();if(face) emoji(pen,face,m.x*unit,m.y*unit,r*unit*1.25);};
      disc(s.puck,a.rink.puck,'#2b2a55');disc({x:s.puck.x,y:s.puck.y},a.rink.puck*.6,'#5b5a8a');
      disc(s.rival,a.rink.mallet,'#ff5d73',rival);disc(s.me,a.rink.mallet,'#4aa8ff',api.badge);
      if(shine) {pen.font='900 74px sans-serif';pen.fillStyle='#fff';pen.strokeStyle='#3b2a8f';pen.lineWidth=12;pen.strokeText(shout,240,360);pen.fillText(shout,240,360);}
      if(s.mine>=s.need) api.win(3-Math.min(2,s.theirs));
      else if(s.theirs>=s.need) api.lose('Partido perdido por '+s.mine+' a '+s.theirs+'. Quédate cerca de tu portería y contraataca.');
    });
  }
};
