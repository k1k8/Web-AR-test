// Ver.2.0.5: secret fog reveal, then GO SHOOT directly plays the real battle.
export function createBeyblade({root,sound,onFinish,onProgress,se,onReveal}) {
  const el=(tag,text,cls)=>{const e=document.createElement(tag);if(text)e.textContent=text;if(cls)e.className=cls;return e;};
  const wrap=el('div','','bey205'); const style=el('style');style.textContent=`
.bey205{position:absolute;inset:0;display:flex;flex-direction:column;min-height:0;gap:5px;background:#111015;color:#fff1d5;font:700 13px system-ui,sans-serif;overflow:hidden;padding:5px;isolation:isolate}
.bey205-board{position:relative;flex:1;min-height:0;display:grid;grid-template:minmax(0,1fr)/minmax(0,1fr);place-items:center;background:#09090b;overflow:hidden}
.bey205-board video{width:100%;height:100%;min-height:0;display:block;object-fit:contain;grid-area:1/1}
.bey205-count{position:absolute;inset:0;display:grid;place-items:center;pointer-events:none;font-size:clamp(26px,7vw,74px);line-height:1.1;color:#ffdf7a;text-shadow:0 3px 3px #581a19,0 0 12px #000;text-align:center}
.bey205-count.burst{inset:8px 0 auto;display:block;font-size:clamp(19px,5vw,36px)}
.bey205-info{font-size:12px;text-align:center;line-height:1.3;flex:none;min-height:15px}
.bey205 button{flex:none;width:100%;max-width:340px;align-self:center;min-height:42px;background:#80251e;border:1px solid #e6bd78;color:#fff1d5;border-radius:5px;padding:5px;font:inherit;font-size:16px;touch-action:manipulation}
.bey205 button:disabled{opacity:.55}.bey205 [hidden]{display:none!important}
.bey205-fog{position:absolute;inset:0;z-index:3;overflow:hidden;pointer-events:none;display:grid;place-items:center;background:#08070c;isolation:isolate;transition:background .7s,opacity .5s}
.bey205-fog i{position:absolute;inset:-45%;background:radial-gradient(ellipse at 36% 40%,#27232e 0%,#131019 20%,#050407 45%,transparent 68%);filter:blur(14px);opacity:.96;transform:scale(1.35);transition:transform 1.2s ease-out,opacity 1.1s ease-out;will-change:transform,opacity}
.bey205-fog i:nth-child(2){background:radial-gradient(ellipse at 60% 46%,#30243c 0%,#141019 24%,#020203 45%,transparent 68%);transform:rotate(130deg) scale(1.35)}
.bey205-fog i:nth-child(3){background:radial-gradient(ellipse at 43% 48%,#292331 0%,#0a080d 32%,transparent 65%);transform:rotate(-55deg) scale(1.35)}
.bey205-fog strong{z-index:1;color:#e4c0ff;font-size:clamp(14px,4vw,24px);letter-spacing:.12em;text-shadow:0 0 15px #9860dd,0 2px 5px #000;transition:opacity .35s}
.bey205-fog.release{background:transparent}.bey205-fog.release i:nth-child(1){transform:translate(-75%,-28%) scale(1.6);opacity:0}.bey205-fog.release i:nth-child(2){transform:translate(75%,-26%) rotate(130deg) scale(1.6);opacity:0}.bey205-fog.release i:nth-child(3){transform:translate(0,82%) rotate(-55deg) scale(1.6);opacity:0}.bey205-fog.release strong{opacity:0}
@media(prefers-reduced-motion:reduce){.bey205-fog,.bey205-fog i,.bey205-fog strong{transition:none}}
`;wrap.append(style);
  const board=el('div','','bey205-board'),video=el('video');video.playsInline=true;video.setAttribute('playsinline','');video.setAttribute('webkit-playsinline','');video.setAttribute('disablepictureinpicture','');video.preload='auto';video.muted=!sound;video.defaultMuted=!sound;video.poster='assets/videos/beyblade-standby.webp?v=205';video.src='assets/videos/beyblade.mp4?v=205';video.setAttribute('aria-label','実写ベイブレード対戦映像');
  const count=el('div','','bey205-count');count.hidden=true;board.append(video,count);
  const info=el('div','シークレット遊戯を解放中…','bey205-info'),primary=el('button','ゴーシュート！');primary.type='button';primary.disabled=true;primary.hidden=true;
  const fog=el('div','','bey205-fog');fog.setAttribute('aria-hidden','true');for(let i=0;i<3;i++)fog.append(el('i'));fog.append(el('strong','◆ SECRET 解放 ◆'));wrap.append(board,info,primary,fog);root.replaceChildren(wrap);
  let phase='fog', elapsed=0, lastNumber='', disposed=false, audioOn=!!sound, playAttempt=0, active=true, burst=false;
  const reduced=window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  function ready(){phase='count';elapsed=0;fog.hidden=true;primary.hidden=false;primary.disabled=true;primary.textContent='ゴーシュート！';count.hidden=false;count.textContent='3';lastNumber='3';info.textContent='シュートの準備！';onReveal?.();se?.('roulette');}
  function fail(){if(disposed||phase==='done')return;phase='error';playAttempt++;video.pause();count.hidden=true;info.textContent='動画を再生できません。もう一度お試しください。';primary.hidden=false;primary.disabled=false;primary.textContent='動画を再試行';}
  function play(){const attempt=++playAttempt;video.muted=!audioOn;video.play().then(()=>{if(disposed||phase!=='battle'||!active)video.pause();}).catch(()=>{if(!disposed&&phase==='battle'&&active&&attempt===playAttempt)fail();});}
  function launch(retry=false){if(!active||disposed)return;if(retry){burst=false;count.classList.remove('burst');try{video.currentTime=0;}catch{}if(video.error)video.load();}phase='battle';elapsed=0;count.hidden=false;count.textContent='ゴーシュート！';primary.hidden=true;primary.disabled=true;info.textContent='バーストするまで見届けよう！';play();}
  primary.onclick=()=>{if(phase==='go')launch();else if(phase==='error')launch(true);};
  video.addEventListener('error',()=>{if(phase==='battle')fail();});
  video.addEventListener('waiting',()=>{if(phase==='battle')info.textContent='バトル映像を読み込み中…';});
  video.addEventListener('playing',()=>{if(phase==='battle')info.textContent=burst?'バーストフィニッシュ！':'バーストするまで見届けよう！';});
  video.addEventListener('ended',()=>{if(!disposed&&phase==='battle'){phase='done';count.hidden=true;info.textContent='バーストフィニッシュ！';onProgress(1);onFinish(true);}});
  function update(dt){if(disposed||!active)return;if(phase==='fog'){elapsed+=dt;if(elapsed>=(reduced?0:.65))fog.classList.add('release');if(elapsed>=(reduced?.15:1.85))ready();return;}
    if(phase==='count'){elapsed+=dt;const n=String(3-Math.floor(elapsed));if(elapsed>=3){phase='go';count.textContent='ゴーシュート！';primary.disabled=false;info.textContent='今だ！ ボタンを押して発射！';se?.('decide');}else if(n!==lastNumber){lastNumber=n;count.textContent=n;se?.('roulette');}return;}
    if(phase==='battle'){count.hidden=video.currentTime>=.85;if(!burst&&video.currentTime>=7.15){burst=true;info.textContent='バーストフィニッシュ！';count.hidden=false;count.textContent='BURST!';count.classList.add('burst');}if(burst)count.hidden=video.currentTime>=8.6;if(Number.isFinite(video.duration)&&video.duration>0)onProgress(video.currentTime/video.duration);}}
  function setSound(v){audioOn=!!v;video.muted=!audioOn;}
  function pause(){active=false;playAttempt++;video.pause();}
  function resume(){active=true;if(phase==='battle'&&video.paused&&!video.ended)play();}
  function dispose(){disposed=true;pause();video.removeAttribute('src');video.load();wrap.remove();}
  function complete(){phase='done';pause();primary.hidden=true;count.hidden=true;fog.hidden=true;info.textContent='続きは504教室で！';}
  return {update,setSound,pause,resume,dispose,complete};
}
