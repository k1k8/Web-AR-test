/* Ver.2.0.0: prevent accidental use of test configuration or privileged keys. */
(() => {
  'use strict';
  const local=['localhost','127.0.0.1','[::1]'].includes(location.hostname);
  function publicKey(key){
    if(typeof key!=='string')return false;
    if(/^sb_publishable_[A-Za-z0-9_-]+$/.test(key))return true;
    try{
      const p=key.split('.');if(p.length!==3)return false;
      const b=p[1].replace(/-/g,'+').replace(/_/g,'/');
      const payload=JSON.parse(atob(b+'='.repeat((4-b.length%4)%4)));
      return payload.role==='anon';
    }catch(_){return false;}
  }
  function validate(cfg){
    if(!cfg||!['gorakujou-test','gorakujou-2026'].includes(cfg.event))return 'イベント設定を確認してください。';
    if(!local&&location.protocol!=='https:')return 'HTTPSでアクセスしてください。';
    if(!local&&cfg.event==='gorakujou-test')return 'TEST設定のまま公開されています。本番設定に変更してください。';
    if(!/^https:\/\/[a-z0-9-]+\.supabase\.co\/?$/i.test(String(cfg.url||''))||!publicKey(cfg.publishableKey))return 'SupabaseのURLと公開キー（publishable / anon）を確認してください。';
    return '';
  }
  window.GorakujouConfigCheck=Object.freeze({validate,publicKey,local});
})();
