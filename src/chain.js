/*
 * A node is the proposition "d appears in at least one of a".
 * False nodes propagate on strong links, true nodes on weak links.
 * Generalized nodes remain disjunctions. A colored group never implies
 * that each individual candidate inside it is true.
 */
const Chains = (S=>{
  const {table,bit,pop,digits,combos}=S;
  const node=(i,d)=>({a:[i],d});
  const key=v=>v.a.join('.')+'#'+v.d;
  const ids=v=>v.a.map(i=>i*9+v.d-1);
  const name=(v,t)=>v.a.map(t.coord).join('·')+'('+v.d+')';
  const equal=(x,y)=>key(x)===key(y);
  const valid=(v,m)=>v.a.length&&v.a.every(i=>m[i]&bit(v.d));
  const truth=(i,startTrue=false)=>!!(i%2)!==!!startTrue;
  const excludes=(x,y,t)=>x.d===y.d?x.a.every(i=>y.a.every(j=>t.sees[i][j])):x.a.length===1&&y.a.length===1&&x.a[0]===y.a[0];
  function almost(m,limit=4){
    const t=table(Math.sqrt(m.length)), result=[],seen=new Set();
    for(let u=0;u<t.units.length;u++){
      for(let n=1;n<=limit;n++){
        const list=t.units[u].filter(i=>pop[m[i]]>=2&&pop[m[i]]<=n+1);
        combos(list,n,a=>{
          const union=a.reduce((b,i)=>b|m[i],0);
          if(pop[union]!==n+1||seen.has(a.join()))return;
          seen.add(a.join());
          const props=digits[union].map(d=>({a:a.filter(i=>m[i]&bit(d)),d}));
          result.push({cells:a,props,unit:u,union});
        });
      }
    }
    return result;
  }
  function graph(m,opts={}){
    const t=table(Math.sqrt(m.length)), {units,houses,sees}=t;
    const where=units.map(h=>[[],...t.nums.map(d=>h.filter(i=>m[i]&bit(d)))]);
    const extra=new Map(), byDigit=Array.from({length:10},()=>[]),alsLinks=new Map();
    const addGroup=v=>{
      if(v.a.length<=1||extra.has(key(v)))return;
      extra.set(key(v),v);byDigit[v.d].push(v);
    };
    if(opts.groups){
      for(let u=0;u<2*t.n;u++)for(const d of t.nums) {
        const inBoxes={};
        for(const i of where[u][d])(inBoxes[t.box[i]]??=[]).push(i);
        for(const a of Object.values(inBoxes))if(a.length>1){
          addGroup({a,d});
          if(a.length>2)combos(a,2,v=>{addGroup({a:v,d})});
        }
      }
    }
    if(opts.als)for(const als of almost(m,opts.maxAls||4))if(als.cells.length>1){
      for(const p of als.props){
        addGroup(p);
        const k=key(p);
        if(!alsLinks.has(k))alsLinks.set(k,[]);
        for(const q of als.props) if(p.d!==q.d)alsLinks.get(k).push({...q,via:'ALS',region:als.cells});
      }
    }
    function next(p,isTrue) {
      if(!valid(p,m))return [];
      const out=new Map(), d=p.d, head=p.a[0];
      function push(q,via,region) {
        if(equal(p,q))return;
        const k=key(q);
        if(!out.has(k))out.set(k,{...q,via,region,strong:!isTrue});
      }
      if(!isTrue){
        for(const u of houses[head])if(p.a.every(i=>houses[i].includes(u))){
          const a=where[u][d].filter(i=>!p.a.includes(i));
          if(a.length===1||a.length>1&&extra.has(key({a,d})))push({a,d},t.label(u));
        }
        if(p.a.length===1&&pop[m[head]]===2)push(node(head,digits[m[head]^bit(d)][0]),'格内');
        for(const q of alsLinks.get(key(p))||[])push({d:q.d,a:q.a},q.via,q.region);
      }else{
        for(const j of t.peers[head])if((m[j]&bit(d))&&p.a.every(i=>sees[i][j])){
          const u=houses[head].find(u=>houses[j].includes(u)&&p.a.every(i=>houses[i].includes(u)));
          push(node(j,d),u===undefined?'共同可见':t.label(u));
        }
        if(p.a.length===1)for(const e of digits[m[head]])if(e!==d)push(node(head,e),'格内');
        for(const q of byDigit[d])if(excludes(p,q,t))push(q,'区块互斥');
      }
      return Array.from(out.values());
    }
    return {t,next,where,extra,byDigit};
  }
  function allowed(p,q,filter,m){
    if(filter==='same'&&q.d!==p.d)return false;
    if(filter==='cell'&&q.via!=='格内')return false;
    if(filter==='house'&&(q.via==='格内'||q.via==='ALS'))return false;
    if(filter==='bivalue'&&!q.a.every(i=>pop[m[i]]===2))return false;
    return true;
  }
  function moves(path,m,opts={},g=null){
    if(!path.length||path.length>1&&equal(path[0],path.at(-1)))return [];
    const p=path.at(-1), isTrue=truth(path.length-1,opts.startTrue);
    g=g||graph(m,opts);
    return g.next(p,isTrue).filter(q=>{
      if(!allowed(p,q,opts.filter,m))return false;
      return !path.some((v,i)=>equal(q,v)&&(i!==0||path.length<3));
    });
  }
  function conclusion(path,m,startTrue=false){
    const a=path[0],b=path.at(-1), t=table(Math.sqrt(m.length)),cuts=[];
    if(!a||path.length<2)return {cuts};
    if(path.length%2){
      if(path.length<5||!equal(a,b))return {cuts};
      // Around an alternating even cycle there are as many disjoint strong
      // as weak pairs. Each pair must contain exactly one true proposition.
      const seen=new Set(),edges=[];
      for(let j=1;j<path.length;j++){
        const p=path[j-1],q=path[j];
        if(q.strong??!truth(j-1,startTrue))continue;
        const local=[];
        for(const i of t.cells)for(const d of digits[m[i]]){
          const x=node(i,d);
          if(!excludes(p,x,t)||!excludes(q,x,t))continue;
          local.push([i,d]);
          if(!seen.has(i*9+d)){seen.add(i*9+d);cuts.push([i,d])}
        }
        if(local.length)edges.push({j,cuts:local});
      }
      return {cuts,cycle:true,ring:true,edges};
    }
    if(equal(a,b)){
      if(startTrue)return {cuts:a.a.map(i=>[i,a.d]),cycle:true};
      if(a.a.length===1)return {place:[a.a[0],a.d],cuts,cycle:true};
      for(const i of t.cells)if((m[i]&bit(a.d))&&excludes(a,node(i,a.d),t))cuts.push([i,a.d]);
      return {cuts,cycle:true};
    }
    if(startTrue)return {cuts};
    for(const i of t.cells)for(const d of digits[m[i]]){
      const x=node(i,d);
      if(excludes(a,x,t)&&excludes(b,x,t))cuts.push([i,d]);
    }
    return {cuts};
  }
  function type(path) {
    if(path.length>=5&&path.length%2&&equal(path[0],path.at(-1)))return 'AIC Ring · 连续环';
    if(path.some(v=>v.via==='ALS'))return 'ALS 链';
    if(path.some(v=>v.a.length>1))return '区块链';
    if(path.length>2&&equal(path[0],path.at(-1)))return '不连续环';
    if(!path.length||path.every(v=>v.d===path[0].d))return 'X-Chain';
    if(path.every((v,i)=>!i||!v.strong||v.via==='格内'))return 'XY-Chain';
    return 'AIC 交替推理链';
  }
  // Breadth-first alternating implication search. A visited state is a proposition plus a truth value.
  function find(m,mode='mixed',max=11,first=null,options={}){
    const groups=mode==='group',als=mode==='als';
    const prefix=options.prefix||[],startTrue=!!options.startTrue;
    const g=graph(m,{groups:groups||options.groups,als:als||options.als,maxAls:3}),t=g.t;
    const cache=new Map();
    const starts=prefix.length?[prefix[0]]:first?[first]:t.cells.flatMap(i=>digits[m[i]].map(d=>node(i,d)));
    if(options.digit)starts.sort((a,b)=>Number(b.d===options.digit)-Number(a.d===options.digit));
    let best=null, budget=mode==='als'?35000:60000;
    for(const root of starts){
      if(mode==='xy'&&pop[m[root.a[0]]]!==2)continue;
      const initial=prefix.length?prefix:[root];
      const queue=[initial], seen=new Set(initial.map((x,i)=>key(x)+(truth(i,startTrue)?'+':'-')));
      for(let k=0;k<queue.length;k++){
        const path=queue[k],v=path.at(-1),isTrue=truth(path.length-1,startTrue);
        if(path.length>=Math.min(max+1,best?.path.length||100))continue;
        const marker=key(v)+(isTrue?'+':'-');
        if(!cache.has(marker))cache.set(marker,g.next(v,isTrue));
        for(const q of cache.get(marker)){
          if(!allowed(v,q,options.filter,m))continue;
          if(prefix.length&&path.some((p,i)=>equal(p,q)&&(i!==0||path.length%2===0)))continue;
          if(mode==='x'&&q.d!==root.d)continue;
          if(mode==='xy'&&((!isTrue&&q.via!=='格内')||(isTrue&&(q.via==='格内'||pop[m[q.a[0]]]!==2))))continue;
          const s=key(q)+(isTrue?'-':'+');
          if(seen.has(s))continue;
          seen.add(s);
          const next=path.concat(q);
          if(next.length%2===0&&next.length>=4&&
            (mode!=='xy'||root.d===q.d)&&
            (!groups||next.some(v=>v.a.length>1))&&
            (!als||next.some(v=>v.via==='ALS'))){
            const r=conclusion(next,m,startTrue);
            if(r.place||r.cuts.length){
              if(!best||next.length<best.path.length)best={...r,path:next};
              if(next.length===4)return best;
              break;
            }
          }
          if(--budget<0)return best;
          queue.push(next);
        }
      }
    }
    return best;
  }
  function findRing(m,options={},limit=16){
    const g=graph(m,{groups:options.groups,als:options.als,maxAls:3});
    const prefix=options.prefix||[],start=!!options.startTrue,cache=new Map();
    const roots=prefix.length?[prefix[0]]:g.t.cells.flatMap(i=>digits[m[i]].map(d=>node(i,d)));
    if(options.digit)roots.sort((a,b)=>Number(b.d===options.digit)-Number(a.d===options.digit));
    let budget=90000;
    for(const first of roots){
      if(options.filter==='bivalue'&&pop[m[first.a[0]]]!==2)continue;
      const initial=prefix.length?prefix:[first],queue=[initial],seen=new Set();
      for(let k=0;k<queue.length;k++){
        const path=queue[k],p=path.at(-1),yes=truth(path.length-1,start);
        if(path.length>limit)continue;
        const id=key(p)+yes;
        if(!cache.has(id))cache.set(id,g.next(p,yes));
        for(const q of cache.get(id)){
          if(--budget<0)return;
          if(!allowed(p,q,options.filter,m))continue;
          if(equal(first,q)){
            if(path.length>=4&&path.length%2===0){
              const full=path.concat(q),r=conclusion(full,m,start);
              if(r.cuts.length)return {...r,path:full};
            }
            continue;
          }
          const state=key(q)+yes;
          if(seen.has(state)||path.some(v=>equal(q,v)))continue;
          seen.add(state);queue.push(path.concat(q));
        }
      }
    }
  }
  return {node,key,ids,name,equal,truth,valid,excludes,almost,graph,moves,conclusion,type,find,findRing};
})(typeof module!=='undefined'&&module.exports?require('./core'):Sudoku);
if(typeof module!=='undefined'&&module.exports)module.exports=Chains;
