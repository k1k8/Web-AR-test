/* Ver.1.8.9: 公開状態はDB側で判定。端末の時計を使わないカウントダウン。 */
(() => {
  'use strict';
  const $=id=>document.getElementById(id), cfg=window.GORAKUJOU_TICKET_CONFIG||{};
  const root=document.documentElement,retry=$('launch-retry'),screen=$('launch-screen'),count=$('launch-countdown');
  const local=['localhost','127.0.0.1','[::1]'].includes(location.hostname),q=new URLSearchParams(location.search);
  const preview=local?(q.get('launchPreview')||(q.get('waitPreview')==='1'?'waiting':'')):'';
  const localDemo=local&&(q.get('demo')==='1'||q.has('ticketDemo'));
  const base=new URL('.',document.currentScript.src);
  let busy=false,started=false,bootFailed=false,clock=null,state='',retryAt=0;
  const fmt=d=>new Intl.DateTimeFormat('ja-JP',{timeZone:'Asia/Tokyo',dateStyle:'long',timeStyle:'short'}).format(d);
  function display(title,message,kicker='御入場のご案内',date=null){
    $('launch-title').textContent=title;$('launch-message').textContent=message;$('launch-kicker').textContent=kicker;
    const d=date?new Date(date):null;$('launch-date').hidden=!d||!Number.isFinite(d.getTime());
    if(!$('launch-date').hidden)$('launch-date').textContent='公開予定：'+fmt(d);
    retry.hidden=false;count.hidden=true;clock=null;
  }
  function show(s){
    state=s.state;
    if(state==='waiting'){
      display('学園祭当日までお待ちください。','ただいま開場準備中です。\n開催当日に、もう一度お越しください。','只今、開場準備中',s.opens_at);
      const a=Date.parse(s.opens_at),b=Date.parse(s.server_now);
      if(Number.isFinite(a)&&Number.isFinite(b)){clock={left:a-b,at:performance.now()};tick();}
    }else if(state==='ended')display('御来場ありがとうございました。','娯楽場は閉場いたしました。\nまたお会いできる日を楽しみにしております。','学園祭 開催終了');
    else if(state==='maintenance')display('ただいま準備中です。','メンテナンスを行っております。\nしばらくしてから再確認してください。','一時休止中');
  }
  function tick(){
    if(!clock||state!=='waiting')return;
    const left=Math.max(0,Math.ceil((clock.left-(performance.now()-clock.at))/1000));
    const d=Math.floor(left/86400),h=Math.floor(left%86400/3600),m=Math.floor(left%3600/60),s=left%60;
    count.hidden=false;count.textContent=left?'開場まで '+(d?d+'日 ':'')+[h,m,s].map(x=>String(x).padStart(2,'0')).join(':'):'公開状況を確認中…';
    if(!left&&!preview&&performance.now()>=retryAt){retryAt=performance.now()+5000;check();}
  }
  function load(path){return new Promise((resolve,reject)=>{const sc=document.createElement('script');sc.src=new URL(path,base).href;sc.async=false;sc.onload=resolve;sc.onerror=()=>reject(new Error(path));document.head.append(sc);});}
  async function boot(){
    if(started)return;started=true;state='open';clock=null;count.hidden=true;$('launch-title').textContent='御入場の準備中…';retry.hidden=true;
    try{await load('sound-effects.js?v=199');await load('flyer.js?v=194');await load('main.js?v=199');await load('ticket.js?v=197');screen.hidden=true;root.classList.remove('launch-pending');}
    catch(e){console.error(e);bootFailed=true;display('読み込みに失敗しました。','通信状態を確認して、再読み込みしてください。');retry.textContent='再読み込みする';}
  }
  function syncGeneration(s){
    if(!Number.isSafeInteger(s.generation)||s.generation<0)return false;
    const old=window.GORAKUJOU_LIVE_GENERATION;
    window.GORAKUJOU_LIVE_GENERATION=s.generation;
    const key='gorakujou-state-v1:'+cfg.event+':'+cfg.url+':'+location.pathname.replace(/index\.html$/,'')+':live';
    try{
      const previous=localStorage.getItem(key+':generation');
      if((previous!==null&&previous!==String(s.generation))||(previous===null&&s.generation>0))localStorage.removeItem(key);
      localStorage.setItem(key+':generation',String(s.generation));
    }catch(_){}
    return old!==undefined&&old!==s.generation;
  }
  async function check(){
    if(busy||bootFailed)return;
    if(['waiting','ended','maintenance'].includes(preview)){if(!started)show({state:preview,server_now:new Date().toISOString(),opens_at:preview==='waiting'?new Date(Date.now()+86400000).toISOString():null});return;}
    if(localDemo){await boot();return;}
    // localhost のTESTは従来どおり。公開サイトのTEST誤設定は起動しない。
    const configError=window.GorakujouConfigCheck?.validate(cfg) ?? '公開設定確認スクリプトを読み込めません。';
    if(configError){display('ただいま準備中です。',configError);return;}
    if(local&&cfg.event==='gorakujou-test'){await boot();return;}
    busy=true;retry.disabled=true;
    const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),8000);
    try{
      if(cfg.event!=='gorakujou-2026'||!cfg.url||!cfg.publishableKey)throw new Error('公開設定未完了');
      const headers={apikey:cfg.publishableKey,'Content-Type':'application/json'};if(cfg.publishableKey.startsWith('eyJ'))headers.Authorization='Bearer '+cfg.publishableKey;
      const identity=await window.GorakujouIdentity.get();
      const mr=await fetch(cfg.url.replace(/\/+$/, '')+'/rest/v1/rpc/gorakujou_member_status',{method:'POST',headers,body:JSON.stringify({p_token:identity.token}),signal:controller.signal,cache:'no-store'});
      if(!mr.ok)throw new Error('関係者確認 HTTP '+mr.status);
      const member=await mr.json();if(typeof member?.blocked!=='boolean')throw new Error('関係者確認結果不明');
      if(member.blocked){blockMember();return;}
      const r=await fetch(cfg.url.replace(/\/+$/,'')+'/rest/v1/rpc/gorakujou_launch_status',{method:'POST',headers,body:'{}',signal:controller.signal,cache:'no-store'});
      if(!r.ok)throw new Error('HTTP '+r.status);
      const s=await r.json();if(!['waiting','open','ended','maintenance'].includes(s?.state))throw new Error('公開状況が不明。1.8.9 SQLを確認');
      const changed=syncGeneration(s);
      if(changed&&started){location.reload();return;}
      if(s.state==='open'){
        if(!cfg.turnstileSiteKey&&!local){display('ただいま準備中です。','本番用の発券認証が未設定です。スタッフにご連絡ください。');return;}
        await boot();
      }
      else if(started){root.classList.add('launch-pending');screen.hidden=false;show(s);location.reload();}
      else show(s);
    }catch(e){console.warn('開催状況:',e);if(!started)display('公開状況を確認できません。','通信状態をご確認のうえ、もう一度お試しください。');}
    finally{clearTimeout(timer);busy=false;retry.disabled=false;}
  }
  function blockMember(){
    root.classList.add('launch-pending');screen.hidden=false;state='member';
    display('関係者専用端末','このブラウザは企画関係者として登録されています。\n招待券発行・AR体験はご利用いただけません。','関係者登録済み');
    if(started)location.reload();
  }
  window.addEventListener('gorakujou:member-blocked',blockMember);
  retry.addEventListener('click',()=>bootFailed?location.reload():check());
  setInterval(tick,1000);setInterval(()=>{if(!document.hidden)check();},30000);
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)check();});window.addEventListener('online',check);window.addEventListener('pageshow',e=>{if(e.persisted)check();});check();
})();
