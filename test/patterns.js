// Verify the actual premises, not just agreement with a solved puzzle.
const assert=require('node:assert/strict'),S=require('../src/core'),L=require('../src/logic'),C=require('../src/chain');
const R=require('../src/rating'),coach=require('../src/coach'),ex=require('../src/examples.json');
const bank=require('../src/bank.json'),trails=require('../src/trails.json'),extra=require('../src/extra.json'),pools=require('../src/chain-drills.json');
const {bit,pop,digits}=S;
for(const [k,rows]of Object.entries(extra))for(const [p,score,row]of rows){
  bank[k].push([p,score]);trails.rows[k].push(row);
}
const boards=new Set(),plans=new Set(),rules=new Set(),n={stages:0,arcs:0,labels:0,checks:0};
function verify(id,step,a,remove,answer){
  const m=S.candidates(a,remove),t=S.table(Math.sqrt(a.length)),{cuts,place,path,startTrue}=step;
  assert.equal(step.id,id);
  assert(place||cuts.length);
  const valid=([i,d])=>assert(m[i]&bit(d));
  if(place){valid(place);assert.equal(answer[place[0]],place[1])}
  for(const pair of cuts){valid(pair);assert.notEqual(answer[pair[0]],pair[1])}
  const incompatible=(a,b)=>a[0]===b[0]?a[1]!==b[1]:a[1]===b[1]&&t.sees[a[0]][b[0]];
  const conjugate=([i,d],[j,x])=>i===j?d!==x&&m[i]===(bit(d)|bit(x)):
    d===x&&t.houses[i].some(u=>t.houses[j].includes(u)&&t.units[u].filter(z=>m[z]&bit(d)).length===2);
  if(step.branches){
    const roots=step.branches.map(branch=>[branch[0].a[0],branch[0].d]);
    const [i,d]=roots[0];
    const required=id==='cellchain'?digits[m[i]].map(x=>[i,x]):t.units[step.unit].filter(j=>m[j]&bit(d)).map(j=>[j,d]);
    assert.deepEqual(roots,required);
    assert(startTrue&&roots.length>=3);
  }
  for(const path of step.branches||(step.path?[step.path]:[])){
    const first=path[0],last=path.at(-1),loop=C.equal(first,last);
    if(L.patterns.titles[id])assert(L.patterns.families(path,t).includes(id),id);
    if(id==='chaindiff')assert(t.sees[first.a[0]][last.a[0]]&&first.d!==last.d);
    if(id==='chaindouble')assert.equal(new Set(path.map(v=>v.d)).size,2);
    if(id==='chainsame')assert.equal(first.d,last.d);
    if(id==='loopstrong')assert(!startTrue&&place&&path[1].strong&&last.strong);
    if(id==='loopweak')assert(startTrue&&!place&&path[1].via!=='格内'&&last.via!=='格内');
    if(id==='loopturn')assert(startTrue&&(path[1].via==='格内')!==(last.via==='格内'));
    for(const [j,q] of path.entries()){
      q.a.forEach(i=>valid([i,q.d]));
      if(!j)continue;
      n.arcs++;
      const p=path[j-1],cells=[...p.a,...q.a];
      assert.equal(q.strong,C.truth(j,startTrue));
      if(q.strong&&q.via==='ALS'){
        const region=q.region;
        assert(t.units.some(unit=>region.every(i=>unit.includes(i))));
        assert.equal(pop[region.reduce((v,i)=>v|m[i],0)],region.length+1);
        assert.notEqual(p.d,q.d);
        for(const v of [p,q])assert.deepEqual(v.a,region.filter(i=>m[i]&bit(v.d)));
      }else if(q.strong&&p.d===q.d){
        assert(t.units.some(u=>cells.every(i=>u.includes(i))&&u.every(i=>!(m[i]&bit(q.d))||cells.includes(i))));
      }else if(q.strong)assert(cells.length===2&&cells[0]===cells[1]&&conjugate([cells[0],p.d],[cells[1],q.d]));
      else assert(p.a.every(i=>q.a.every(j=>incompatible([i,p.d],[j,q.d]))));
    }
    const blocks=(v,p)=>v.a.every(i=>incompatible(p,[i,v.d]));
    if(step.branches){
      assert.equal(last.strong,!!place);
      assert.deepEqual([last.a[0],last.d],place||cuts[0]);
    }else if(step.ring){
      assert(loop&&path.length%2===1);
      for(const target of cuts)assert(step.edges.some(({j,cuts})=>!path[j].strong&&cuts.some(q=>q.join()===target.join())&&[path[j-1],path[j]].every(v=>blocks(v,target))));
    }else if(loop){
      assert.equal(path.length%2,0);
      if(startTrue)assert.deepEqual(cuts,first.a.map(i=>[i,first.d]));
      else assert.deepEqual(place,[first.a[0],first.d]);
    }else{
      assert(!startTrue&&path.length%2===0);
      for(const target of cuts)assert(blocks(first,target)&&blocks(last,target));
    }
  }
  if(id==='alsxz'||id==='blossom'){
    const regions=step.groups||step.regions,center=step.center;
    assert.equal(new Set(regions.flat()).size,regions.flat().length);
    for(const region of regions){
      assert(t.units.some(u=>region.every(i=>u.includes(i))));
      assert.equal(pop[region.reduce((v,i)=>v|m[i],0)],region.length+1);
    }
    if(id==='blossom')assert.equal(regions.length,pop[m[center]]);
    for(const [k,region]of regions.entries()){
      const d=id==='blossom'?digits[m[center]][k]:step.restricted;
      const l=id==='blossom'?[center]:regions[1-k].filter(i=>m[i]&bit(d));
      const r=region.filter(i=>m[i]&bit(d));
      assert(l.length&&r.length&&l.every(i=>r.every(j=>t.sees[i][j])));
      for(const [i,z]of cuts){
        const loc=region.filter(j=>m[j]&bit(z));
        assert(d!==z&&loc.length&&loc.every(j=>t.sees[i][j]));
      }
    }
  }
  if(step.log){
    const temp=a.slice();
    assert.deepEqual(cuts,[step.log[0]]);
    for(const [k,[i,d]]of step.log.entries()){
      const mm=S.candidates(temp,remove);
      assert(mm[i]&bit(d));
      if(k)assert(pop[mm[i]]===1||t.houses[i].some(u=>t.units[u].filter(j=>mm[j]&bit(d)).length===1));
      temp[i]=d;
    }
    const {i,d,unit}=step.conflict,mm=S.candidates(temp,remove);
    if(i!=null)assert(!temp[i]&&!mm[i]);
    else assert(t.units[unit].every(j=>temp[j]!==d&&!(mm[j]&bit(d))));
  }
  if(step.tint){
    const {tint,lines,rule,witness}=step;
    const col=p=>tint.findIndex(set=>set.some(q=>q.join()===p.join()));
    for(const set of tint){
      const on=set[0][1]===answer[set[0][0]];
      for(const q of set){valid(q);assert.equal(q[1]===answer[q[0]],on);n.labels++}
    }
    for(const [a,b,strong] of lines){
      assert(incompatible(a,b));assert.equal(col(a)+col(b),1);if(strong)assert(conjugate(a,b));
    }
    if(id==='remote'){
      const cells=step.cells;
      assert(cells.length>=4&&cells.length%2===0&&!t.sees[cells[0]][cells.at(-1)]);
      for(const [k,i]of cells.entries()){assert.deepEqual(digits[m[i]],step.pair);if(k)assert(t.sees[i][cells[k-1]])}
      for(const [i,d]of cuts)assert(step.pair.includes(d)&&t.sees[i][cells[0]]&&t.sees[i][cells.at(-1)]);
    }else{
      assert.equal(id,'medusa');rules.add(rule);
      const {blockers,side,targets,i,u,d}=witness;
      if(side!=null)assert.deepEqual(cuts,tint[side]);
      if(rule<=2){assert(incompatible(...blockers));assert(blockers.every(b=>col(b)===side))}
      else if(rule<=5){assert(blockers.every((b,j)=>col(b)===j&&incompatible(cuts[0],b)))}
      else{
        assert.deepEqual(targets,i==null?t.units[u].filter(j=>m[j]&bit(d)).map(j=>[j,d]):digits[m[i]].map(x=>[i,x]));
        assert(blockers.every((b,k)=>col(b)===side&&incompatible(targets[k],b)));
      }
    }
  }
  const lesson=coach.build(a,remove,step);
  for(const f of lesson.frames){
    assert(!/undefined|NaN|null|\[object/.test([f.title,f.why,f.text].join('')));
    if(!f.final)assert(!f.cuts.length&&!f.place);
    const visible=f.board?S.candidates(f.board,remove):m;
    for(const [i,d] of [...f.marks,...(f.alt||[]),...(f.tint||[]).flat()])assert(visible[i]&bit(d));
    n.checks++;
  }
  assert.deepEqual(lesson.frames.at(-1).cuts,cuts);
}
for(const id of Object.keys(L.patterns.titles)){
  for(const {p,remove,step} of [ex[id],...ex[id].more]){
    const a=S.array(p),answer=S.solve(p).solution;
    verify(id,step,a,remove,answer);
    const m=S.candidates(a,remove),engine=L.analysis(m);
    assert.deepEqual(JSON.parse(JSON.stringify(engine.byShape(id,{rule:step.rule}))),step);
    if(!step.path)continue;
    for(let k=1;k<step.path.length;k++){
      const prefix=step.path.slice(0,k),opts={prefix,startTrue:step.startTrue};
      if(id==='chaindouble')opts.only=[...new Set(step.path.map(v=>v.d))];
      const next=engine.byShape(id,opts);
      assert(next,'lost prefix '+id+' '+k);
      assert.deepEqual(next.path.slice(0,k),prefix);
      verify(id,next,a,remove,answer);
    }
  }
}
assert.equal(rules.size,7);
{
  const a5=ex.chainmixed.more[2],m=S.candidates(S.array(a5.p),a5.remove),engine=L.analysis(m);
  const proof=engine.byShape('chainmixed',{only:[1,6]});
  assert.deepEqual(proof.path.map(v=>[v.a[0],v.d]),[[36,1],[45,1],[45,6],[36,6]]);
  assert.deepEqual(proof.cuts,[[36,2]]);
  assert(!engine.byShape('chaindouble',{only:[6]}));
  assert(!engine.byShape('chainmixed',{only:[1]}));
  assert(L.patterns.families(proof.path,S.table()).includes('chainmixed'));
}
if(!process.argv.includes('--short'))for(const [id,records]of Object.entries(pools)){
  assert.equal(records.length,256);
  const unique=new Set();let n17=0;
  for(const [tier,j,index]of records){
    const [p]=bank[tier][j];assert(!unique.has(p));unique.add(p);boards.add(p);
    if(p.replaceAll('0','').length===17)n17++;
    const {p:grid,remove}=R.replay(p,trails.rows[tier][j],trails.names,index);
    const a=S.array(grid),m=S.candidates(a,remove),sol=S.solve(p).solution;
    const s=L.analysis(m).find(id);
    assert(s,id+' at '+p);
    verify(id,s,a,remove,sol);plans.add(grid+'/'+remove);n.stages++;
  }
  assert.equal(n17,128);console.log(id,'OK',n.stages);
}
console.log({...n,rules:rules.size,boards:boards.size,positions:plans.size});
