// AR 1.8.4: center capsule plus five evenly spaced capsules around it.
// Existing saved results are preserved; every new play targets a winning capsule.
export function createARLayout({ restoredRank = null, random = Math.random } = {}) {
  const rank = [1,2,3,4].includes(restoredRank) ? restoredRank : 1 + Math.min(2, Math.floor(random()*3));
  const otherRanks = [1,2,3,4,4,4];
  otherRanks.splice(otherRanks.indexOf(rank), 1);
  for(let i=otherRanks.length-1;i>0;i--){
    const j=Math.min(i, Math.floor(random()*(i+1)));
    [otherRanks[i],otherRanks[j]]=[otherRanks[j],otherRanks[i]];
  }
  return [{x:0,z:0,rank}, ...otherRanks.map((r,i)=>{
    const angle=-Math.PI/2+i*2*Math.PI/5;
    return {x:1.08*Math.cos(angle),z:1.08*Math.sin(angle),rank:r};
  })];
}
