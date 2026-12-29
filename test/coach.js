const assert=require('node:assert/strict');
const S=require('../src/core'),L=require('../src/logic'),C=require('../src/chain'),Coach=require('../src/coach'),examples=require('../src/examples.json');
const covered=new Set(),count={examples:0,examplesFrames:0,guides:0,frames:0,questions:0};
function check(ex,solution){
 const {p,step:s,remove}=ex,initial=S.array(p),t=S.table(Math.sqrt(p.length)),m=S.candidates(initial,remove);
 const desc=s.id+' '+p,prev=JSON.stringify(ex);
 const c=Coach.build(p,remove,s);
 assert.equal(prev,JSON.stringify(ex),'must not write puzzle or proof');
 assert.equal(c.id,s.id);assert(c.frames.length>=2);assert(c.frames.at(-1).final);
 assert.deepEqual(c.frames.at(-1).cuts,s.cuts);
 assert.deepEqual(c.frames.at(-1).place,s.place);
 if(s.place)assert.equal(solution[s.place[0]],s.place[1]);
 for(const [i,d] of s.cuts)assert.notEqual(solution[i],d);
 for(const f of c.frames){
   const board=f.board||initial,mm=f.board?S.candidates(board,remove):m;
   const ctx=desc+' / '+f.title+' / '+f.text;
   assert(f.text.length&&f.title.length&&f.why.length,ctx);
   assert(!/undefined|NaN|null|\[object |第 0 宫|落在 。|第 -/.test([f.why,f.title,f.text].join('')),ctx+' '+f.why);
   if(!f.final)assert(!f.cuts.length&&!f.place,ctx);
   if(f.unit!=null)assert(t.units[f.unit],ctx);
   for(const i of [...f.focus,...(f.regions||[]).flat()])assert(t.cells.includes(i),ctx+' '+i);
   for(const [i,d] of [...f.marks,...(f.alt||[]),...f.cuts])assert(mm[i]&S.bit(d),ctx+' bad mark '+t.coord(i)+'='+d);
   if(f.board)initial.forEach((d,i)=>{if(d)assert.equal(board[i],d)});
   if(f.conflict){
     if(f.unit==null)assert(f.conflict.some(i=>!board[i]&&!mm[i]));
     else assert(t.nums.some(d=>t.units[f.unit].every(i=>board[i]!==d&&!(mm[i]&S.bit(d)))));
   }
   if(f.question){count.questions++;assert(f.question.answers[f.question.correct])}
   if(f.path)for(let k=1;k<f.path.length;k++){
     const node=f.path[k],u=f.path[k-1];
     assert.equal(!!C.truth(k,f.startTrue),node.strong,ctx);
     if(!node.strong)assert(C.excludes(node,u,t),ctx);
     else if(node.via==='ALS'){
       const set=node.region;
       const pool=set.reduce((b,i)=>b|m[i],0);
       assert.equal(S.pop[pool],set.length+1,ctx);
       for(const v of [u,node])assert.deepEqual(set.filter(i=>m[i]&S.bit(v.d)),v.a,ctx);
     }else if(node.d!==u.d){
       assert.equal(u.a[0],node.a[0]);assert.equal(S.pop[m[u.a[0]]],2);
     }else{
       const items=node.a.concat(u.a);
       assert(t.units.some(unit=>unit.filter(i=>m[i]&S.bit(u.d)).length===items.length&&items.every(i=>unit.includes(i))),ctx);
       if(f.path.length===2)assert.notEqual(f.unit,undefined,ctx);
     }
   }
   count.frames++;
 }
 covered.add(s.id);count.guides++;return c;
}
for(const [id,v] of Object.entries(examples)){
 for(const ex of [v,...v.more||[]]){
   const sol=S.solve(ex.p).solution;
   count.examplesFrames+=check({p:ex.p,step:ex.step,remove:ex.remove},sol).frames.length;count.examples++;
   if(process.env.SCAN){
     const m=S.candidates(S.array(ex.p),ex.remove),engine=L.analysis(m,sol);
     for(const type of Object.keys(examples)){
       const step=engine.find(type);
       if(step)check({p:ex.p,step,remove:ex.remove},sol);
     }
   }
 }
}
assert.equal(covered.size,78);
const p='900800700080060050004003000800000020070020500000600001300900000010070005008004600';
const sol=S.solve(p).solution,base=S.array(p),mm=S.candidates(base);
const step=L.nested(mm,sol);
assert(step&&step.trials.length===2);
const deep=check({p,step},sol);
assert.equal(deep.frames.filter(f=>f.conflict).length,2);
assert.deepEqual(step.cuts,[[21,2]]);
check({p,step:L.fallback(mm,sol)},sol);
const sample=S.sample,ms=S.candidates(S.array(sample));
for(const pair of L.findPairs(ms))check({p:sample,step:pair},S.solve(sample).solution);
if(process.env.BANK){
 const Rating=require('../src/rating'),trails=require('../src/trails.json'),bank=require('../src/bank.json');
 let n=0;
 for(const [k,tier]of bank.entries())for(const [j,[p]]of tier.entries()){
  const sol=S.solve(p).solution;
  if(k===6){
   const step=L.hint(S.candidates(S.array(p)),sol);check({p,step},sol);continue;
  }
  Rating.replay(p,trails.rows[k][j],trails.names,null,(id,a,m)=>{
    const step=L.hint(m,sol);assert.equal(step?.id,id,p);
    if(step)check({p:a.join(''),remove:S.candidates(a).map((b,i)=>b&~m[i]),step},sol);
    else throw Error('missing step '+id);
  });
  if(++n%500===0)console.log('Checked',n,count.frames);
 }
}
console.log({techniques:covered.size,deepFrames:deep.frames.length,...count});
