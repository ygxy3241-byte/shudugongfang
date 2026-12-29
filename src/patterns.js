/* Search by proof shape independently of the historical scoring path.
 * Every edge must be supplied by the candidate graph. A node is a proposition,
 * not necessarily a cell. Never assume that a missing pencil mark is false.
 */
function Patterns(S,C){
  const {table,bit,pop,digits}=S;
  const {node,truth}=C;
  const key=v=>v.a.length===1?(9*v.a[0]+v.d):C.key(v);
  const equal=(p,q)=>p.d===q.d&&p.a.length===q.a.length&&p.a[0]===q.a[0]&&(p.a.length===1||C.equal(p,q));
  const titles={
    chaindouble:'双数链 · 两种数字',chaindiff:'异数链 · AIC Ⅱ型',chainsame:'同数首尾链 · AIC Ⅰ型',
    remote:'远程数对 · Remote Pair',loopweak:'不连续环 · 双弱删数',loopstrong:'不连续环 · 双强填数',
    loopturn:'不连续环 · 异数断点',groupring:'区块连续环',groupcycle:'区块不连续环',
    alsring:'ALS 连续环',alscycle:'ALS 不连续环',medusa:'三维染色 · 3D Medusa'
  };
  const coeff={chaindouble:6.3,chaindiff:7.2,chainsame:7.2,remote:5.2,
    loopweak:6.8,loopstrong:6.8,loopturn:7.1,groupring:7.6,groupcycle:7.5,alsring:8.2,alscycle:8.1,medusa:7.6};
  const ruleNames=['','同色挤在一格','同色在区域内重复','格内两色','同数受两色夹击','格内与区域夹击','一色排空一格','一色排空一个区域'];
  const short={chaindouble:'双数链',chaindiff:'异数链',chainsame:'同数首尾链',chainmixed:'同格首尾链',chainx:'单数链',chainxy:'双值链',
    ring:'连续环',cycle:'不连续环',loopweak:'双弱断点',loopstrong:'双强断点',loopturn:'异数断点',
    groupring:'区块连续环',groupcycle:'区块不连续环',alsring:'ALS 连续环',alscycle:'ALS 不连续环'};
  const openIds=['chaindouble','chaindiff','chainsame','chainmixed','chainx','chainxy'];
  const rings=['ring','groupring','alsring'];
  const closed=['cycle','loopweak','loopstrong','loopturn','groupcycle','alscycle'];
  const digitMask=path=>path.reduce((s,v)=>s|bit(v.d),0);
  function fault(path){
    // In the cell-based notation the final intra-cell exclusion is implicit.
    // With explicit candidate nodes it is the second weak edge at the break.
    if(path[1].strong)return 'loopstrong';
    if(path[1].via==='格内'&&path.at(-1).via==='格内')return 'cycle';
    return (path[1].via==='格内')!==(path.at(-1).via==='格内')?'loopturn':'loopweak';
  }
  function families(path,t){
    if(!path||path.length<4)return [];
    const a=path[0],b=path.at(-1),loop=equal(a,b),als=path.some(v=>v.via==='ALS'),groups=path.some(v=>v.a.length>1);
    if(loop){
      if(path.length%2)return als?['alsring','ring']:groups?['groupring','ring']:['ring'];
      const family=als?'alscycle':groups?'groupcycle':fault(path);
      return family==='cycle'?['cycle']:[family,'cycle'];
    }
    if(path.length%2||!path[1].strong||groups||als)return [];
    const out=[],ds=pop[digitMask(path)];
    if(ds===1)out.push('chainx');
    if(a.a[0]===b.a[0]&&a.d!==b.d)out.push('chainmixed');
    if(ds===2)out.push('chaindouble');
    if(a.d!==b.d&&t.sees[a.a[0]][b.a[0]])out.push('chaindiff');
    if(ds>1&&a.d===b.d){
      if(path.every((v,k)=>!k||v.strong===(v.via==='格内')))out.push('chainxy');
      out.push('chainsame');
    }
    return out;
  }
  function openTargets(m,t,a,b){
    const i=a.a[0],j=b.a[0];
    if(i===j)return digits[m[i]].filter(d=>d!==a.d&&d!==b.d).map(d=>[i,d]);
    if(a.d===b.d)return t.peers[i].filter(k=>t.sees[j][k]&&(m[k]&bit(a.d))).map(k=>[k,a.d]);
    if(!t.sees[i][j])return [];
    return [[i,b.d],[j,a.d]].filter(([k,d])=>m[k]&bit(d));
  }
  function create(m){
    const t=table(Math.sqrt(m.length)),byGraph=new Map();
    const atoms=t.cells.flatMap(i=>digits[m[i]].map(d=>node(i,d)));
    function getGraph(mode){
      if(byGraph.has(mode))return byGraph.get(mode);
      const graph=C.graph(m,{groups:mode==='group',als:mode==='als',maxAls:3});
      const cache=new Map();
      const next=(p,yes)=>{
        const id=key(p)+(yes?'+':'-');
        if(!cache.has(id))cache.set(id,graph.next(p,yes));
        return cache.get(id);
      };
      // A positive assumption must first reach a candidate that has a
      // strong successor. There is no point queueing other false nodes.
      const g={next,extra:[...graph.extra.values()]};
      byGraph.set(mode,g);return g;
    }
    // BFS keeps polarity plus the property that makes a route useful. For
    // example, reaching a candidate without a group cannot eclipse a route
    // to the same candidate through a group.
    function route(id,opts={}){
      const ring=rings.includes(id),cycle=closed.includes(id),open=openIds.includes(id);
      if(!ring&&!cycle&&!open)return;
      const group=id.startsWith('group'),als=id.startsWith('als');
      const prefix=opts.prefix||[],xy=id==='chainxy',two=id==='chaindouble';
      const mask=opts.only?.length?opts.only.reduce((s,d)=>s|bit(d),0):t.full;
      const graph=getGraph(group?'group':als?'als':'plain');
      const startVia=id==='loopstrong'||open?false:['loopweak','loopturn'].includes(id)?true:null;
      if(startVia!=null&&prefix.length&&opts.startTrue!=null&&startVia!==opts.startTrue)return;
      const starts=startVia!=null?[startVia]:opts.startTrue!=null?[opts.startTrue]:cycle?[true,false]:[false];
      const hasGroup=v=>v.a.length>1;
      const allow=(q,prev)=>{
        if(!(mask&bit(q.d)))return false;
        if(opts.filter==='bivalue'&&q.a.some(i=>pop[m[i]]!==2))return false;
        if(!prev)return true;
        if((opts.filter==='same'||id==='chainx')&&prev.d!==q.d)return false;
        if(opts.filter==='house'&&['格内','ALS'].includes(q.via)||opts.filter==='cell'&&q.via!=='格内')return false;
        if(xy&&(q.strong!==(q.via==='格内')||pop[m[q.a[0]]]!==2))return false;
        return true;
      };
      const tagged=q=>group?hasGroup(q):als?q.via==='ALS':false;
      if(prefix.some((q,j)=>!C.valid(q,m)||!allow(q,prefix[j-1])||!group&&!als&&hasGroup(q)||!als&&q.via==='ALS'))return;
      if(prefix.length>1&&equal(prefix[0],prefix.at(-1)))return;
      if(two&&pop[digitMask(prefix)]>2)return;
      let roots=prefix.length?[prefix[0]]:ring&&group?graph.extra:atoms;
      if(opts.digit)roots=roots.slice().sort((a,b)=>Number(b.d===opts.digit)-Number(a.d===opts.digit));
      let best,fallback,limit=opts.limit||Math.max(16,prefix.length+8),budget=opts.budget||90000;
      const min=id==='loopturn'||id==='chainxy'||id==='chainx'||id==='chainsame'?5:ring?4:3;
      if(group&&!graph.extra.length||als&&!graph.extra.length&&!atoms.some(v=>graph.next(v,false).some(q=>q.via==='ALS')))return;
      if(!prefix.length&&!group&&!als&&!atoms.some(v=>graph.next(v,false).length))return;
      const ok=(path,flags)=>{
        if((group||als)&&!flags)return false;
        if(['loopweak','loopstrong','loopturn'].includes(id)&&fault(path)!==id)return false;
        return true;
      };
      function record(path,out,yes){
        // Prefer a two-digit chain with a common end digit and an AIC II
        // that demonstrates both cross-outs. Still accept one valid cut.
        if((two&&path[0].d!==path.at(-1).d)||(id==='chaindiff'&&out.cuts.length===1)){
          if(!fallback||path.length<fallback.path.length)fallback={...out,path,startTrue:yes,skill:id};
          return false;
        }
        best={...out,path,startTrue:yes,skill:id};
        limit=path.length-2;
        return path.length<=min+1;
      }
      for(const a of roots){
        if(!allow(a)||xy&&pop[m[a.a[0]]]!==2)continue;
        for(const yes of starts){
          if(!prefix.length&&!yes&&!graph.next(a,false).length)continue;
          const head=prefix.length?prefix:[a];
          if(head.some((v,j)=>j&&(v.strong!==truth(j,yes)||!graph.next(head[j-1],!v.strong).some(q=>equal(q,v)&&q.via===v.via))))continue;
          const queue=[{path:head,used:digitMask(head),tag:head.some(tagged)}],seen=new Set();
          for(let j=0;j<queue.length;j++){
            const {path,used,tag}=queue[j],p=path.at(-1),k=path.length;
            if(k>limit)continue;
            for(const q of graph.next(p,truth(k-1,yes))){
              if(--budget<0)return best||fallback;
              if(!allow(q,p))continue;
              if(id==='loopweak'&&(k===1||equal(a,q))&&q.via==='格内')continue;
              const hit=tag||tagged(q),ds=used|bit(q.d);
              if(two&&pop[ds]>2)continue;
              if(equal(a,q)){
                if(!(ring&&k>=4&&k%2===0||cycle&&k>=3&&k%2===1))continue;
                const full=path.concat(q);
                if(!ok(full,hit))continue;
                const effect=C.conclusion(full,m,yes);
                if((effect.place||effect.cuts.length)&&record(full,effect,yes))return best;
                continue;
              }
              if(!q.strong&&!graph.next(q,false).length||path.some(v=>equal(v,q)))continue;
              if(open&&k%2===1&&k>=3){
                const match=two?pop[ds]===2&&(k>=5||q.d!==a.d):id==='chaindiff'?q.d!==a.d&&q.a[0]!==a.a[0]:
                  id==='chainmixed'?q.a[0]===a.a[0]&&q.d!==a.d:
                  k>=5&&q.d===a.d&&(id!=='chainsame'||pop[ds]>1);
                if(match){
                  const cuts=openTargets(m,t,a,q);
                  if(cuts.length&&record(path.concat(q),{cuts},yes))return best;
                }
              }
              if(k>=limit)continue;
              const firstCell=(path[1]||q).via==='格内';
              const token=key(q)+'/'+(k%2)+'/'+(two?ds:id==='chainsame'?pop[ds]>1:hit)+
                (id==='loopturn'||id==='loopweak'?'/'+firstCell:'');
              if(seen.has(token))continue;
              seen.add(token);
              queue.push({path:path.concat(q),used:ds,tag:hit});
            }
          }
        }
      }
      return best||fallback;
    }
    function remote(){
      // An even number of identical bivalue cells puts opposite digits at
      // the ends. Require non-adjacent ends so a naked pair is never enough.
      const bi=t.cells.filter(i=>pop[m[i]]===2);
      let best;
      for(const start of bi){
        const pair=digits[m[start]],seen=new Set([start]),queue=[[start]];
        for(const path of queue){
          if(path.length>=(best?.cells.length||14))continue;
          for(const i of t.peers[path.at(-1)]){
            if(m[i]!==m[start]||seen.has(i))continue;
            seen.add(i);
            const cells=path.concat(i);queue.push(cells);
            if(cells.length<4||cells.length%2||t.sees[start][i])continue;
            const cuts=t.peers[i].filter(j=>!cells.includes(j)&&t.sees[start][j])
              .flatMap(j=>digits[m[j]&m[start]].map(d=>[j,d]));
            if(!cuts.length||best&&cells.length===best.cells.length&&cuts.length<=best.cuts.length)continue;
            const tint=[0,1].map(k=>cells.map((v,j)=>[v,pair[k^(j%2)]]));
            const lines=cells.slice(1).map((v,j)=>[[cells[j],pair[j%2]],[v,pair[j%2]],false]);
            best={cells,pair,cuts,tint,lines};
          }
        }
      }
      return best;
    }
    // Only conjugate pairs and bivalue cells are exactly-one relationships.
    // They form a bipartite network. The two colours describe whole alternate
    // assignments, never separate guesses about individual cells.
    function medusa(rule=0){
      const seen=new Set(),g=getGraph('plain'),matches=[];
      const asPair=v=>[v.a[0],v.d],same=(a,b)=>a[0]===b[0];
      const blocks=(a,b)=>same(a,b)?a[1]!==b[1]:a[1]===b[1]&&t.sees[a[0]][b[0]];
      const cells=t.cells.filter(i=>pop[m[i]]>=2).map(i=>({i,targets:digits[m[i]].map(d=>[i,d])}));
      const sites=[];
      for(const [u,unit] of t.units.entries())for(const d of t.nums){
        const targets=unit.filter(i=>m[i]&bit(d)).map(i=>[i,d]);
        if(targets.length>=2)sites.push({u,d,targets});
      }
      for(const seed of atoms){
        if(seen.has(key(seed)))continue;
        const queue=[seed],tint=[[asPair(seed)],[]],lines=[],index=new Map([[key(seed),0]]);
        seen.add(key(seed));
        let broken=false;
        for(const v of queue){
          const side=1-index.get(key(v));
          for(const q of g.next(v,false)){
            const id=key(q);
            if(index.has(id)){if(index.get(id)!==side)broken=true;continue}
            index.set(id,side);seen.add(id);queue.push(q);
            tint[side].push(asPair(q));lines.push([asPair(v),asPair(q),true]);
          }
        }
        if(broken||lines.length<3||pop[digitMask(queue)]===1)continue;
        const free=([i,d])=>!index.has(key(node(i,d)));
        const remember=(n,cuts,witness)=>{
          if(!rule||rule===n)matches.push({tint,lines,cuts,rule:n,witness});
        };
        for(const [side,group] of tint.entries()){
          for(let j=0;j<group.length;j++)for(const b of group.slice(j+1)){
            const a=group[j];
            if(blocks(a,b))remember(same(a,b)?1:2,group,{side,blockers:[a,b]});
          }
        }
        for(const atom of atoms){
          const v=asPair(atom);
          if(!free(v))continue;
          const hits=tint.map(set=>set.filter(w=>blocks(v,w)));
          if(hits.some(list=>!list.length))continue;
          for(const a of hits[0])for(const b of hits[1]){
            const n=same(a,v)&&same(b,v)?3:!same(a,v)&&!same(b,v)?4:5;
            remember(n,[v],{blockers:[a,b]});
          }
        }
        for(const scope of cells.concat(sites)){
          if(!scope.targets.every(free))continue;
          for(const [side,set] of tint.entries()){
            const blockers=scope.targets.map(v=>set.find(w=>blocks(v,w)));
            if(blockers.every(Boolean))remember(scope.i!=null?6:7,set,{...scope,side,blockers});
          }
        }
      }
      return matches.sort((a,b)=>a.lines.length-b.lines.length||a.rule-b.rule)[0];
    }
    function find(id,opts={}){
      return id==='remote'?remote():id==='medusa'?medusa(opts.rule):route(id,opts);
    }
    return {find};
  }
  return {titles,coeff,ruleNames,short,families,create,openIds,rings,closed,fault};
}
if(typeof module!=='undefined'&&module.exports)module.exports=Patterns;
