/* 娯楽場：ブラウザ案内を確認してから既存の起動処理を読み込む。テスト版用 */
(() => {
  'use strict';
  const scriptURL = document.currentScript.src;
  const screen = document.getElementById('launch-screen');
  const title = document.getElementById('launch-title');
  const message = document.getElementById('launch-message');
  const retry = document.getElementById('launch-retry');
  if (!screen || !title || !message || !retry) return;
  const guide = document.createElement('div');
  guide.id = 'browser-guide';
  guide.style.cssText = 'max-width:320px;margin:0 auto 12px;font-size:14px;line-height:1.8';
  guide.innerHTML = `
    <svg viewBox="0 0 160 170" aria-hidden="true" focusable="false" style="display:block;width:132px;height:auto;margin:0 auto 12px">
      <rect x="28" y="3" width="95" height="164" rx="13" fill="#3b2b24"/>
      <rect x="34" y="13" width="83" height="144" rx="5" fill="#fffaf0"/>
      <rect x="40" y="27" width="71" height="101" rx="3" fill="#e8d5af"/>
      <text x="76" y="65" text-anchor="middle" font-size="14" font-weight="bold" fill="#43271e">娯楽場</text>
      <path d="M51 79H100 M56 87H95 M56 95H95" stroke="#a87d4f" stroke-width="2"/>
      <circle cx="103" cy="144" r="8" fill="#fff" stroke="#306fb1" stroke-width="1.5"/>
      <path d="M107 140L104 147 99 150 101 143Z" fill="#306fb1"/>
      <circle cx="103" cy="144" r="14" fill="none" stroke="#a62820" stroke-width="2.5"/>
      <path d="M145 113L118 134M126 133L118 134 121 126" stroke="#a62820" stroke-width="3" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
    </svg>
    <p>QRコード読み取り画面からご覧の方は、<strong>右下などにあるブラウザアイコン</strong>を押し、Safari・Chromeなどの通常のブラウザで開いてください。</p>
    <p style="font-size:12px;color:#684a36">招待券の保存やカメラ機能を正常にご利用いただくためのお願いです。アイコンの位置や表示は端末・アプリによって異なります。すでに通常のブラウザで開いている方は、そのままお進みください。</p>
    <button id="browser-continue" type="button" class="launch-retry" style="width:100%;margin:8px 0 0">ブラウザで開いている方はこちら　▶</button>`;
  title.textContent = '御入場前のお願い';
  message.hidden = true;
  title.after(guide);
  guide.querySelector('button').addEventListener('click', function () {
    this.disabled = true;
    guide.remove();
    title.textContent = '公開状況を確認中…';
    message.hidden = false;
    message.textContent = 'ただいま準備を確認しております。';
    const launch = document.createElement('script');
    launch.src = new URL('launch.js?v=207', scriptURL).href;
    launch.onerror = () => {
      title.textContent = '読み込みに失敗しました';
      message.textContent = '再読み込みしてください。';
      retry.hidden = false;
      retry.onclick = () => location.reload();
    };
    document.head.appendChild(launch);
  }, {once: true});
})();
