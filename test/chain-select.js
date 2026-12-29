// Select three increasingly long examples per new shape, seven distinct
// Medusa witnesses. The old example numbers are part of the save format.
const fs=require('node:fs'),assert=require('node:assert/strict');
const S=require('../src/core'),L=require('../src/logic'),R=require('../src/rating');
const dir='scratch/chain-exercises/',read=f=>JSON.parse(fs.readFileSync(f,'utf8'));
const base=read('src/examples.json'),raw=read(dir+'samples.json');
const used=new Set(Object.entries(base).filter(([id])=>!Object.hasOwn(L.patterns.titles,id)).flatMap(([,v])=>[v,...v.more||[]].map(o=>o.p)));
const selected={};
function extraMedusa(){
  // Rule 1 is very rare in the shorter proofs of the 17-clue positions.
  let best=null;
  const bank=require('../src/bank.json'),rows=require('../src/trails.json'),extra=require('../src/extra.json');
  for(const [i,tier] of Object.entries(extra))for(const [p,score,row]of tier){bank[i].push([p,score]);rows.rows[i].push(row)}
  for(const k of [4,7,5,3])for(const [i,[p]] of bank[k].entries()){
    R.replay(p,rows.rows[k][i],rows.names,null,(_,a,m)=>{
      if(m.filter(v=>S.pop[v]===2).length<2)return;
      const step=L.analysis(m).byShape('medusa',{rule:1});
      if(step&&(!best||step.lines.length<best.step.lines.length))best={p:a.join(''),step,remove:S.candidates(a).map((v,j)=>v&~m[j])};
    });
    if(best&&best.step.lines.length<8)return best;
  }
  return best;
}
raw.medusa[0]??=fs.existsSync(dir+'same-cell.json')?read(dir+'same-cell.json'):extraMedusa();
// An older course can already be using a position for another deduction.
for(const [j,item] of raw.medusa.entries())if(used.has(item.p)){
  const choices=Object.values(raw).flat().filter(e=>!used.has(e.p)&&!raw.medusa.some(v=>e.p===v.p));
  const hits=choices.map(({p,remove})=>({p,remove,step:L.analysis(S.candidates(S.array(p),remove)).byShape('medusa',{rule:j+1})}))
    .filter(e=>e.step).sort((a,b)=>a.step.lines.length-b.step.lines.length);
  assert(hits[0]);raw.medusa[j]=hits[0];
}
function choose(id,items){
  const out=[];
  for(const {p,remove,step} of items){
    if(used.has(p))continue;
    const sol=S.solve(p);assert.equal(sol.count,1);assert(!sol.aborted);
    const m=S.candidates(S.array(p),remove);
    const engine=L.analysis(m),found=id==='medusa'?engine.byShape(id,{rule:step.rule}):engine.find(id);
    assert.deepEqual(JSON.parse(JSON.stringify(found)),step);
    assert(m.every((v,i)=>v===0||v&S.bit(sol.solution[i])));
    if(step.place)assert.equal(sol.solution[step.place[0]],step.place[1]);
    for(const [i,d] of step.cuts)assert(sol.solution[i]!==d&&m[i]&S.bit(d));
    used.add(p);out.push({p,remove:remove.some(Boolean)?remove:undefined,step});
  }
  assert.equal(out.length,id==='medusa'?7:3,id);
  selected[id]={...out[0],more:out.slice(1)};
  console.log(id,out.map(v=>v.step.path?.length-1||v.step.lines?.length),out.map(v=>v.step.cuts.length));
}
choose('medusa',raw.medusa);
for(const id of ['remote','chainsame','chaindouble','chaindiff','loopweak','loopstrong','loopturn','groupring','groupcycle','alsring','alscycle']){
  const want=id==='remote'?[4,6,8]:id.endsWith('ring')?[6,8,10]:id==='loopturn'?[7,9,11]:[5,7,9];
  const list=[];
  for(const k of want){
    const quality=({len,step})=>{
      const n=step.path?new Set(step.path.map(v=>v.d)).size:0;
      const bonus=(id==='chainsame'||id==='chaindiff')&&n>2?5:0;
      const penalty=id==='remote'&&step.cuts.length===1?2:id==='loopstrong'&&(step.path[1].via==='格内'||step.path.at(-1).via==='格内')?2:0;
      return bonus-penalty-3*Math.abs(len-k)-.15*Math.abs(step.cuts.length-2);
    };
    const q=raw[id].filter(e=>!used.has(e.p)&&!list.some(v=>v.p===e.p)).sort((a,b)=>quality(b)-quality(a))[0];
    assert(q,id);list.push(q);
  }
  choose(id,list.sort((a,b)=>a.len-b.len));
}
fs.writeFileSync(dir+'examples.json',JSON.stringify({...base,...selected}));
