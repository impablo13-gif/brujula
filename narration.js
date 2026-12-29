import {narrate} from './ui.js';
import {recorded} from './voice/library.js';

let current;
let onStop;
let request=0;

export function stopNarration() {
  request++;
  current?.pause();
  current=undefined;
  window.speechSynthesis?.cancel();
  const finished=onStop;
  onStop=undefined;
  finished?.();
}

export async function playRecording(id,onEnd) {
  const name=Object.hasOwn(recorded,id)?recorded[id]:null;
  if(!name) return false;
  stopNarration();
  const audio=new Audio('./voice/'+name);
  current=audio;
  onStop=onEnd;
  audio.onended=audio.onerror=()=>{if(current===audio)stopNarration();};
  try {
    await audio.play();
    return audio===current;
  } catch {
    return false;
  }
}

export async function readInstruction(id,text,onEnd) {
  if(Object.hasOwn(recorded,id)) return playRecording(id,onEnd);
  stopNarration();
  const speaker=window.speechSynthesis;
  if(speaker && !speaker.getVoices().length) {
    const attempt=request;
    await new Promise(resolve=>{
      const ready=()=>{clearTimeout(timer);speaker.removeEventListener('voiceschanged',ready);resolve();};
      const timer=setTimeout(ready,420);
      speaker.addEventListener('voiceschanged',ready,{once:true});
    });
    if(attempt!==request) return false;
  }
  onStop=onEnd;
  const attempt=request;
  const spoken=narrate(text,()=>{if(attempt===request)stopNarration();});
  if(!spoken) onStop=undefined;
  return spoken;
}
