// Ver.1.9.4: original synthesized sound effects; no external audio files.
(() => {
 'use strict';
 let ctx, bus, enabled=false, noiseBuffer;
 // 1.9.9: shared context, separate BGM bus. Decode only after an explicit sound gesture.
 const musicURL=new URL('../assets/audio/bgm/main.mp3',document.currentScript.src).href;
 let musicGain,musicBuffer,musicLoad,musicSource,musicTimer,scene=false,volume=.20,position=0,startedAt=0,unlocked=false,failedAt=0;
 function fade(target,seconds=.24){if(!musicGain||!ctx)return;const p=musicGain.gain,t=ctx.currentTime; if(p.cancelAndHoldAtTime)p.cancelAndHoldAtTime(t);else {p.cancelScheduledValues(t);p.setValueAtTime(p.value,t);}p.linearRampToValueAtTime(target,t+seconds);}
 function stopMusic(immediate=false){clearTimeout(musicTimer);if(!musicSource)return;const src=musicSource;const end=()=>{if(musicSource!==src)return;position=(position+Math.max(0,ctx.currentTime-startedAt))%musicBuffer.duration;try{src.stop();src.disconnect();}catch{}musicSource=null;};if(immediate){fade(0,.001);end();}else{fade(0);musicTimer=setTimeout(end,270);}}
 function wantMusic(){return enabled&&unlocked&&scene&&!document.hidden&&volume>0&&ctx?.state==='running';}
 async function updateMusic(){
  if(!wantMusic()){stopMusic(!enabled||document.hidden);return;}
  clearTimeout(musicTimer);
  if(musicSource){fade(volume*.32);return;}
  if(!musicBuffer){if(Date.now()-failedAt<15000)return;try{if(!musicLoad)musicLoad=(async()=>{const r=await fetch(musicURL);if(!r.ok)throw Error('BGM '+r.status);return ctx.decodeAudioData(await r.arrayBuffer());})();musicBuffer=await musicLoad;}catch(e){failedAt=Date.now();console.warn('BGM unavailable',e);return;}finally{musicLoad=null;}}
  if(!wantMusic()||musicSource)return;
  const src=ctx.createBufferSource();src.buffer=musicBuffer;src.loop=true;src.connect(musicGain);musicGain.gain.value=0;startedAt=ctx.currentTime;musicSource=src;src.start(0,position%musicBuffer.duration);fade(volume*.32,.45);
 }
 function setMusicScene(v){scene=v===true;void updateMusic();}
 function setMusicVolume(v){volume=Math.max(0,Math.min(1,Number(v)||0));void updateMusic();}

 const active=new Set();
 function init(){
  if(ctx)return true;
  const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return false;
  ctx=new AC();bus=ctx.createGain();bus.gain.value=enabled?.65:0;bus.connect(ctx.destination);musicGain=ctx.createGain();musicGain.gain.value=0;musicGain.connect(ctx.destination);return true;
 }
 function unlock(){
  if(!enabled)return Promise.resolve(false);
  try {if(!init())return Promise.resolve(false);return (ctx.state==='running'?Promise.resolve():ctx.resume()).then(()=>{unlocked=ctx.state==='running';void updateMusic();return unlocked;}).catch(()=>false);}catch{return Promise.resolve(false);}
 }
 function stop(){for(const s of active){try{s.stop();}catch{}}active.clear();}
 function setEnabled(v){enabled=v===true;if(bus)bus.gain.value=enabled?.65:0;if(!enabled)stop();void updateMusic();}
 function attach(src,chain,end){src.connect(chain);active.add(src);src.onended=()=>{active.delete(src);try{src.disconnect();chain.disconnect();}catch{}};src.stop(end);}
 function tone(t,d,f,to,vol=.1,type='sine'){
  const o=ctx.createOscillator(),g=ctx.createGain();o.type=type;o.frequency.setValueAtTime(f,t);o.frequency.exponentialRampToValueAtTime(to||f,t+d);
  g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(vol,t+Math.min(.012,d*.2));g.gain.exponentialRampToValueAtTime(.0001,t+d);g.connect(bus);o.start(t);attach(o,g,t+d+.005);
 }
 function noise(t,d,f,to,vol=.12,type='bandpass'){
  if(!noiseBuffer){noiseBuffer=ctx.createBuffer(1,ctx.sampleRate,ctx.sampleRate);const data=noiseBuffer.getChannelData(0);for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1;}
  const n=ctx.createBufferSource(),g=ctx.createGain(),filter=ctx.createBiquadFilter();n.buffer=noiseBuffer;filter.type=type;filter.Q.value=.8;filter.frequency.setValueAtTime(f,t);filter.frequency.exponentialRampToValueAtTime(to||f,t+d);n.connect(filter);g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(vol,t+Math.min(.035,d*.25));g.gain.exponentialRampToValueAtTime(.0001,t+d);g.connect(bus);filter.connect(g);n.start(t);active.add(n);n.onended=()=>{active.delete(n);try{n.disconnect();filter.disconnect();g.disconnect();}catch{}};n.stop(t+d+.005);
 }
 function notes(t,ns,step=.085,d=.19,vol=.09){ns.forEach((f,i)=>tone(t+i*step,d,f,f,vol,'triangle'));}
 function play(key){
  if(!enabled||document.hidden||!ctx||ctx.state!=='running')return false;
  const t=ctx.currentTime+.006;
  try {switch(key){
   case 'click':tone(t,.075,880,660,.065,'triangle');break;
   case 'enter':notes(t,[523,659,784],.075,.23,.10);break;
   case 'page':noise(t,.18,2100,850,.14);noise(t+.065,.20,3100,1050,.075);break;
   case 'scan':notes(t,[659,988,1319,1568],.06,.23,.085);break;
   case 'roulette':tone(t,.045,950,680,.075,'triangle');noise(t,.025,2100,1300,.035);break;
   case 'decide':tone(t,.30,180,85,.20,'triangle');notes(t+.04,[523,784,1047],.06,.26,.12);break;
   case 'secret':notes(t,[330,466,659,932,1319],.085,.32,.12);break;
   case 'zoom':noise(t,.58,350,4300,.085);tone(t,.50,190,850,.035);break;
   case 'shoot':noise(t,.12,3000,500,.18);tone(t,.17,1050,130,.14,'triangle');break;
   case 'hit':noise(t,.09,1500,240,.15);tone(t,.13,260,105,.16,'triangle');break;
   case 'spawn':notes(t,[523,784,1047],.045,.11,.11);break;
   case 'card':noise(t,.09,2500,1000,.10);break;
   case 'fanfare':notes(t,[523,659,784,1047],.13,.30,.13);[523,659,784,1047].forEach(f=>tone(t+.53,.58,f,f,.075,'triangle'));break;
   default:return false;
  }return true;}catch{return false;}
 }
 // Unlock in the user gesture itself. Never start audio on page load.
 for(const event of ['pointerup','click','keydown'])document.addEventListener(event,()=>{if(enabled&&ctx?.state!=='running')unlock();}, {capture:true,passive:true});
 document.addEventListener('visibilitychange',()=>{if(document.hidden){stop();stopMusic(true);}else void updateMusic();});
 window.addEventListener('pagehide',()=>{stop();stopMusic(true);});
 window.GorakujouSE={setEnabled,unlock,play,stop,setMusicScene,setMusicVolume};
})();
