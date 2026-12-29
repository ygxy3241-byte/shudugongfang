// Check the combined shipped library, including legacy entries, selection
// constraints, and actual in-game hints after replaying the saved checkpoints.
const fs=require('node:fs'),assert=require('node:assert/strict');
const S=require('../src/core'),L=require('../src/logic'),C=require('../src/chain'),R=require('../src/rating');
const html=fs.readFileSync('sudoku-workshop.html','utf8');
const index=html.slice(html.indexOf('const {trails,packs,bank,originalSizes}='),html.indexOf('const $=q=>document.querySelector'));
const adapt=new Function('Sudoku','Logic','Chains','Rating','Art',index+'\n'+fs.readFileSync('src/game.js','utf8')+'\n'+
  fs.readFileSync('src/practice.js','utf8')+'\nreturn {packs,skillPool,practiceSkills,bank,trails,go:(info)=>{g=newState(info);t=S.table(9);return playerHint(legal())}}');
const game=adapt(S,L,C,R,{}),ids=game.practiceSkills,counts={},solutions=new Map(),hints=new Map();
let total=0,added=0,n17=0,old=0,mismatched=0;
for(const target of ids){
  const entries=game.skillPool(target,false),short=game.skillPool(target,true),seen=new Set();
  counts[target]=[entries.length,short.length];total+=entries.length;n17+=short.length;
  assert(entries.length>=256&&short.length>=128,target);
  for(const [level,index,targetStage] of entries){
    const [p]=game.bank[level][index];
    assert(!seen.has(p),'duplicate drill '+target+' '+p);seen.add(p);
    if(targetStage)added++;else old++;
    if(process.argv.includes('--fast'))continue;
    const row=game.trails.rows[level][index];
    const stage=R.replay(p,row,game.trails.names,targetStage||target);
    assert(stage,'missing checkpoint '+target+' '+p);
    const info={...stage,id:'drill-test',level,index,target,targetStage,origin:p,mode:'drill'};
    const step=game.go(info);
    if(step?.id!==target){
      if(++mismatched<=8)console.log('Unexpected skill',target,step?.id,level,index,targetStage);
    }
    const solution=solutions.get(p)||S.solve(p).solution;solutions.set(p,solution);
    if(step.place)assert.equal(step.place[1],solution[step.place[0]]);
    for(const [i,d]of step.cuts)assert.notEqual(solution[i],d);
    hints.set(step.id,(hints.get(step.id)||0)+1);
  }
  console.log(target,counts[target].join('/'));
}
console.log({skills:ids.length,total,old,added,n17,mismatched,detected:hints.size,unique:solutions.size});
assert.equal(mismatched,0);
assert.equal(ids.length,31);assert.equal(added,6912);
