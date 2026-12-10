(() => {
'use strict';
const $=id=>document.getElementById(id), ns='http://www.w3.org/2000/svg';
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)), ease=t=>t*t*(3-2*t);
const embedded=window.parent!==window, reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
let x=52,y=80,opening=1,phase='aligning',carried=null,balls=[],audio=null,muted=false,runId=0,target=null;
const notify=(type,extra={})=>{if(embedded&&location.origin!=='null')window.parent.postMessage({type,game:'crane',...extra},location.origin);};
function showWon(){phase='won';stage(4);controls(false,'獲得成功！');status('カプセル獲得！');$('result').hidden=false;$('open').focus();notify('gorakujou:crane-progress',{phase:'won'});}
function showOpened(playSound=true){phase='opened';$('open').classList.add('open');$('open').disabled=true;$('resultTitle').textContent='GET SUCCESS!';$('resultText').textContent='クレーンゲーム体験クリア！';if(playSound)fanfare();$('finish').hidden=false;$('finish').focus();notify('gorakujou:crane-progress',{phase:'opened'});}
const base=[[101,230],[137,230],[173,230],[209,230],[245,230],[281,230],[119,200],[155,200],[191,200],[227,200],[263,200]];
function ball(px,py){const g=document.createElementNS(ns,'g');g.innerHTML='<ellipse cy="16" rx="16" ry="4" fill="#526175" opacity=".18"/><circle r="17" fill="url(#caps)" stroke="#38664e" stroke-width="1.2"/><path d="M-16 0Q0 5 16 0" fill="none" stroke="#2b5b46" stroke-width="1.5"/><ellipse cx="-6" cy="-8" rx="6" ry="3.5" fill="#fff" opacity=".56"/>';g.setAttribute('transform',`translate(${px} ${py})`);return {x:px,y:py,g};}
function render(){ $('carriage').setAttribute('transform',`translate(${x} 0)`);$('wire').setAttribute('x1',x);$('wire').setAttribute('x2',x);$('wire').setAttribute('y2',y);$('claw').setAttribute('transform',`translate(${x} ${y})`); const spread=17+opening*16; $('leftArm').setAttribute('d',`M-7 5 Q-${spread} 12 -${spread} 27 L-${spread-6} 38`);$('rightArm').setAttribute('d',`M7 5 Q${spread} 12 ${spread} 27 L${spread-6} 38`);if(carried)carried.g.setAttribute('transform',`translate(${x} ${y+24})`);}
function status(s){$('status').textContent=s;}
function controls(enabled,label){$('grab').disabled=!enabled;$('grab').textContent=label;}
function stage(n){for(let i=1;i<=3;i++){const el=$('step'+i);el.classList.toggle('active',i===n);el.classList.toggle('done',i<n);if(i===n)el.setAttribute('aria-current','step');else el.removeAttribute('aria-current');}}
function tone(freq=440,duration=.11,delay=0){if(muted)return;try{const C=window.AudioContext||window.webkitAudioContext;if(!C)return;audio??=new C();if(audio.state==='suspended')audio.resume().catch(()=>{});const t=audio.currentTime+delay,o=audio.createOscillator(),g=audio.createGain();o.type='sine';o.frequency.value=freq;g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(.065,t+.015);g.gain.exponentialRampToValueAtTime(.0001,t+duration);o.connect(g);g.connect(audio.destination);o.start(t);o.stop(t+duration+.025);}catch{}}
function fanfare(){[523,659,784,1047].forEach((f,i)=>tone(f,.23,i*.12));}
function animate(ms,fn){return new Promise(resolve=>{const start=performance.now(),duration=reduced?Math.min(ms,100):ms;function frame(now){const t=clamp((now-start)/duration,0,1);fn(ease(t));if(t<1)requestAnimationFrame(frame);else resolve();}requestAnimationFrame(frame);});}
function glide(nx,ny,ms){const sx=x,sy=y;return animate(ms,t=>{x=sx+(nx-sx)*t;y=sy+(ny-sy)*t;render();});}
function closeClaw(n,ms){const s=opening;return animate(ms,t=>{opening=s+(n-s)*t;render();});}
async function prepare(){
  phase='aligning';controls(false,'準備中…');stage(1);status('① アーム自動移動中…');
  const current=runId;target=balls.find(b=>b.x===227&&b.y===200);
  await animate(350,()=>{});await glide(205,80,1250);
  if(current!==runId)return;stage(2);status('② カプセルの位置に自動で合わせています…');
  await glide(target.x,92,750);await animate(200,()=>{});
  if(current!==runId)return;phase='ready';stage(3);controls(true,'掴め！');status('準備完了！ 「掴め！」を押そう');
}
async function grab(){
  if(phase!=='ready')return;phase='grabbing';controls(false,'獲得中…');tone(380);const current=runId;
  status('アーム下降中…');await glide(target.x,target.y-24,1100);
  status('カプセルを掴んでいます…');await closeClaw(0,420);tone(570,.16);
  carried=target;balls=balls.filter(b=>b!==target);$('held').append(target.g);render();
  await glide(x,80,1050);status('獲得口へ運んでいます…');await glide(52,80,1050);await glide(52,175,550);
  const dropped=carried;carried=null;await closeClaw(1,240);
  await animate(420,t=>{dropped.g.setAttribute('transform',`translate(52 ${199+72*t}) scale(${1-.30*t})`);});
  dropped.g.remove();const prize=ball(54,320);prize.g.setAttribute('transform','translate(54 320) scale(.46)');$('outletPrize').append(prize.g);
  status('獲得口にカプセルが到着！');fanfare();await animate(850,()=>{});
  if(current!==runId)return;showWon();
}
function reset(checkpoint=null){runId++;phase='aligning';x=52;y=80;opening=1;carried=null;target=null;$('pile').replaceChildren();$('held').replaceChildren();$('outletPrize').replaceChildren();balls=base.map(([a,b])=>ball(a,b));balls.forEach(b=>$('pile').append(b.g));$('result').hidden=true;$('open').classList.remove('open');$('open').disabled=false;$('resultTitle').textContent='カプセル獲得！';$('resultText').textContent='カプセルをタップして開けよう';$('finish').hidden=true;$('retry').hidden=true;render();
if(embedded&&['won','opened'].includes(checkpoint)){
  target=balls.find(b=>b.x===227&&b.y===200);target.g.remove();balls=balls.filter(b=>b!==target);y=175;render();
  const prize=ball(54,320);prize.g.setAttribute('transform','translate(54 320) scale(.46)');$('outletPrize').append(prize.g);
  showWon();if(checkpoint==='opened')showOpened(false);
}else prepare();}
$('grab').addEventListener('click',grab);window.addEventListener('keydown',e=>{if(phase==='ready'&&e.code==='Space'&&!e.altKey&&!e.ctrlKey&&!e.metaKey&&document.activeElement?.tagName!=='BUTTON'){e.preventDefault();grab();}});
$('sound').addEventListener('click',()=>{muted=!muted;$('sound').textContent=muted?'音 OFF':'音 ON';$('sound').setAttribute('aria-pressed',String(!muted));if(!muted)tone(440);});
$('open').addEventListener('click',()=>{if(phase==='won')showOpened();});
$('finish').addEventListener('click',()=>{if(phase!=='opened')return;phase='finished';$('finish').hidden=true;$('resultText').textContent='遊んでくれてありがとう！';if(embedded&&location.origin!=='null'){notify('gorakujou:crane-complete',{success:true});}else{$('retry').hidden=false;$('retry').focus();}});
$('retry').addEventListener('click',()=>reset());reset(new URLSearchParams(location.search).get('checkpoint'));
})();
