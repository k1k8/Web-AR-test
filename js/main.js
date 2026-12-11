// Ver.2.0.6: 黒い靄の解放・実写バトル直結
// Ver.1.9.3: 教室写真ルーレット→選ばれた遊戯へズーム。
// Ver.1.9.2: シューティング・モグラたたきは操作ボタンで実写映像を開始。
// Ver.1.8.5: 2頁チラシと音声設定を連動。
// Ver.1.8.3: クレーン動画を操作型ゲームに置換。紙認識後の固定表示を維持。
// Ver.1.6.4: 招待券は外部モジュールがなくても操作できる。
let games, choose, availableOriginal, cardRun, cardFrame, paintCard, createRoomRoulette, spotFor, ROOM_DURATION, createBeyblade;
let dependencies;
function loadDependencies() {
  if (!dependencies) dependencies = Promise.all([
    import('./games.js?v=199'), import('./cards.js'), import('./room-roulette.js?v=207'), import('./beyblade.js?v=206')
  ]).then(([g,c,r,b]) => {
    if (!g.games || typeof g.choose !== 'function' || typeof g.availableOriginal !== 'function' ||
        typeof c.cardRun !== 'function' || typeof c.cardFrame !== 'function' || typeof c.paintCard !== 'function') {
      throw new Error('games.js または cards.js が古いバージョンです。Ver.1.6 のファイルを使用してください。');
    }
    ({ games, choose, availableOriginal } = g);
    ({ cardRun, cardFrame, paintCard } = c);
    ({ createRoomRoulette, spotFor, ROOM_DURATION } = r);
    ({ createBeyblade } = b);
  }).catch(err => {
    dependencies = null;
    throw new Error('遊戯データを読み込めません。js/games.js と js/cards.js の配置・バージョンを確認してください。詳細: ' + err.message);
  });
  return dependencies;
}
function showError(err) {
  console.error(err);
  $('guide').hidden = true;
  $('error').hidden = false;
  status('エラー');
  $('error-message').textContent = err?.name === 'NotAllowedError' ? 'カメラの使用を許可してください。' : (err?.message || '読み込みに失敗しました。');
}

const $ = (id) => document.getElementById(id);
const dev = ['localhost','127.0.0.1','[::1]'].includes(location.hostname) && new URLSearchParams(location.search).get('demo') === '1';
$('preview').hidden = !dev;

const state = {
  mode: null,
  tracker: null,
  tracking: false,
  locked: false,
  busy: false,
  aspect: Math.SQRT2,
  last: { original: '', cards: '', secret: '' },
  pendingRandom: false,
};

const seen = { original: new Set(), cards: new Set(), secret: new Set() };
const SECRET_GAME = { name: 'ベイブレード', seconds: 11.2, effect: 'beyblade' };

let current = null;
let serial = 0;
let lastFrame = 0;
let sound = false;
let musicVolume=20;
const musicKey=window.GORAKUJOU_TICKET_CONFIG?.demo===true?'gorakujou-demo201-bgm-volume-v1':'gorakujou-bgm-volume-v1';
try{const v=localStorage.getItem(musicKey);if(v!==null&&Number.isFinite(Number(v)))musicVolume=Math.max(0,Math.min(100,Number(v)));}catch{}
const musicInputs=[];
function addVolume(after){const label=document.createElement('label');label.className='bgm199-volume';const title=document.createElement('span');title.textContent='BGM音量';const input=document.createElement('input');input.type='range';input.min='0';input.max='100';input.step='5';input.value=String(musicVolume);input.setAttribute('aria-label','BGM音量');const value=document.createElement('output');value.textContent=musicVolume+'%';label.append(title,input,value);after.after(label);musicInputs.push({input,value,label});input.addEventListener('input',()=>{musicVolume=Number(input.value);try{localStorage.setItem(musicKey,String(musicVolume));}catch{}syncMusic();if(sound)window.GorakujouSE?.unlock();});}
function syncMusic(){for(const x of musicInputs){x.input.value=String(musicVolume);x.value.textContent=musicVolume+'%';x.input.disabled=!sound;x.label.hidden=!sound;}window.GorakujouSE?.setMusicVolume(musicVolume/100);window.GorakujouSE?.setMusicScene(state.mode===null||state.mode==='flyer');}

const se=key=>window.GorakujouSE?.play(key);
const ticketSound=document.createElement('button');ticketSound.type='button';ticketSound.id='ticket-sound';ticketSound.className='ticket-retry';ticketSound.textContent='音声 OFF';ticketSound.setAttribute('aria-pressed','false');$('enter').after(ticketSound);addVolume(ticketSound);addVolume($('flyer-sound'));
function syncAudio(){window.GorakujouSE?.setEnabled(sound);ticketSound.textContent=sound?'音声 ON':'音声 OFF';ticketSound.setAttribute('aria-pressed',String(sound));syncMusic();}
let originalReady = [];
let randomizing = false;
const VIDEO_ACTIONS = {
  'shooting.mp4': {id:'shooting-fire', label:'撃つ！', wait:'「撃つ！」を押して体験開始', active:'発射！ 敵を狙おう！', poster:'shooting-standby.webp'},
  'mole.mp4': {id:'mole-hit', label:'叩く！', wait:'「叩く！」を押して体験開始', active:'モグラを叩こう！', poster:'mole-standby.webp'},
};
function videoAction(game) { return VIDEO_ACTIONS[game.file] || null; }
function waitsForAction(c) {
  return (c.effect === 'pyonko' && !c.pyonkoStarted) || (!!videoAction(c.game) && !c.actionStarted);
}
// 招待番号と別に画面・抽選・再生位置を保存。デモと本番は分離。
const params = new URLSearchParams(location.search);
const config = window.GORAKUJOU_TICKET_CONFIG || {};
const saveKey = 'gorakujou-state-v1:' + (config.event || 'gorakujou-2026') + ':' + (config.url || '') + ':' + location.pathname.replace(/index\.html$/, '') + (dev || (['localhost','127.0.0.1','[::1]'].includes(location.hostname) && params.has('ticketDemo')) ? ':demo:' + params.toString() : ':live');
const bootGeneration=window.GORAKUJOU_LIVE_GENERATION;
let resumeSnapshot = null, lastSave = 0, leaving = false;
function readSave() {
  try { const v = JSON.parse(localStorage.getItem(saveKey)); return v?.version === 1 ? v : null; } catch { return null; }
}
function currentSnapshot() {
  if (!current) return resumeSnapshot;
  const c = current;
  return {category:c.category, name:c.game.name, phase:c.phase, elapsed:c.elapsed,
    time:c.video ? (c.seekTarget ?? c.video.currentTime) : c.playTime,
    choice:c.run?.choice, actionStarted:c.actionStarted === true, pyonkoStarted:c.pyonkoStarted === true, craneCheckpoint:c.craneCheckpoint, craneRank:c.craneRank, completed:c.completed === true};
}
function saveState(force = false) {
  if (leaving || (!force && document.hidden) || (Number.isSafeInteger(bootGeneration)&&bootGeneration!==window.GORAKUJOU_LIVE_GENERATION)) return;
  try {
    const mode = state.mode === 'ar' || state.mode === 'preview' ? state.mode : state.mode === 'flyer' ? (resumeSnapshot ? 'ar' : 'flyer') : 'ticket';
    localStorage.setItem(saveKey, JSON.stringify({version:1, mode, experience:currentSnapshot(), sound, flyerPage:window.GorakujouFlyer?.getPage() || 1,
      last:state.last, seen:Object.fromEntries(Object.entries(seen).map(([k,v])=>[k,[...v]]))}));
    lastSave = performance.now();
  } catch {}
}
function updateResumeNotice() {
  $('resume-box').hidden = !resumeSnapshot;
  if (resumeSnapshot) $('resume-info').textContent = resumeSnapshot.name ? '前回の体験：' + resumeSnapshot.name + '（チラシを再認識して続きへ）' : '前回のAR体験を再開できます。';
}
function restoreState() {
  const v = readSave();
  if (!v) return;
  sound = v.sound === true;syncAudio();
  window.GorakujouFlyer?.setPage(v.flyerPage === 2 || v.mode === 'ar' || v.mode === 'preview' ? 2 : 1, false);
  window.GorakujouFlyer?.syncSound(sound);
  for (const k of Object.keys(seen)) {
    if (typeof v.last?.[k] === 'string') state.last[k] = v.last[k];
    if (Array.isArray(v.seen?.[k])) for (const n of v.seen[k]) if (typeof n === 'string') seen[k].add(n);
  }
  if (v.mode === 'ar' || v.mode === 'preview') {
    resumeSnapshot = v.experience || {name:null};
    if (v.mode === 'preview' && dev) { preview(); return; }
    showFlyer();
  } else if (v.mode === 'flyer') showFlyer();
}


function status(text) {
  $('status').textContent = text;
}

function fixedDisplay() { return state.mode === 'preview' || state.locked; }

function showStage(mode) {
  state.mode = mode;
  syncMusic();
  state.locked = false;
  state.tracking = false;
  $('entrance').hidden = true;
  $('digital-flyer').hidden = true;
  $('stage').hidden = false;
  $('error').hidden = true;
  $('camera').hidden = mode === 'preview';
  $('preview-area').hidden = mode !== 'preview';
  $('guide').hidden = mode === 'preview';
  $('play-controls').hidden = true;
}

function showFlyer() {
  state.mode = 'flyer';
  syncMusic();
  $('entrance').hidden = true;
  $('stage').hidden = true;
  $('digital-flyer').hidden = false;
  window.scrollTo(0, 0);
  window.GorakujouFlyer?.syncSound(sound);
  $(window.GorakujouFlyer?.getPage() === 2 ? 'open-ar' : 'flyer-next').focus({ preventScroll: true });
  updateResumeNotice(); saveState(true);
}

function showTicket() {
  resumeSnapshot = null;
  state.mode = null;
  syncMusic();
  $('digital-flyer').hidden = true;
  $('stage').hidden = true;
  $('entrance').hidden = false;
  window.scrollTo(0, 0);
  $('enter').focus({ preventScroll: true });
  saveState(true);
}

function exit() {
  resumeSnapshot = null;
  const wasPreview = state.mode === 'preview';
  closeExperience();
  state.mode = null;
  state.pendingRandom = false;
  state.tracking = false;
  state.tracker?.stop();
  state.tracker = null;
  state.locked = false;
  $('camera').hidden = false;
  $('camera').replaceChildren();
  $('stage').hidden = true;
  if (wasPreview) showTicket();
  else showFlyer();
}

function poolFor(category) {
  if (category === 'original') return originalReady;
  if (category === 'cards') return games.cards;
  return [SECRET_GAME];
}

function updateCollection() {
  const el = $('collection');
  el.replaceChildren();
  if (!current) return;

  const label = document.createElement('span');
  if (current.category === 'secret') {
    label.textContent = seen.secret.size ? 'シークレット遊戯を発見！' : 'シークレット遊戯';
    el.append(label);
    return;
  }

  const all = poolFor(current.category);
  const discovered = all.filter((g) => seen[current.category].has(g.name)).length;
  label.textContent = `発見した遊戯 ${discovered} / ${all.length}${current.category === 'original' && all.length < games.original.length ? '（公開済み）' : ''}`;
  el.append(label);
}

function message(msg) {
  $('panel-message').textContent = msg;
  state.tracker?.presentation?.message?.(msg);
}

function progress(p) {
  p = Math.round(Math.max(0, Math.min(1, p)) * 100);
  $('play-progress').setAttribute('aria-valuenow', p);
  $('play-progress').firstElementChild.style.width = p + '%';
}

function removeCrane(c) {
  if (!c?.craneFrame) return;
  c.craneFrame.remove();
  c.craneFrame = null;
  if (fixedDisplay()) $('preview-area').hidden = false;
}

function showCrane(c) {
  if (c.restoreDone) return;
  const frame = document.createElement('iframe');
  frame.title = 'ARクレーンゲーム';
  frame.id = 'ar-crane-frame';
  frame.setAttribute('allow', 'autoplay');
  Object.assign(frame.style, {position:'absolute', top:'max(58px, calc(env(safe-area-inset-top) + 54px))', left:'0', width:'100%', height:'calc(100% - max(58px, calc(env(safe-area-inset-top) + 54px)))', border:'0', zIndex:'4', background:'#f5edf4'});
  const url = new URL('crane-ar.html', location.href);
  url.searchParams.set('v','186');
  url.searchParams.set('sound',sound?'1':'0');
  if (c.craneCheckpoint) {url.searchParams.set('checkpoint',c.craneCheckpoint);if ([1,2,3,4].includes(c.craneRank)) url.searchParams.set('rank',String(c.craneRank));}
  c.craneFrame = frame;
  $('preview-area').hidden = true;
  $('play-controls').hidden = true;
  status('クレーンゲーム体験中');
  frame.src = url.href;
  $('stage').append(frame);
}

window.addEventListener('message', event => {
  const c = current;
  if (!c || c.effect !== 'crane' || c.phase !== 'playing' || !c.craneFrame ||
      location.origin === 'null' || event.origin !== location.origin || event.source !== c.craneFrame.contentWindow) return;
  const data = event.data;
  if (data?.game !== 'crane') return;
  if (data.type === 'gorakujou:crane-progress' && ['won','opened'].includes(data.phase)) {
    if (c.craneCheckpoint === 'opened' && data.phase === 'won') return;
    if (![1,2,3,4].includes(data.rank)) return;
    if (c.craneRank != null && c.craneRank !== data.rank) return;
    c.craneRank = data.rank;
    c.craneCheckpoint = data.phase;
    saveState(true);
  } else if (data.type === 'gorakujou:crane-complete' && data.success === true && c.craneCheckpoint === 'opened' && data.rank === c.craneRank) {
    finish(true);
  }
});

function stopMedia() {
  if(current)window.GorakujouSE?.stop();
  current?.room?.remove();
  current?.bey?.dispose();
  removeCrane(current);
  state.tracker?.presentation?.clear?.();
  if (current?.video) {
    const v = current.video;
    v.pause();
    v.removeAttribute('src');
    v.load();
    v.remove();
  }
  $('panel-media').replaceChildren();
  $('preview-panel').hidden = true;
}

function closeExperience() {
  state.pendingRandom = false;
  serial++;
  stopMedia();
  current = null;
  $('play-controls').hidden = true;
}

function syncPlayback() {
  if (!current) return;
  const c = current;
  const v = c.video;

  if (!state.tracking) {
    $('play-info').textContent = 'チラシを見失いました。再認識すると続きから再生します。';
  } else {
    $('play-info').textContent = c.game.name + (c.game.device ? ` ／ ${c.game.device}` : '');
  }

  if (c.bey) { if(state.tracking && !document.hidden && c.phase==='playing') c.bey.resume(); else c.bey.pause(); }
  if (!v) return;
  if (waitsForAction(c)) {
    v.pause();
    if (c.phase === 'playing' && state.tracking) $('play-info').textContent = videoAction(c.game)?.wait || 'うさぎ出撃！を押して体験開始';
    return;
  }
  if (state.tracking && !document.hidden && c.phase === 'playing' && !c.failed) {
    v.play().then(() => {
      if(current!==c || c.phase!=='playing' || document.hidden || !state.tracking){v.pause();return;}
      $('replay').hidden = true;
    }).catch(() => {
      if (current !== c || c.phase !== 'playing' || !state.tracking || document.hidden) return;
      $('play-info').textContent = '自動再生できません。「もう一度」を押して再生してください';
      $('replay').hidden = false;
    });
  } else {
    v.pause();
  }
}

function finish(completed = true) {
  if (!current || current.phase === 'done') return;
  current.phase = 'done';
  current.completed = completed && !current.failed;
  if(current.completed && !current.restoreDone && current.effect!=='crane' && !current.pyonkoCelebrated)se('fanfare');
  current.video?.pause();
  current.bey?.complete();
  current.spawnButton?.remove();
  if (current.effect === 'crane') {
    removeCrane(current);
    $('preview-area').hidden = false;
    $('preview-panel').hidden = false;
    $('play-controls').hidden = false;
    $('panel-media').replaceChildren();
    const result = document.createElement('p');
    result.textContent = current.completed ? 'カプセル獲得！ クレーンゲーム体験クリア！' : 'クレーンゲーム体験終了';
    $('panel-media').append(result);
    status('クレーンゲーム体験終了');
  }
  progress(1);
  $('skip').hidden = true;
  $('replay').hidden = false;

  if (current.category === 'secret' && completed) {
    seen.secret.add(current.game.name);
    message('特別演出は504教室で！');
  } else if (completed && !current.failed) {
    seen[current.category].add(current.game.name);
    message(current.effect === 'pyonko' ? 'ゴリラ撃破！ 続きは504教室で！' : '続きは504教室で！');
  } else {
    message('遊戯紹介をスキップしました');
  }
  updateCollection();
  saveState(true);
}

function missing(token) {
  if (!current || token !== serial || current.phase === 'done') return;
  current.failed = true;
  current.video?.pause();
  if (current.phase === 'intro') return;
  $('panel-title').textContent = current.game.name;
  $('panel-media').replaceChildren();
  const text = document.createElement('p');
  text.textContent = '動画準備中：' + current.game.file;
  $('panel-media').append(text);
  finish();
  message('動画素材を読み込めませんでした');
  $('play-info').textContent = '動画準備中：' + current.game.file;
}

function previewCards(data) {
  $('preview-panel').classList.toggle('card-win', !!data.win);
  const root = $('panel-media');
  const keys = new Set(data.cards.map((c) => c.key));
  for (const [key, el] of current.domCards) {
    if (!keys.has(key)) {
      el.remove();
      current.domCards.delete(key);
    }
  }
  for (const c of data.cards) {
    let el = current.domCards.get(c.key);
    if (!el) {
      el = document.createElement('canvas');
      el.width = 192;
      el.height = 272;
      el.className = 'demo-card';
      root.append(el);
      current.domCards.set(c.key, el);
    }
    const faceKey = c.label + '|' + c.face + '|' + c.color;
    if (el.dataset.face !== faceKey) {
      paintCard(el.getContext('2d'), c.label, c.face, c.color);
      el.dataset.face = faceKey;
    }
    el.style.left = (50 + c.x * 100 / .9) + '%';
    el.style.top = (50 - c.y * 100 / .70) + '%';
    el.style.transform = `translate(-50%,-50%) scale(${c.scale}) rotateZ(${-c.tilt}rad) rotateY(${c.turn > Math.PI / 2 ? c.turn - Math.PI : c.turn}rad)`;
    el.style.zIndex = String(Math.round((c.lift || 0) * 1000) + 1);
  }
}

function reveal() {
  if (!current || current.phase !== 'intro') return;
  const c = current;
  c.room?.remove(); c.room = null;
  $('preview-panel').hidden = !fixedDisplay();
  $('play-controls').hidden = false;
  status('遊戯体験中');
  $('preview-panel').classList.remove('drawing');
  c.phase = 'playing';
  c.playTime = c.restoreTime || 0;
  $('panel-title').textContent = c.game.name;
  $('play-info').textContent = c.game.name + (c.game.device ? ' ／ ' + c.game.device : '');
  state.tracker?.presentation?.start?.(c.game);

  if (c.failed) {
    missing(serial);
    return;
  }

  if (c.effect === 'crane') {
    showCrane(c);
    saveState(true);
    return;
  }

  if(c.effect==='beyblade'){
    $('skip').hidden=true;
    $('panel-title').textContent='シークレット遊戯';
    $('play-info').textContent='シークレット遊戯を解放中…';
    c.bey=createBeyblade({root:$('panel-media'),sound,onFinish:ok=>{if(current===c&&c.phase==='playing')finish(ok);},onProgress:p=>{if(current===c)progress(p);},onReveal:()=>{if(current!==c)return;$('panel-title').textContent=c.game.name;$('play-info').textContent=c.game.name;message('ゴーシュート！を押して実写バトル開始');},se});
    message('黒い靄の向こうに、特別な遊戯が…');
    saveState(true);return;
  }
  if (c.effect === 'secret') {
    if (fixedDisplay()) {
      const box = document.createElement('p');
      box.textContent = '？？？な遊戯が出現！\n続きは504教室で！';
      box.style.whiteSpace = 'pre-line';
      $('panel-media').append(box);
    }
    message('シークレット演出…');
    return;
  }

  if (c.video) {
    if (fixedDisplay()) $('panel-media').append(c.video);
    c.video.preload='auto';
    if (c.video.readyState >= 1) state.tracker?.presentation?.setVideo?.(c.video);
    message(c.game.device + 'で遊べます');
    if (c.effect === 'pyonko' && !c.restoreDone && !c.pyonkoStarted) {
      const b = document.createElement('button');
      b.type = 'button'; b.textContent = '🐰 うさぎ出撃！';
      b.id = 'pyonko-spawn';
      Object.assign(b.style,{position:'absolute',bottom:'5%',left:'50%',transform:'translateX(-50%)',zIndex:'4',width:'90%',maxWidth:'260px',minHeight:'44px',padding:'8px',color:'#fff',background:'#80251e',border:'2px solid #f2d095',borderRadius:'6px',fontWeight:'bold',boxShadow:'0 2px 8px #0009'});
      c.spawnButton = b;
      b.addEventListener('click', () => {
        if (current !== c || c.phase !== 'playing' || c.pyonkoStarted || !state.tracking) return;
        c.pyonkoStarted = true;se('spawn');
        b.remove(); message('うさぎ出撃！ ゴリラを倒そう！');
        syncPlayback(); saveState(true);
      });
      $('panel-media').append(b);
      message('ボタンを押してうさぎを出撃させよう！');
    } else if (videoAction(c.game) && !c.restoreDone && !c.actionStarted) {
      const action = videoAction(c.game);
      const b = document.createElement('button');
      b.type = 'button'; b.id = action.id; b.textContent = action.label;
      Object.assign(b.style,{position:'absolute',bottom:'5%',left:'50%',transform:'translateX(-50%)',zIndex:'4',width:'86%',maxWidth:'240px',minHeight:'48px',padding:'8px',color:'#fff1d5',background:'#80251e',border:'2px solid #f2d095',borderRadius:'6px',fontWeight:'bold',fontSize:'18px',boxShadow:'0 2px 8px #0009',touchAction:'manipulation'});
      c.spawnButton = b;
      b.addEventListener('click', () => {
        if (current !== c || c.phase !== 'playing' || c.actionStarted || !state.tracking) return;
        c.actionStarted = true;se(c.game.file==='shooting.mp4'?'shoot':'hit');
        b.remove(); message(action.active);
        // ユーザー操作の中で play() を呼び、スマホの自動再生制限に対応する。
        syncPlayback(); saveState(true);
      });
      $('panel-media').append(b);
      message(action.wait);
    }
    if (!c.restoreDone) syncPlayback();
  } else if (c.run) {
    message('カードゲーム演出');
  }
}

function begin(category, game, restore = null) {
  if (!game || !['ar', 'preview'].includes(state.mode)) return;

  serial++;
  const token = serial;
  stopMedia();
  state.last[category] = game.name;
  current = {
    category,
    game,
    phase: 'intro',
    room: null,
    elapsed: 0,
    playTime: 0,
    video: null,
    spawnButton: null,
    actionStarted: !!videoAction(game) && (restore?.actionStarted === true || Number(restore?.time) > 0),
    pyonkoStarted: game.effect === 'pyonko' && (restore?.pyonkoStarted === true || Number(restore?.time) > 0),
    craneFrame: null,
    craneCheckpoint: game.effect === 'crane' && ['won','opened'].includes(restore?.craneCheckpoint) ? restore.craneCheckpoint : null,
    craneRank: game.effect === 'crane' && [1,2,3,4].includes(restore?.craneRank) ? restore.craneRank : null,
    run: game.id ? cardRun(game.id) : null,
    failed: false,
    domCards: new Map(),
    effect: game.effect || '',
    restoreTime: Math.max(0, Math.min(game.seconds, Number(restore?.time) || 0)),
    restoreDone: restore?.phase === 'done',
    seekTarget: game.file && restore ? Math.max(0, Number(restore.time) || 0) : null,
  };
  if (current.run && [0,1].includes(restore?.choice)) current.run.choice = restore.choice;
  resumeSnapshot = null;

  $('play-controls').hidden = false;
  $('replay').hidden = true;
  $('skip').hidden = false;
  $('sound').hidden = false;
  $('sound').textContent = sound ? '音声 ON' : '音声 OFF';
  $('preview-panel').classList.remove('card-win');
  $('preview-panel').classList.add('drawing');
  $('panel-title').textContent = '遊戯を抽選中…';
  $('play-info').textContent = '遊戯を抽選中…';
  $('preview-panel').hidden = !fixedDisplay();
  state.tracker?.presentation?.start?.({ name: '遊戯を抽選中…' });
  message('何が出るかお楽しみ');
  progress(0);
  updateCollection();
  lastFrame = performance.now();
  if (fixedDisplay() && !['playing','done'].includes(restore?.phase)) {
    current.room = createRoomRoulette({stage:$('stage'),category,game,available:originalReady.map(g=>spotFor('original',g))});
    if (current.room) { $('preview-panel').hidden = true; $('play-controls').hidden = true; status('504教室 ／ 遊戯抽選中…'); }
  }

  if (game.file) {
    const v = document.createElement('video');
    v.defaultMuted = !sound;
    v.muted = !sound;
    v.playsInline = true;
    v.preload = 'metadata';
    if (!sound) v.setAttribute('muted', '');
    v.setAttribute('playsinline', '');
    v.setAttribute('webkit-playsinline', '');
    v.setAttribute('disablepictureinpicture', '');
    if (game.effect === 'pyonko') v.poster = 'assets/videos/pyonko-standby.webp';
    else if (videoAction(game)) v.poster = 'assets/videos/' + videoAction(game).poster;
    v.src = `assets/videos/${game.file}`;
    current.video = v;
    v.addEventListener('error', () => missing(token), { once: true });
    v.addEventListener('waiting',()=>{if(current?.video===v&&current.phase==='playing'&&!waitsForAction(current)&&!document.hidden)$('play-info').textContent='動画を読み込み中…';});
    v.addEventListener('playing',()=>{if(current?.video===v&&current.phase==='playing')$('play-info').textContent=current.game.name;});
    v.addEventListener('ended', () => {
      if (serial === token && current.phase === 'playing') finish();
    });
    v.addEventListener('loadedmetadata', () => {
      if (serial !== token || !current) return;
      if (current.seekTarget !== null) {
        try { v.currentTime = Math.min(current.seekTarget, Math.max(0, (v.duration || game.seconds) - .05)); } catch {}
        current.seekTarget = null;
      }
      if (current.phase === 'playing' || current.phase === 'done') state.tracker?.presentation?.setVideo?.(v);
      if (current.phase === 'playing' && !current.restoreDone) syncPlayback();
    });
    $('video-source').append(v);
    v.load();
  }
  if (restore?.phase === 'playing' || restore?.phase === 'done') {
    reveal();
    if (current?.run) {
      const data = cardFrame(current.run, current.playTime);
      if (fixedDisplay()) previewCards(data); else state.tracker?.presentation?.updateCards?.(data);
      message(data.message); progress(current.playTime/game.seconds);
    }
    if (restore.phase === 'done') finish(restore.completed === true);
  } else if (restore?.phase === 'intro' && !current.room) current.elapsed = Math.max(0,Math.min(1.3,Number(restore.elapsed)||0));
  saveState(true);
}

async function startRandomExperience() {
  if (!state.tracking || current || randomizing || !['ar', 'preview'].includes(state.mode)) return;
  randomizing = true;
  const epoch = serial;
  try {
    status('遊戯を抽選中…');
    await loadDependencies();
    originalReady = await availableOriginal();
    if (epoch !== serial || !['ar', 'preview'].includes(state.mode)) return;
    if (!state.tracking) { state.pendingRandom = true; return; }
    state.pendingRandom = false;
    // 開発用だけ作品を指定できる。本番の抽選には影響しない。
    if (dev && ['crane','pyonko','shooting','mole'].includes(params.get('game'))) {
      const key = params.get('game');
      const forced = originalReady.find(g => g.effect === key || g.file === `${key}.mp4`);
      if (forced) { begin('original', forced, resumeSnapshot?.name === forced.name ? resumeSnapshot : null); return; }
    }
    if ((dev || (config.demo===true && config.event==='gorakujou-demo-201')) && ['cards','secret','beyblade'].includes(params.get('game'))) {
      const cat=params.get('game')==='cards'?'cards':'secret';const forced=cat==='cards'?games.cards[0]:SECRET_GAME;
      begin(cat,forced,resumeSnapshot?.name===forced.name?resumeSnapshot:null);return;
    }
    if (resumeSnapshot?.name) {
      const saved = resumeSnapshot;
      const pool = saved.category === 'original' ? games.original : saved.category === 'cards' ? games.cards : saved.category === 'secret' ? [SECRET_GAME] : [];
      const selected = pool.find(g => g.name === saved.name);
      if (selected) { begin(saved.category, selected, saved); return; }
      // 遊戯自体が廃止された場合のみ新規抽選。動画の一時的な通信エラーでは再抽選しない。
      resumeSnapshot = null;
      status('前回の素材がないため新しく抽選します');
    }
    const roll = Math.random();
    let category = 'cards';
    let game = null;

    if (roll < 0.10) {
      category = 'secret';
      game = SECRET_GAME;
    } else if (roll < 0.55 && originalReady.length) {
      category = 'original';
      game = choose('original', state.last.original, seen.original, Math.random, originalReady);
    } else {
      category = 'cards';
      game = choose('cards', state.last.cards, seen.cards, Math.random, games.cards);
    }

    if (!game && originalReady.length) {
      category = 'original';
      game = choose('original', state.last.original, seen.original, Math.random, originalReady);
    }
    if (!game) {
      category = 'cards';
      game = choose('cards', state.last.cards, seen.cards, Math.random, games.cards);
    }
    if (!game) {
      category = 'secret';
      game = SECRET_GAME;
    }

    begin(category, game);
  } catch (err) {
    if (epoch === serial && ['ar', 'preview'].includes(state.mode)) { state.pendingRandom = false; showError(err); }
  } finally {
    randomizing = false;
    if (state.pendingRandom && state.tracking && (state.tracker || fixedDisplay()) && !current && $('error').hidden) startRandomExperience();
  }
}

function setTracking(visible) {
  state.tracking = visible;
  $('guide').hidden = visible || state.mode === 'preview';
  syncPlayback();

  if (state.mode === 'preview') {
    status('開発用プレビュー（認識なし）');
    return;
  }

  if (!visible) {
    status('チラシを探しています…');
    return;
  }

  if (current) {
    status('認識成功！');
    return;
  }

  se('scan');status('認識成功！　抽選開始…');
  if (state.pendingRandom && (state.tracker || state.locked)) startRandomExperience();
}

// 認識を入場トリガーにする。固定画面は紙の姿勢に追従させない。
function lockExperience() {
  if (state.mode !== 'ar' || state.locked || !state.tracker) return;
  state.locked = true;
  const tracker = state.tracker;
  state.tracker = null;
  $('preview-area').hidden = false;
  $('camera').hidden = true;
  tracker.stop();
  setTracking(true);
}

function placeButton() {}

function layoutPreview() {
  if (!fixedDisplay()) return;
}

async function loadAspect() {
  return new Promise((resolve) => {
    const im = new Image();
    im.onload = () => resolve(im.naturalHeight / im.naturalWidth);
    im.onerror = () => resolve(Math.SQRT2);
    im.src = 'assets/images/poster.png';
  });
}

async function startAR() {
  if (state.busy || state.mode !== 'flyer') return;
  state.busy = true;se('click');
  $('open-ar').disabled = true;
  showStage('ar');
  status('AR準備中…');
  $('guide').hidden = true;
  state.pendingRandom = true;
  saveState(true);

  try {
    if (location.protocol === 'file:' || !window.isSecureContext || !navigator.mediaDevices?.getUserMedia) {
      throw new Error('カメラにはHTTPSまたはPCのlocalhostが必要です。');
    }

    await loadDependencies();
    if (state.mode !== 'ar') return;
    const target = await fetch('assets/targets/targets.mind', { cache: 'no-store' });
    if (!target.ok || /text\/html/i.test(target.headers.get('content-type') || '') || (await target.arrayBuffer()).byteLength < 100) {
      throw new Error('認識データがありません。assets/targets/targets.mind を配置してください。');
    }

    state.aspect = await loadAspect();
    const { startTracker } = await import('./tracker.js?v=172');
    if (state.mode !== 'ar') return;
    status('カメラの使用を許可してください');
    state.tracker = await startTracker({
      container: $('camera'),
      aspect: state.aspect,
      positions: [],
      onTracking: visible => {
        if (visible && state.tracker) lockExperience();
        else if (!visible && !state.locked && state.mode === 'ar') setTracking(false);
      },
      onPosition: placeButton,
      active: () => state.mode === 'ar',
    });

    if (state.mode !== 'ar') {
      state.tracker.stop();
      state.tracker = null;
      return;
    }
    if (state.tracker.visible()) lockExperience();
    else setTracking(false);
  } catch (err) {
    if (state.mode === 'ar') { state.pendingRandom = false; showError(err); }
  } finally {
    state.busy = false;
    $('open-ar').disabled = false;
  }
}

function preview() {
  showStage('preview');
  const img = $('preview-image');
  img.onload = layoutPreview;
  img.src = 'assets/images/ar2-poster.webp';
  state.pendingRandom = false;
  setTracking(true);
  saveState(true);
  requestAnimationFrame(layoutPreview);
  setTimeout(() => {
    if (!current && state.mode === 'preview') startRandomExperience();
  }, 150);
}

function tick(now) {
  requestAnimationFrame(tick);
  const dt = Math.min(.10, Math.max(0, (now - lastFrame) / 1000));
  lastFrame = now;
  if (!current || !state.tracking || current.phase === 'done' || document.hidden) return;
  if (now-lastSave >= 1000) saveState();

  const c = current;
  if (c.phase === 'intro') {
    c.elapsed += dt;
    if (c.room) {
      c.room.update(c.elapsed);
      if (c.elapsed >= ROOM_DURATION) reveal();
    } else {
      state.tracker?.presentation?.animate?.(Math.min(1, c.elapsed / 1.3));
      if (c.elapsed >= 1.3) reveal();
    }
    return;
  }

  if(c.bey){c.bey.update(dt);return;}
  if (c.video) {
    const v = c.video;
    if (Number.isFinite(v.duration) && v.duration > 0) progress(v.currentTime / v.duration);
    if (c.effect === 'pyonko' && c.pyonkoStarted && v.currentTime >= 7 && !c.pyonkoCelebrated) {
      c.pyonkoCelebrated = true; se('fanfare'); message('ゴリラ撃破！！');
    }
    if (v.ended) finish();
    return;
  }

  if (c.run) {
    c.playTime += dt;
    const data = cardFrame(c.run, c.playTime);
    if (fixedDisplay()) previewCards(data);
    else state.tracker?.presentation?.updateCards?.(data);
    message(data.message);
    progress(c.playTime / c.game.seconds);
    if (c.playTime >= c.game.seconds) finish();
    return;
  }

  if (c.effect === 'secret') {
    c.playTime += dt;
    progress(c.playTime / c.game.seconds);
    if (c.playTime >= c.game.seconds) finish();
  }
}
requestAnimationFrame(tick);

$('enter').onclick = () => { se('enter'); window.GorakujouFlyer?.setPage(1, false); showFlyer(); };
window.addEventListener('gorakujou:flyer-page', () => saveState(true));
window.addEventListener('gorakujou:flyer-sound', e => setSound(e.detail === true));
$('open-ar').onclick = startAR;
$('resume-ar').onclick = startAR;
$('resume-reset').onclick = () => { resumeSnapshot = null; updateResumeNotice(); saveState(true); startAR(); };
$('flyer-back').onclick = showTicket;
$('preview').onclick = preview;
$('exit').onclick = exit;
$('error-back').onclick = exit;
$('back').onclick = exit;
$('again').onclick = () => {
  resumeSnapshot = null;
  closeExperience();
  state.pendingRandom = true;
  saveState(true);
  if (state.tracking) startRandomExperience();
};
$('replay').onclick = () => {
  if (current?.phase === 'playing' && current.video) {
    if (!state.tracking || waitsForAction(current)) return;
    current.video.play().then(() => {
      $('replay').hidden = true;
    }).catch(() => {});
  } else if (current) {
    begin(current.category, current.game);
  }
};
$('skip').onclick = () => {
  if (current?.phase === 'intro') reveal();
  finish(false);
};
function setSound(value) {
  sound = value === true;
  syncAudio();if(sound)window.GorakujouSE?.unlock().then(ok=>{if(ok&&sound)se('click');});
  window.GorakujouFlyer?.syncSound(sound);
  saveState(true);
  $('sound').textContent = sound ? '音声 ON' : '音声 OFF';
  current?.bey?.setSound(sound);
  if (current?.video) {
    current.video.muted = !sound;
    syncPlayback();
  }
}
$('sound').onclick = ticketSound.onclick = () => setSound(!sound);
window.addEventListener('resize', layoutPreview);
let wasVisible = !document.hidden;
document.addEventListener('visibilitychange', () => {
  if (document.hidden && wasVisible) { saveState(true); current?.video?.pause(); current?.bey?.pause(); }
  syncMusic();
  if (!document.hidden) { lastFrame = performance.now(); syncPlayback(); }
  wasVisible = !document.hidden;
});
window.addEventListener('pagehide', () => {
  if (wasVisible) saveState(true);
  leaving = true;
  closeExperience();
  state.mode = null;
  state.tracker?.stop();
});
window.addEventListener('pageshow', e => { if (e.persisted) location.reload(); });
restoreState();syncMusic();
