// Rebuild compact, offline human-solver traces. The app checks the current
// position and replays recorded eliminations only for matching source grids.
const S=require('../src/core'),L=require('../src/logic'),R=require('../src/rating'),fs=require('node:fs');
const assert=require('node:assert/strict'),bank=require('../src/bank.json');
const names=Object.keys(L.coeff),rows=[],packs={};
function cache(p,score,k,index){
 if(k===6)return null;
 const answer=S.solve(p),steps=[];
 assert.equal(answer.count,1);assert(!answer.aborted);
 const info=R.evaluate(p,answer.solution,(_,m,s)=>{
  assert.notEqual(s.id,'search');
  const code=([i,d])=>9*i+d;
  if(s.place)assert.equal(answer.solution[s.place[0]],s.place[1]);
  for(const [i,d] of s.cuts)assert.notEqual(answer.solution[i],d);
  if(L.coeff[s.id]<=2.3)return;
  steps.push([names.indexOf(s.id),L.linkLength(s),...(s.place?[-code(s.place)]:s.cuts.map(code))]);
 });
 assert.equal(info.score,score);assert.equal(info.level,k);
 if(k===5||k===7){
  for(const id of Object.keys(info.counts))if(L.coeff[id]>=6.1)(packs[id]??=[]).push(k*1000+index);
 }
 return [info.hidden,...steps];
}
for(const [k,group] of bank.entries()){
 rows.push(group.map(([p,score],i)=>cache(p,score,k,i)));
 console.log('Cached',k,group.length);
}
fs.writeFileSync('src/trails.json',JSON.stringify({names,rows}));
fs.writeFileSync('src/focus.json',JSON.stringify(packs));
