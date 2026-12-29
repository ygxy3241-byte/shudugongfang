const S=require('../src/core'),L=require('../src/logic'),C=require('../src/chain'),ex=require('../src/examples.json'),assert=require('node:assert/strict');
const counts={};let n=0, rings=0;
for(const e of Object.values(ex).flatMap(o=>[o,...o.more||[]])){
 const m=S.candidates(S.array(e.p),e.remove),sol=S.solve(e.p).solution;
 const engine=L.analysis(m,sol);
 function check(s){
   if(!s)return;
   const err=()=>{throw Error(JSON.stringify({p:e.p,m,s}))};
   if(!s.place&&!s.cuts.length)err();
   if(s.place){const [i,d]=s.place;if(sol[i]!==d||!(m[i]&S.bit(d)))err()}
   for(const [i,d] of s.cuts)if(sol[i]===d||!(m[i]&S.bit(d)))err();
   counts[s.id]=(counts[s.id]||0)+1;
 }
 for(const id of Object.keys(L.coeff))if(id!=='search')check(engine.find(id));
 const step=e.step;
 if(step.ring){
   rings++;
   for(const startTrue of [true,false]){
    const path=startTrue?step.path.slice().reverse():step.path;
    const options={startTrue,als:path.some(v=>v.via==='ALS'),groups:step.id==='groupring'};
    const manual=[path[0]];
    for(const q of path.slice(1)){
     const found=C.moves(manual,m,options).find(w=>C.equal(w,q));
     assert(found,'cannot manually close '+step.id);manual.push(found);
    }
    const r=C.conclusion(manual,m,startTrue);assert(r.ring);
    assert.deepEqual(new Set(r.cuts.map(a=>a.join())),new Set(step.cuts.map(a=>a.join())));
    const automatic=C.findRing(m,{...options,prefix:manual.slice(0,-1)});
    assert(automatic?.ring);check({...automatic,id:'autoRing'});
   }
 }
 n++;
}
console.log(n,rings,Object.keys(counts).length,Object.values(counts).reduce((a,b)=>a+b,0));
console.log(Object.keys(L.coeff).filter(k=>!counts[k]));
