const assert=require('node:assert/strict'),R=require('../src/rating'),S=require('../src/core'),L=require('../src/logic');
const bank=require('../src/bank.json'),trails=require('../src/trails.json'),packs=require('../src/focus.json');
const index={};let total=0,drills=0,peak=0;
for(const [k,tier] of bank.entries())for(const [i,[p,score]] of tier.entries()){
  if(k===6)continue;
  const row=trails.rows[k][i],info=R.unpack(p,row,trails.names);
  assert.equal(info.score,score);assert.equal(info.level,k);
  const answer=S.solve(p).solution,actual=R.replay(p,row,trails.names,null,(id,a,m,codes)=>{
    for(const v of codes){
      const ix=Math.floor((Math.abs(v)-1)/9),d=(Math.abs(v)-1)%9+1;
      assert(m[ix]&S.bit(d));
      assert.equal(v<0,answer[ix]===d);
    }
  });
  assert.equal(actual,answer.join(''));total++;peak=Math.max(peak,score);
  if(k!==5&&k!==7)continue;
  for(const id of Object.keys(info.counts))if(L.coeff[id]>=6.1){
    (index[id]??=[]).push(1000*k+i);
    const stage=R.replay(p,row,trails.names,id);assert(stage);
    const m=S.candidates(S.array(stage.p),stage.remove);
    const hint=L.hint(m,answer);assert.equal(hint.id,id);drills++;
  }
}
assert.deepEqual(index,packs);
console.log({total,drills,peak});
