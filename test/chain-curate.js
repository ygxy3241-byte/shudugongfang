// Extract alternative, verifiable proof shapes at real stops in existing
// solution traces. Never replace a puzzle, score, historical step or lesson.
const S=require('../src/core'),L=require('../src/logic'),R=require('../src/rating'),C=require('../src/chain');
const bank=require('../src/bank.json'),extra=require('../src/extra.json'),trails=require('../src/trails.json');
const fs=require('node:fs'),assert=require('node:assert/strict');
const random=S.random('chain-course-106'),dest='scratch/chain-exercises/';
fs.mkdirSync(dest,{recursive:true});
for(const [k,tier] of Object.entries(extra))for(const [p,r,row] of tier){
  bank[k].push([p,r]);trails.rows[k].push(row);
}
const ids=[...Object.keys(L.patterns.titles),'cycle','ringx','ringy','bicycle','forcex'];
const pools=Object.fromEntries(ids.map(id=>[id,[]])),samples={},special=Array(8).fill(null);
const rows=S.shuffle([4,5,7].flatMap(k=>bank[k].map(([p,score],i)=>({p,score,k,i}))),random);
const eligible=rows.filter(({k,i})=>trails.rows[k][i].length>1);
const seen=new Set();
function example(id,p,m,s){
  if(id==='medusa'||!L.patterns.titles[id])return;
  if(s.cuts.length>6||s.path&&s.path.length>13)return;
  if(s.path){
    const used=s.path.slice(0,s.cycle?-1:undefined).flatMap(C.ids);
    if(new Set(used).size<used.length)return;
    if(id==='chaindouble'&&s.path[0].d!==s.path.at(-1).d)return;
    if(id==='chaindiff'&&s.cuts.length<2)return;
    if(id==='loopturn'&&s.path[1].via==='格内')return;
    if(id==='loopweak'&&(s.path[1].via==='格内'||s.path.at(-1).via==='格内'))return;
    if(id.includes('als')&&s.path.filter(v=>v.via==='ALS').length>2)return;
    if(id.includes('group')&&s.path.some(v=>v.a.length>2))return;
  }
  const len=s.path?s.path.length-1:s.cells.length;
  const arr=samples[id]??=[];
  if(arr.length>=40||arr.some(row=>row.p===p)||arr.filter(row=>row.len===len).length>=6)return;
  const remove=S.candidates(S.array(p)).map((b,i)=>b&~m[i]);
  arr.push({p,remove,step:s,len});
}
function medusa(p,m,a){
  const remove=S.candidates(S.array(p)).map((b,i)=>b&~m[i]);
  for(let rule=1;rule<=7;rule++){
    if(special[rule]&&special[rule].step.lines.length<=5)continue;
    const s=a.byShape('medusa',{rule});
    if(!s||s.lines.length>16||special[rule]&&special[rule].step.lines.length<=s.lines.length)continue;
    if(special.some(row=>row?.p===p))continue;
    special[rule]={p,remove,step:s};
  }
}
function check(s,m,sol){
  if(s.place)assert.equal(sol[s.place[0]],s.place[1]);
  for(const [i,d] of s.cuts){assert.notEqual(sol[i],d);assert(m[i]&S.bit(d))}
  assert(s.place||s.cuts.length);
}
const count=()=>Object.fromEntries(ids.map(id=>[id,pools[id].length]));
function save(){
  fs.writeFileSync(dest+'pools.json',JSON.stringify(pools));
  fs.writeFileSync(dest+'samples.json',JSON.stringify({...samples,medusa:special.slice(1)}));
}
const CAP=128;
for(const only17 of [true,false]){
  const required=Object.fromEntries(ids.map(id=>[id,pools[id].length+CAP]));
  let num=0;
  const full=id=>pools[id].length>=required[id];
  for(const {p,k,i} of eligible){
    if((p.replaceAll('0','').length===17)!==only17)continue;
    const row=trails.rows[k][i],sol=S.solve(p).solution;
    const done=new Set(),stages=[];
    R.replay(p,row,trails.names,null,(type,board,m)=>{
      stages.push({type,board:board.join(''),m:m.slice(),n:stages.length+1});
    });
    stages.sort((a,b)=>L.coeff[b.type]-L.coeff[a.type]);
    for(const {board,m,n,type} of stages){
      if(seen.has(board)||L.coeff[type]<3)continue;
      seen.add(board);
      const a=L.analysis(m);
      for(const id of ids){
        if(done.has(id)||full(id))continue;
        if(id!=='remote'&&id!=='ringy'&&id!=='medusa'&&L.coeff[type]<4.2)continue;
        const s=a.find(id);if(!s)continue;
        check(s,m,sol);example(id,board,m,s);
        if(id==='medusa'&&num<150)medusa(board,m,a);
        if(s.path&&s.path.length>15||s.cuts.length>14||s.lines?.length>22)continue;
        if(['chaindouble','chaindiff','loopweak','cycle'].includes(id)&&s.path.length<6&&num<340)continue;
        if(id==='chaindouble'&&s.path[0].d!==s.path.at(-1).d&&num<450)continue;
        pools[id].push([k,i,n]);done.add(id);
      }
      if(ids.every(id=>done.has(id)||full(id)))break;
    }
    if(++num%100===0){save();console.log(only17,num,count(),special.slice(1).map(v=>v?.step.lines.length))}
    if(ids.every(full))break;
  }
  console.log('Completed',only17,num,count());save();
}
console.log('Example positions',Object.entries(samples).map(([k,v])=>[k,v.length]),special.slice(1).map(v=>v?.step.lines.length));
