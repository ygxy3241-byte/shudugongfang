// Solve in the same order as the hint button. Verify every deduction.
const S=require('../src/core'),L=require('../src/logic'),assert=require('node:assert/strict');
function profile(p,visit){
  const g=S.array(p),t=S.table(Math.sqrt(g.length)),m=S.candidates(g),sol=S.solve(g);
  assert.equal(sol.count,1);assert(!sol.aborted);
  let left=m.filter(Boolean).length,hidden=0,steps=[];
  while(left){
    const step=L.hint(m,sol.solution);
    const {id,place,cuts,path}=step;
    assert(L.coeff[id],id);
    if(visit)visit(g,m,step,sol.solution);
    if(id.startsWith('h')&&!id.startsWith('hp'))hidden++;
    if(L.coeff[id]>2.3){
      const links=L.linkLength(step);
      steps.push([id,cuts.length,links]);
    }
    if(place){
      const [i,d]=place;
      assert.equal(sol.solution[i],d,p+' '+id);assert(m[i]&S.bit(d));
      g[i]=d;m[i]=0;left--;
      for(const k of t.peers[i])m[k]&=~S.bit(d);
    }else{
      assert(cuts.length);
      for(const [i,d] of cuts){
        if(sol.solution[i]===d||!(m[i]&S.bit(d)))throw Error(JSON.stringify({p,g,m,step}));
        m[i]&=~S.bit(d);
      }
    }
    if(id==='search')break;
  }
  return {p,hidden,steps};
}
module.exports=profile;
if(require.main===module){
  const fs=require('node:fs'),[source,dest,limit]=process.argv.slice(2);
  const lines=fs.readFileSync(source,'utf8').trim().split(/\r?\n/).slice(0,Number(limit)||Infinity);
  const seen=fs.existsSync(dest)?new Set(fs.readFileSync(dest,'utf8').trim().split('\n').filter(Boolean).map(s=>JSON.parse(s).p)):new Set();
  let start=Date.now(),n=0;
  for(const line of lines){
    const p=line.match(/[0-9]{81}/)?.[0];if(!p||seen.has(p))continue;
    seen.add(p);const r=profile(p);fs.appendFileSync(dest,JSON.stringify(r)+'\n');
    if(++n%100===0)console.log(n,(Date.now()-start)/1000);
  }
}
