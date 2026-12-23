const A=require('node:assert/strict'),S=require('../src/core'),C=require('../src/chain'),L=require('../src/logic'),bank=require('../src/bank.json');
const {bit,digits,candidates,array,solve}=S;
const seed=S.array(S.sample), m0=candidates(seed);
A.equal(solve(seed).count,1); A.equal(seed.filter(Boolean).length,17);
A.equal(solve('0'.repeat(81)).count,2);
A.ok(solve('11'+'0'.repeat(34)).invalid);
A.deepEqual(L.findPairs(m0,[1,2]).map(f=>f.focus).sort(),[[55,62],[55,74]]);
let chain=[C.node(74,1)];const first=C.moves(chain,m0);A.equal(first.length,1);A.deepEqual(first[0].a,[55]);chain.push(first[0]);
A.deepEqual(C.moves(chain,m0).map(v=>C.key(v)).sort(),['1#1','10#1','55#2','55#4','55#6','55#8','55#9','62#1'].sort());
const unique=new Set(), counts={};let moves=0,examples=0;
function validate(step,g,m,sol){
  if(!step)return;
  counts[step.id]=(counts[step.id]||0)+1;
  const err=()=>{console.log(g.join(''),m,sol.join(''),step);throw new Error('Incorrect deduction')};
  if(step.place){
    const [i,d]=step.place;
    if(sol[i]!==d||g[i]||!(m[i]&bit(d)))err();
  }else if(!step.cuts?.length)err();
  for(const [i,d] of step.cuts||[])if(sol[i]===d||g[i]||!(m[i]&bit(d)))err();
  if(step.path){
    for(const path of step.branches||[step.path])for(let x=1;x<path.length;x++){
      const [p,q]=path.slice(x-1,x+1),vp=p.a.some(i=>sol[i]===p.d),vq=q.a.some(i=>sol[i]===q.d);
      const strong=!C.truth(x-1,step.startTrue);
      if(strong!==q.strong||(strong?!vp&&!vq:vp&&vq))err();
    }
  }
  examples++;
}
function test(g,solution,more) {
  const m=candidates(g),t=S.table(Math.sqrt(g.length));
  for(let k=0;k<300&&g.includes(0);k++) {
    const step=L.hint(m,solution); A.ok(step);
    validate(step,g,m,solution);
    if(more&&k%7===0){
      [L.locked(m),L.moreRect(m,2),L.moreRect(m,4),L.emptyRectangle(m),L.wxyz(m),L.coloring(m,"trap"),L.coloring(m,"wrap"),L.fish(m),L.fish(m,3),L.fish(m,4),L.fish(m,2,true),L.fish(m,3,true),L.wing(m,true),L.wing(m),L.wWing(m),L.twoLinks(m),L.uniqueRectangle(m),L.bug(m),
        ...L.subsets(m,2),...L.subsets(m,3),...L.subsets(m,4)].forEach(s=>validate(s,g,m,solution));
      if(k%21===0&&t.n===9) [L.alsxz(m),L.chainHint(m,'mixed'),L.chainHint(m,'xy'),L.chainHint(m,'group'),L.chainHint(m,'als')].forEach(s=>validate(s,g,m,solution));
    }
    moves++;
    if(step.place){
      const [i,d]=step.place;g[i]=d;m[i]=0;
      for(const j of t.peers[i])m[j]&=~bit(d);
    }else for(const [i,d] of step.cuts)m[i]&=~bit(d);
    for(const i of t.cells)A.ok(g[i]===solution[i]||m[i]&bit(solution[i]));
  }
  A.deepEqual(g,solution);
}
test(seed.slice(),solve(seed).solution,true);
for(let level=0;level<bank.length;level++){
  const tier=bank[level];
  for(const [j,[p,r]] of tier.entries()){
    A.ok(!unique.has(p));unique.add(p);const info=solve(p);
    A.equal(info.count,1);A.ok(!info.aborted);A.ok(r>0);
    if(process.env.STRESS||j%10===0||j===tier.length-1)test(array(p),info.solution,j%(process.env.STRESS?11:120)===0);
    if(j%20===0)A.equal(solve(S.transform(p,'day'+j)).count,1);
  }
  console.log(level,tier.length,moves,examples);
}
console.log({unique:unique.size,moves,examples,counts});
