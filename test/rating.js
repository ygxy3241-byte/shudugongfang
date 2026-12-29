const assert=require('node:assert/strict'),R=require('../src/rating'),S=require('../src/core'),L=require('../src/logic'),C=require('../src/chain'),bank=require('../src/bank.json');
const {bit}=S,seen=new Set();
let n=0,advanced=0,counts={},rings=0,steps=0;
function checkLinks(s,m,solution){
 const t=S.table(Math.sqrt(m.length));
 for(const path of s.branches||[s.path||[]]){
  for(const [k,p] of path.entries()){
   assert(C.valid(p,m));if(!k)continue;
   const prev=path[k-1],a=prev.a.some(i=>solution[i]===prev.d),b=p.a.some(i=>solution[i]===p.d);
   const strong=!C.truth(k-1,s.startTrue);assert.equal(p.strong,strong);
   assert(strong?a||b:!a||!b);
   if(!strong)assert(C.excludes(p,prev,t));
   else if(p.via==='ALS'){
    const region=p.region;
    assert(region&&S.pop[region.reduce((s,i)=>s|m[i],0)]===region.length+1);
    assert(t.units.some(unit=>region.every(i=>unit.includes(i))));
    for(const v of [prev,p])assert.deepEqual(region.filter(i=>m[i]&bit(v.d)),v.a);
   }else if(p.d===prev.d){
    assert(t.units.some(u=>[...p.a,...prev.a].every(i=>u.includes(i))&&u.filter(i=>m[i]&bit(p.d)).every(i=>p.a.includes(i)||prev.a.includes(i))));
   }else assert(p.a.length===1&&prev.a.length===1&&p.a[0]===prev.a[0]&&m[p.a[0]]===(bit(p.d)|bit(prev.d)));
  }
 }
}
function validate(s,m,solution){
 counts[s.id]=(counts[s.id]||0)+1;steps++;
 assert(s.id!=='search'&&L.coeff[s.id]);assert(s.place||s.cuts.length);
 if(s.place){const [i,d]=s.place;assert.equal(solution[i],d);assert(m[i]&bit(d))}
 for(const [i,d] of s.cuts){assert.notEqual(solution[i],d);assert(m[i]&bit(d))}
 if(s.path)checkLinks(s,m,solution);
}
const examples=require('../src/examples.json');
for(const id of Object.keys(L.coeff).filter(k=>k!=='search')){
 const ex=examples[id];assert(ex,id);
 const items=[ex,...(ex.more||[])];if(L.coeff[id]>=3)assert.equal(items.length,id==='medusa'?7:id==='chainmixed'?4:3);
 for(const e of items){
  const m=S.candidates(S.array(e.p),e.remove),sol=S.solve(e.p).solution;
  validate(e.step,m,sol);assert.equal(e.step.id,id);
  const found=L.analysis(m,sol).find(id);assert(found,'not detected '+id);validate(found,m,sol);
  if(e.step.ring)assert(C.conclusion(e.step.path,m).cuts.length);
 }
}
console.log('Technique examples and redetection verified',Object.keys(examples).length,steps);
if(process.argv.includes('--examples'))process.exit(0);
for(const [level,group] of bank.entries()){
 for(const [p,score] of group){
  const answer=S.solve(p);assert.equal(answer.count,1);assert(!answer.aborted);
  assert(!seen.has(p));seen.add(p);
  const r=R.evaluate(p,answer.solution,(g,m,s)=>validate(s,m,answer.solution));
  assert.equal(r.score,score,p);assert.equal(r.level,level,p);n++;
  if([5,7].includes(level)){assert.equal(r.clues,17);advanced++}
  if(level===7){assert(r.chains>=2||r.chains&&r.longest>5);if(r.counts.ring)rings++}
 }
 console.log(level,group.length,group[0][1],group.at(-1)[1],steps);
}
console.log({n,advanced,rings,steps,counts});
