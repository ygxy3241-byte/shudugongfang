// Verify what was bundled, including indices beyond the old three-digit limit.
const assert=require('node:assert/strict'),fs=require('node:fs');
const R=require('../src/rating'),S=require('../src/core'),L=require('../src/logic');
const source=require('../src/bank.json'),extra=require('../src/extra.json');
const html=fs.readFileSync('sudoku-workshop.html','utf8');
const {bank,trails,packs,originalSizes}=JSON.parse(html.split('const {trails,packs,bank,originalSizes}=')[1].split(',examples=')[0]);
const seen=new Set(source.flat().map(([p])=>p).concat(S.sample));
const unpacked={};
for(const [id,pairs] of Object.entries(packs)){
 const keys=new Set();
 for(const [k,i] of pairs){
  assert(bank[k][i]&&trails.rows[k][i].slice(1).some(([n])=>trails.names[n]===id));
  keys.add(k+'-'+i);
 }
 assert.equal(keys.size,pairs.length);unpacked[id]=keys;
}
let count=0,n17=0,peak=0;
for(const [k,tier] of bank.entries()){
 assert.equal(originalSizes[k],source[k].length);
 assert.deepEqual(tier.slice(0,originalSizes[k]),source[k]);
 const rows=extra[k]||[];
 assert.equal(tier.length,originalSizes[k]+rows.length);
 for(const [j,[p,score,row]] of rows.entries()){
  const i=originalSizes[k]+j;
  assert.deepEqual(tier[i],[p,score]);assert.deepEqual(trails.rows[k][i],row);
  assert(score>800&&(!j||score>=rows[j-1][1])&&!seen.has(p));seen.add(p);
  const rating=R.unpack(p,row,trails.names);assert.equal(rating.level,k);assert.equal(rating.score,score);
  if(k===7)assert(rating.chains>1||rating.chains&&rating.longest>5);
  for(const id of Object.keys(rating.counts))if(L.coeff[id]>=6.1)assert(unpacked[id].has(k+'-'+i));
  const {count:solutions,aborted,solution}=S.solve(p);assert.equal(solutions,1);assert(!aborted);
  const actual=R.replay(p,row,trails.names,null,(id,a,m,codes)=>{
   for(const v of codes){
    const ix=Math.floor((Math.abs(v)-1)/9),d=(Math.abs(v)-1)%9+1;
    assert(m[ix]&S.bit(d));assert.equal(v<0,solution[ix]===d);
   }
  });
  assert.equal(actual,solution.join(''));count++;n17+=rating.clues===17;peak=Math.max(peak,score);
 }
}
const high=[4,5,7].flatMap(k=>bank[k]);
assert.deepEqual([count,n17,peak,high.length],[6000,1725,2353,7971]);
console.log({count,n17,peak,total800:high.length,all:bank.flat().length});
// Exercise the app's level resolver and save queue without any DOM state.
const game=fs.readFileSync('src/game.js','utf8');
const app=new Function('Sudoku','Logic','Rating','bank','originalSizes','Art','Chains','examples',
  game+'\nreturn {meta,remember,newState,infoLevel,limits,tiers,originalLimits};')(S,L,R,bank,originalSizes,{},{},{});
for(const [rank,k] of app.tiers.entries()){
 for(let j=0;j<51;j++){
  const inf=app.infoLevel('rank',rank,j);
  assert.equal(inf.p,source[k][app.originalLimits[k]+j][0]);assert.equal(inf.id,'rank-'+rank+'-'+j);
 }
 for(let j=0;j<app.limits[k];j++){
  const inf=app.infoLevel('level',k,j);
  const expected=j<app.originalLimits[k]?source[k][j]:extra[k][j-app.originalLimits[k]];
  assert.equal(inf.p,expected[0]);assert.equal(inf.score,expected[1]);
  assert.equal(inf.p,bank[k][inf.sourceIndex][0]);
 }
}
const stateFor=i=>app.newState(app.infoLevel('level',7,i));
for(let i=0;i<60;i++){
 const draft=stateFor(i);
 if(i===0)draft.notes[draft.board.indexOf(0)]=1;
 if(i===1)draft.fills[1]=2;
 if(i===2){const j=draft.board.indexOf(0);draft.board[j]=draft.sol[j]}
 app.remember(draft);
}
const meta=app.meta;
assert.equal(meta.recent.length,32);assert.equal(Object.keys(meta.saved).length,12);
for(let j=0;j<3;j++)assert(meta.saved['level-7-'+j]&&meta.recent.some(s=>s.id==='level-7-'+j));
for(let i=60;i<72;i++){
 const draft=stateFor(i);draft.fills[1]=2;app.remember(draft);
}
assert.equal(Object.keys(meta.saved).length,12);
for(let i=60;i<72;i++)assert(meta.saved['level-7-'+i]);
console.log('357 rank slots and all level mappings preserved. Edited boards retained ahead of unopened boards.');
