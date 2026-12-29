// Mecánica de los juegos de pura diversión, sin pantalla. k es el nivel, desde 1.
const cap=(value,max)=>Math.min(max,Math.floor(value));
const pick=(rnd,list)=>list[Math.floor(rnd()*list.length)];
export const dirs={arriba:[0,-1],abajo:[0,1],izquierda:[-1,0],derecha:[1,0]};

/* ---------- Carrera: saltar obstáculos, con doble salto ---------- */
export function runner(k,rnd=Math.random) {
  const speed=Math.min(8.5,4.6+k*.3);
  let at=9;
  const obstacles=Array.from({length:cap(12+k*2,32)},()=>{
    at+=speed*(1.15+rnd()*.9);
    return {x:at,h:k>=4&&rnd()<.35?1.15:.75,star:rnd()<.5};
  });
  return {speed,obstacles,end:at+4,x:0,y:0,vy:0,jumps:0,lives:3,safe:0,stars:0};
}
export function jump(s) {
  if(s.jumps>1) return false;
  s.jumps++;s.vy=9;
  return true;
}
export function stepRunner(s,dt) {
  let event='';
  s.x+=s.speed*dt;s.vy-=26*dt;s.y+=s.vy*dt;s.safe=Math.max(0,s.safe-dt);
  if(s.y<=0) {s.y=0;s.vy=0;s.jumps=0;}
  for(const o of s.obstacles) {
    const far=Math.abs(o.x-s.x);
    if(far<.55&&s.y<o.h*.85&&!s.safe) {s.lives--;s.safe=1.1;event='golpe';}
    if(o.star&&far<.6&&s.y>.8&&s.y<2.6) {o.star=false;s.stars++;event||='estrella';}
  }
  return event;
}

/* ---------- Torre: soltar bloques uno encima de otro ---------- */
export const tower=k=>({goal:cap(10+k,24),speed:Math.min(1.25,.5+k*.05),blocks:[{x:.5,w:.5}],x:0,dir:1,perfect:0});
export function stepTower(s,dt) {
  s.x+=s.dir*s.speed*dt;
  if(s.x>1) {s.x=2-s.x;s.dir=-1;} else if(s.x<0) {s.x=-s.x;s.dir=1;}
}
export function drop(s) {
  const top=s.blocks.at(-1), off=s.x-top.x;
  let block, result;
  if(Math.abs(off)<.025) {block={x:top.x,w:Math.min(.5,top.w+.02)};s.perfect++;result='perfecto';}
  else {
    const w=top.w-Math.abs(off);
    if(w<.02) return 'fuera';
    block={x:top.x+off/2,w};s.perfect=0;result='bien';
  }
  s.blocks.push(block);
  s.dir=s.blocks.length%2?1:-1;s.x=s.dir>0?0:1;
  return result;
}

/* ---------- Serpiente: los bordes comunican con el otro lado ---------- */
export const field=11;
export function snake(k,rnd=Math.random) {
  const rocks=[];
  for(let tries=0;tries<200&&rocks.length<cap((k-2)*.8,8);tries++) {
    const x=Math.floor(rnd()*field), y=Math.floor(rnd()*field);
    if(Math.abs(y-5)<2||rocks.some(r=>Math.abs(r.x-x)<3&&Math.abs(r.y-y)<3)) continue;
    rocks.push({x,y});
  }
  const s={rocks,goal:cap(9+k,22),every:Math.max(.13,.27-k*.012),lives:3,eaten:0,rnd,turns:[]};
  center(s);feed(s);
  return s;
}
function center(s) {s.body=[3,2,1].map(x=>({x,y:5}));s.dir=dirs.derecha;s.turns=[];}
const on=(list,p)=>list.some(q=>q.x===p.x&&q.y===p.y);
function feed(s) {
  const free=[];
  for(let y=0;y<field;y++) for(let x=0;x<field;x++) if(!on(s.body,{x,y})&&!on(s.rocks,{x,y})) free.push({x,y});
  s.food=pick(s.rnd,free);
}
export function steerSnake(s,dir) {
  const last=s.turns.at(-1)??s.dir;
  if(s.turns.length<2&&last[0]*dir[0]+last[1]*dir[1]===0) s.turns.push(dir); // solo giros de 90 grados
}
export function stepSnake(s) {
  s.dir=s.turns.shift()??s.dir;
  const head={x:(s.body[0].x+s.dir[0]+field)%field,y:(s.body[0].y+s.dir[1]+field)%field};
  if(on(s.rocks,head)||on(s.body.slice(0,-1),head)) {
    s.lives--;center(s);
    if(on(s.body,s.food)) feed(s);
    return 'golpe';
  }
  s.body.unshift(head);
  if(head.x!==s.food.x||head.y!==s.food.y) {s.body.pop();return '';}
  s.eaten++;feed(s);
  return 'comida';
}

/* ---------- Rompebloques: campo de 10 × 13 ---------- */
export const wall={w:10,h:13,cols:7,paddle:12.2,radius:.24};
export function bricks(k,rnd=Math.random) {
  const rows=cap(3+k/3,6), shape=k%4, list=[];
  for(let y=0;y<rows;y++) for(let x=0;x<wall.cols;x++) {
    if(shape===2&&(x+y)%2||shape===3&&Math.abs(x-3)>y+1||shape===0&&x===3) continue;
    list.push({x:x*wall.w/wall.cols,y:1+y*.75,w:wall.w/wall.cols,h:.75,hits:k>=5&&y===0?2:1,color:y,gift:rnd()<.22?pick(rnd,['ancha','bola']):''});
  }
  return {list,total:list.length,speed:Math.min(9,5.4+k*.28),width:Math.max(1.8,2.7-k*.07),x:5,lives:3,wide:0,gifts:[],balls:[newBall(rnd)],rnd};
}
const newBall=rnd=>({x:5,y:11.5,vx:rnd()<.5?-.45:.45,vy:-.9,wait:.9});
export const paddleWidth=s=>s.width+(s.wide>0?1.1:0);
export function stepBricks(s,dt) {
  const events=[];
  for(let i=0;i<3;i++) tickBricks(s,dt/3,events);
  return events;
}
function tickBricks(s,dt,events) {
  const r=wall.radius, half=paddleWidth(s)/2;
  s.wide=Math.max(0,s.wide-dt);
  s.x=Math.max(half,Math.min(wall.w-half,s.x));
  for(const b of s.balls) {
    if(b.wait>0) {b.wait-=dt;b.x=s.x;continue;}
    const size=Math.hypot(b.vx,b.vy);
    // Nunca casi horizontal, para que la bola no se quede rebotando de lado a lado.
    b.vx/=size;b.vy/=size;
    if(Math.abs(b.vy)<.3) {b.vy=.3*(Math.sign(b.vy)||1);}
    b.x+=b.vx*s.speed*dt;b.y+=b.vy*s.speed*dt;
    if(b.x<r) {b.x=r;b.vx=Math.abs(b.vx);} else if(b.x>wall.w-r) {b.x=wall.w-r;b.vx=-Math.abs(b.vx);}
    if(b.y<r) {b.y=r;b.vy=Math.abs(b.vy);}
    if(b.vy>0&&b.y>wall.paddle-r&&b.y<wall.paddle+.5&&Math.abs(b.x-s.x)<half+r) {
      const angle=(b.x-s.x)/(half+r)*1.05;
      b.vx=Math.sin(angle);b.vy=-Math.cos(angle);b.y=wall.paddle-r;events.push('pala');
    }
    const hit=s.list.find(q=>b.x>q.x-r&&b.x<q.x+q.w+r&&b.y>q.y-r&&b.y<q.y+q.h+r);
    if(hit) {
      const side=Math.min(b.x-hit.x+r,hit.x+hit.w+r-b.x), top=Math.min(b.y-hit.y+r,hit.y+hit.h+r-b.y);
      if(side<top) b.vx=Math.abs(b.vx)*(b.x<hit.x+hit.w/2?-1:1);
      else b.vy=Math.abs(b.vy)*(b.y<hit.y+hit.h/2?-1:1);
      if(--hit.hits<=0) {
        s.list.splice(s.list.indexOf(hit),1);
        if(hit.gift) s.gifts.push({x:hit.x+hit.w/2,y:hit.y,kind:hit.gift});
      }
      events.push('bloque');
    }
  }
  s.balls=s.balls.filter(b=>b.y<wall.h+.5);
  for(const g of s.gifts) {
    g.y+=2.6*dt;
    if(g.y>wall.paddle-.4&&g.y<wall.paddle+.6&&Math.abs(g.x-s.x)<half+.4) {
      if(g.kind==='ancha') s.wide=12;else if(s.balls.length<4) s.balls.push({x:s.x,y:11.5,vx:.4,vy:-.9,wait:0});
      g.y=99;events.push('regalo');
    }
  }
  s.gifts=s.gifts.filter(g=>g.y<wall.h+1);
  if(s.list.length&&s.list.length<=2) {s.list=[];events.push('bum');} // los dos últimos explotan: perseguirlos aburre
  if(!s.balls.length&&s.list.length) {s.lives--;s.wide=0;s.gifts=[];s.balls=[newBall(s.rnd)];events.push('golpe');}
}

/* ---------- Comeluces: laberinto con fantasmas ---------- */
export function maze(k,rnd=Math.random) {
  const size=k<5?11:13, open=Array.from({length:size},()=>Array(size).fill(false)), trail=[[1,1]];
  open[1][1]=true;
  while(trail.length) {
    const [x,y]=trail.at(-1), next=Object.values(dirs).filter(([dx,dy])=>open[y+dy*2]?.[x+dx*2]===false&&x+dx*2>0&&x+dx*2<size&&y+dy*2>0&&y+dy*2<size);
    if(!next.length) {trail.pop();continue;}
    const [dx,dy]=pick(rnd,next);
    open[y+dy][x+dx]=open[y+dy*2][x+dx*2]=true;
    trail.push([x+dx*2,y+dy*2]);
  }
  // Sin callejones: siempre hay por dónde escapar.
  for(let y=1;y<size;y+=2) for(let x=1;x<size;x+=2) {
    const walls=Object.values(dirs).filter(([dx,dy])=>!open[y+dy][x+dx]);
    if(walls.length<3) continue;
    const [dx,dy]=pick(rnd,walls.filter(([dx,dy])=>x+dx>0&&x+dx<size-1&&y+dy>0&&y+dy<size-1));
    open[y+dy][x+dx]=true;
  }
  const s={size,open,rnd,lives:3,scared:0,safe:0,eaten:0,want:null,speed:4.6,ghostSpeed:Math.min(3.1,2+k*.1),chase:Math.min(.4,.12+k*.03)};
  const mid=(size-1)/2|1, cells=[];
  for(let y=1;y<size;y++) for(let x=1;x<size;x++) if(open[y][x]&&!(x===mid&&y===size-2)) cells.push([x,y]);
  const spots=[];
  while(spots.length<cap(14+k*2,34)&&cells.length) spots.push(cells.splice(Math.floor(rnd()*cells.length),1)[0]);
  s.lights=spots.map(([x,y],i)=>({x,y,power:i<2}));
  s.total=s.lights.length;
  s.home=[mid,size-2];
  s.me=token(...s.home);
  s.corners=[[1,1],[size-2,1],[mid,1],[1,3]];
  s.ghosts=s.corners.slice(0,cap(1.5+k/4,3)).map(([x,y])=>token(x,y));
  return s;
}
const token=(x,y)=>({x,y,dx:0,dy:0,t:0});
export const spot=e=>[e.x+e.dx*e.t,e.y+e.dy*e.t];
export function stepMaze(s,dt) {
  const free=(x,y)=>Boolean(s.open[y]?.[x]);
  let event='';
  s.scared=Math.max(0,s.scared-dt);s.safe=Math.max(0,s.safe-dt);
  const me=s.me;
  if(s.want&&(me.dx||me.dy)&&s.want[0]===-me.dx&&s.want[1]===-me.dy) {me.x+=me.dx;me.y+=me.dy;me.dx*=-1;me.dy*=-1;me.t=1-me.t;}
  advance(me,s.speed*dt,()=>{
    if(s.want&&free(me.x+s.want[0],me.y+s.want[1])) [me.dx,me.dy]=s.want;
    else if(!free(me.x+me.dx,me.y+me.dy)) me.dx=me.dy=0;
  });
  const [px,py]=spot(me);
  const lit=s.lights.findIndex(l=>Math.hypot(l.x-px,l.y-py)<.5);
  if(lit>=0) {
    event='luz';
    if(s.lights[lit].power) {s.scared=6;event='poder';}
    s.lights.splice(lit,1);
  }
  for(const [i,g] of s.ghosts.entries()) {
    advance(g,s.ghostSpeed*(s.scared?.55:1)*dt,()=>{
      let ways=Object.values(dirs).filter(([dx,dy])=>free(g.x+dx,g.y+dy));
      if(ways.length>1) ways=ways.filter(([dx,dy])=>dx!==-g.dx||dy!==-g.dy);
      const far=([dx,dy])=>Math.hypot(g.x+dx-px,g.y+dy-py);
      [g.dx,g.dy]=s.rnd()<s.chase||s.scared?ways.sort((a,b)=>(far(a)-far(b))*(s.scared?-1:1))[0]:pick(s.rnd,ways);
    });
    const [gx,gy]=spot(g);
    if(Math.hypot(gx-px,gy-py)>.65) continue;
    if(s.scared) {Object.assign(g,token(...s.corners[i]));s.eaten++;event='fantasma';}
    else if(!s.safe) {
      s.lives--;s.safe=2;s.want=null;event='golpe';
      s.me=token(...s.home);
      s.ghosts.forEach((other,n)=>Object.assign(other,token(...s.corners[n])));
      break;
    }
  }
  return event;
}
function advance(e,by,choose) {
  if(!e.dx&&!e.dy) {e.t=0;choose();if(!e.dx&&!e.dy) return;}
  e.t+=by;
  if(e.t<1) return;
  e.x+=e.dx;e.y+=e.dy;
  const rest=e.t-1;
  e.t=0;choose();
  if(e.dx||e.dy) e.t=rest;
}

/* ---------- Trío de frutas: combinar tres o más ---------- */
export const side=7, bomb=9;
export function fruits(k,rnd=Math.random) {
  const kinds=k<4?5:6, goal=cap(36+k*4,90), s={kinds,goal,moves:Math.ceil(goal/(kinds===5?4.9:4)),got:0,rnd};
  deal(s);
  return s;
}
function deal(s) {
  do {
    s.cells=[];
    for(let i=0;i<side*side;i++) {
      let kind;
      do kind=Math.floor(s.rnd()*s.kinds); while(i%side>1&&s.cells[i-1]===kind&&s.cells[i-2]===kind||i>=side*2&&s.cells[i-side]===kind&&s.cells[i-side*2]===kind);
      s.cells.push(kind);
    }
  } while(!options(s.cells).length);
}
export function lines(cells) {
  const out=[];
  for(let i=0;i<cells.length;i++) for(const step of [1,side]) {
    const kind=cells[i], fits=n=>step===1?Math.floor(n/side)===Math.floor(i/side):n<side*side;
    if(kind===null||kind===bomb||fits(i-step)&&i-step>=0&&cells[i-step]===kind) continue;
    const run=[i];
    while(fits(run.at(-1)+step)&&cells[run.at(-1)+step]===kind) run.push(run.at(-1)+step);
    if(run.length>2) out.push(run);
  }
  return out;
}
export const beside=(a,b)=>Math.abs(a%side-b%side)+Math.abs(Math.floor(a/side)-Math.floor(b/side))===1;
export function swapped(cells,a,b) {const next=[...cells];[next[a],next[b]]=[next[b],next[a]];return next;}
export function options(cells) {
  const out=[];
  for(let i=0;i<side*side;i++) for(const j of [i+1,i+side]) if(j<side*side&&beside(i,j)&&(cells[i]===bomb||cells[j]===bomb||lines(swapped(cells,i,j)).length)) out.push([i,j]);
  return out;
}
// Devuelve las fases para poder animarlas: qué casillas estallan y cómo queda el tablero.
export function swap(s,a,b) {
  if(!beside(a,b)) return null;
  let cells=swapped(s.cells,a,b);
  const blasts=[a,b].filter(i=>cells[i]===bomb), phases=[];
  if(!blasts.length&&!lines(cells).length) return null;
  s.moves--;
  for(let boom=blasts;;boom=[]) {
    const runs=lines(cells), gone=new Set(runs.flat());
    for(const c of boom) for(let i=0;i<cells.length;i++) if(Math.abs(i%side-c%side)<2&&Math.abs(Math.floor(i/side)-Math.floor(c/side))<2) gone.add(i);
    if(!gone.size) break;
    const before=cells;
    cells=cells.map((v,i)=>gone.has(i)?null:v);
    s.got+=gone.size;
    for(const run of runs) if(run.length>3) cells[run.includes(b)?b:run.includes(a)?a:run[1]]=bomb;
    for(let x=0;x<side;x++) {
      const column=[];
      for(let y=0;y<side;y++) if(cells[y*side+x]!==null) column.push(cells[y*side+x]);
      while(column.length<side) column.unshift(Math.floor(s.rnd()*s.kinds));
      column.forEach((v,y)=>{cells[y*side+x]=v;});
    }
    phases.push({before,gone:[...gone],after:[...cells]});
  }
  s.cells=cells;
  if(!options(cells).length) {deal(s);phases.push({before:cells,gone:[],after:s.cells});}
  return phases;
}

/* ---------- Fusión: juntar criaturas iguales en un tablero de 4 × 4 ---------- */
export function fusion(k,rnd=Math.random) {
  const s={cells:Array(16).fill(0),goal:cap(5+k/3,8),rnd,past:[]};
  sprout(s);sprout(s);
  return s;
}
function sprout(s) {
  const free=s.cells.flatMap((v,i)=>v?[]:[i]);
  s.cells[pick(s.rnd,free)]=s.rnd()<.85?1:2;
}
export function slid(cells,[dx,dy]) {
  const next=Array(16).fill(0);
  let merged=0;
  for(let line=0;line<4;line++) {
    const at=n=>{const m=dx+dy>0?3-n:n;return dx?line*4+m:m*4+line;};
    const values=[0,1,2,3].map(n=>cells[at(n)]).filter(Boolean), out=[];
    for(let i=0;i<values.length;i++) {
      if(values[i]===values[i+1]) {out.push(values[i]+1);merged=Math.max(merged,values[i]+1);i++;} else out.push(values[i]);
    }
    out.forEach((v,n)=>{next[at(n)]=v;});
  }
  return {cells:next,merged,moved:next.some((v,i)=>v!==cells[i])};
}
export const stuck=s=>Object.values(dirs).every(d=>!slid(s.cells,d).moved);
export function slide(s,dir) {
  const result=slid(s.cells,dir);
  if(!result.moved) return null;
  s.past=[...s.past.slice(-4),s.cells];
  s.cells=result.cells;sprout(s);
  return result;
}

/* ---------- Cortafrutas: campo de 10 × 12, la fruta sale volando desde abajo ---------- */
export const slicer=(k,rnd=Math.random)=>({goal:cap(14+k*2,36),left:60,lives:3,cut:0,items:[],wait:.5,every:Math.max(.95,1.7-k*.06),bombs:Math.min(.28,.06+k*.02),rnd});
export function stepSlicer(s,dt) {
  s.left-=dt;s.wait-=dt;
  if(s.wait<=0) {
    s.wait=s.every;
    for(let n=1+Math.floor(s.rnd()*3);n>0;n--) {
      const x=1.5+s.rnd()*7;
      s.items.push({x,y:12.6+n*.5,vx:(5-x)*(.1+s.rnd()*.25),vy:-(10.6+s.rnd()*2.2),bomb:s.rnd()<s.bombs,kind:Math.floor(s.rnd()*6)});
    }
  }
  for(const i of s.items) {i.vy+=6.6*dt;i.x+=i.vx*dt;i.y+=i.vy*dt;}
  s.items=s.items.filter(i=>i.y<14.5);
}
// Corta todo lo que toca el segmento entre dos puntos del dedo.
export function slice(s,x1,y1,x2,y2,reach=.75) {
  const long=(x2-x1)**2+(y2-y1)**2, hit=[];
  s.items=s.items.filter(i=>{
    const t=long?Math.max(0,Math.min(1,((i.x-x1)*(x2-x1)+(i.y-y1)*(y2-y1))/long)):0;
    if(i.y>12||Math.hypot(i.x-x1-t*(x2-x1),i.y-y1-t*(y2-y1))>reach) return true;
    hit.push(i);
    if(i.bomb) s.lives--;else s.cut++;
    return false;
  });
  return hit;
}

/* ---------- Cruce: 9 columnas × 11 filas, coches y troncos ---------- */
export const road={cols:9,rows:11,loop:13};
export function crossing(k,rnd=Math.random) {
  const lanes=Array.from({length:road.rows},(_,y)=>{
    if([0,5,10].includes(y)) return {type:'hierba'};
    const water=k>=3&&y<5, count=water?2:k<5||rnd()<.5?2:3;
    return {type:water?'agua':'coches',speed:(water?.7+rnd()*.5:.9+rnd()*.9)*(1+Math.min(.7,k*.05))*(y%2?1:-1),long:water?3.4:1.3,kind:Math.floor(rnd()*4),
      at:Array.from({length:count},(_,i)=>i*road.loop/count+rnd()*(water?1:1.2))};
  });
  return {lanes,goal:cap(2+k/4,4),done:0,lives:3,time:0,x:4,y:10,safe:0};
}
// Centros de lo que circula por una fila en un momento dado.
export const traffic=(lane,time)=>(lane.at??[]).map(at=>((at+lane.speed*time)%road.loop+road.loop)%road.loop-2);
export function deadly(s,x,y,time) {
  const lane=s.lanes[y];
  if(lane.type==='hierba') return false;
  const near=traffic(lane,time).some(c=>Math.abs(c-x)<(lane.type==='agua'?lane.long/2-.1:lane.long/2+.28));
  return lane.type==='agua'?!near:near;
}
export function hop(s,[dx,dy]) {
  const x=s.x+dx, y=s.y+dy;
  if(x<-.3||x>road.cols-.7||y<0||y>=road.rows) return '';
  s.x=s.lanes[y].type==='agua'?x:Math.round(x);s.y=y;
  if(y) return 'salto';
  s.done++;s.x=4;s.y=10;
  return 'meta';
}
export function stepCrossing(s,dt) {
  s.time+=dt;s.safe=Math.max(0,s.safe-dt);
  const lane=s.lanes[s.y];
  if(lane.type==='agua') s.x+=lane.speed*dt;
  if(s.x>-.6&&s.x<road.cols-.4&&!deadly(s,s.x,s.y,s.time)||s.safe) return '';
  s.lives--;s.x=4;s.y=10;s.safe=.8;
  return 'golpe';
}

/* ---------- Tirachinas: campo de 16 × 11, la y crece hacia arriba ---------- */
export const sling={w:16,h:11,x:1.8,y:2.6,gravity:9,strength:15};
export function slingshot(k,rnd=Math.random) {
  const count=cap(3+k/4,6), targets=[];
  for(let tries=0;targets.length<count&&tries<500;tries++) {
    const t={x:6.5+rnd()*8,y:1.6+rnd()*6,sway:k>=3&&rnd()<.5?.5+rnd()*.7:0,phase:rnd()*6,alive:true,kind:Math.floor(rnd()*4)};
    if(targets.every(o=>Math.hypot(o.x-t.x,(o.y-t.y)*.7)>2)) targets.push(t);
  }
  return {targets,walls:k>=5?[{x:4.6+rnd(),y:0,w:.6,h:1.5+rnd()*2.2}]:[],shots:targets.length+3,time:0,ball:null,angle:.6,power:.8};
}
export const targetY=(t,time)=>t.y+Math.sin(time*1.6+t.phase)*t.sway;
export function fire(s,angle=s.angle,power=s.power) {
  if(s.ball||s.shots<1) return false;
  s.shots--;
  s.ball={x:sling.x,y:sling.y,vx:Math.cos(angle)*power*sling.strength,vy:Math.sin(angle)*power*sling.strength};
  return true;
}
export function stepSling(s,dt) {
  let event='';
  for(let i=0;i<3;i++) {
    s.time+=dt/3;
    const b=s.ball;
    if(!b) continue;
    b.vy-=sling.gravity*dt/3;b.x+=b.vx*dt/3;b.y+=b.vy*dt/3;
    for(const t of s.targets) if(t.alive&&Math.hypot(t.x-b.x,targetY(t,s.time)-b.y)<.85) {t.alive=false;event='diana';}
    if(s.walls.some(w=>b.x>w.x-.25&&b.x<w.x+w.w+.25&&b.y<w.h+.25)||b.y<.3||b.x>sling.w+1||b.x<-1) {s.ball=null;event||='fin';}
  }
  return event;
}

/* ---------- Nubes: rebotar hacia arriba; la y crece hacia arriba ---------- */
export function clouds(k,rnd=Math.random) {
  const list=[{x:5,y:0,w:10,sway:0,phase:0}], step=Math.min(2.5,1.75+k*.06);
  for(let i=1;i<=cap(18+k*2,44);i++) list.push({x:1.2+rnd()*7.6,y:i*step,w:Math.max(1.5,2.4-k*.07),sway:k>=3&&rnd()<.35?.8+rnd():0,phase:rnd()*6,spring:rnd()<.1});
  Object.assign(list.at(-1),{x:5,w:4,sway:0,spring:false,goal:true});
  return {list,x:5,y:0,vy:11,time:0,lives:3,best:0,last:0,won:false};
}
export const cloudX=(c,time)=>c.x+Math.sin(time*1.3+c.phase)*c.sway;
export function stepClouds(s,dt) {
  let event='';
  const before=s.y;
  s.time+=dt;s.vy-=18*dt;s.y+=s.vy*dt;
  s.x=(s.x+10)%10;
  if(s.vy<0) for(const [i,c] of s.list.entries()) {
    if(before<c.y||s.y>c.y||Math.abs(cloudX(c,s.time)-s.x)>c.w/2+.35) continue;
    s.y=c.y;s.vy=c.spring?17:11;s.last=i;event=c.spring?'muelle':'bote';
    if(c.goal) s.won=true;
    break;
  }
  s.best=Math.max(s.best,s.y);
  if(s.y<s.best-7.5) {
    s.lives--;event='golpe';
    const c=s.list[s.last];
    s.x=cloudX(c,s.time);s.y=c.y;s.vy=11;s.best=c.y+3;
  }
  return event;
}

/* ---------- Cohete: pasar por los huecos; la y crece hacia abajo ---------- */
export function rocket(k,rnd=Math.random) {
  let y=5;
  const gap=Math.max(3.1,4.4-k*.1);
  const gates=Array.from({length:cap(10+k*2,28)},(_,i)=>{
    y=Math.max(gap/2+.6,Math.min(9.4-gap/2,y+(rnd()-.5)*5));
    return {x:9+i*5.2,y,star:rnd()<.5};
  });
  return {gates,gap,speed:Math.min(4.6,3.1+k*.12),x:0,y:5,vy:0,lives:3,safe:0,stars:0,end:gates.at(-1).x+4};
}
export const boost=s=>{s.vy=-5.4;};
export function stepRocket(s,dt) {
  let event='';
  s.x+=s.speed*dt;s.vy=Math.min(8,s.vy+15*dt);s.y+=s.vy*dt;s.safe=Math.max(0,s.safe-dt);
  if(s.y<.5) {s.y=.5;s.vy=0;} else if(s.y>9.5) {s.y=9.5;s.vy=0;}
  for(const g of s.gates) {
    const far=Math.abs(g.x-s.x);
    if(far<.8&&Math.abs(g.y-s.y)>s.gap/2-.3&&!s.safe) {s.lives--;s.safe=1.4;event='golpe';}
    if(g.star&&far<.5&&Math.abs(g.y-s.y)<1.1) {g.star=false;s.stars++;event||='estrella';}
  }
  return event;
}

/* ---------- Hockey de aire: campo de 8 × 12, el niño defiende abajo ---------- */
export const rink={w:8,h:12,goal:3.2,mallet:.8,puck:.5};
export function hockey(k,rnd=Math.random) {
  const s={need:k<9?3:4,mine:0,theirs:0,skill:Math.min(3.7,1.9+k*.13),rnd,stall:0};
  face(s,1);
  return s;
}
function face(s,side) {
  s.puck={x:3.4+s.rnd()*1.2,y:6+side*1.6,vx:0,vy:0};s.me={x:4,y:10.4,vx:0,vy:0};s.rival={x:4,y:1.6,vx:0,vy:0};s.aim={x:4,y:10.4};s.stall=0;
}
export function stepHockey(s,dt) {
  let event='';
  for(let i=0;i<4&&event!=='gol'&&event!=='encajado';i++) event=tickHockey(s,dt/4)||event;
  return event;
}
function tickHockey(s,dt) {
  const {puck,me,rival}=s, near=rink.mallet+rink.puck;
  const go=(m,x,y,top,low,high)=>{
    x=Math.max(rink.mallet,Math.min(rink.w-rink.mallet,x));y=Math.max(low,Math.min(high,y));
    const dx=x-m.x, dy=y-m.y, d=Math.hypot(dx,dy), by=Math.min(d,top*dt);
    m.vx=d?dx/d*by/dt:0;m.vy=d?dy/d*by/dt:0;m.x+=m.vx*dt;m.y+=m.vy*dt;
  };
  go(me,s.aim.x,s.aim.y,20,6+rink.mallet,rink.h-rink.mallet);
  const mineToHit=puck.y<6.4&&puck.vy>-3; // hasta donde llega su mazo: sin franja de nadie
  go(rival,puck.x+(puck.y<rival.y?1.2:0),mineToHit?puck.y-.5:1.6,s.skill*(mineToHit?1:.8),rink.mallet,6-rink.mallet);
  puck.x+=puck.vx*dt;puck.y+=puck.vy*dt;
  puck.vx*=1-.25*dt;puck.vy*=1-.25*dt;
  let event='';
  for(const m of [me,rival]) {
    const dx=puck.x-m.x, dy=puck.y-m.y, d=Math.hypot(dx,dy)||.01;
    if(d>=near) continue;
    const nx=dx/d, ny=dy/d, along=(puck.vx-m.vx)*nx+(puck.vy-m.vy)*ny;
    puck.x=m.x+nx*near;puck.y=m.y+ny*near;
    if(along<0) {puck.vx-=1.8*along*nx;puck.vy-=1.8*along*ny;event='toque';}
  }
  const speed=Math.hypot(puck.vx,puck.vy);
  if(speed>12) {puck.vx*=12/speed;puck.vy*=12/speed;}
  const r=rink.puck, open=Math.abs(puck.x-4)<rink.goal/2-.15;
  if(puck.x<r) {puck.x=r;puck.vx=Math.abs(puck.vx);} else if(puck.x>rink.w-r) {puck.x=rink.w-r;puck.vx=-Math.abs(puck.vx);}
  if(!open) {if(puck.y<r) {puck.y=r;puck.vy=Math.abs(puck.vy);} else if(puck.y>rink.h-r) {puck.y=rink.h-r;puck.vy=-Math.abs(puck.vy);}}
  if(puck.y<-r) {s.mine++;face(s,-1);return 'gol';}
  if(puck.y>rink.h+r) {s.theirs++;face(s,1);return 'encajado';}
  // Disco parado en el lado rival o atascado: se vuelve a sacar.
  s.stall=speed<.4&&puck.y<6||speed<.05?s.stall+dt:0;
  if(s.stall>4) face(s,1);
  return event;
}

/* ---------- Naves: campo de 10 × 13; la nave dispara sola ---------- */
export function invaders(k,rnd=Math.random) {
  const rows=cap(3+k/5,4), list=[];
  for(let y=0;y<rows;y++) for(let x=0;x<6;x++) list.push({x:1.2+x*1.35,y:1.2+y*1.25,hits:k>=6&&y===0?2:1,kind:y});
  return {list,total:list.length,x:5,dir:1,speed:.8+Math.min(1,k*.06),shots:[],bolts:[],load:0,charge:1.6,every:Math.max(1.1,2.1-k*.09),lives:3,safe:0,rnd,landed:false};
}
export function stepInvaders(s,dt) {
  let event='';
  s.x=Math.max(.6,Math.min(9.4,s.x));
  s.safe=Math.max(0,s.safe-dt);
  const quick=s.speed*(1+(1-s.list.length/s.total)*1.2);
  for(const e of s.list) e.x+=s.dir*quick*dt;
  if(s.list.some(e=>s.dir>0?e.x>9.4:e.x<.6)) {s.dir*=-1;for(const e of s.list) e.y+=.35;}
  if((s.load-=dt)<=0) {s.load=.48;s.shots.push({x:s.x,y:11.4});}
  if((s.charge-=dt)<=0&&s.list.length) {s.charge=s.every*(.6+s.rnd()*.8);const e=pick(s.rnd,s.list);s.bolts.push({x:e.x,y:e.y+.5});}
  for(const shot of s.shots) {
    shot.y-=11*dt;
    const hit=s.list.find(e=>Math.abs(e.x-shot.x)<.6&&Math.abs(e.y-shot.y)<.6);
    if(!hit) continue;
    shot.y=-9;event='diana';
    if(--hit.hits<=0) s.list.splice(s.list.indexOf(hit),1);
  }
  for(const b of s.bolts) {
    b.y+=4.4*dt;
    if(!s.safe&&Math.abs(b.x-s.x)<.6&&Math.abs(b.y-12)<.6) {b.y=99;s.lives--;s.safe=1.5;event='golpe';}
  }
  s.shots=s.shots.filter(b=>b.y>-1);s.bolts=s.bolts.filter(b=>b.y<13.5);
  s.landed=s.list.some(e=>e.y>10.8);
  return event;
}
