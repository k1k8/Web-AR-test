(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const titles = {crane:'クレーンゲーム',mole:'モグラたたき',shooting:'シューティングゲーム',pyonko:'ぴょんこ大戦争'};
  let page=1, audioOn=false, gesture=null, blockClickUntil=0;
  const book=$('flyer-book'), dlg=$('creator-dialog');
  function unlockAudio(){window.GorakujouSE?.unlock();}
  function paperSound(){if(audioOn)window.GorakujouSE?.play('page');}
  function syncSound(value){audioOn=value===true;$('flyer-sound').textContent=audioOn?'音声 ON':'音声 OFF';$('flyer-sound').setAttribute('aria-pressed',String(audioOn));}
  function setPage(n,animate=true){
    n=n===2?2:1;const changed=page!==n;const direction=n>page?1:-1;page=n;
    if(dlg.open)dlg.close();
    $('flyer-page1').hidden=n!==1;$('flyer-page2').hidden=n!==2;
    $('flyer-next').hidden=n!==1;$('flyer-prev').hidden=n!==2;
    $('flyer-page-note').hidden=n!==1;$('flyer-ar-hint').hidden=n!==2;
    $('flyer-page-number').textContent=n===1?'第壱頁 ／ 全二頁':'第弐頁 ／ 全二頁';
    document.querySelectorAll('.flyer-dots button').forEach(btn=>{if(Number(btn.dataset.page)===n)btn.setAttribute('aria-current','page');else btn.removeAttribute('aria-current');});
    if(changed&&animate){
      const sheet=$('flyer-page'+n);
      if(!matchMedia('(prefers-reduced-motion: reduce)').matches&&sheet.animate){sheet.animate([{opacity:.65,transform:`perspective(1100px) rotateY(${direction*12}deg) translateX(${direction*8}px)`},{opacity:1,transform:'none'}],{duration:320,easing:'ease-out'});}
      paperSound();window.dispatchEvent(new CustomEvent('gorakujou:flyer-page'));
    }
  }
  function change(n){setPage(n);const btn=$(n===1?'flyer-next':'flyer-prev');btn.focus({preventScroll:true});}
  $('flyer-next').addEventListener('click',()=>change(2));$('flyer-prev').addEventListener('click',()=>change(1));
  document.querySelectorAll('.flyer-dots button').forEach(btn=>btn.addEventListener('click',()=>change(Number(btn.dataset.page))));
  $('flyer-sound').addEventListener('click',()=>{syncSound(!audioOn);window.dispatchEvent(new CustomEvent('gorakujou:flyer-sound',{detail:audioOn}));if(audioOn)unlockAudio();});
  book.addEventListener('pointerdown',e=>{if(!e.isPrimary||e.button!==0)return;gesture={id:e.pointerId,x:e.clientX,y:e.clientY};});
  book.addEventListener('pointerup',e=>{if(!gesture||e.pointerId!==gesture.id)return;const dx=e.clientX-gesture.x,dy=e.clientY-gesture.y;gesture=null;if(Math.abs(dx)>48&&Math.abs(dx)>1.45*Math.abs(dy)){blockClickUntil=performance.now()+500;setPage(dx<0?2:1);}});
  book.addEventListener('pointercancel',()=>gesture=null);
  book.addEventListener('click',e=>{if(performance.now()<blockClickUntil){e.preventDefault();e.stopImmediatePropagation();}},true);
  // 既存HTML・名前設定を維持し、ひとこと欄だけ追加する。
  const commentToggle=document.createElement('button');
  commentToggle.type='button';commentToggle.id='creator-comment-toggle';
  commentToggle.className='creator-comment-toggle';
  commentToggle.setAttribute('aria-controls','creator-comment-panel');
  const commentPanel=document.createElement('section');
  commentPanel.id='creator-comment-panel';commentPanel.className='creator-comment-panel';
  const commentHeading=document.createElement('h3');
  commentHeading.textContent='― 制作者よりひとこと ―';
  const commentText=document.createElement('p');
  commentText.id='creator-comment-text';
  commentPanel.append(commentHeading,commentText);
  $('creator-close').before(commentToggle,commentPanel);
  function setCommentOpen(open){
    commentPanel.hidden=!open;
    commentToggle.textContent=open?'ひとことを閉じる ▴':'ひとことを見る ▾';
    commentToggle.setAttribute('aria-expanded',String(open));
  }
  function readCreator(key){
    const value=window.GORAKUJOU_CREATORS?.[key];
    const name=typeof value==='string'?value:value?.name;
    const comment=typeof value==='object'&&value!==null?value.comment:undefined;
    return {name:String(name||'').trim()||'制作者名は準備中です',comment:String(comment||'').trim()||'コメントは準備中です。'};
  }
  setCommentOpen(false);
  commentToggle.addEventListener('click',()=>{window.GorakujouSE?.play('click');setCommentOpen(commentPanel.hidden);});
  dlg.addEventListener('close',()=>setCommentOpen(false));
  document.querySelectorAll('[data-creator]').forEach(btn=>btn.addEventListener('click',()=>{
    window.GorakujouSE?.play('click');const key=btn.dataset.creator, creator=readCreator(key);
    $('creator-game').textContent=titles[key];$('creator-name').textContent=creator.name;
    commentText.textContent=creator.comment;setCommentOpen(false);
    if(!dlg.open)dlg.showModal();
  }));
  $('creator-close').addEventListener('click',()=>dlg.close());dlg.addEventListener('click',e=>{if(e.target===dlg)dlg.close();});
  window.GorakujouFlyer={getPage:()=>page,setPage,syncSound};setPage(1,false);
})();
