'use strict';
(() => {
  const $=id=>document.getElementById(id), cfg=window.GORAKUJOU_TICKET_CONFIG||{};
  const accounts=window.GORAKUJOU_STAFF_ACCOUNTS||{};
  const base=String(cfg.url||'').replace(/\/$/,''), key=String(cfg.publishableKey||''), event=String(cfg.event||'');
  let launchStatus=null, resetSnapshot=null;
  const productionStart=Date.parse('2026-12-17T09:50:00+09:00');
  function resetAllowed(){return event==='gorakujou-2026'&&!!token&&!!resetSnapshot&&!!launchStatus&&launchStatus.state!=='open'&&Number.isFinite(Date.parse(launchStatus.server_now))&&Date.parse(launchStatus.server_now)<productionStart;}
  function syncReset(){
    $('productionResetTools').hidden=event!=='gorakujou-2026'||!token;
    $('productionReset').disabled=busy||!resetAllowed();
    $('productionBackup').disabled=busy||!token;
    $('productionResetState').textContent=resetAllowed()?'初期化可能：現在 '+resetSnapshot.last+' 番まで発行':'初期化不可：開催中・本番開始後、または公開状態未確認';
  }
  let token='', issuing=null, busy=false, staff='', stream=null, scanning=false, scanGeneration=0, expiry=0;
  const message=(id,s,ok=false)=>{ $(id).textContent=s; $(id).className=ok?'ok':'error'; };
  const staffLabel=(h)=>{if(!h.redeemed_by)return h.redeemed_at?'旧履歴（担当未記録）':'—'; return Object.keys(accounts).find(id=>String(accounts[id]).toLowerCase()===String(h.staff_email||'').toLowerCase())||String(h.redeemed_by);};
  $('event').textContent='対象イベント: '+event;
  const configError=window.GorakujouConfigCheck?.validate(cfg) ?? '設定確認スクリプトを読み込めません。';
  if(configError){message('notice',configError);$('loginForm').querySelector('button').disabled=true;return;}
  async function request(path,body,auth=false){
    const headers={'apikey':key,'Content-Type':'application/json'};
    if(auth)headers.Authorization='Bearer '+token; else if(key.startsWith('eyJ'))headers.Authorization='Bearer '+key;
    const controller=new AbortController();const timer=setTimeout(()=>controller.abort(),12000);
    try{const r=await fetch(base+path,{method:'POST',headers,body:JSON.stringify(body),cache:'no-store',signal:controller.signal});
    const data=await r.json().catch(()=>({}));
    if(!r.ok){const e=new Error(data.message||data.msg||data.error_description||`HTTP ${r.status}`);e.status=r.status;throw e;}return data;}finally{clearTimeout(timer);}
  }
  const rpc=(name,args={})=>request('/rest/v1/rpc/gorakujou_staff_'+name,{p_event:event,...args},true);
  function stopScan(){scanning=false;scanGeneration++;if(stream)stream.getTracks().forEach(t=>t.stop());stream=null;$('camera').srcObject=null;$('camera').hidden=true;$('stopScan').hidden=true;$('scan').disabled=busy;}
  function clear(){$('memberTools').hidden=true;$('memberInviteResult').hidden=true;$('memberInviteLink').value='';$('memberQR').width=1;$('memberDevices').replaceChildren();$('memberInvites').replaceChildren();$('memberResult').textContent='';launchStatus=null;resetSnapshot=null;$('productionResetTools').hidden=true;$('productionResetResult').textContent='';$('launchTools').hidden=true;$('launchForm').reset();stopScan();token='';staff='';expiry=0;issuing=null;$('panel').hidden=true;$('login').hidden=false;$('history').replaceChildren();$('auditHistory').replaceChildren();$('hours').replaceChildren();$('password').value='';$('code').value='';$('no').value='';$('result').textContent='';$('scanInfo').textContent='';$('who').textContent='';for(const id of ['last','issued','prizes','redeemed','pending','next'])$(id).textContent='—';}
  const jst=s=>s?new Date(s).toLocaleString('ja-JP',{timeZone:'Asia/Tokyo'}):'—';
  function graph(hours){const root=$('hours');root.replaceChildren();if(!hours.length){root.textContent='まだ発行履歴がありません。';return;}const max=Math.max(1,...hours.map(x=>Number(x.count)));for(const h of hours){const line=document.createElement('div');line.className='barline';const name=document.createElement('span');name.textContent=h.hour;const track=document.createElement('div');track.className='bartrack';const bar=document.createElement('div');bar.className='barfill';bar.style.width=(100*Number(h.count)/max)+'%';track.append(bar);const n=document.createElement('span');n.textContent=h.count+'枚';line.append(name,track,n);root.append(line);}}
  async function load(){
    resetSnapshot=null;launchStatus=null;const d=await rpc('status');
    if(Number.isSafeInteger(Number(d.generation))&&Number.isSafeInteger(Number(d.last_no))&&d.generation!=null&&d.last_no!=null)resetSnapshot={generation:Number(d.generation),last:Number(d.last_no)};
    $('last').textContent=String(d.last_no).padStart(4,'0');$('issued').textContent=d.issued;$('prizes').textContent=d.prizes;$('redeemed').textContent=d.redeemed;$('pending').textContent=d.prizes-d.redeemed;
    const next=[50,100].find(n=>n>Number(d.last_no));$('next').textContent=next===undefined?'終了':(next-Number(d.last_no))+'人';
    issuing=d.issuing;$('state').textContent=issuing?'発行中':'新規発行停止中';$('toggle').textContent=issuing?'新規発行を停止':'発行を再開';
    $('updated').textContent='最終更新 '+jst(new Date())+'（5秒ごと・画面表示中のみ）';
    $('history').replaceChildren();for(const h of d.history||[]){const tr=document.createElement('tr');for(const v of ['No. '+String(h.ticket_no).padStart(4,'0'),h.redeemed_at?'引換済み':'未引換',jst(h.redeemed_at),staffLabel(h)]){const td=document.createElement('td');td.textContent=v;tr.append(td);} $('history').append(tr);}
    graph(d.hours||[]);
    if(event==='gorakujou-2026'){
      launchStatus=null;
      $('launchState').textContent='公開状況を確認中…';
      const l=await request('/rest/v1/rpc/gorakujou_launch_status',{},true);
      if(!['waiting','open','ended','maintenance'].includes(l?.state))throw new Error('開催管理SQLを確認してください');
      launchStatus=l;$('launchTools').hidden=false;
      $('launchState').textContent='公開状態：'+({waiting:'開催前',open:'開催中',ended:'開催終了',maintenance:'メンテナンス中'}[l.state]);
      $('launchSchedule').textContent='開始：'+jst(l.opens_at)+' ／ 終了：'+jst(l.closes_at);
      $('launchMaintenance').textContent=l.maintenance?'メンテナンス解除':'メンテナンス開始';
      syncReset();
    }
  }
  async function run(fn,quiet=false){if(busy)return;busy=true;for(const b of document.querySelectorAll('button'))b.disabled=true;try{await fn();}catch(e){if(e.status===401||e.status===403){clear();message('notice','認証またはスタッフ権限を確認してください。再ログインが必要です。');}else if(quiet){$('updated').textContent='更新失敗：前回取得時の表示です。';}else{message('notice','処理結果を確認できませんでした。再確認してください。 '+e.message);}}finally{busy=false;for(const b of document.querySelectorAll('button'))b.disabled=false;$('toggle').disabled=issuing===null;$('scan').disabled=scanning;for(const b of $('launchTools').querySelectorAll('button'))b.disabled=!launchStatus;syncReset();}}
  $('loginForm').addEventListener('submit',e=>{e.preventDefault();run(async()=>{message('notice','');try{const id=$('staffId').value.trim().toLowerCase();const email=Object.hasOwn(accounts,id)?String(accounts[id]).trim():'';if(!/^staff[0-9]{2,17}$/.test(id)||!/^\S+@\S+\.\S+$/.test(email)){message('notice','スタッフIDまたは staff-accounts.js の登録を確認してください。');return;}const d=await request('/auth/v1/token?grant_type=password',{email,password:$('password').value});token=d.access_token;if(!token)throw new Error('ログイン失敗');expiry=Date.now()+Number(d.expires_in||3600)*1000;staff=id;await load();$('who').textContent='ログイン中：'+staff;$('memberTools').hidden=event!=='gorakujou-2026';if(event==='gorakujou-2026')await loadMembers().catch(e=>message('memberResult','関係者一覧の取得に失敗：'+e.message));$('testTools').hidden=event!=='gorakujou-test';$('login').hidden=true;$('panel').hidden=false;message('notice','ログイン成功',true);}catch(e){clear();message('notice','ログインできません。スタッフID・パスワード・スタッフ権限・SQL更新を確認してください。');}finally{$('password').value='';}});});
  $('refresh').addEventListener('click',()=>run(async()=>{await load();message('notice','更新しました。',true);}));
  $('logout').addEventListener('click',()=>run(async()=>{try{await request('/auth/v1/logout?scope=local',{},true);}catch(_){}finally{clear();message('notice','ログアウトしました。',true);}}));
  $('toggle').addEventListener('click',()=>{if(issuing===null||!confirm(issuing?'新規発行を停止しますか？':'新規発行を再開しますか？'))return;run(async()=>{await rpc('set_issuing',{p_issuing:!issuing});await load();message('notice','発行状態を更新しました。',true);});});
  function changeLaunch(action,question,args={}){
    if(!token||!launchStatus||event!=='gorakujou-2026'||busy||!confirm(question))return;
    run(async()=>{await rpc('launch_change',{p_action:action,...args});await load();message('notice','公開状態を更新しました。',true);});
  }
  $('launchForm').addEventListener('submit',e=>{e.preventDefault();const a=$('launchOpenAt').value,b=$('launchCloseAt').value;
    if(!a||!b||new Date(b+'+09:00')<=new Date(a+'+09:00')){message('notice','終了日時は開始日時より後にしてください。');return;}
    changeLaunch('schedule','日本時間 '+a.replace('T',' ')+' ～ '+b.replace('T',' ')+' に設定し、発行を許可しますか？',{p_opens:a+'+09:00',p_closes:b+'+09:00'});
  });
  $('launchOpenNow').addEventListener('click',()=>changeLaunch('open_now','本番を今すぐ開場し、招待券の発行を許可しますか？ 過去の終了日時は解除します。'));
  $('launchEndNow').addEventListener('click',()=>changeLaunch('end_now','本番を終了し、招待券発行を停止しますか？'));
  $('launchMaintenance').addEventListener('click',()=>{if(launchStatus)changeLaunch(launchStatus.maintenance?'maintenance_off':'maintenance_on',launchStatus.maintenance?'メンテナンスを解除しますか？':'メンテナンスを開始し、発券を停止しますか？');});
  $('redeemForm').addEventListener('submit',e=>{e.preventDefault();const n=Number($('no').value), code=$('code').value.replace(/\s/g,'').toLowerCase();if(!Number.isSafeInteger(n)||n<1||!/^[a-f0-9]{32}$/.test(code)){message('result','番号と32文字の確認コードを確認してください。');return;}if(!confirm('No.'+String(n).padStart(4,'0')+' の景品を引換済みにしますか？'))return;stopScan();run(async()=>{message('result','照合中…');let d;try{d=await rpc('redeem',{p_no:n,p_code:code});}catch(e){message('result','結果不明：履歴を更新して確認してください。景品はまだ渡さないでください。');throw e;}if(d.status==='redeemed'){message('result','引換成功：No.'+String(n).padStart(4,'0')+' の景品を渡してください。',true);$('code').value='';$('no').value='';}else message('result',d.status==='already_redeemed'?'既に引換済みです。景品は渡さないでください。':'番号または確認コードが一致しません。');await load();});});
  function parseQR(raw){const m=/^GORAKUJOU1\|([a-z0-9-]+)\|([1-9][0-9]{0,15})\|([a-f0-9]{32})$/.exec(String(raw));if(!m||m[1]!==event||!Number.isSafeInteger(Number(m[2])))return false;$('no').value=m[2];$('code').value=m[3];return true;}
  $('scan').addEventListener('click',async()=>{
    if(!token||scanning)return;
    if(!window.isSecureContext||!navigator.mediaDevices?.getUserMedia||!window.BarcodeDetector){message('scanInfo','このブラウザではQRカメラに対応していません。番号・確認コードを手入力してください。');return;}
    let detector;try{if(!(await BarcodeDetector.getSupportedFormats()).includes('qr_code'))throw Error('QR非対応');detector=new BarcodeDetector({formats:['qr_code']});}catch(e){message('scanInfo','QR読み取り非対応です。手入力してください。');return;}
    if(!token||scanning)return;scanning=true;const generation=++scanGeneration;$('scan').disabled=true;$('stopScan').hidden=false;message('scanInfo','カメラ起動中…',true);
    try{const media=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:'environment'}},audio:false});if(!scanning||scanGeneration!==generation||!token){media.getTracks().forEach(t=>t.stop());return;}stream=media;const v=$('camera');v.srcObject=stream;v.hidden=false;await v.play();message('scanInfo','来場者のQRコードを映してください。',true);
      const tick=async()=>{if(!scanning||scanGeneration!==generation)return;try{if(v.readyState>=2){const found=await detector.detect(v);if(!scanning||scanGeneration!==generation)return;for(const r of found){if(parseQR(r.rawValue)){stopScan();message('scanInfo','読み取り成功。番号を確認し、引換ボタンを押してください。',true);return;}message('scanInfo','対象イベントのQRコードではありません。');}}}catch(e){if(scanGeneration===generation){stopScan();message('scanInfo','読み取りに失敗しました。手入力も可能です。');}return;}setTimeout(tick,300);};tick();
    }catch(e){if(scanGeneration===generation){stopScan();message('scanInfo','カメラを起動できません。権限を確認するか手入力してください。');}}
  });
  $('stopScan').addEventListener('click',()=>{stopScan();message('scanInfo','カメラを停止しました。',true);});
  const csvCell=x=>'"'+String(x??'').replace(/^[\s]*[=+\-@\t\r]/,m=>"'"+m).replace(/"/g,'""')+'"';
  $('export').addEventListener('click',()=>run(async()=>{const rows=await rpc('export');const lines=[['招待番号','発行日時（日本時間）','景品対象','引換日時（日本時間）','担当スタッフ','担当UID'],...rows.map(h=>[h.ticket_no,jst(h.issued_at),h.is_prize?'対象':'対象外',h.redeemed_at?jst(h.redeemed_at):'',h.redeemed_at?staffLabel(h):'',h.redeemed_by||''])];const blob=new Blob(['\uFEFF'+lines.map(r=>r.map(csvCell).join(',')).join('\r\n')],{type:'text/csv;charset=utf-8'});const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download='gorakujou-'+event+'-'+new Date().toISOString().slice(0,10)+'.csv';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);message('notice','CSV出力しました。',true);}));
  function saveResetCSV(rows,generation){
    if(!Array.isArray(rows))throw new Error('バックアップ形式が不正です');
    const lines=[['招待番号','発行日時（日本時間）','景品対象','引換日時（日本時間）','担当スタッフ','担当UID'],...rows.map(h=>[h.ticket_no,jst(h.issued_at),h.is_prize?'対象':'対象外',h.redeemed_at?jst(h.redeemed_at):'',h.redeemed_at?staffLabel(h):'',h.redeemed_by||''])];
    const url=URL.createObjectURL(new Blob(['\uFEFF'+lines.map(r=>r.map(csvCell).join(',')).join('\r\n')],{type:'text/csv;charset=utf-8'}));
    const a=document.createElement('a');a.href=url;a.download='gorakujou-production-before-reset-g'+generation+'.csv';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),3000);
  }
  $('productionReset').addEventListener('click',()=>{
    if(busy||!resetAllowed())return;
    const snapshot={...resetSnapshot};
    const confirmation=prompt('本番の発行・引換履歴をすべて初期化します。現在 '+snapshot.last+' 番まで発行。バックアップを保存し、12/17 09:50〜14:00 の開催予定に戻します。\n実行する場合は「本番初期化」と入力してください。');
    if(confirmation!=='本番初期化')return;
    if(!confirm('本当に本番データを初期化しますか？ 古い引換券は無効になります。'))return;
    stopScan();run(async()=>{
      let d;message('productionResetResult','サーバーでバックアップ・初期化中…',true);
      try{d=await rpc('reset_production',{p_confirmation:confirmation,p_generation:snapshot.generation,p_last_no:snapshot.last});}
      catch(e){message('productionResetResult','結果を確認できません。再実行せず更新・操作履歴を確認してください。');await load().catch(()=>{});throw e;}
      if(d?.status!=='reset')throw new Error('初期化結果を確認できません');
      $('no').value='';$('code').value='';$('result').textContent='';
      message('productionResetResult','本番初期化完了：'+d.deleted+'件。バックアップはDBに保存済み。次は0001番です。',true);
      try{saveResetCSV(d.history,d.backup_generation);}catch(e){message('notice','初期化は成功。CSVは直近の初期化前CSVボタンから再取得してください。');}
      await load();
    });
  });
  $('productionBackup').addEventListener('click',()=>{if(event!=='gorakujou-2026'||!token)return;run(async()=>{
    const d=await rpc('reset_backup');if(d?.status==='none'){message('productionResetResult','初期化バックアップはまだありません。',true);return;}
    if(d?.status!=='backup')throw new Error('バックアップ取得失敗');saveResetCSV(d.history,d.generation);message('productionResetResult','直近のバックアップをCSV出力しました。',true);
  });});
  $('reset').addEventListener('click',()=>{if(event!=='gorakujou-test'||!token)return;if(prompt('テスト用の発行・引換履歴をすべて削除し発行停止にします。実行する場合は RESET と入力してください。')!=='RESET')return;stopScan();run(async()=>{await rpc('reset_test');$('no').value='';$('code').value='';$('result').textContent='';await load();message('notice','テストデータを初期化しました。新規発行は停止中です。',true);});});
  $('auditRefresh').addEventListener('click',()=>run(async()=>{
    const rows=await rpc('audit');const root=$('auditHistory');root.replaceChildren();
    const labels={member_invite:'関係者コード発行',member_remove_device:'関係者登録解除',member_remove_invite:'登録コード失効',launch_schedule:'開催日時設定',launch_open_now:'即時開場',launch_end_now:'開催終了',launch_maintenance_on:'メンテナンス開始',launch_maintenance_off:'メンテナンス解除',stop:'発行停止',resume:'発行再開',reset_test:'テストリセット',reset_production:'本番リセット',redeem:'景品引換'};
    for(const h of rows){const tr=document.createElement('tr');const actor=h.actor?(Object.keys(accounts).find(id=>String(accounts[id]).toLowerCase()===String(h.staff_email||'').toLowerCase())||h.actor):'SQL管理操作';for(const v of [jst(h.happened_at),actor,labels[h.action]||h.action,h.ticket_no?'No. '+String(h.ticket_no).padStart(4,'0'):'—']){const td=document.createElement('td');td.textContent=v;tr.append(td);}root.append(tr);}
    if(!rows.length){const tr=document.createElement('tr');const td=document.createElement('td');td.colSpan=4;td.textContent='操作履歴はまだありません。';tr.append(td);root.append(tr);}message('notice','操作履歴を取得しました。',true);
  }));
  $('memberURL').value=new URL('member.html',location.href).href;
  async function loadMembers(){
    const d=await rpc('member_list');
    for(const [id,rows,kind] of [['memberDevices',d.devices,'device'],['memberInvites',d.invites,'invite']]){
      const root=$(id);root.replaceChildren();if(!Array.isArray(rows))throw Error('一覧の形式が不正');
      if(!rows.length){root.textContent='なし';continue;}
      for(const row of rows){const line=document.createElement('p'),label=document.createElement('span'),b=document.createElement('button');label.textContent=row.label+' ／ '+jst(row.registered_at||row.expires_at)+' ';b.type='button';b.className='secondary';b.textContent=kind==='device'?'登録解除':'コード失効';b.addEventListener('click',()=>{if(!confirm(row.label+' の'+b.textContent+'を実行しますか？'))return;run(async()=>{const r=await rpc('member_remove',{p_id:row.id,p_kind:kind});message('memberResult',r.removed?'処理しました。':'すでに処理済みです。',true);await loadMembers();});});line.append(label,b);root.append(line);}
    }
  }
  $('memberRefresh').addEventListener('click',()=>run(loadMembers));
  $('memberInviteForm').addEventListener('submit',e=>{e.preventDefault();if(!token||event!=='gorakujou-2026')return;const label=$('memberLabel').value.trim();let u;try{u=new URL($('memberURL').value);if(u.protocol!=='https:'||!u.pathname.endsWith('/member.html')||u.username||u.password||u.search||u.hash)throw Error();}catch(e){message('memberResult','本番のHTTPS URL（末尾 member.html、クエリなし）を指定してください。');return;}if(!confirm(label+' さん専用の登録コードを発行しますか？'))return;run(async()=>{const d=await rpc('member_invite',{p_label:label});if(!/^[a-f0-9]{32}$/.test(d.code))throw Error('コード取得失敗');u.hash='code='+d.code;$('memberInviteLink').value=u.href;$('memberInviteExpiry').textContent='有効期限：'+jst(d.expires_at);$('memberInviteResult').hidden=false;try{window.GorakujouQR($('memberQR'),u.href);}catch(e){message('memberResult','QR生成失敗。登録リンクを共有してください。');}await loadMembers();});});
  $('memberCopy').addEventListener('click',async()=>{try{await navigator.clipboard.writeText($('memberInviteLink').value);message('memberResult','コピーしました。',true);}catch(e){$('memberInviteLink').select();message('memberResult','選択されたリンクをコピーしてください。');}});
  function auto(){if(!token||busy||scanning||document.hidden)return;if(expiry&&Date.now()>=expiry){clear();message('notice','ログインの有効期限が切れました。再ログインしてください。');return;}run(load,true);}
  setInterval(auto,5000);document.addEventListener('visibilitychange',()=>{if(document.hidden)stopScan();else auto();});window.addEventListener('pagehide',stopScan);
})();
