const S=require('../src/core'),L=require('../src/logic'),R=require('../src/rating'),fs=require('node:fs');
const bank=require('../src/bank.json'),lookup={};
if(process.argv.includes('--profiles')){
 for(const row of fs.readFileSync('scratch/graded17','utf8').trim().split('\n').map(JSON.parse))lookup[row.p]=R.rate(row);
}
const packs={};
for(const k of [5,7])for(const [index,[p,score]] of bank[k].entries()){
 const r=lookup[p]||R.evaluate(p,S.solve(p).solution);
 if(score!==r.score)throw Error(p);
 for(const id of Object.keys(r.counts))if(L.coeff[id]>=6.1)(packs[id]??=[]).push(k*1000+index);
}
console.log(Object.fromEntries(Object.entries(packs).map(([id,list])=>[id,list.length])));
fs.writeFileSync('src/focus.json',JSON.stringify(packs));
