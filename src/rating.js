// Difficulty is a deterministic estimate of the logic used on the original grid.
// Do not reward search branches or unused cells at the first bottleneck.
const Rating=((S,L)=>{
  const tier=n=>n<200?0:n<400?1:n<600?2:n<800?3:n<1000?4:n<1200?5:7;
  function rate({p,hidden,steps}){
    const holes=p.split('0').length-1,clues=p.length-holes;
    if(p.length===36)return {score:holes*4,level:6,clues};
    let top=0,hardest='',longest=0,locked=0,sets=0,patterns=0,chains=0,complex=0;
    const counts={};
    for(const [id,n,k] of steps){
      const c=L.coeff[id];
      if(!c||id==='search')return {score:0,level:7,clues,partial:true};
      if(c>top){top=c;hardest=id}
      counts[id]=(counts[id]||0)+1;
      if(c<3)locked++;
      else if(c<4)sets++;
      else if(c<6.1)patterns++;
      else{
        complex++;
        if(['chainx','chainxy','chainmixed','chaingroup','ring','cycle','forcex','forcing','cellchain','regionchain','chainals','alsxy'].includes(id))chains++;
      }
      longest=Math.max(k,longest);
    }
    const effort=holes+hidden;
    let base=0,load=0,links=0;
    if(!top)base=effort<=36?Math.max(65,190+9*(effort-36)):effort<=47?200+18*(effort-37):Math.min(479,400+3*(effort-48));
    else if(top<3){
      base=460;load=Math.min(135,hidden*2+locked*15);
    }else{
      base=top<4.4?584+Math.round((top-3)*36):top<6.1?762+Math.round((top-4.4)*75):top<7?935+Math.round((top-6.1)*80):1000+Math.round((top-7)*120);
      load=Math.min(hidden,30)+4*locked+9*sets+Math.round(14*Math.pow(Math.min(patterns,7),1.65))+Math.max(0,patterns-7)*19;
      links=complex?Math.max(0,longest-3)*10+Math.min(3,complex-1)*56+Math.round(Math.sqrt(Math.max(0,complex-4))*45):0;
    }
    const score=base+load+links;
    return {score,level:tier(score),base,load,links,hidden,clues,hardest,top,longest,counts,chains,patterns};
  }
  function evaluate(p,solution,visit){
    const board=S.array(p),t=S.table(Math.sqrt(p.length)),m=S.candidates(board),steps=[];
    let hidden=0;
    if(t.n===9)while(m.some(Boolean)){
      const step=L.hint(m,solution);
      if(!step){steps.push(['search',0,0]);break}
      if(visit)visit(board,m,step);
      const {id,cuts,place,path}=step;
      if(['hbox','hrow','hcol'].includes(id))hidden++;
      if(L.coeff[id]>2.3)steps.push([id,cuts.length,L.linkLength(step)]);
      if(id==='search')break;
      if(place){
        const [i,d]=place;
        m[i]=0;board[i]=d;for(const j of t.peers[i])m[j]&=~S.bit(d);
      }else for(const [i,d] of cuts)m[i]&=~S.bit(d);
    }
    return rate({p,steps,hidden});
  }
  function unpack(p,row,names){
    const steps=row.slice(1).map(([id,length,...codes])=>[names[id],codes[0]<0?0:codes.length,length]);
    return rate({p,hidden:row[0],steps});
  }
  // The compact trace stores only non-single steps. Recover intervening
  // forced placements locally, without a second deep search on the phone.
  function replay(p,row,names,goal,visit){
    const a=S.array(p),m=S.candidates(a),t=S.table(9);
    function put(i,d){
      if(!(m[i]&S.bit(d)))throw Error('失效的推理记录');
      a[i]=d;m[i]=0;
      for(const j of t.peers[i])m[j]&=~S.bit(d);
    }
    for(let n=1;n<=row.length;n++){
      let single;
      while((single=L.basics(m)))put(...single.place);
      if(n===row.length)break;
      const [type,,...codes]=row[n],id=names[type];
      if(visit)visit(id,a,m,codes);
      // Alternative training patterns can occupy the same position without
      // modifying the original deduction used for grading.
      if(id===goal||n===goal){
        const remove=S.candidates(a).map((raw,i)=>raw&~m[i]);
        return {p:a.join(''),remove};
      }
      for(const v of codes){
        const k=Math.abs(v)-1,i=Math.floor(k/9),d=k%9+1;
        if(v<0)put(i,d);
        else if(m[i]&S.bit(d))m[i]&=~S.bit(d);
        else throw Error('失效的删数记录');
      }
    }
    if(!goal)return a.join('');
  }
  return {rate,evaluate,tier,unpack,replay};
})(...(typeof module!=='undefined'&&module.exports?[require('./core'),require('./logic')]:[Sudoku,Logic]));
if(typeof module!=='undefined'&&module.exports)module.exports=Rating;
