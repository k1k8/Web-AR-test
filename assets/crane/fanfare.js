// Original, short celebratory jingle, generated with Web Audio. No external audio assets.
export function createFanfare({enabled=true}={}) {
  let context, bus, played=false, active=[];
  function unlock(){
    if(!enabled)return;
    try {
      const AC=window.AudioContext||window.webkitAudioContext;
      if(!AC)return;
      if(!context){
        context=new AC();
        bus=context.createGain();bus.gain.value=.24;bus.connect(context.destination);
      }
      if(context.state==='suspended'||context.state==='interrupted')context.resume().catch(()=>{});
    } catch(e){ console.debug('Fanfare unavailable',e); }
  }
  function tone(midi,time,length,level,type){
    const osc=context.createOscillator(), envelope=context.createGain();
    osc.type=type;osc.frequency.value=440*2**((midi-69)/12);
    envelope.gain.setValueAtTime(.0001,time);
    envelope.gain.exponentialRampToValueAtTime(level,time+.015);
    envelope.gain.exponentialRampToValueAtTime(.0001,time+length);
    osc.connect(envelope);envelope.connect(bus);
    active.push(osc);
    osc.onended=()=>{active=active.filter(o=>o!==osc);osc.disconnect();envelope.disconnect();};
    osc.start(time);osc.stop(time+length+.02);
  }
  function play(){
    if(!enabled||played||!context||context.state!=='running')return false;
    played=true;
    try {
      const t=context.currentTime+.035;
      // Bright ascending lead and a resolving major chord (about 1.5 seconds).
      for(const [n,at,dur] of [[72,0,.15],[76,.16,.15],[79,.32,.18],[81,.52,.15],[84,.69,.68]]){
        tone(n,t+at,dur,.46,'triangle');tone(n+12,t+at,dur,.095,'sine');
      }
      for(const [notes,at,dur] of [[[60,64,67],0,.31],[[65,69,72],.32,.32],[[60,64,67,72],.69,.75]]){
        for(const n of notes)tone(n,t+at,dur,.15,'triangle');
      }
      return true;
    } catch(e){console.debug('Fanfare unavailable',e);return false;}
  }
  function stop(){
    for(const o of active.slice()){try{o.stop();}catch{}}
    active=[];
    if(context&&context.state!=='closed'){try{context.close().catch(()=>{});}catch{}}
  }
  return {unlock,play,stop};
}
