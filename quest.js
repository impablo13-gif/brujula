// Reglas de la aventura, sin pantalla: etapas, días, premios y generadores de partidas.
import {games,regions,shop,themes,wordSets,english,questions} from './quest-data.js';

export const stagesPerRegion=15;
const int=(rnd,min,max)=>min+Math.floor(rnd()*(max-min+1));
const pick=(rnd,list)=>list[Math.floor(rnd()*list.length)];
export function mix(rnd,list) {
  const out=[...list];
  for(let i=out.length-1;i>0;i--){const j=Math.floor(rnd()*(i+1));[out[i],out[j]]=[out[j],out[i]];}
  return out;
}
export function seeded(seed) {
  return ()=>{seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296;};
}

// Cada día son 5 etapas: dos del juego de la isla y tres variadas, alternando diversión pura y retos. La 15.ª es el jefe.
export const stages=(()=>{
  const list=[], uses={}, seen={}, side=Object.keys(games).filter(id=>id!=='duelo');
  regions.forEach((region,r)=>{
    for(let i=0;i<stagesPerRegion;i++) {
      const n=list.length, previous=list[n-1]?.game;
      let game;
      if(i===stagesPerRegion-1) game='duelo';
      else if(region.game&&i%5%3===0) game=region.game;
      else game=side.filter(id=>id!==region.game&&id!==previous).sort((a,b)=>Number(Boolean(games[b].fun))-Number(Boolean(games[a].fun))&&(uses[a]??0)===(uses[b]??0)?Number(Boolean(games[b].fun))-Number(Boolean(games[a].fun)):(uses[a]??0)-(uses[b]??0)||(seen[a]??-1)-(seen[b]??-1))[0];
      uses[game]=(uses[game]??0)+1;seen[game]=n;
      list.push({index:n,region:r,place:i,game,level:uses[game]+Math.floor(r/3)});
    }
  });
  return list;
})();

export const today=(date=new Date())=>date.getFullYear()+'-'+String(date.getMonth()+1).padStart(2,'0')+'-'+String(date.getDate()).padStart(2,'0');
export const newGame=(gift=0)=>({days:0,last:'',pace:5,stages:[],hatched:0,coins:gift,items:{},themes:[0],theme:0,room:{},daily:{tasks:[],room:0}});
export const openStages=game=>Math.min(stages.length,game.days*game.pace);
export const canPlay=(game,n)=>n>=0&&n<=game.stages.length&&n<openStages(game)||n>=0&&n<game.stages.length;
export const eggs=game=>Math.floor(game.stages.length/3)-game.hatched;
export const creature=n=>regions[Math.floor(n/5)].creatures[n%5];
export const seenGames=game=>[...new Set(stages.slice(0,Math.max(5,game.stages.length+1)).map(s=>s.game))].filter(id=>id!=='duelo');

// Cuentan los días en que se juega. Faltar un día no quita nada.
export function tickDay(game,date=today()) {
  if(date<=game.last) return false;
  game.last=date;
  game.days=Math.min(100000,game.days+1);
  const rnd=seeded(Number(date.replaceAll('-','')));
  const worlds=regions.filter(r=>r.game).map(r=>r.id);
  game.daily={room:0,tasks:[['win','',int(rnd,3,5),0],['world',pick(rnd,worlds),1,0],rnd()<.6?['game',pick(rnd,seenGames(game)),1,0]:['perfect','',2,0]]};
  return true;
}

export const taskText=([type,arg,goal],worldName)=>({win:'Gana '+goal+' partidas',world:'Completa un reto en '+worldName,game:'Gana una partida de '+games[arg]?.title,perfect:'Consigue tres estrellas en '+goal+' partidas'})[type];

function credit(game,matches) {
  let earned=0;
  for(const task of game.daily.tasks) {
    if(task[3]>=task[2]||!matches(task)) continue;
    if(++task[3]===task[2]) earned+=20;
  }
  if(earned&&game.daily.tasks.every(t=>t[3]>=t[2])) earned+=20;
  game.coins=Math.min(1e6,game.coins+earned);
  return earned;
}
const creditPlay=(game,id,stars)=>credit(game,([type,arg])=>type==='win'||type==='game'&&arg===id||type==='perfect'&&stars===3);
export const creditActivity=(game,world,first)=>{
  const base=first?10:0;
  game.coins=Math.min(1e6,game.coins+base);
  return base+credit(game,([type,arg])=>type==='world'&&arg===world);
};

export function finishStage(game,n,stars) {
  if(!canPlay(game,n)) return null;
  const before=game.stages[n]??0, stage=stages[n];
  const coins=Math.max(0,stars-before)*10+(!before&&stage.game==='duelo'?50:0);
  game.stages[n]=Math.max(before,stars);
  game.coins=Math.min(1e6,game.coins+coins);
  return {coins:coins+creditPlay(game,stage.game,stars),egg:!before&&(n+1)%3===0,first:!before};
}

export function finishRoom(game,id,stars) {
  const base=game.daily.room<10?3:0;
  game.daily.room=Math.min(100000,game.daily.room+1);
  game.coins=Math.min(1e6,game.coins+base);
  game.room[id]=Math.min(9999,(game.room[id]??0)+1);
  return {coins:base+creditPlay(game,id,stars)};
}

export function buy(game,n) {
  if(!shop[n]||Object.hasOwn(game.items,n)||game.coins<shop[n].price) return false;
  game.coins-=shop[n].price;
  const used=new Set(Object.values(game.items));
  game.items[n]=mix(Math.random,[...Array(campSlots).keys()]).find(slot=>!used.has(slot));
  return true;
}
export const campSlots=36;
export function buyTheme(game,n) {
  if(!themes[n]||!game.themes.includes(n)&&game.coins<themes[n].price) return false;
  if(!game.themes.includes(n)) {game.coins-=themes[n].price;game.themes.push(n);}
  game.theme=n;
  return true;
}

export function validGame(g) {
  const int=(v,min,max)=>Number.isInteger(v)&&v>=min&&v<=max;
  const dict=v=>Boolean(v&&typeof v==='object'&&!Array.isArray(v));
  return dict(g)&&int(g.days,0,100000)&&/^(\d{4}-\d\d-\d\d)?$/.test(g.last)&&typeof g.last==='string'&&[5,10,stages.length].includes(g.pace)&&
    Array.isArray(g.stages)&&g.stages.length<=stages.length&&g.stages.every(s=>int(s,1,3))&&int(g.hatched,0,Math.floor(g.stages.length/3))&&int(g.coins,0,1e6)&&
    dict(g.items)&&Object.entries(g.items).every(([n,slot])=>/^\d{1,2}$/.test(n)&&shop[n]&&int(slot,0,campSlots-1))&&new Set(Object.values(g.items)).size===Object.keys(g.items).length&&
    Array.isArray(g.themes)&&g.themes.length<=themes.length&&g.themes.every(n=>int(n,0,themes.length-1))&&g.themes.includes(g.theme)&&
    dict(g.room)&&Object.entries(g.room).every(([id,n])=>Object.hasOwn(games,id)&&int(n,0,9999))&&
    dict(g.daily)&&int(g.daily.room,0,100000)&&Array.isArray(g.daily.tasks)&&g.daily.tasks.length<=3&&g.daily.tasks.every(t=>Array.isArray(t)&&t.length===4&&
      (t[0]==='win'||t[0]==='perfect'||t[0]==='world'&&regions.some(r=>r.id===t[1])||t[0]==='game'&&Object.hasOwn(games,t[1]))&&int(t[2],1,9)&&int(t[3],0,9));
}

/* ---------- Generadores: k es el nivel, desde 1 ---------- */
const cap=(value,max)=>Math.min(max,Math.floor(value));

export function bubbles(k,rnd=Math.random) {
  const times=k>=4&&k%2===0;
  return {times,goals:cap(5+k/3,9),seconds:80,picks:times||k<3?2:3,
    make:()=>times?int(rnd,2,cap(4+k/2,10)):int(rnd,1,cap(8+k*2,40)),
    target(values){return mix(rnd,values).slice(0,this.picks).reduce((a,b)=>times?a*b:a+b);}};
}

export const tubeSize=4;
export const topRun=tube=>{let n=0;while(n<tube.length&&tube[tube.length-1-n]===tube.at(-1))n++;return n;};
export const canPour=(a,b)=>a!==b&&a.length>0&&b.length<tubeSize&&(!b.length||b.at(-1)===a.at(-1));
export function pour(tubes,from,to) {
  const next=tubes.map(t=>[...t]), a=next[from], b=next[to];
  for(let n=Math.min(topRun(a),tubeSize-b.length);n>0;n--) b.push(a.pop());
  return next;
}
export const sorted=tubes=>tubes.every(t=>!t.length||t.length===tubeSize&&topRun(t)===tubeSize);
export function solveTubes(start,limit=20000) {
  const seen=new Set(), stack=[{tubes:start,path:[]}];
  while(stack.length&&limit-->0) {
    const {tubes,path}=stack.pop();
    if(sorted(tubes)) return path;
    const key=tubes.map(t=>t.join('')).sort().join('|');
    if(seen.has(key)) continue;
    seen.add(key);
    const moves=[];
    tubes.forEach((a,i)=>tubes.forEach((b,j)=>{
      if(!canPour(a,b)||!b.length&&topRun(a)===a.length) return;
      moves.push([b.length?topRun(a):0,i,j]);
    }));
    moves.sort((a,b)=>a[0]-b[0]);
    for(const [,i,j] of moves) stack.push({tubes:pour(tubes,i,j),path:[...path,[i,j]]});
  }
  return null;
}
export function potions(k,rnd=Math.random) {
  const colors=cap(2.5+k/2,8);
  for(;;) {
    const all=mix(rnd,Array.from({length:colors*tubeSize},(_,i)=>i%colors));
    const tubes=[...Array.from({length:colors},(_,i)=>all.slice(i*tubeSize,(i+1)*tubeSize)),[],[]];
    if(!sorted(tubes)&&solveTubes(tubes)) return {tubes,colors};
  }
}

export function dig(k) {
  const cols=cap(5+k/4,7), rows=cap(5+k/3,9);
  return {cols,rows,traps:Math.round(cols*rows*Math.min(.17,.09+k*.007))};
}
export function around({cols,rows},n) {
  const x=n%cols, y=Math.floor(n/cols), out=[];
  for(let dy=-1;dy<2;dy++) for(let dx=-1;dx<2;dx++) if((dx||dy)&&x+dx>=0&&x+dx<cols&&y+dy>=0&&y+dy<rows) out.push((y+dy)*cols+x+dx);
  return out;
}
export function bury(field,first,rnd=Math.random) {
  const safe=new Set([first,...around(field,first)]);
  return new Set(mix(rnd,[...Array(field.cols*field.rows).keys()].filter(n=>!safe.has(n))).slice(0,field.traps));
}
export function reveal(field,traps,open,n) {
  const queue=[n];
  while(queue.length) {
    const cell=queue.pop();
    if(open.has(cell)||traps.has(cell)) continue;
    open.add(cell);
    const near=around(field,cell);
    if(!near.some(c=>traps.has(c))) queue.push(...near);
  }
  return open;
}

export const lanes=5;
export function voyage(k,rnd=Math.random) {
  let free=2;
  const rows=Array.from({length:cap(24+k*2,56)},(_,i)=>{
    free=Math.max(0,Math.min(lanes-1,free+int(rnd,-1,1)));
    const density=Math.min(.8,.3+k*.035);
    return {free,rocks:i<2?[]:[...Array(lanes).keys()].filter(l=>l!==free&&rnd()<density),star:rnd()<.45};
  });
  return {rows,gap:Math.max(.55,1-k*.03)};
}

// Lados: 1 arriba, 2 derecha, 4 abajo, 8 izquierda.
export const turn=mask=>(mask<<1|mask>>3)&15;
const steps=[[1,0,-1,4],[2,1,0,8],[4,0,1,1],[8,-1,0,2]];
export function circuit(k,rnd=Math.random) {
  const cols=cap(3+k/4,6), rows=cap(3+k/3,7), total=cols*rows;
  const solved=Array(total).fill(0), start=Math.floor(rows/2)*cols+Math.floor(cols/2);
  const seen=new Set([start]), trail=[start];
  while(trail.length) {
    const at=trail.at(-1), x=at%cols, y=Math.floor(at/cols);
    const options=steps.filter(([,dx,dy])=>x+dx>=0&&x+dx<cols&&y+dy>=0&&y+dy<rows&&!seen.has((y+dy)*cols+x+dx));
    if(!options.length){trail.pop();continue;}
    const [side,dx,dy,back]=pick(rnd,options), next=(y+dy)*cols+x+dx;
    solved[at]|=side;solved[next]|=back;seen.add(next);trail.push(next);
  }
  let par=0;
  const tiles=solved.map(mask=>{
    let turned=mask;
    for(let n=int(rnd,0,3);n>0;n--) turned=turn(turned);
    for(let t=turned;t!==mask;t=turn(t)) par++;
    return turned;
  });
  if(!par) {tiles[0]=turn(solved[0]);par=3;}
  return {cols,rows,start,tiles,solved,par};
}
export function powered({cols,rows,start,tiles}) {
  const lit=new Set([start]), queue=[start];
  while(queue.length) {
    const at=queue.pop(), x=at%cols, y=Math.floor(at/cols);
    for(const [side,dx,dy,back] of steps) {
      const nx=x+dx, ny=y+dy, next=ny*cols+nx;
      if(!(tiles[at]&side)||nx<0||nx>=cols||ny<0||ny>=rows||!(tiles[next]&back)||lit.has(next)) continue;
      lit.add(next);queue.push(next);
    }
  }
  return lit;
}

export function melody(k,rnd=Math.random) {
  const pads=k<6?4:6;
  return {pads,notes:Array.from({length:cap(4+k/3,9)},()=>int(rnd,0,pads-1)),beat:Math.max(330,640-k*22),reverse:k>=6&&k%3===0};
}

export function safe(k,rnd=Math.random) {
  const [size,symbols,tries]=k<4?[3,4,7]:k<7?[3,6,7]:k<11?[4,6,8]:[4,7,8];
  return {size,symbols,tries,code:Array.from({length:size},()=>int(rnd,0,symbols-1))};
}
export function clues(code,guess) {
  const left=code.filter((s,i)=>s!==guess[i]);
  return guess.map((s,i)=>{
    if(s===code[i]) return 'ok';
    const at=left.indexOf(s);
    if(at<0) return 'no';
    left.splice(at,1);
    return 'near';
  });
}

export const penalty=k=>({shots:5,need:3,aim:Math.min(1.05,.42+k*.04),keeper:Math.min(.8,.3+k*.035),reach:Math.min(.2,.12+k*.006),wide:k>=4,flight:.4});
export const aimAt=(rule,t)=>{const wave=Math.abs((t*rule.aim)%2-1), edge=rule.wide?-.08:.06;return edge+wave*(1-2*edge);};
export const keeperAt=(rule,t)=>.5+.36*Math.sin(t*rule.keeper*Math.PI*2);
export function shoot(rule,t) {
  const x=aimAt(rule,t), keeper=keeperAt(rule,t+rule.flight);
  return {x,keeper,result:x<.02||x>.98?'fuera':Math.abs(x-keeper)<rule.reach?'parada':'gol'};
}

const rude=/PUT[AO]|CULO|TETA|PENE|POLLA|COÑO|MIERDA|CACA|PEDO|JODE|ZORRA|IDIOTA|TONT[AO]|NAZI|SEXO|PORNO/;
export const lineCells=(size,a,b)=>{
  const ax=a%size, ay=Math.floor(a/size), dx=b%size-ax, dy=Math.floor(b/size)-ay, n=Math.max(Math.abs(dx),Math.abs(dy));
  if(dx&&dy&&Math.abs(dx)!==Math.abs(dy)) return [];
  return Array.from({length:n+1},(_,i)=>(ay+i*Math.sign(dy))*size+ax+i*Math.sign(dx));
};
function allLines(size,letters) {
  const out=[];
  for(let n=0;n<size*size;n++) for(const [dx,dy] of [[1,0],[0,1],[1,1],[-1,1]]) {
    const px=n%size-dx, py=Math.floor(n/size)-dy;
    if(px>=0&&px<size&&py>=0) continue;
    let line='';
    for(let x=n%size,y=Math.floor(n/size);x>=0&&x<size&&y<size;x+=dx,y+=dy) line+=letters[y*size+x];
    out.push(line,[...line].reverse().join(''));
  }
  return out;
}
export function soup(k,rnd=Math.random) {
  const size=k<5?7:8, dirs=[[1,0],[0,1],...(k>=4?[[1,1]]:[]),...(k>=8?[[-1,0],[0,-1]]:[]),...(k>=11?[[1,-1]]:[])];
  const [topic,list]=wordSets[(k-1)%wordSets.length];
  for(;;) {
    const words=mix(rnd,list.filter(w=>w.length>3||k<4)).slice(0,cap(4+k/4,7)), letters=Array(size*size).fill('');
    const placed=words.every(word=>{
      for(let attempt=0;attempt<80;attempt++) {
        const [dx,dy]=pick(rnd,dirs), x=int(rnd,0,size-1), y=int(rnd,0,size-1), ex=x+dx*(word.length-1), ey=y+dy*(word.length-1);
        if(ex<0||ex>=size||ey<0||ey>=size) continue;
        const cells=[...word].map((_,i)=>(y+dy*i)*size+x+dx*i);
        if(cells.some((cell,i)=>letters[cell]&&letters[cell]!==word[i])) continue;
        cells.forEach((cell,i)=>{letters[cell]=word[i];});
        return true;
      }
      return false;
    });
    if(!placed) continue;
    const filled=letters.map(l=>l||pick(rnd,'AAEEIOOUBCDFGLMNPRSTV'));
    if(!allLines(size,filled).some(line=>rude.test(line))) return {size,topic,words,letters:filled};
  }
}

export function pairs(k,rnd=Math.random) {
  const count=cap(5+k/2,10), translated=k%2===0;
  const faces=translated?mix(rnd,english).slice(0,count):mix(rnd,regions.flatMap(r=>r.creatures.map(c=>c.icon))).slice(0,count).map(icon=>[icon,icon]);
  return {count,translated,cards:mix(rnd,faces.flatMap(([a,b],i)=>[{id:i,face:a},{id:i,face:b}]))};
}

const rules=[
  ['Números pares',n=>n%2===0],['Mayores que 50',n=>n>50],['Números impares',n=>n%2===1],['Terminan en 5 o en 0',n=>n%5===0],
  ['De la tabla del 3',n=>n%3===0,30],['Menores que 30',n=>n<30],['De la tabla del 4',n=>n%4===0,40],['Tienen un 7',n=>String(n).includes('7')],
  ['De la tabla del 6',n=>n%6===0,60],['Sus cifras suman más de 9',n=>Math.floor(n/10)+n%10>9]
];
export function hunt(k,rnd=Math.random) {
  const [text,test,max=99]=rules[(k-1)%rules.length];
  const range=[...Array(max).keys()].map(n=>n+1), good=range.filter(test), bad=range.filter(n=>!test(n));
  return {text,test,goal:cap(8+k/2,16),seconds:60,stay:Math.max(1.3,2.6-k*.09),every:Math.max(.55,.95-k*.03),next:()=>pick(rnd,rnd()<.6?good:bad)};
}

function sum(region,rnd) {
  const hard=region>=4, type=int(rnd,0,3);
  if(type===0) {const a=int(rnd,3,hard?12:9),b=int(rnd,3,9);return ask(a+' × '+b,a*b,rnd);}
  if(type===1) {const a=int(rnd,15,hard?150:60),b=int(rnd,8,hard?90:35);return ask(a+' + '+b,a+b,rnd);}
  if(type===2) {const b=int(rnd,8,hard?70:30),a=b+int(rnd,5,60);return ask(a+' − '+b,a-b,rnd);}
  const a=int(rnd,2,9),b=int(rnd,3,9);return ask(a*b+' ÷ '+a,b,rnd);
}
function ask(text,answer,rnd) {
  const wrong=mix(rnd,[...new Set([answer+1,answer-1,answer+10,answer+2,answer-2].filter(n=>n>0&&n!==answer))]).slice(0,2);
  return {prompt:'¿Cuánto es '+text+'?',options:[answer,...wrong].map(String)};
}
// La primera opción siempre es la correcta; la pantalla las baraja.
export function duel(region,rnd=Math.random) {
  const id=regions[region].id, own=mix(rnd,questions[id]??Object.values(questions).flat());
  const hp=cap(6+region/2,10);
  const deck=Array.from({length:40},(_,i)=>(id==='numeros'?i%3===2:i%3!==2)&&own.length?own.pop():sum(region,rnd));
  return {hp,hearts:4,seconds:30,deck};
}
