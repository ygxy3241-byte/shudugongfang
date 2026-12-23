// Select puzzle records from verified logic profiles. Slots 6 and 7 retain
// compatibility with old six-cell save files and add the Abyss tier.
const fs=require('node:fs'),S=require('../src/core'),R=require('../src/rating'),assert=require('node:assert/strict');
const read=f=>fs.readFileSync('scratch/graded'+f,'utf8').trim().split('\n').map(JSON.parse);
const old=require('../src/bank.json');
const source=fs.existsSync('scratch/gradedLocal')?[...read('Local'),...read('Mid'),...read('17')]:old.flat().filter(([p])=>p.length===81).map(([p])=>require('./profile')(p)),pool=Array.from({length:8},()=>[]),seen=new Set([S.sample]);
const rng=S.random('workshop-17-v1');
for(const data of source){
 const {p}=data,record=R.rate(data),{level:k,score,clues,chains,longest}=record;
 if(seen.has(p)||!score||(k>=5)!==(clues===17))continue;
 if(k===7&&!(chains>=2||chains&&longest>5))continue;
 seen.add(p);
 pool[k].push({p,...record});
}
const counts=[142,610,610,610,610,610,125,751],bank=[];
for(const [k,all] of pool.entries()){
 if(k===6){bank.push(old[6]);continue}
 const n=counts[k];
 assert(all.length>=n,k+' '+all.length);
 // Sample across the whole score distribution, preserving the hard tail.
 const sorted=S.shuffle(all,rng).sort((a,b)=>a.score-b.score);
 const take=Array.from({length:n},(_,i)=>sorted[Math.round(i*(sorted.length-1)/(n-1))]);
 console.log(k,all.length,n,take[0].score,take.at(-1).score,'chains',take.filter(x=>x.chains).length,'rings',take.filter(x=>x.counts.ring).length);
 bank.push(take.map(({p,score})=>[p,score]));
}
fs.mkdirSync('scratch',{recursive:true});fs.writeFileSync('scratch/curated-bank.json',JSON.stringify(bank));
