export const games={original:[{name:'クレーンゲーム',device:'PC',seconds:0,effect:'crane'},{name:'シューティングゲーム',device:'PC',seconds:15,file:'shooting.mp4'},{name:'モグラたたき',device:'PC',seconds:10,file:'mole.mp4'},{name:'ぴょんこ大戦争',device:'スマホ',seconds:9.4,file:'pyonko.mp4',effect:'pyonko'}],cards:[{name:'ババ抜き',seconds:12,id:'oldmaid'},{name:'大富豪・革命',seconds:12,id:'revolution'},{name:'七並べ',seconds:10,id:'sevens'},{name:'UNO・あがり',seconds:10,id:'uno'},{name:'UNO・ドロー連鎖',seconds:15,id:'unoDraw'}]};
// 未配置の動画を抽選対象から除く。ファイルを追加すれば再読み込み時に自動参加。
let readyCache=null,readyAt=0,readyRequest=null;
export async function availableOriginal(fetcher=fetch){
 const cacheable=fetcher===fetch;if(cacheable&&readyCache&&Date.now()-readyAt<45000)return readyCache.slice();if(cacheable&&readyRequest)return readyRequest;
 const req=Promise.all(games.original.map(async g=>{if(g.effect==='crane')return g;const c=new AbortController(),timer=setTimeout(()=>c.abort(),4500);try{const r=await fetcher(`assets/videos/${g.file}`,{method:'HEAD',cache:'no-cache',signal:c.signal});const type=r.headers.get('content-type')||'';return r.ok&&!/text\/html|application\/json/i.test(type)?g:null;}catch{return null;}finally{clearTimeout(timer);}})).then(result=>{const ready=result.filter(Boolean);if(cacheable&&ready.length===games.original.length){readyCache=ready;readyAt=Date.now();}return ready;});
 if(cacheable)readyRequest=req;try{return await req;}finally{if(cacheable)readyRequest=null;}
}
export function choose(category,last,seen,random=Math.random,available=games[category]){const all=available;if(!all.length)return null;let pool=all.filter(g=>!seen.has(g.name));if(!pool.length)pool=all;const different=pool.filter(g=>g.name!==last);if(different.length)pool=different;return pool[Math.floor(random()*pool.length)];}
