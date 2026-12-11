// Ver.2.0.7: 504教室のシークレット位置に黒い靄を復活。既存の抽選・ズームを維持。
const W=864,H=1156;
const PHOTO=new URL('../assets/images/classroom-504.webp',import.meta.url).href;
const preload=new Image();preload.src=PHOTO;
const spots={
  crane:{label:'クレーンゲーム',points:'657,467 726,473 715,526 649,519',x:686,y:498,zoom:5.0},
  shooting:{label:'シューティングゲーム',points:'730,500 777,507 765,547 716,540',x:746,y:524,zoom:5.0},
  mole:{label:'モグラたたき',points:'836,529 864,536 864,581 817,574',x:842,y:556,zoom:4.8},
  pyonko:{label:'ぴょんこ大戦争',points:'757,573 781,568 794,574 770,580',x:775,y:574,zoom:5.5},
  cards:{label:'トランプ・UNO',points:'41,505 451,489 502,503 470,524 57,535',x:270,y:512,zoom:2.7},
  secret:{label:'？？？',points:'154,580 485,550 536,584 206,623',x:346,y:586,zoom:2.9}
};
export function spotFor(category,game){if(category==='cards'||category==='secret')return category;return game.effect==='crane'?'crane':game.effect==='pyonko'?'pyonko':game.file==='shooting.mp4'?'shooting':game.file==='mole.mp4'?'mole':null;}
export const ROOM_DURATION=6.25;
const STEP_END=4.15, WIN_END=4.95;
const order=['crane','shooting','mole','pyonko','cards','secret'];
const svgNS='http://www.w3.org/2000/svg';
function el(tag,cls,text){const e=document.createElement(tag);if(cls)e.className=cls;if(text)e.textContent=text;return e;}
function svgEl(tag,attrs={}){const e=document.createElementNS(svgNS,tag);for(const [k,v] of Object.entries(attrs))e.setAttribute(k,String(v));return e;}
// 靄は写真と同じ座標系・同じ拡大率で移動。抽選枠は靄の上に描画。
function addSecretFog(svg){
  const defs=svgEl('defs');
  const blur=svgEl('filter',{id:'room207-fog-blur',x:'-25%',y:'-100%',width:'150%',height:'300%','color-interpolation-filters':'sRGB'});
  blur.append(svgEl('feGaussianBlur',{stdDeviation:9}));
  const gradient=svgEl('radialGradient',{id:'room207-fog-gradient'});
  for(const [offset,color,opacity] of [['0%','#29242f',.98],['36%','#100e16',.98],['69%','#050406',.90],['100%','#050406',0]])gradient.append(svgEl('stop',{offset,'stop-color':color,'stop-opacity':opacity}));
  defs.append(blur,gradient);svg.append(defs);
  const fog=svgEl('g',{class:'room207-fog'});
  fog.append(svgEl('polygon',{points:spots.secret.points,fill:'#08070a','fill-opacity':.98,filter:'url(#room207-fog-blur)'}));
  const clouds=svgEl('g',{class:'room207-clouds'});
  for(const [cx,cy,rx,ry,angle] of [[211,594,76,39,-9],[281,586,93,40,-8],[368,580,99,39,-6],[466,573,80,36,-7],[343,604,128,29,-7]]){
    clouds.append(svgEl('ellipse',{cx,cy,rx,ry,fill:'url(#room207-fog-gradient)',transform:`rotate(${angle} ${cx} ${cy})`}));
  }
  fog.append(clouds);svg.append(fog);
}
function css(){if(document.getElementById('room193-style'))return;const s=el('style');s.id='room193-style';s.textContent=`
.room193{position:absolute;inset:0;z-index:4;background:#15100c;display:grid;place-items:center;overflow:hidden;color:#fff2d4;font-family:system-ui,sans-serif;isolation:isolate}
.room193-window{position:absolute;inset:0;overflow:hidden;display:flex;align-items:center;justify-content:center;background:#171310}
.room193-frame{position:relative;width:0;height:0;min-width:0;min-height:0;transform-origin:50% 50%;will-change:transform;flex:none}
.room193-photo,.room193-svg{position:absolute;inset:0;width:100%;height:100%;display:block;object-fit:fill}
.room193-photo{filter:brightness(.80);transition:filter .2s}
.room193-svg{overflow:visible;pointer-events:none}
.room207-fog{pointer-events:none}
.room207-clouds{animation:room207-breathe 2.4s ease-in-out infinite alternate}
@keyframes room207-breathe{from{opacity:.76}to{opacity:1}}
@media(prefers-reduced-motion:reduce){.room207-clouds{animation:none}}
.room193-glow{fill:#ffda5530;stroke:#ffdf7a;stroke-width:4;stroke-linejoin:round;filter:drop-shadow(0 0 6px #ffbe2b) drop-shadow(0 0 13px #ffca55);vector-effect:non-scaling-stroke}
.room193[data-phase=win] .room193-glow,.room193[data-phase=zoom] .room193-glow{fill:#fff1a54d;stroke:#fff5c1;stroke-width:5;filter:drop-shadow(0 0 8px #ffdf5e) drop-shadow(0 0 16px #ffc340)}
.room193[data-secret=true][data-phase=win] .room193-glow,.room193[data-secret=true][data-phase=zoom] .room193-glow{fill:#dfb4ff55;stroke:#f1d1ff;filter:drop-shadow(0 0 8px #c084fc) drop-shadow(0 0 18px #f6cfff)}
.room193-caption{position:absolute;left:12px;right:12px;bottom:max(24px,calc(env(safe-area-inset-bottom) + 16px));z-index:2;text-align:center;pointer-events:none;text-shadow:0 2px 5px #000}
.room193-caption span{display:block;font-size:12px;letter-spacing:.16em;color:#ffe6a7;margin-bottom:7px}
.room193-caption strong{display:inline-block;max-width:100%;background:#251912e8;border:1px solid #d1a75c;border-radius:6px;padding:10px 18px;font-size:clamp(16px,5vw,25px)}
.room193-flash{position:absolute;inset:0;z-index:3;background:#fff;pointer-events:none;opacity:0}
.room193-fail{position:absolute;inset:0;display:grid;place-content:center;text-align:center;padding:25px;background:#292019;color:#fff1d5}
`;document.head.append(s);}
export function createRoomRoulette({stage,category,game,available}){
  const winner=spotFor(category,game);if(!winner)return null;
  css();
  const root=el('div','room193');root.id='room-roulette';root.setAttribute('aria-label','504教室 遊戯抽選');
  const viewport=el('div','room193-window'), frame=el('div','room193-frame');
  const im=el('img','room193-photo');im.alt='学園祭の504教室';im.src=PHOTO;
  const svg=document.createElementNS(svgNS,'svg');svg.setAttribute('viewBox',`0 0 ${W} ${H}`);svg.setAttribute('class','room193-svg');svg.setAttribute('aria-hidden','true');
  addSecretFog(svg);
  const poly=document.createElementNS(svgNS,'polygon');poly.setAttribute('class','room193-glow');svg.append(poly);
  frame.append(im,svg);viewport.append(frame);
  const caption=el('div','room193-caption'), sub=el('span',null,'◆ 御遊戯抽選 ◆'), label=el('strong',null,'何が出るかお楽しみ！');caption.append(sub,label);
  const flash=el('div','room193-flash');root.append(viewport,caption,flash);stage.insertBefore(root,stage.querySelector('.hud'));
  const candidates=order.filter(k=>k===winner||k==='cards'||k==='secret'||available.includes(k));
  // 停止直前まで順送り。最後は既存抽選で決まった場所に必ず停止。
  const delays=[.15,.32,.49,.66,.83,1.0,1.17,1.34,1.51,1.68,1.87,2.08,2.32,2.60,2.92,3.28,3.69];
  const start=(candidates.indexOf(winner)-delays.length+candidates.length*100)%candidates.length;
  const sequence=delays.map((_,i)=>candidates[(start+i)%candidates.length]);
  let last='',phase='',failed=false;const se=key=>window.GorakujouSE?.play(key);
  im.onerror=()=>{failed=true;viewport.replaceChildren(el('div','room193-fail','教室写真を読み込めませんでした。遊戯を抽選しています…'));};
  const reduced=window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  let fw=0,fh=0,vw=0,vh=0;
  const hud=stage.querySelector('.hud');
  // 画面の実寸からHUDと抽選名の領域を除き、写真とSVGを同じ比率で収める。
  const measure=()=>{
    const bounds=root.getBoundingClientRect();
    if(!bounds.width||!bounds.height)return;
    const top=hud?Math.max(0,hud.getBoundingClientRect().bottom-bounds.top+8):8;
    const bottom=Math.max(0,bounds.bottom-caption.getBoundingClientRect().top+8);
    // 極端に低い画面でも表示領域を確保。
    const roomHeight=Math.max(1,bounds.height-top-bottom);
    viewport.style.top=`${Math.min(top,bounds.height-1)}px`;
    viewport.style.bottom=`${Math.max(0,bounds.height-Math.min(top,bounds.height-1)-roomHeight)}px`;
    vw=viewport.clientWidth;vh=viewport.clientHeight;
    const fit=Math.min(vw/W,vh/H);
    fw=W*fit;fh=H*fit;
    frame.style.width=`${fw}px`;frame.style.height=`${fh}px`;
  };
  const observer=typeof ResizeObserver==='function'?new ResizeObserver(measure):null;
  observer?.observe(root);observer?.observe(caption);if(hud)observer?.observe(hud);
  window.addEventListener('resize',measure);window.visualViewport?.addEventListener('resize',measure);
  measure();
  function select(key){if(last===key)return;last=key;poly.setAttribute('points',spots[key].points);label.textContent=spots[key].label;}
  function update(t){
    if(t<STEP_END){if(phase!=='spin'){phase='spin';root.dataset.phase=phase;}
      let i=0;for(let j=0;j<delays.length;j++)if(t>=delays[j])i=j;if(last!==sequence[i]){select(sequence[i]);se('roulette');}
      flash.style.opacity=reduced?'0':String(Math.max(0,.65*(1-t/.24)));return;
    }
    select(winner);root.dataset.secret=String(winner==='secret');
    if(phase==='spin'||!phase){phase='win';se(winner==='secret'?'secret':'decide');root.dataset.phase=phase;sub.textContent='◆ 決定 ◆';label.textContent=category==='secret'?'？？？ な遊戯！':game.name+'！';im.style.filter='brightness(1)';}
    if(t<WIN_END){flash.style.opacity='0';return;}
    if(phase!=='zoom'){phase='zoom';se('zoom');}root.dataset.phase=phase;
    const p=Math.min(1,Math.max(0,(t-WIN_END)/(ROOM_DURATION-WIN_END))),ease=p*p*(3-2*p),s=spots[winner];
    if(!failed&&!reduced){const scale=1+(s.zoom-1)*ease;const clamp=(n,max)=>Math.max(-max,Math.min(max,n));const x=clamp((.5-s.x/W)*fw*scale*ease,Math.max(0,(fw*scale-vw)/2)),y=clamp((.5-s.y/H)*fh*scale*ease,Math.max(0,(fh*scale-vh)/2));frame.style.transform=`translate(${x}px,${y}px) scale(${scale})`;}
    caption.style.opacity=String(1-Math.min(1,p*1.5));
    if(winner==='secret'){flash.style.background='radial-gradient(ellipse at center,#17101e,#050407 68%,#000)';flash.style.opacity=reduced?'0':String(Math.min(1,Math.max(0,(p-.42)/.58)));}
    else flash.style.opacity=reduced?'0':String(Math.max(0,(p-.76)/.24));
  }
  update(0);
  return {update,remove:()=>{observer?.disconnect();window.removeEventListener('resize',measure);window.visualViewport?.removeEventListener('resize',measure);root.remove();},winner};
}
