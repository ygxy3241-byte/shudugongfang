// Generate extra local puzzles using the same difficulty logic without
// overwriting the release bank. Usage: node test/generate.js 100 seed > extra.txt
const S=require('../src/core'),R=require('../src/rating');
const n=Number(process.argv[2]||20),rng=S.random(process.argv[3]||'number-workshop');
for(let i=0;i<n;i++){
  const grid=S.generate(9,21+Math.floor(rng()*30),rng),a=S.solve(grid);
  if(a.count!==1||a.aborted)continue;
  const p=grid.join(''),r=R.evaluate(p,a.solution);
  if(r.score)console.log(p,r.score);
}
