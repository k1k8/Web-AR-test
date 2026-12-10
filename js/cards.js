// 5種類の鑑賞用演出。ARとプレビューで共通のタイムライン。
const clamp=n=>Math.max(0,Math.min(1,n));
const ease=n=>{n=clamp(n);return n*n*(3-2*n)};
const mix=(a,b,t)=>a+(b-a)*t;
export function cardRun(id,random=Math.random){return {id,choice:random()<.5?0:1};}
export function cardFrame(run,t){
 const cards=[];let message='',win=false;
 const add=(key,label,x,y,face=true,turn=face?0:Math.PI,color='',scale=1,tilt=0,lift=0)=>cards.push({key,label,x,y,face,turn,color,scale,tilt,lift});
 const p=(a,b)=>ease((t-a)/(b-a));const move=(a,b,x,y)=>mix(x,y,p(a,b));
 switch(run.id){
 case 'oldmaid':{
  const pick=run.choice;win=t>=8.6;
  message=t<2?'最後の２人。相手の手札は２枚':t<4.2?'ジョーカーを引くな…！':t<6.8?'運命の一枚を引く…':t<8.6?'Ａがそろった！': 'ペア成立！ ババ抜き勝利！';
  const f=p(5.1,6.8);
  add('hand','A♦',move(7,8.6,0,-.135),move(7,8.6,-.23,-.02),true,0,'',.79,0,.03);
  for(let i=0;i<2;i++){
   const x=i?.21:-.21,selected=i===pick;
   const px=selected?move(7,8.6,move(4.2,5.1,x,0),.135):move(8.6,9.4,x,i?.32:-.32);
   const py=selected?move(7,8.6,move(4.2,5.1,.15,.07),-.02):move(8.6,9.4,.15,.23);
   const flip=selected?f:p(9.2,10.2);
   add('c'+i,selected?'A♥':'JOKER',px,py,flip>.5,Math.PI*(1-flip),'',selected?move(4.2,5.1,.96,1.05):move(8.6,9.4,.96,.55),0,selected?.10:.01);
  }break;
 }
 case 'revolution':{
  win=t>=6.7;
  message=t<2.5?'同じ数字が４枚そろった！':t<6.7?'４枚を一斉に出す！':t<9?'革命！！ 強さが逆転！':'３が強く、２が弱くなる！';
  for(let i=0;i<4;i++){const x=(i-1.5)*.205;add('r'+i,'3'+['♠','♥','♣','♦'][i],x,move(2.7+i*.25,4.3+i*.25,-.19,.10),true,0,'',.91,move(3,5,(i-1.5)*.10,0),win?.035+.012*Math.sin((t-6.7)*2+i):.02);}
  if(t>=8.8){add('strong','3♥',-.14,-.22,true,0,'',.68,-.1,.06);add('weak','2♠',.14,-.22,true,0,'',.68,.1,.06);}
  break;
 }
 case 'sevens':{
  win=t>=7;
  message=t<2.5?'７を中心にカードが並ぶ':t<4?'残りはハートの９、あと１枚！':t<7?'８の隣に９を置く…':'最後の１枚！ 七並べあがり！';
  // 他の３列を含む盤面。９♥だけ空いている位置に最後の手札を置く。
  const suits=['♥','♠','♦','♣'];
  for(let row=0;row<4;row++)for(let col=0;col<4;col++){
   if(row===0&&col===3)continue;
   if(row===2&&col===3||row===3&&col===0)continue;
   add('s'+row+'-'+col,(6+col)+suits[row],-.32+col*.145,.23-row*.153,true,0,'',.49,0,.012);
  }
  add('last','9♥',move(4,7,.32,.115),move(4,7,-.20,.23),true,0,'',move(4,7,.82,.49),move(4,7,.18,0),move(4,7,.12,.02));
  break;
 }
 case 'uno':{
  win=t>=6.8;
  message=t<2.6?'UNO！ 手札はあと１枚！':t<6.8?'赤の７に赤の３を重ねる…':'最後の１枚！ UNO あがり！';
  add('base','7',-.12,.09,true,0,'#b32f27',1,-.10,.012);
  add('u','3',move(3.2,6.8,.29,-.04),move(3.2,6.8,-.20,.08),true,0,'#b32f27',1,move(3.2,6.8,.18,.08),.075);
  break;
 }
 case 'unoDraw':{
  // 重ね出しを許可するローカルルール：2+2+4+4=12枚。
  const items=[['+2','#b32f27'],['+2','#b32f27'],['+4','#242c37'],['+4','#242c37']];
  const times=[1.2,2.8,4.4,6.0];
  let total=0;for(let i=0;i<4;i++)if(t>=times[i]+.65)total+=i<2?2:4;
  const count=Math.min(12,Math.max(0,Math.floor((t-8)/.33)+1));
  message=t<1.2?'ローカルルール：ドロー札の重ね出し':t<7.9?(total?`ドロー連鎖！！ 合計 ＋${total}`:'最初の＋２が来た！'):t<12?`＋１２枚！ 山札から ${count} / 12 枚`: '１２枚引くことに…！';
  add('base','5',-.30,.19,true,0,'#b32f27',.76,-.12,.012);
  for(let i=0;i<4;i++)if(t>=times[i]){
   const [label,color]=items[i];const d=p(times[i],times[i]+.65);
   add('draw'+i,label,mix(.32,-.31+i*.09,d),mix(-.17,.18-i*.035,d),true,0,color,.81,mix(.3,(i-1.5)*.14,d),.025+i*.016);
  }
  if(t>=7.7){
   add('deck','',.31,.21,false,Math.PI,'',.66,.06,.01);
   for(let i=0;i<12;i++){
    const start=8+i*.33;if(t<start)continue;
    const d=p(start,start+.42),x=-.32+(i%6)*.128,y=i<6?-.105:-.24;
    add('hand'+i,'',mix(.31,x,d),mix(.21,y,d),false,Math.PI,'',.52,mix(.06,(i%6-2.5)*.035,d),.015+(i%6)*.002+(1-d)*.07);
   }
  }
  break;
 }
 }
 return {cards,message,win};
}
function rounded(ctx,x,y,w,h,r){ctx.beginPath();ctx.moveTo(x+r,y);ctx.arcTo(x+w,y,x+w,y+h,r);ctx.arcTo(x+w,y+h,x,y+h,r);ctx.arcTo(x,y+h,x,y,r);ctx.arcTo(x,y,x+w,y,r);ctx.closePath();}
export function paintCard(ctx,label,face,color){
 const w=ctx.canvas.width,h=ctx.canvas.height;ctx.clearRect(0,0,w,h);ctx.save();rounded(ctx,1,1,w-2,h-2,13);ctx.clip();const g=ctx.createLinearGradient(0,0,w,h);g.addColorStop(0,'#fff3d3');g.addColorStop(1,'#d9b983');ctx.fillStyle=g;ctx.fillRect(0,0,w,h);ctx.strokeStyle='#783126';ctx.lineWidth=5;rounded(ctx,7,7,w-14,h-14,9);ctx.stroke();ctx.lineWidth=2;rounded(ctx,14,14,w-28,h-28,6);ctx.stroke();
 if(!face){ctx.fillStyle='#80251e';rounded(ctx,20,20,w-40,h-40,6);ctx.fill();ctx.save();rounded(ctx,20,20,w-40,h-40,6);ctx.clip();ctx.strokeStyle='#e7c88a';ctx.lineWidth=2;for(let y=22;y<h;y+=29)for(let x=20;x<w;x+=29){ctx.beginPath();ctx.moveTo(x,y-12);ctx.lineTo(x+12,y);ctx.lineTo(x,y+12);ctx.lineTo(x-12,y);ctx.closePath();ctx.stroke();}ctx.restore();ctx.fillStyle='#80251e';ctx.strokeStyle='#edcb91';ctx.beginPath();ctx.arc(w/2,h/2,34,0,Math.PI*2);ctx.fill();ctx.stroke();ctx.fillStyle='#f9e9c4';ctx.font='36px serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText('◆',w/2,h/2);ctx.restore();return;}
 if(color){ctx.fillStyle=color;rounded(ctx,18,18,w-36,h-36,8);ctx.fill();ctx.save();ctx.translate(w/2,h/2);ctx.rotate(-.45);ctx.fillStyle='#fff0cc';ctx.beginPath();ctx.ellipse(0,0,57,90,0,0,Math.PI*2);ctx.fill();ctx.fillStyle=color;ctx.font=`bold ${label.length>1?68:98}px sans-serif`;ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(label,0,0,108);ctx.restore();ctx.fillStyle='#fff0cc';ctx.textAlign='left';ctx.font='bold 26px sans-serif';ctx.fillText(label,25,48);ctx.save();ctx.translate(w,h);ctx.rotate(Math.PI);ctx.fillText(label,25,48);ctx.restore();ctx.restore();return;}
 ctx.fillStyle=/[♥♦]/.test(label)?'#a12622':'#263b30';ctx.textAlign='center';ctx.textBaseline='middle';if(label==='JOKER'){ctx.font='bold 33px serif';ctx.fillText('JOKER',w/2,h*.30);ctx.font='94px serif';ctx.fillText('★',w/2,h*.61);}else{const rank=label.slice(0,-1),suit=label.slice(-1);const corner=()=>{ctx.font='bold 30px serif';ctx.fillText(rank,29,35);ctx.font='28px serif';ctx.fillText(suit,29,65);};corner();ctx.save();ctx.translate(w,h);ctx.rotate(Math.PI);corner();ctx.restore();ctx.font='bold 47px serif';ctx.fillText(rank,w/2,h*.36);ctx.font='104px serif';ctx.fillText(suit,w/2,h*.64);}ctx.restore();
}
