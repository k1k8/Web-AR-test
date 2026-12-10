/* 招待番号は AR の初期化から独立。番号取得に失敗しても入場可能。 */
(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const cfg = window.GORAKUJOU_TICKET_CONFIG || {};
  const query = new URLSearchParams(location.search);
  const isDemo = true;
  const box = $('ticket-number-box');
  if (!box) return;
  let pending = false;
  const demoCodes=new Map();
  const demoCode=n=>{if(!demoCodes.has(n))demoCodes.set(n,Array.from(crypto.getRandomValues(new Uint8Array(16)),b=>b.toString(16).padStart(2,'0')).join(''));return demoCodes.get(n);};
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
    $('ticket-code').textContent=code.match(/.{1,8}/g).join(' ');
    showQR(demo?'GORAKUJOU-DEMO201|'+current.n+'|'+code:'GORAKUJOU1|'+cfg.event+'|'+current.n+'|'+code);
    claimBox.hidden=false;claimButton.setAttribute('aria-expanded','true');claimButton.textContent='引換QRを閉じる';claimMessage.textContent=demo?'デモ専用QRです。実際の景品引換はできません。':'引換は1回限りです。';
  }
  async function checkClaim(){
    if(!claimOpen||claimBusy||!current||current.cached||current.redeemed||document.hidden)return;
    if(current.demo){if(claimBox.hidden)displayClaim(demoCode(current.n),true);return;}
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
  const select=$('demo-ticket-select');
  function issue(){const n=Number(select.value);box.classList.add('is-demo');render({ticket_no:n,is_prize:validPrize(n)},true);}
  select.addEventListener('change',issue);$('demo-ticket-new').addEventListener('click',()=>{demoCodes.delete(Number(select.value));closeClaim();issue();});
  $('flyer-back').addEventListener('click',issue);issue();
})();
