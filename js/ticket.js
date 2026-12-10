/* 招待番号は AR の初期化から独立。番号取得に失敗しても入場可能。 */
(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const cfg = window.GORAKUJOU_TICKET_CONFIG || {};
  const query = new URLSearchParams(location.search);
  const isDemo = ['localhost','127.0.0.1','[::1]'].includes(location.hostname) && (query.get('demo') === '1' || query.has('ticketDemo'));
  const box = $('ticket-number-box');
  if (!box) return;
  let pending = false;
  const challengeBox=document.createElement('div');
  challengeBox.hidden=true; challengeBox.style.cssText='margin:12px auto;max-width:100%;'; box.append(challengeBox);
  let widgetPromise;
  function loadTurnstile(){
    if(window.turnstile) return Promise.resolve();
    if(!widgetPromise) widgetPromise=new Promise((resolve,reject)=>{
      const sc=document.createElement('script'); sc.src='https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit'; sc.async=true;
      const timer=setTimeout(()=>{sc.remove();reject(new Error('認証の読み込みがタイムアウトしました'));},15000);
      sc.onload=()=>{clearTimeout(timer); if(window.turnstile)window.turnstile.ready(resolve);else reject(new Error('認証を読み込めません'));};
      sc.onerror=()=>{clearTimeout(timer);sc.remove();reject(new Error('認証を読み込めません'));};document.head.append(sc);
    }).catch(e=>{widgetPromise=null;throw e;});return widgetPromise;
  }
  async function getChallenge(token){
    if(!cfg.turnstileSiteKey)throw new Error('本番認証の設定待ちです');
    await loadTurnstile();challengeBox.hidden=false;
    return new Promise((resolve,reject)=>{
      let widget, done=false;
      const finish=(err,value)=>{if(done)return;done=true;clearTimeout(timer);if(widget!==undefined)window.turnstile.remove(widget);challengeBox.hidden=true;err?reject(err):resolve(value);};
      const timer=setTimeout(()=>finish(new Error('認証時間切れ')),120000);
      try{widget=window.turnstile.render(challengeBox,{sitekey:cfg.turnstileSiteKey,action:'ticket_issue',cData:token,size:'flexible',callback:value=>finish(null,value),'error-callback':()=>{finish(new Error('認証に失敗しました'));return true;},'expired-callback':()=>finish(new Error('認証時間切れ')),'timeout-callback':()=>finish(new Error('認証時間切れ'))});if(done&&widget!==undefined)window.turnstile.remove(widget);}catch(e){finish(e);}
    });
  }
  async function verifiedIssue(token,headers){
    status('不正発行防止の確認を行っています…');
    const challenge=await getChallenge(token);
    const controller=new AbortController();const timer=setTimeout(()=>controller.abort(),20000);
    try{const response=await fetch(cfg.url.replace(/\/+$/, '')+'/functions/v1/gorakujou-issue',{method:'POST',headers,signal:controller.signal,cache:'no-store',body:JSON.stringify({p_event:cfg.event,p_token:token,challenge})});if(!response.ok)throw new Error('認証・発行 HTTP '+response.status);return await response.json();}finally{clearTimeout(timer);}
  }
  function blankTicket(){ $('ticket-number').textContent='No. ----';$('ticket-prize').hidden=true;box.closest('.ticket').classList.remove('has-prize');current=null;closeClaim();$('ticket-claim-open').hidden=true; }

  const qrCanvas=document.createElement('canvas');
  qrCanvas.hidden=true; qrCanvas.setAttribute('aria-label','景品引換QRコード');
  qrCanvas.style.cssText='display:none;width: min(210px,100%);height:auto;margin:12px auto;image-rendering:pixelated;border:4px solid white;';
  $('ticket-code-box').append(qrCanvas);
  const qrURL=new URL('qr-encoder.js',document.currentScript.src).href;
  let qrLoad;
  function showQR(payload){
    qrCanvas.hidden=true;qrCanvas.style.display='none';qrCanvas.width=1;qrCanvas.height=1;
    qrCanvas.dataset.payload=payload||'';
    if(!payload)return;
    qrLoad ||= new Promise((resolve,reject)=>{const sc=document.createElement('script');sc.src=qrURL;sc.onload=resolve;sc.onerror=reject;document.head.append(sc);}).catch(e=>{qrLoad=null;throw e;});
    qrLoad.then(()=>{if(qrCanvas.dataset.payload!==payload)return;window.GorakujouQR(qrCanvas,payload);qrCanvas.hidden=false;qrCanvas.style.display='block';}).catch(()=>{});
  }
  const status = text => { $('ticket-number-status').textContent = text; };
  const claimButton=$('ticket-claim-open'), claimBox=$('ticket-code-box'), claimMessage=$('ticket-prize-message');
  let current=null, claimOpen=false, claimBusy=false, revision=0;
  function closeClaim(){revision++;claimOpen=false;claimBusy=false;claimBox.hidden=true;claimButton.disabled=false;claimButton.setAttribute('aria-expanded','false');$('ticket-code').textContent='';showQR('');}
  function validPrize(n){return n===50||n===100;}
  function render(t, demo = false, cached = false) {
    const n=Number(t.ticket_no);
    if(!Number.isSafeInteger(n)||n<1)throw new Error('不正な番号');
    const generation=Number(t.generation||0),win=t.is_prize===true&&validPrize(n);
    const same=current&&current.n===n&&current.generation===generation&&current.demo===demo;
    if(!same||cached||!win||t.redeemed)closeClaim();
    current={n,generation,demo,cached,win,redeemed:!!t.redeemed};
    $('ticket-number').textContent='No. '+String(n).padStart(4,'0');
    status((demo?'【テスト表示・景品対象外】':'')+'あなたは'+n+'番目の御招待券取得者です'+(cached?'（保存済み・オンライン確認待ち）':''));
    $('ticket-prize').hidden=!win;
    box.closest('.ticket').classList.toggle('has-prize',win&&!t.redeemed);
    claimButton.hidden=!win||cached||!!t.redeemed;
    if(win){
      $('ticket-prize-title').textContent=t.redeemed?'景品受取済み':'特別御招待券';
      claimMessage.textContent=t.redeemed?'景品の引換は完了しています。':cached?'通信が回復すると引換状況を確認できます。':claimOpen?'引換は1回限りです。':demo?'テスト表示です。下のボタンを押してください。':'下のボタンを押してください。';
      claimButton.textContent=claimOpen?'引換QRを閉じる':'おめでとうございます！';
    }
    $('ticket-retry').hidden=true;
  }
  function displayClaim(code,demo){
    $('ticket-code').textContent=demo?'DEMO（引換不可）':code.match(/.{1,8}/g).join(' ');
    showQR(demo?'GORAKUJOU-DEMO|'+current.n:'GORAKUJOU1|'+cfg.event+'|'+current.n+'|'+code);
    claimBox.hidden=false;claimButton.setAttribute('aria-expanded','true');claimButton.textContent='引換QRを閉じる';claimMessage.textContent=demo?'テスト用QRです。実際の引換はできません。':'引換は1回限りです。';
  }
  async function checkClaim(){
    if(!claimOpen||claimBusy||!current||current.cached||current.redeemed||document.hidden)return;
    if(current.demo){displayClaim('',true);return;}
    const rev=revision, t=current;claimBusy=true;
    const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),8000);
    try{
      const record=await identity();
      if(!record.ticket||Number(record.ticket.ticket_no)!==t.n||Number(record.ticket.generation||0)!==t.generation)throw Error('招待券を再確認してください');
      const key=cfg.publishableKey,headers={apikey:key,'Content-Type':'application/json'};if(key.startsWith('eyJ'))headers.Authorization='Bearer '+key;
      const r=await fetch(cfg.url.replace(/\/+$/,'')+'/rest/v1/rpc/gorakujou_claim_status',{method:'POST',headers,signal:controller.signal,cache:'no-store',body:JSON.stringify({p_event:cfg.event,p_token:record.token,p_no:t.n,p_generation:t.generation})});
      if(!r.ok)throw Error('引換確認 HTTP '+r.status);
      const d=await r.json();if(rev!==revision||!claimOpen)return;
      if(d.status==='redeemed'){
        closeClaim();render({ticket_no:t.n,generation:t.generation,is_prize:true,redeemed:true});
        try{await identity({token:record.token,ticket:{ticket_no:t.n,generation:t.generation,is_prize:true,redeemed:true}});}catch(_){}
        return;
      }
      if(d.status==='member_blocked'){blankTicket();window.dispatchEvent(new Event('gorakujou:member-blocked'));return;}
      if(d.status!=='ready'||!/^[a-f0-9]{32}$/.test(d.claim_code||''))throw Error('引換券が無効です');
      // ポーリング時は同じQRを再描画しない。
      if(claimBox.hidden)displayClaim(d.claim_code,false);
    }catch(e){if(rev===revision){closeClaim();claimButton.textContent='おめでとうございます！';claimMessage.textContent='引換状況を確認できません。通信状態を確認してもう一度押してください。';}}
    finally{clearTimeout(timer);if(rev===revision)claimBusy=false;}
  }
  claimButton.addEventListener('click',()=>{
    if(!current||!current.win||current.cached||current.redeemed)return;
    if(claimOpen){closeClaim();claimButton.textContent='おめでとうございます！';claimMessage.textContent='下のボタンを押してください。';return;}
    claimOpen=true;revision++;claimButton.textContent='引換QRを閉じる';claimButton.setAttribute('aria-expanded','true');claimMessage.textContent='引換状況を確認中…';
    window.GorakujouSE?.unlock().then(ok=>{if(ok)window.GorakujouSE.play('fanfare');});
    checkClaim();
  });
  setInterval(()=>{if(claimOpen&&!document.hidden)checkClaim();},3000);
  document.addEventListener('visibilitychange',()=>{if(document.hidden&&claimOpen){closeClaim();claimButton.textContent='おめでとうございます！';claimMessage.textContent='下のボタンを押してください。';}});
  window.addEventListener('offline',()=>{if(claimOpen){closeClaim();claimButton.textContent='おめでとうございます！';claimMessage.textContent='通信回復後に再確認してください。';}});
  // IndexedDB の readwrite トランザクションで初回の複数タブを直列化。
  // v1.6.6 の localStorage ID は引き継ぐ。保存できない場合は新規発行しない。
  const identity=window.GorakujouIdentity.get;
  async function issue() {
    if (pending) return;
    if (isDemo) {
      box.classList.add('is-demo');
      const raw = Number(query.get('ticketDemo') || 39);
      const n = Number.isSafeInteger(raw) && raw > 0 ? raw : 39;
      render({ ticket_no: n, is_prize: validPrize(n) }, true);
      return;
    }
    if (!cfg.url || !cfg.publishableKey || !cfg.event) {
      status('番号発行は準備中です。入場はできます。');
      return;
    }
    pending = true;
    $('ticket-retry').hidden = true;
    status('御招待番号を発行中…');
    let timer, saved;
    const controller = new AbortController();
    try {
      saved = await identity();
      const token = saved.token;
      const liveGeneration=window.GORAKUJOU_LIVE_GENERATION;
      if(cfg.event==='gorakujou-2026'&&Number.isSafeInteger(liveGeneration)&&saved.ticket&&Number(saved.ticket.generation||0)!==liveGeneration){
        await identity({token,ticket:null});saved.ticket=null;blankTicket();
      }
      if (saved.ticket) render(saved.ticket, false, true);
      timer = setTimeout(() => controller.abort(), 10000);
      const key = cfg.publishableKey;
      const headers = { apikey: key, 'Content-Type': 'application/json' };
      if (key.startsWith('eyJ')) headers.Authorization = 'Bearer ' + key;
      const res = await fetch(cfg.url.replace(/\/+$/, '') + '/rest/v1/rpc/gorakujou_issue_ticket', {
        method: 'POST', headers, signal: controller.signal, cache: 'no-store',
        body: JSON.stringify({ p_event: cfg.event, p_token: token })
      });
      if (!res.ok) throw new Error('番号発行 HTTP ' + res.status);
      const result = await res.json();
      let t = Array.isArray(result) ? result[0] : result;
      clearTimeout(timer);
      if(t?.status==='captcha_required'){
        await identity({token,ticket:null});saved.ticket=null;blankTicket();
        if(!cfg.turnstileSiteKey){status('本番用の認証設定が準備中です。');$('ticket-retry').hidden=false;return;}
        const verified=await verifiedIssue(token,headers);t=Array.isArray(verified)?verified[0]:verified;
      }
      if(t?.status==='rate_limited'||t?.status==='limit_reached'){
        await identity({token,ticket:null});saved.ticket=null;blankTicket();
        status(t.status==='rate_limited'?'現在混雑しています。1分ほど待って再確認してください。':'新規発行の上限に達しました。');$('ticket-retry').hidden=false;return;
      }
      if (!t) throw new Error('番号発行結果なし');
      if(t.status==='member_blocked'){blankTicket();window.dispatchEvent(new Event('gorakujou:member-blocked'));await identity({token,ticket:null});return;}
      if(['not_open','event_ended','maintenance'].includes(t.status)){
        await identity({token,ticket:null});saved.ticket=null; blankTicket();
        status('公開状況が変更されました。');
        location.reload(); return;
      }
      if(t.status==='closed'){
        await identity({token,ticket:null});
        blankTicket();
        status('新規発行は停止中です。再開後に再確認してください。');$('ticket-retry').hidden=false;return;
      }
      if (!Number.isSafeInteger(Number(t.ticket_no)) || Number(t.ticket_no) < 1) throw new Error('不正な番号');
      const latest = await identity({token, ticket:t});
      render({...t, redeemed:latest.ticket.redeemed});
    } catch (err) {
      console.warn('招待番号:', err);
      if (saved?.ticket) render(saved.ticket, false, true);
      else status('番号を取得できませんでした。再確認してください。入場はできます。');
      $('ticket-retry').hidden = false;
    } finally { clearTimeout(timer); pending = false; }
  }
  $('ticket-retry').addEventListener('click', issue);
  $('flyer-back').addEventListener('click', issue);
  window.addEventListener('online', issue);
  window.addEventListener('pageshow', e => { if (e.persisted) issue(); });
  document.addEventListener('visibilitychange', () => { if (!document.hidden) issue(); });
  issue();
})();
