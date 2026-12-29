import {activities, activityById, missionById} from './catalog.js';
import {newGame,validGame} from './quest.js';

export const storageKey = 'brujula.partida.v1';
export const colors = ['#e63946','#ff9f1c','#ffd23f','#3dbb5f','#3f8cff','#7c5cff','#ff8fb8','#8a5a3c','#111827','#ffffff','#76e3d3','#ffcc7b','#f49bb6','#9cafff','#f4f3ea','#263650','#2c715a','#b4613d'];
export const kinds = {dibujo:'Dibujo', comic:'Cómic', mapa:'Mapa', historia:'Historia', experimento:'Experimento', diseno:'Diseño', musica:'Composición musical', programa:'Programa'};
export const avatars = {'🦊':'Zorro','🐙':'Pulpo','🦉':'Búho','🐢':'Tortuga','🦖':'Dinosaurio','🚀':'Cohete'};
const oldBadges = ['✦','◈','◎'];
export const moves = {N:[0,-1], S:[0,1], E:[1,0], O:[-1,0]};
export const moveLabels = {N:'↑ Norte', S:'↓ Sur', E:'→ Este', O:'← Oeste'};
export const robotBoard = {start:[0,4], goal:[4,0], walls:[[2,2],[3,2],[2,3]], budget:12};

export function fresh() {
  return {version:1,profile:{name:'',accent:'menta',badge:'🦊',voice:true,sound:true,music:false},progress:{},missions:{},projects:[],game:newGame()};
}

export const same = (a,b) => a.length === b.length && a.every((value,index) => value === b[index]);
export const sameSet = (a,b) => same([...a].sort(), [...b].sort());
export const stars = state => Object.values(state.progress).reduce((total, entry) => total + Object.keys(entry).length, 0);
export const completed = state => Object.keys(state.progress).length;
export const clampLevel = level => Math.max(0, Math.min(2, level));

export function suggested(state, id) {
  const progress = state.progress[id] ?? {};
  for (let level=0; level<3; level++) {
    if (!progress[level]?.independent) return level;
  }
  return 2;
}

export function record(state, id, level, independent, missionId, details={}) {
  const levels = state.progress[id] ??= {};
  const old = levels[level];
  levels[level] = {
    independent:Boolean(old?.independent || independent),
    completions:Math.min(100000,(old?.completions ?? 0)+1),
    retries:Math.min(100000,(old?.retries ?? 0)+(details.retries ?? 0)),
    hints:Math.min(100000,(old?.hints ?? 0)+(details.hinted?1:0))
  };
  const mission = missionById[missionId];
  if (mission) {
    const step = state.missions[missionId] ?? 0;
    if (mission.steps[step] === id) state.missions[missionId] = step + 1;
  }
}

export function nextActivity(state) {
  return activities.find(a => !state.progress[a.id]) ?? activities.find(a => suggested(state,a.id) < 2) ?? activities[0];
}

export function shuffled(items, random = Math.random) {
  const result = [...items];
  for (let i=result.length-1; i>0; i--) {
    const j = Math.floor(random()*(i+1));
    [result[i],result[j]] = [result[j],result[i]];
  }
  return same(items,result) ? result.reverse() : result;
}

export function walk(board, instructions) {
  let [x,y] = board.start;
  const path = [[x,y]];
  for (const [index,instruction] of instructions.entries()) {
    const [dx,dy] = moves[instruction[0]];
    const count = instruction.endsWith('2') ? 2 : 1;
    for (let step=0; step<count; step++) {
      const next = [x+dx,y+dy];
      if (next.some(n => n<0 || n>4) || (board.walls ?? []).some(wall => same(next,wall))) {
        return {path, blocked:index+1, reached:false};
      }
      [x,y] = next;
      path.push(next);
    }
  }
  return {path, blocked:null, reached:same([x,y],board.goal)};
}

export function newProject(kind) {
  return {id:crypto.randomUUID(),kind,title:'',description:'',status:'borrador',created:new Date().toISOString(),updated:new Date().toISOString(),
    content:['dibujo','comic','mapa','diseno'].includes(kind) ? [] : kind==='musica' ? Array(8).fill(-1) : kind==='programa' ? [] : ''};
}

const isString = (value,max) => typeof value==='string' && value.length<=max;
const isInt = (value,min,max) => Number.isInteger(value) && value>=min && value<=max;
const validPoint = point => Array.isArray(point) && point.length===2 && point.every(n => typeof n==='number' && n>=0 && n<=1);
const dictionary = value => Boolean(value && typeof value==='object' && !Array.isArray(value));
const isDate = value => isString(value,32) && Number.isFinite(Date.parse(value));
export const validMove = value => typeof value==='string' && /^[NSEO]2?$/.test(value);

export function validProject(project) {
  if (!project || !isString(project.id,72) || !/^[\w-]+$/.test(project.id) || !Object.hasOwn(kinds,project.kind) ||
      !isString(project.title,70) || !project.title.trim() || !isString(project.description,220) ||
      !['borrador','terminado'].includes(project.status) || !isDate(project.created) || !isDate(project.updated)) return false;
  const {kind,content} = project;
  if (['dibujo','comic','mapa','diseno'].includes(kind)) {
    return Array.isArray(content) && content.length<=160 && content.every(stroke => stroke && colors.includes(stroke.color) &&
      isInt(stroke.width,2,20) && Array.isArray(stroke.points) && stroke.points.length>=1 && stroke.points.length<=200 && stroke.points.every(validPoint));
  }
  if (kind==='musica') return Array.isArray(content) && content.length===8 && content.every(value=>isInt(value,-1,4));
  if (kind==='programa') return Array.isArray(content) && content.length<=12 && content.every(validMove);
  return isString(content,12000);
}

export function validateSave(value) {
  if (!value || value.version!==1 || !dictionary(value.profile) || !dictionary(value.progress) || !dictionary(value.missions) ||
      !Array.isArray(value.projects) || value.projects.length>40 || !value.projects.every(validProject) ||
      new Set(value.projects.map(project=>project.id)).size!==value.projects.length) return false;
  const {name='',accent,badge,voice,sound,music} = value.profile;
  if (!['menta','ámbar','lila'].includes(accent) || !isString(name,20) || !(Object.hasOwn(avatars,badge) || oldBadges.includes(badge)) || [voice,sound,music].some(x=>typeof x!=='boolean')) return false;
  for (const [id, levels] of Object.entries(value.progress)) {
    if (!Object.hasOwn(activityById,id) || !dictionary(levels) || !Object.keys(levels).length) return false;
    for (const [level, entry] of Object.entries(levels)) {
      if (!/^[012]$/.test(level) || !entry || typeof entry.independent!=='boolean' || !isInt(entry.completions,1,100000) || !isInt(entry.retries??0,0,100000) || !isInt(entry.hints??0,0,100000)) return false;
    }
  }
  for (const [id, step] of Object.entries(value.missions)) {
    if (!Object.hasOwn(missionById,id) || !isInt(step,1,missionById[id].steps.length)) return false;
  }
  if (value.game!==undefined && !validGame(value.game)) return false;
  return JSON.stringify(value).length <= 1800000;
}

// Las partidas anteriores a la aventura reciben chispas por los niveles que ya superaron.
export function withGame(state) {
  state.game ??= newGame(stars(state)*5);
  return state;
}

export function loadState(store) {
  try {
    const raw = store.getItem(storageKey);
    if (!raw) return {state:fresh(),error:''};
    const value = JSON.parse(raw);
    if (validateSave(value)) return {state:withGame(value),error:''};
  } catch {
    return {state:fresh(),error:'El almacenamiento del navegador no está disponible o no se puede leer.'};
  }
  return {state:fresh(),error:'Hay una partida local incompatible. Puedes restaurar una copia desde la zona familiar.'};
}

export function makeBackup(state) {
  return JSON.stringify({format:'brujula-copia',version:1,state}, null, 2);
}

export function readBackup(raw) {
  if (raw.length>16000000) throw new Error('El archivo es demasiado grande.');
  const value = JSON.parse(raw);
  if (!/^[a-z]+-copia$/.test(value?.format) || value.version!==1 || !validateSave(value.state)) throw new Error('La copia no tiene un formato compatible.');
  return withGame(value.state);
}

export async function derivePin(pin, salt) {
  const material = await crypto.subtle.importKey('raw', new TextEncoder().encode(pin), 'PBKDF2',false,['deriveBits']);
  const hash = await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',salt:new Uint8Array(salt),iterations:150000},material,256);
  return Array.from(new Uint8Array(hash), value=>value.toString(16).padStart(2,'0')).join('');
}
