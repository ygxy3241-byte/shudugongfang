// Independent replay of every alternative in the screenshot puzzle.
// Validate forced moves, full coverage at every fork, and actual contradictions.
const assert=require('node:assert/strict'),S=require('../src/core'),L=require('../src/logic'),Coach=require('../src/coach');
const p='900800700080060050004003000800000020070020500000600001300900000010070005008004600',a=S.array(p),t=S.table(),ex=a.map(()=>0);
const sol=S.solve(a).solution;
let checks=0,branches=0,leaves=0,frames=0,searches=0;
function replay(origin,log,conflict){
 const board=origin.slice();
 for(const [k,[i,d]]of log.entries()){
  const m=S.candidates(board,ex);
  assert(m[i]&S.bit(d));
  if(k>0){
   const cell=S.pop[m[i]]===1;
   const required=t.houses[i].some(u=>t.units[u].filter(j=>m[j]&S.bit(d)).length===1);
   assert(cell||required,'invalid deduction '+board.join('')+' '+t.coord(i)+' '+d);
  }
  board[i]=d;checks++;
 }
 if(conflict){
  const {i,d,unit}=conflict,m=S.candidates(board,ex);
  if(i!=null)assert(!board[i]&&!m[i]);
  else assert(t.units[unit].every(j=>board[j]!==d&&!(m[j]&S.bit(d))));
  leaves++;
 }
 return board;
}
function checkOptions(board,b){
 const m=S.candidates(board,ex);
 const expect=b.i!=null?S.digits[m[b.i]].map(d=>[b.i,d]):t.units[b.unit].filter(i=>m[i]&S.bit(b.d)).map(i=>[i,b.d]);
 assert.deepEqual(b.choices,expect);
}
function walk(c){
 frames+=c.frames.length;
 for(const f of c.frames){
  assert(!/NaN|undefined|null/.test(f.title+f.text+f.why));
  if(!f.sub)continue;
  const r=f.sub.tree;
  branches++;
  const out=replay(f.board,r.log,r.conflict);
  if(r.split){
   checkOptions(out,r.split);
   assert.deepEqual(r.split.choices,r.children.map(sub=>sub.log[0]));
  }else assert(r.conflict);
  const child=Coach.build(f.board,ex,f.sub);
  assert.equal(child.frames.filter(e=>e.sub).length,r.children?.length||0);
  walk(child);
 }
}
let n=0;
while(a.includes(0)){
 assert(++n<240);
 const m=S.candidates(a,ex);let s=L.hint(m,sol);
 if(s.id==='search')s=L.nested(m,sol)||s;
 if(n===1)assert.equal(s.id,'nested');
 const c=Coach.build(a,ex,s);
 if(s.id==='search'){
   searches++;assert(c.frames.some(f=>f.sub));
   for(const f of c.frames)if(f.sub)assert.notEqual(sol[f.sub.tree.log[0][0]],f.sub.tree.log[0][1]);
 }
 if(s.trunk){
  const base=replay(a,s.trunk);
  checkOptions(base,s.split);
  assert.deepEqual(s.split.choices,s.trials.map(trial=>trial.log[0]));
  for(const trial of s.trials)replay(base,trial.log,trial.conflict);
 }
 if(s.log)replay(a,s.log,s.conflict);
 walk(c);
 if(s.place){
   const [i,d]=s.place;assert.equal(sol[i],d);a[i]=d;
 }else for(const [i,d] of s.cuts){assert(sol[i]!==d);ex[i]|=S.bit(d)}
}
assert.deepEqual(a,sol);
console.log('All deductions and forks verified',{hints:n,searches,branches,leaves,checks,frames});
