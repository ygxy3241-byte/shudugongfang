/* Extract real exercise positions by replaying deductions. Existing basic
 * exercises stay stable, additional positions are independently rediscovered. */
const S=require('../src/core'),L=require('../src/logic'),R=require('../src/rating');
const fs=require('node:fs'),assert=require('node:assert/strict');
const original=JSON.parse(fs.readFileSync(process.argv[2]||'src/examples.json'));
const t=S.table(),out={};
const pending=new Map();
for(const id of Object.keys(L.coeff)){
  if(id==='search')continue;
  const e=original[id];
  const fresh=['fin2','fin3','fin4','chainals','chainx','chainxy','cycle','chainmixed','chaingroup','forcing'].includes(id);
  out[id]=e&&!fresh&&(L.coeff[id]<3||id==='hp2')?[{p:e.p,step:e.step,remove:e.remove}]:[];
  pending.set(id,L.coeff[id]>=3?3:1);
  if(out[id].length>=pending.get(id))pending.delete(id);
}
function save(id,g,m,s,sol){
  if(!s||s.cuts.length>14||!s.place&&!s.cuts.length||s.id!==id)return;
  if(s.path&&s.path.length>15||s.log&&s.log.length<3||s.log&&s.log.length>15)return;
  if(s.branches&&s.branches.some(a=>a.length>13))return;
  if(s.place)assert.equal(sol[s.place[0]],s.place[1]);
  for(const [i,d] of s.cuts){assert.notEqual(sol[i],d);assert(m[i]&S.bit(d))}
  const p=g.join('');if(out[id].some(e=>e.p===p))return;
  const removed=S.candidates(g).map((b,i)=>b&~m[i]);
  const r={p,remove:removed.some(Boolean)?removed:undefined,step:s};
  assert.equal(S.solve(p).count,1);
  out[id].push(r);
  if(out[id].length>=pending.get(id))pending.delete(id);
}
function snapshot(){
 const data={};
 for(const [k,a] of Object.entries(out)){
   if(a.length)data[k]={...a[0],...(a.length>1?{more:a.slice(1)}:{})};
 }
 fs.writeFileSync('scratch/curated-examples.json',JSON.stringify(data));
}
const files=process.argv.slice(3),all=(files.length?files:['src/bank.json']).map(f=>{
 if(f.endsWith('.json'))return JSON.parse(fs.readFileSync(f)).flat().map(a=>a[0]).filter(s=>s.length===81);
 return fs.readFileSync(f,'utf8').trim().split('\n').map(line=>JSON.parse(line).p);
});
const rng=S.random('workshop-curated'),source=S.shuffle(all.flat(),rng);
const visited=new Set();
let count=0;
for(const p of source){
 const sol=S.solve(p).solution;
 let seen=new Set(),n=0;
 R.evaluate(p,sol,(g,m,step)=>{
   if(!pending.size||seen.size>=3)return;
   const basic=L.coeff[step.id]<=2.3;
   if(basic&&m.filter(Boolean).length>22)return;
   if(!basic&&n++>5)return;
   const a=L.analysis(m,sol);
   for(const id of S.shuffle([...pending.keys()],rng)){
     if(seen.size>=3||visited.has(g.join('')))break;
     if(count<600&&rng()>.35)continue;
     if(seen.has(id)||basic&&!['bug','bug2','ur3','direct3','sky3'].includes(id))continue;
     if(id==='forcing'&&n>1&&step.id!=='forcing')continue;
     const s=step.id===id?step:a.find(id);
     if(!s)continue;
     if(id==='ring'&&s.cuts.length>5||s.cuts.length>9)continue;
     if(id==='chaingroup'&&s.path.some(v=>v.a.length>2))continue;
     if(s.path&&new Set(s.path.map(v=>v.d+'-'+v.a.join('.'))).size<s.path.length-(s.cycle?1:0))continue;
     if(id==='cycle'&&s.path.length<6)continue;
     if(id==='bicycle'&&s.path.length>9)continue;
     if((id==='alsxy'||id==='chainals')&&s.focus.length>10)continue;
     if(s.branches){s.branches.sort((a,b)=>b.length-a.length);s.path=s.branches[0]}
     if(['ring','bicycle','chainmixed','forcex','ringy','ringx','chainxy','chainx'].includes(id)&&s.path.length<6)continue;
     if(id==='ring'&&s.path.length<9)continue;
     if(id==='chaingroup'&&(!s.path.some(v=>v.a.length>1)||s.path.length<6))continue;
     if(id==='alsxy'&&s.path.filter(v=>v.region?.length>1).length<2)continue;
     if(id==='chainals'&&s.path.filter(v=>v.region?.length>1).length<2)continue;
     if(id==='ate'&&s.cases.length>16)continue;
     if(id==='blossom'&&s.regions.length<3)continue;
     if((id==='cellchain'||id==='regionchain')&&!s.branches.some(v=>v.length>=4))continue;
     save(id,g,m,s,sol);seen.add(id);visited.add(g.join(''));
   }
 });
 if(++count%25===0){snapshot();console.log(count,[...pending.keys()].map(k=>k+':'+out[k].length).join(' '))}
 if(!pending.size||count>2200)break;
}
snapshot();console.log('Completed',count,Object.keys(out).length,[...pending.keys()]);
