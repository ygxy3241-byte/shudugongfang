// Extend small drill pools with alternative strategies at trace checkpoints.
// Keep every original drill and avoid offering it twice under one skill.
const fs=require('node:fs'),assert=require('node:assert/strict');
const S=require('../src/core'),L=require('../src/logic'),R=require('../src/rating'),Coach=require('../src/coach');
const bank=require('../src/bank.json'),trails=require('../src/trails.json'),extra=require('../src/extra.json');
const orig=require('../src/focus.json'),dest='scratch/chain-exercises/';
fs.mkdirSync(dest,{recursive:true});
const ids=['chainx','chainxy','chaingroup','cellchain','regionchain','alsxz','alsxy','chainals','blossom','forcing'];
const existing=Object.fromEntries(ids.map(id=>[id,new Set(orig[id].map(n=>bank[Math.floor(n/1000)][n%1000][0]))]));
for(const [k,tier]of Object.entries(extra))for(const [p,r,row]of tier){
  bank[k].push([p,r]);trails.rows[k].push(row);
  for(const [v]of row.slice(1))existing[trails.names[v]]?.add(p);
}
const pools=Object.fromEntries(ids.map(id=>[id,[]]));
const cap=128;
const rows=S.shuffle([7,5,4,3].flatMap(k=>bank[k].map(([p],i)=>({p,k,i}))),S.random('more-chain-practice-106'));
const record=()=>fs.writeFileSync(dest+'extended.json',JSON.stringify(pools));
const seen=new Set();
for(const sparse of [true,false]){
 const max=Object.fromEntries(ids.map(id=>[id,pools[id].length+cap]));
 const full=id=>pools[id].length>=max[id];
 let num=0;
 for(const {p,k,i} of rows){
   const row=trails.rows[k][i];
   if(row.length<=1||(p.replaceAll('0','').length===17)!==sparse)continue;
   const sol=S.solve(p).solution,stages=[];
   R.replay(p,row,trails.names,null,(type,a,m)=>stages.push({n:stages.length+1,type,grid:a.join(''),m:m.slice()}));
   stages.sort((a,b)=>L.coeff[b.type]-L.coeff[a.type]);
   for(const {grid,m,n,type}of stages){
     if(seen.has(grid)||L.coeff[type]<3)continue;
     seen.add(grid);
     const analysis=L.analysis(m);
     for(const id of ids){
       if(full(id)||existing[id].has(p))continue;
       const s=analysis.find(id);
       if(!s||s.cuts.length>12||s.path?.length>15||s.log?.length>15)continue;
       if(id==='chaingroup'&&(!s.path.some(v=>v.a.length>1)||s.cycle))continue;
       if(id==='forcing'&&s.log.length<4)continue;
       if(s.branches&&s.branches.reduce((n,b)=>n+b.length-1,0)>24)continue;
       assert(s.place||s.cuts.length);
       for(const [cell,d] of s.cuts){assert.notEqual(sol[cell],d);assert(m[cell]&S.bit(d))}
       if(s.place)assert.equal(sol[s.place[0]],s.place[1]);
       const remove=S.candidates(S.array(grid)).map((b,j)=>b&~m[j]);
       const c=Coach.build(grid,remove,s);
       assert(c.frames.length>=2&&c.frames.at(-1).final,id);
       pools[id].push([k,i,n]);existing[id].add(p);
     }
     if(ids.every(id=>full(id)||existing[id].has(p)))break;
   }
   if(++num%120===0){record();console.log(sparse?'17':'other',num,ids.map(id=>id+'='+pools[id].length).join(' '))}
   if(ids.every(full))break;
 }
 record();
 console.log('Complete',sparse,num,ids.map(id=>id+'='+pools[id].length).join(' '));
}
