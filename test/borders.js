// Verify the puzzle without using the UI's answer key to prune the search.
// All 576 Latin squares are paired with every tiling by four connected regions.
const fs=require('node:fs'),assert=require('node:assert/strict');
const source=fs.readFileSync('src/borders.js','utf8');
const puzzle=new Function(source.replace('return {valid,tile:entry};',
  'return {digits,regions,fullWall,valid,snapshot,initial,boardSvg,solved,nextStep,tutorial};')+'\nreturn Borders;')();
const range=n=>Array.from({length:n},(_,i)=>i),cells=range(16);
const adjacent=(a,b)=>Math.abs(a%4-b%4)+Math.abs((a>>2)-(b>>2))===1;
const groups=range(4).map(k=>range(4).map(i=>k*4+i));
const grid=[],col=range(4).map(k=>groups.map(g=>g[k]));
const rays=[...groups,col[0],col[1],col[3].slice().reverse()];
const sums=[[7],[5,8],[2],[3],[4],[1,5],[1]];
const unique=(a,b)=>new Set(a.map(i=>b[i])).size===4;
function fill(b){
  const i=b.length;
  if(i===16){grid.push(b);return}
  for(let d=1;d<=4;d++){
    if(groups[i>>2].some(k=>b[k]===d)||col[i%4].some(k=>b[k]===d))continue;
    fill([...b,d]);
  }
}
function connected(a){
  const seen=new Set([a[0]]);
  for(const i of seen)for(const j of a)if(adjacent(i,j))seen.add(j);
  return seen.size===a.length;
}
const choices=cells.map(()=>[]);
for(const a of cells)for(let b=a+1;b<16;b++)for(let c=b+1;c<16;c++)for(let d=c+1;d<16;d++){
  if(connected([a,b,c,d]))choices[a].push([a,b,c,d]);
}
let count=0,layouts=0;
const results=[];
function shapes(left,regions){
  if(left.length){
    for(const s of choices[left[0]])if(s.every(i=>left.includes(i)))
      shapes(left.filter(i=>!s.includes(i)),[...regions,s]);
    return;
  }
  layouts++;
  const z=cells.map(i=>regions.findIndex(r=>r.includes(i)));
  const ends=rays.map(ray=>ray.filter((a,k)=>k<3&&z[a]!==z[ray[k+1]]));
  for(const b of grid){
    if(!regions.every(r=>unique(r,b)))continue;
    count++;
    const match=rays.every((r,k)=>sums[k].every((target,n)=>{
      const stop=r.indexOf(ends[k][n]);
      return stop>=0&&r.slice(0,stop+1).reduce((s,i)=>s+b[i],0)===target;
    }));
    if(match)results.push({digits:b,regions:z});
  }
}
fill([]);shapes(cells,[]);
assert.equal(grid.length,576);
assert.equal(count,13872);
assert.deepEqual(results,[{digits:puzzle.digits,regions:puzzle.regions}]);
const solution={...puzzle.initial(),nums:puzzle.digits,walls:puzzle.fullWall,past:[],future:[]};
assert(puzzle.valid(solution)&&puzzle.solved(solution));
for(const bad of [{walls:['1-3']},{walls:['3-4']},{walls:['0-1','0-1']},{nums:Array(16).fill(5)},
  {focus:16},{mode:'x'},{past:[{}]},{future:Array(61).fill(solution)}])assert(!puzzle.valid({...solution,...bad}));
const blank=puzzle.initial();
const svg=puzzle.boardSvg({...blank,walls:new Set()});
const printed=[...svg.matchAll(/<text [^>]*font-size="20"[^>]*>(\d)<\/text>/g)].map(t=>+t[1]);
assert.deepEqual(printed,[7,5,2,3,8,4,1,5,1]);
assert.equal(puzzle.tutorial.length,5);assert.equal(puzzle.nextStep(blank),0);
let progress=0;
for(let k=0;k<5;k++){
  const s=puzzle.snapshot(k),walls=[...s.walls];
  assert(s.nums.every((d,i)=>!d||d===solution.nums[i]));
  assert(walls.every(w=>solution.walls.includes(w)));
  assert(s.nums.filter(Boolean).length>progress);
  progress=s.nums.filter(Boolean).length;
  assert.equal(puzzle.nextStep({...s,walls}),k<4?k+1:-1);
  assert.equal(puzzle.solved({...s,walls}),k===4);
}
console.log(grid.length,'Latin squares,',layouts,'connected partitions,',count,'legal pairs, exactly one solution. Five lesson steps checked.');
const {topics,groups:categories}=require('../src/reading.json');
const lessons=require('../src/examples.json');
const android=fs.readFileSync('android/MainActivity.java','utf8');
assert.equal(topics.length,28);assert.equal(categories.length,4);
for(const field of ['name','en','url','question'])assert.equal(new Set(topics.map(t=>t[field])).size,topics.length);
for(const [i,t] of topics.entries()){
  assert.equal(t.id,i+1);assert.equal(t.group,Math.floor(i/7));
  assert([t.signal,t.detail,t.why].every(s=>s.length>=10));
  assert.deepEqual([t.options.length,new Set(t.options).size],[2,2]);
  assert([0,1].includes(t.answer));assert(lessons[t.lesson]);
  const url=new URL(t.url);assert.equal(url.protocol,'https:');
  assert(android.includes('"'+url.host+'".equals(host)'));
  if(url.host==='github.com')assert(url.pathname.startsWith('/kyoyama-kazusa/Sudoku/'));
}
console.log('28 supplementary topics, quiz items, references and prerequisite links checked.');
