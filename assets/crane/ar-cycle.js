// Time-driven 3D AR sequence, separate from rendering for deterministic tests.
export function createARCycle(opts) {
  const {homeX,homeZ,restY,dropY,targetX,targetZ,targetY,floorY,craneY,onPhase=()=>{}}=opts;
  let phase='horizontal',t=0;
  const f={x:homeX,z:homeZ,y:restY,open:1,held:false,falling:false,px:targetX,py:targetY,pz:targetZ};
  const smooth=u=>{u=Math.max(0,Math.min(1,u));return u*u*(3-2*u);};
  const lerp=(a,b,u)=>a+(b-a)*smooth(u);
  const transition=next=>{phase=next;t=0;onPhase(next);};
  const moveDuration=Math.max(.65,Math.abs(targetX-homeX)/2.4+.25);
  const depthDuration=Math.max(.65,Math.abs(targetZ-homeZ)/2.4+.25);
  const returnDuration=Math.max(.8,Math.hypot(targetX-homeX,targetZ-homeZ)/2.6+.3);
  const heldOffset=targetY-(craneY+dropY);
  let releaseY=0;
  onPhase(phase);
  function tick(dt){
    t+=Math.max(0,Math.min(.1,Number(dt)||0));
    switch(phase){
      case 'horizontal':f.x=lerp(homeX,targetX,t/moveDuration);if(t>=moveDuration){f.x=targetX;transition('depth');}break;
      case 'depth':f.z=lerp(homeZ,targetZ,t/depthDuration);if(t>=depthDuration){f.z=targetZ;transition('ready');}break;
      case 'descending':f.y=lerp(restY,dropY,t/1.45);if(t>=1.45){f.y=dropY;transition('closing');}break;
      case 'closing':f.open=lerp(1,.02,t/.72);if(t>=.72){f.open=.02;f.held=true;transition('ascending');}break;
      case 'ascending':f.y=lerp(dropY,restY,t/1.35);if(t>=1.35){f.y=restY;transition('returning');}break;
      case 'returning':f.x=lerp(targetX,homeX,t/returnDuration);f.z=lerp(targetZ,homeZ,t/returnDuration);if(t>=returnDuration){f.x=homeX;f.z=homeZ;transition('releasing');}break;
      case 'releasing':f.open=lerp(.02,1,t/.65);if(t>=.65){f.open=1;f.held=false;f.falling=true;f.px=homeX;f.pz=homeZ;releaseY=craneY+restY+heldOffset;f.py=releaseY;transition('falling');}break;
      case 'falling':f.py=releaseY-4.9*t*t;if(f.py<=floorY-.7){f.py=floorY-.7;transition('done');}break;
    }
    if(f.held){f.px=f.x;f.pz=f.z;f.py=craneY+f.y+heldOffset;}
    return {...f,phase};
  }
  function grab(){if(phase!=='ready')return false;transition('descending');return true;}
  return {tick,grab,get phase(){return phase;}};
}
