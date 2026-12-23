const S=require('../src/core'),C=require('../src/chain'),L=require('../src/logic'),bank=require('../src/bank.json'),assert=require('node:assert/strict');
let edges=0,als=0,groups=0,states=0;
function check(board,mask,sol){
  const options={groups:true,als:true},graph=C.graph(mask,options),tab=graph.t;
  const props=tab.cells.flatMap(i=>S.digits[mask[i]].map(d=>C.node(i,d))).concat(Array.from(graph.extra.values()));
  const truth=v=>v.a.some(i=>sol[i]===v.d);
  states++;
  for(const p of props){
    for(const yes of [false,true]){
      const options=graph.next(p,yes),value=truth(p);
      for(const q of options){
        edges++;if(q.a.length>1)groups++;if(q.via==='ALS')als++;
        assert(C.valid(q,mask));
        assert(q.strong!==yes);
        if(value===yes&&truth(q)===yes){
          console.error(board.join(''),p,q,value,truth(q));throw Error('Unsound inference');
        }
      }
    }
  }
}
const samples=[S.sample,...bank.slice(1).flatMap(tier=>tier.filter((_,k)=>k%23===0).map(r=>r[0]))];
for(const p of samples){
 const a=S.array(p),sol=S.solve(a).solution,m=S.candidates(a),tab=S.table(Math.sqrt(a.length));
 for(let k=0;k<100&&a.includes(0);k++){
   if(k%14===0)check(a,m,sol);
   const step=L.hint(m,sol);
   if(step.place){
     const [j,d]=step.place;a[j]=d;m[j]=0;
     for(const v of tab.peers[j])m[v]&=~S.bit(d);
   }else for(const [j,d] of step.cuts)m[j]&=~S.bit(d);
 }
}
console.log('Verified against solutions', {states,edges,als,groups});
