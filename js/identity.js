/* Shared browser identity; same scope and database as v1.9.5. */
(()=>{ 'use strict'; const cfg=window.GORAKUJOU_TICKET_CONFIG||{};
  const scope = String(cfg.event || '') + ':' + String(cfg.url || '');
  const legacyKey = 'gorakujou-ticket-token:' + scope;
  const validToken = t => typeof t === 'string' && /^([a-f0-9]{32}|[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12})$/.test(t);
  let dbPromise;
  function openDB() {
    if (!dbPromise) dbPromise = new Promise((resolve, reject) => {
      if (!window.indexedDB) { reject(new Error('ブラウザ保存不可')); return; }
      const req = indexedDB.open('gorakujou-ticket-v1', 1);
      req.onupgradeneeded = () => req.result.createObjectStore('identity');
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
      req.onblocked = () => reject(new Error('保存領域が他のタブで使用中'));
    }).catch(err => { dbPromise = null; throw err; });
    return dbPromise;
  }
  async function identity(updateTicket) {
    const db = await openDB();
    const record = await new Promise((resolve, reject) => {
      const tx = db.transaction('identity', 'readwrite');
      const store = tx.objectStore('identity');
      const req = store.get(scope);
      let value;
      req.onsuccess = () => {
        try {
          value = req.result;
          if (!value || !validToken(value.token)) {
            let legacy;
            try { legacy = localStorage.getItem(legacyKey); } catch {}
            const token = validToken(legacy) ? legacy : Array.from(crypto.getRandomValues(new Uint8Array(16)), b => b.toString(16).padStart(2, '0')).join('');
            value = { token, ticket: null };
          }
          if (updateTicket) {
            if (value.token !== updateTicket.token) throw new Error('識別IDが変更されました');
            const t = updateTicket.ticket;
            // コードはキャッシュしない。引換済みは古い通信結果で戻さない。
            value.ticket = t ? {ticket_no: t.ticket_no, is_prize: t.is_prize === true,
              generation: Number(t.generation||0),
              redeemed: t.redeemed === true || (Number(value.ticket?.generation||0)===Number(t.generation||0) && value.ticket?.ticket_no === t.ticket_no && value.ticket?.redeemed === true)} : null;
          }
          store.put(value, scope);
        } catch (err) { reject(err); tx.abort(); }
      };
      tx.oncomplete = () => resolve(value);
      tx.onabort = tx.onerror = () => reject(tx.error || new Error('ブラウザ保存不可'));
    });
    // IDB が後から消えても旧キーが残っていれば回復できるようにする。
    try { localStorage.setItem(legacyKey, record.token); } catch {}
    return record;
  }
  window.GorakujouIdentity=Object.freeze({get:identity});
})();
