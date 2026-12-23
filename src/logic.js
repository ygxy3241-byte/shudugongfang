/* Human-readable deductions. Each result explicitly records premises and effects. */
const Logic = ((S,C)=>{
  const {table,bit,digit,digits,pop,combos}=S;
  const uniq=a=>Array.from(new Set(a));
  const unitMask=(list,m)=>list.reduce((b,i)=>b|m[i],0);
  const cutMask=(list,m,mask)=>list.flatMap(i=>digits[m[i]&mask].map(d=>[i,d]));
  const pairs=(a,x)=>a.map(i=>[i,x]);
  const sizeName=['','','数对','三数组','四数组'];
  function result(id,title,desc,marks=[],cuts=[],place=null,extra={}){
    return {id,title,desc,marks,cuts,place,focus:uniq(marks.map(p=>p[0])),...extra};
  }
  function point(t,cells){return cells.map(t.coord).join('、')}
  function describeCuts(cuts,t){
    const groups=new Map();
    for(const [i,d] of cuts){if(!groups.has(i))groups.set(i,[]);groups.get(i).push(d)}
    return [...groups].map(([i,ds])=>t.coord(i)+' 的 '+ds.sort().join('、')).join('，');
  }
  function basics(m,type=''){
    const t=table(Math.sqrt(m.length));
    if(!type||type==='full')for(const [u,unit] of t.units.entries()){
      const holes=unit.filter(i=>m[i]);
      if(holes.length===1&&pop[m[holes[0]]]===1){
        const i=holes[0],d=digit(m[i]);
        return result('full','唯一余数',t.label(u)+' 只剩 '+t.coord(i)+' 未填，缺少的数字是 '+d+'。',[[i,d]],[],[i,d],{unit:u});
      }
    }
    if(!type||type==='naked')for(const i of t.cells)if(pop[m[i]]===1){
      const d=digit(m[i]);return result('naked','显性唯一',t.coord(i)+' 的同行、同列和同宫已排除其他数字，只剩 '+d+'。',[[i,d]],[],[i,d]);
    }
    for(const [u,unit] of t.units.entries()){
      const id=u<t.n?'hrow':u<t.n*2?'hcol':'hbox';
      if(type&&id!==type)continue;
      for(const d of t.nums){
        const where=unit.filter(i=>m[i]&bit(d));
        if(where.length===1){
          const i=where[0];return result(id,'隐性唯一 · '+({hrow:'行',hcol:'列',hbox:'宫'}[id]),t.label(u)+' 的其他空格都不能填 '+d+'，因此 '+t.coord(i)+' 必须填 '+d+'。',[[i,d]],[],[i,d],{unit:u});
        }
      }
    }
  }
  function locked(m,type=''){
    const t=table(Math.sqrt(m.length)), {units,houses,n}=t;
    for(let u=0;u<units.length;u++)for(const d of t.nums){
      const b=bit(d),where=units[u].filter(i=>m[i]&b);
      if(where.length<2||where.length>3)continue;
      for(const v of houses[where[0]])if(v!==u&&where.every(j=>houses[j].includes(v))){
        const id=u>=2*n?(where.length===2?'point2':'point3'):'claim';
        if(type&&type!==id)continue;
        const cuts=pairs(units[v].filter(i=>(m[i]&b)&&!where.includes(i)),d);
        if(cuts.length)return result(id,'区块排除 · '+(id==='claim'?'行列指向宫':'宫指向行列'),t.label(u)+' 的 '+d+' 只能在 '+point(t,where)+'。它们都在'+t.label(v)+'，该区域其他格不能再放 '+d+'。',pairs(where,d),cuts,null,{unit:u});
      }
    }
  }
  function subsets(m,k=2,kind='',filter=[],showAll=false){
    const t=table(Math.sqrt(m.length)), found=[];
    if(filter.length>k)return found;
    const selected=filter.reduce((v,d)=>v|bit(d),0);
    for(const [u,unit] of t.units.entries()){
      const open=unit.filter(i=>m[i]);
      if(open.length<k)continue;
      if(kind!=='hidden'){
        const possible=open.filter(i=>pop[m[i]]>1&&pop[m[i]]<=k);
        combos(possible,k,a=>{
          const union=unitMask(a,m);
          if(pop[union]!==k||(union&selected)!==selected)return;
          const cuts=cutMask(open.filter(i=>!a.includes(i)),m,union);
          if(!showAll&&!cuts.length)return;
          found.push(result('np'+k,'显性'+sizeName[k],t.label(u)+' 中，'+point(t,a)+' 这 '+k+' 格合计只有 '+digits[union].join('、')+' 可选，其他格不能占用这些数。',cutMask(a,m,union),cuts,null,{unit:u,ds:digits[union]}));
        });
      }
      if(kind!=='naked'){
        const possible=t.nums.filter(d=>{const n=open.filter(i=>m[i]&bit(d)).length;return n>=2&&n<=k});
        combos(possible,k,ds=>{
          const mask=ds.reduce((v,d)=>v|bit(d),0);
          if((mask&selected)!==selected)return;
          const a=open.filter(i=>m[i]&mask);
          if(a.length!==k)return;
          const cuts=cutMask(a,m,t.full&~mask);
          if(!cuts.length&&(showAll||kind!=='hidden'))return; // an exact pair already appears as a naked subset
          if(!cuts.length)return;
          found.push(result('hp'+k,'隐性'+sizeName[k],t.label(u)+' 中，'+ds.join('、')+' 只出现在 '+point(t,a)+'。这 '+k+' 个数字必须占据这 '+k+' 格，可以删去格内其他候选。',cutMask(a,m,mask),cuts,null,{unit:u,ds}));
        });
      }
    }
    return found;
  }
  function findPairs(m,filter=[]){
    const hits=subsets(m,2,'',[],true);
    return hits.filter(r=>!filter.length||(filter.length===1?r.ds.includes(filter[0]):r.ds.every(d=>filter.includes(d))))
      .sort((a,b)=>b.cuts.length-a.cuts.length);
  }
  function fish(m,k=2,finned=false,style=''){
    const t=table(Math.sqrt(m.length)), n=t.n;
    if(n===6&&k>3)return;
    for(const d of t.nums)for(let axis=0;axis<2;axis++){
      const base=axis?t.col:t.row,cross=axis?t.row:t.col,positions=t.cells.filter(i=>m[i]&bit(d));
      const rows=S.range(n).map(r=>positions.filter(i=>base[i]===r)).filter(a=>a.length>1&&a.length<=k+(finned?3:0));
      const answer=combos(rows,k,parts=>{
        const core=parts.flat(),cols=uniq(core.map(i=>cross[i])),targets=positions.filter(i=>!core.includes(i));
        if(cols.length<k||((cols.length===k)===finned))return;
        return combos(cols,k,cover=>{
          const fins=core.filter(i=>!cover.includes(cross[i]));
          if(fins.length&&(!finned||fins.some(i=>t.box[i]!==t.box[fins[0]])||parts.some(a=>a.every(i=>fins.includes(i)))))return;
          const sash=fins.length&&(parts.some(a=>a.filter(i=>cover.includes(cross[i])).length<2)||cover.some(c=>core.filter(i=>cross[i]===c).length===1));
          if(style==='sash'&&!sash||style==='fin'&&sash)return;
          const cuts=pairs(targets.filter(i=>cover.includes(cross[i])&&fins.every(j=>t.sees[i][j])),d);
          if(!cuts.length)return;
          const names=['','','X-Wing','Swordfish','Jellyfish'];
          const from=parts.map(a=>t.label(base[a[0]]+axis*n)).join('、');
          const to=cover.map(r=>t.label(r+(1-axis)*n)).join('、');
          return result((sash?'sash':finned?'fin':'fish')+k,(sash?'Sashimi · 退化':finned?'Finned · 鳍形':'')+names[k],(finned?'若 '+point(t,fins)+' 的鳍都不成立，':'')+from+' 的 '+d+' 只分布于 '+to+'，恰好占满这 '+k+' 个位置。'+(finned?'若任一鳍成立，它也会排除同样的目标。':'覆盖区域的其他格可以排除 '+d+'。'),pairs(core,d),cuts,null,{fins,fishDigit:d,bases:parts.map(a=>axis*n+base[a[0]]),covers:cover.map(c=>(1-axis)*n+c)});
        });
      });
      if(answer)return answer;
    }
  }
  function wing(m,xyz=false){
    const t=table(Math.sqrt(m.length));
    for(const p of t.cells)if(pop[m[p]]===(xyz?3:2)){
      const wings=t.peers[p].filter(i=>pop[m[i]]===2&&m[i]!==m[p]&&(m[i]&m[p]));
      const res=combos(wings,2,([a,b])=>{
        const shared=m[a]&m[b];
        if(pop[shared]!==1||pop[m[p]|m[a]|m[b]]!==3||!!(m[p]&shared)!==xyz)return;
        const z=digit(shared),focus=[p,a,b];
        const cuts=pairs(t.peers[a].filter(i=>!focus.includes(i)&&t.sees[b][i]&&(!xyz||t.sees[p][i])&&(m[i]&shared)),z);
        if(!cuts.length)return;
        return result(xyz?'xyz':'xy',xyz?'XYZ-Wing':'XY-Wing','枢纽 '+t.coord(p)+' 和两翼 '+point(t,[a,b])+' 构成三数结构。无论枢纽取哪个数，'+(xyz?'这三格':'两翼')+' 至少一格填 '+z+'，同时看见它们的格子不能填 '+z+'。',cutMask(focus,m,t.full),cuts);
      });if(res)return res;
    }
  }
  function wWing(m){
    const t=table(Math.sqrt(m.length)), bivals=t.cells.filter(i=>pop[m[i]]===2);
    return combos(bivals,2,([a,b])=>{
      if(m[a]!==m[b]||t.sees[a][b])return;
      for(const x of digits[m[a]]){
        const y=digit(m[a]^bit(x)),cuts=pairs(t.peers[a].filter(i=>t.sees[b][i]&&(m[i]&bit(y))),y);
        if(!cuts.length)continue;
        for(const [u,unit] of t.units.entries()){
          const ends=unit.filter(i=>m[i]&bit(x));
          if(ends.length!==2||ends.includes(a)||ends.includes(b))continue;
          if(!((t.sees[a][ends[0]]&&t.sees[b][ends[1]])||(t.sees[b][ends[0]]&&t.sees[a][ends[1]])))continue;
          return result('w','W-Wing',point(t,[a,b])+' 都只有 '+digits[m[a]].join('、')+'。'+t.label(u)+' 的 '+x+' 强链排除了两翼同时填 '+x+' 的可能，至少一翼是 '+y+'。',[...cutMask([a,b],m,t.full),...pairs(ends,x)],cuts,null,{bridge:u});
        }
      }
    });
  }
  function twoLinks(m,type=''){
    const t=table(Math.sqrt(m.length)), {n,units,sees,row,col,box}=t;
    for(const d of t.nums){
      const b=bit(d),links=units.map((u,j)=>({u:j,a:u.filter(i=>m[i]&b)})).filter(l=>l.a.length===2);
      const r=combos(links,2,([x,y])=>{
        const all=x.a.concat(y.a);if(uniq(all).length<4)return;
        for(const a of x.a)for(const c of y.a){
          if(!sees[a][c])continue;
          const w=x.a.find(i=>i!==a),z=y.a.find(i=>i!==c);
          const bx=Math.floor(x.u/n),by=Math.floor(y.u/n);
          let id='turbot',title='多宝鱼';
          if(bx===by&&bx<2&&(bx?row[a]===row[c]:col[a]===col[c])&&!sees[w][z]){id='sky';title='摩天楼'}
          else if(bx+by===1&&box[a]===box[c]&&row[a]!==row[c]&&col[a]!==col[c]){id='kite';title='双线风筝'}
          else if(by===2&&bx!==2){id='empty';title='宫线强链'}
          if(type&&id!==type)continue;
          const cuts=pairs(t.peers[w].filter(i=>!all.includes(i)&&sees[i][z]&&(m[i]&b)),d);
          if(!cuts.length)continue;
          const path=[C.node(w,d),{...C.node(a,d),strong:true},{...C.node(c,d),strong:false},{...C.node(z,d),strong:true}];
          return result(id,title,t.label(x.u)+' 与 '+t.label(y.u)+' 分别有一对 '+d+'。内端 '+point(t,[a,c])+' 不能同时成立，外端 '+point(t,[w,z])+' 至少一个成立。',pairs(all,d),cuts,null,{path});
        }
      });
      if(r)return r;
    }
  }
  function uniqueRectangle(m,kind=''){
    const t=table(Math.sqrt(m.length));
    return combos(t.cells.filter(i=>pop[m[i]]===2),2,([a,b])=>{
      if(m[a]!==m[b]||t.row[a]===t.row[b]||t.col[a]===t.col[b])return;
      const c=t.row[a]*t.n+t.col[b],d=t.row[b]*t.n+t.col[a],rect=[a,b,c,d],pair=m[a];
      if(uniq(rect.map(i=>t.box[i])).length!==2||(pair&m[c]&m[d])!==pair)return;
      const f=rect.find(i=>m[i]!==pair);
      if(!f&&f!==0)return;
      if(m[c]===pair||m[d]===pair){
        if(kind&&kind!=='ur1')return;
        return result('ur1','唯一矩形 I',point(t,rect)+' 跨两个宫，三角只含 '+digits[pair].join('、')+'。若第四角也填其中之一，交换两数会有第二解。题目已验证唯一解。',cutMask(rect,m,pair),cutMask([f],m,pair));
      }
    });
  }
  function bug(m) {
    const t=table(Math.sqrt(m.length)),open=t.cells.filter(i=>m[i]),others=open.filter(i=>pop[m[i]]!==2);
    if(others.length!==1||pop[m[others[0]]]!==3)return;
    const i=others[0];
    for(const d of digits[m[i]]) {
      if(t.units.every(u=>t.nums.every(x=>{
        const n=u.filter(j=>m[j]&bit(x)).length;
        return x===d&&u.includes(i)?n===3:n===0||n===2;
      })))return result('bug','BUG + 1','除 '+t.coord(i)+' 外所有空格都是双值格。去掉 '+d+' 会令每个未填数字在每个相关区域都恰好出现两次，形成可互换的双值结构，与唯一解矛盾。',[[i,d]],[],[i,d]);
    }
  }
  function alsxz(m) {
    const t=table(Math.sqrt(m.length)),sets=C.almost(m,4);
    return combos(sets,2,([l,r])=>{
      if(l.cells.some(i=>r.cells.includes(i))||l.cells.length+r.cells.length<=2)return;
      const common=digits[l.union&r.union];
      for(const x of common){
        const a=l.props.find(p=>p.d===x),b=r.props.find(p=>p.d===x);
        if(!C.excludes(a,b,t))continue;
        for(const z of common)if(z!==x){
          const both=l.cells.concat(r.cells), targets=both.filter(i=>m[i]&bit(z));
          const cuts=pairs(t.cells.filter(i=>!both.includes(i)&&(m[i]&bit(z))&&targets.every(j=>t.sees[j][i])),z);
          if(cuts.length)return result('alsxz','ALS-XZ','两组近锁定集 '+point(t,l.cells)+' 和 '+point(t,r.cells)+' 共享受限数字 '+x+'。它们不能同时缺少 '+z+'，所以能看见两组内全部 '+z+' 的位置可以删数。',cutMask(both,m,t.full),cuts,null,{groups:[l.cells,r.cells],restricted:x});
        }
      }
    });
  }
  function chainHint(m,mode='mixed',max=11,first=null){
    const found=C.find(m,mode,max,first);if(!found)return;
    const t=table(Math.sqrt(m.length)), f=found.path[0],l=found.path.at(-1);
    const why=C.equal(f,l)?'沿链推导到起点为真，原假设不成立。':'终点 '+C.name(l,t)+' 为真。因此两端至少一端成立，可排除与两端都互斥的候选。';
    return result(mode,C.type(found.path),'假设 '+C.name(f,t)+' 为假，依次沿实线强链和虚线弱链推理，'+why,found.path.flatMap(p=>pairs(p.a,p.d)),found.cuts,found.place,{path:found.path});
  }
  function contradiction(m,i,d,keepState=false){
    const t=table(Math.sqrt(m.length)),ms=m.slice(),filled=t.cells.map(j=>!m[j]),log=[];
    let next=[i,d];
    const remain=t.units.map(u=>unitMask(u,m));
    while(next){
      const [j,x]=next;log.push(next);filled[j]=true;ms[j]=0;
      for(const u of t.houses[j])remain[u]&=~bit(x);
      for(const k of t.peers[j])if(!filled[k]&&(ms[k]&bit(x))){
        ms[k]&=~bit(x);
        if(!ms[k])return {log,conflict:{i:k},reason:t.coord(k)+' 没有任何候选数'};
      }
      for(const [u,unit] of t.units.entries()){
        const missing=remain[u]&~unitMask(unit,ms);
        if(missing)return {log,conflict:{unit:u,d:digits[missing][0]},reason:t.label(u)+' 无处放 '+digits[missing][0]};
      }
      next=basics(ms)?.place;
    }
    if(keepState)return {log,m:ms};
  }
  // If plain forcing stalls, try one more exhaustive split. Both alternatives
  // must lead to independently replayable contradictions. This is a hint-only
  // extension, so stored ratings and difficulty bands keep their meaning.
  function nested(m,solution,limit=4800){
    const t=table(Math.sqrt(m.length));
    function splits(a){
      const list=[];
      for(const i of t.cells)if(pop[a[i]]===2)list.push({i,choices:digits[a[i]].map(d=>[i,d])});
      for(const [unit,u] of t.units.entries())for(const d of t.nums){
        const cells=u.filter(i=>a[i]&bit(d));
        if(cells.length===2)list.push({unit,d,choices:pairs(cells,d)});
      }
      return list;
    }
    let best=Infinity,answer;
    for(const i of t.cells.filter(i=>m[i]).sort((a,b)=>pop[m[a]]-pop[m[b]])){
      for(const d of digits[m[i]]){
        if(d===solution?.[i])continue;
        const state=contradiction(m,i,d,true);
        if(!state.m||state.log.length+2>=best)continue;
        for(const split of splits(state.m)){
          const trials=[];let size=state.log.length;
          for(const [j,x] of split.choices){
            if(--limit<0)return answer;
            const proof=contradiction(state.m,j,x);
            if(!proof)break;
            size+=proof.log.length;
            if(size>=best)break;
            trials.push(proof);
          }
          if(trials.length!==2)continue;
          best=size;
          const pivot=split.i!=null?t.coord(split.i)+' 只能填 '+digits[state.m[split.i]].join(' 或 '):
            t.label(split.unit)+' 的 '+split.d+' 只可能在 '+point(t,split.choices.map(p=>p[0]));
          answer=result('nested','分支反证 · 嵌套强制链','假设 '+t.coord(i)+' 填 '+d+'，推得'+pivot+'。这两种情况都导致矛盾，最初的假设不成立。',[[i,d]],[[i,d]],null,{trunk:state.log,split,trials});
        }
        if(best<=32)return answer;
      }
    }
    return answer;
  }
  // Build an inspectable refutation for a complete-search hint. Each split is
  // exhaustive (all candidates in a cell or all positions in a unit). A failed
  // or interrupted search never yields a partial proof.
  function refute(m,i,d,limit=1600){
    const t=table(Math.sqrt(m.length));
    function prove(a,i,d){
      if(--limit<0||!(a[i]&bit(d)))return;
      const {log,conflict,reason,m:ms}=contradiction(a,i,d,true);
      if(conflict)return {log,conflict,reason,leaves:1,count:log.length};
      let split,min=10;
      for(const j of t.cells)if(pop[ms[j]]>=2&&pop[ms[j]]<min){
        min=pop[ms[j]];
        split={i:j,choices:digits[ms[j]].map(x=>[j,x])};
      }
      if(min>2)for(const [unit,row] of t.units.entries())for(const x of t.nums){
        const spots=row.filter(k=>ms[k]&bit(x));
        if(spots.length>1&&spots.length<min){
          min=spots.length;split={unit,d:x,choices:pairs(spots,x)};
        }
      }
      if(!split)return;
      const children=[];let leaves=0,count=log.length;
      for(const [j,x] of split.choices){
        const child=prove(ms,j,x);
        if(!child)return;
        children.push(child);leaves+=child.leaves;count+=child.count;
      }
      return {log,split,children,count,leaves};
    }
    return prove(m,i,d);
  }
  function forcing(m,solution){
    const t=table(Math.sqrt(m.length));let best;
    for(const i of t.cells.filter(i=>m[i]).sort((a,b)=>pop[m[a]]-pop[m[b]])){
      for(const d of digits[m[i]])if(d!==solution?.[i]){
        const c=contradiction(m,i,d);
        if(!c||best&&c.log.length>=best.log.length)continue;
        const short=c.log.slice(1,5).map(([a,x])=>t.coord(a)+'='+x).join('，');
        best=result('forcing','矛盾强制链','假设 '+t.coord(i)+' 填 '+d+'，'+(short?'依次得到 '+short+(c.log.length>5?' 等结论':'')+'，':'')+'最终 '+c.reason+'，故假设不成立。',c.log.slice(1,5),[[i,d]],null,{log:c.log,conflict:c.conflict});
        if(c.log.length<=3)return best;
      }
      if(best&&best.log.length<8)return best;
    }
    return best;
  }
  function moreRect(m,kind=2){
    const t=table(Math.sqrt(m.length));
    return combos(t.cells.filter(i=>pop[m[i]]===2),2,([a,b])=>{
      const mask=m[a];
      if(mask!==m[b]||t.row[a]!==t.row[b]&&t.col[a]!==t.col[b])return;
      const rows=t.row[a]===t.row[b],base=rows?t.col:t.row;
      for(let j=0;j<t.n;j++){
        const c=rows?j*t.n+base[a]:base[a]*t.n+j,d=rows?j*t.n+base[b]:base[b]*t.n+j;
        const rect=[a,b,c,d];
        if(c===a||pop[m[c]]<3||pop[m[d]]<3||(m[c]&m[d]&mask)!==mask||uniq(rect.map(i=>t.box[i])).length!==2)continue;
        const lead=point(t,[a,b])+' 构成 '+digits[mask].join('、')+' 数对。为保证唯一解，'+point(t,[c,d])+' 不能只用这两个数。';
        if(kind===2&&m[c]===m[d]&&pop[m[c]]===3){
          const z=digit(m[c]^mask);
          const cuts=pairs(t.peers[c].filter(i=>t.sees[i][d]&&(m[i]&bit(z))),z);
          if(cuts.length)return result('ur2','唯一矩形 II',lead+'这两格的额外候选都是 '+z+'，至少一格必须填它。',cutMask(rect,m,t.full),cuts);
        }
        if(kind===4)for(const x of digits[mask])for(const u of t.houses[c])if(t.houses[d].includes(u)){
          const y=digit(mask^bit(x));
          if(t.units[u].filter(i=>m[i]&bit(x)).length===2)
            return result('ur4','唯一矩形 IV',lead+t.label(u)+' 的 '+x+' 必在这两格之一，另一格必须用额外的数字，故可同时排除 '+y+'。',cutMask([a,b],m,mask).concat(pairs([c,d],x)),pairs([c,d],y),null,{bridge:u});
        }
      }
    });
  }
  function wxyz(m){
    const t=table(Math.sqrt(m.length));
    const cells=t.cells.filter(i=>pop[m[i]]>=2&&pop[m[i]]<=4);
    return combos(t.nums,4,ds=>{
      const mask=ds.reduce((v,d)=>v|bit(d),0),sub=cells.filter(i=>(m[i]&mask)===m[i]);
      return combos(sub,4,a=>{
        if(unitMask(a,m)!==mask||!a.some(i=>pop[m[i]]>2))return;
        const repeat=ds.filter(d=>{
          const w=a.filter(i=>m[i]&bit(d));
          return w.some(i=>w.some(j=>j!==i&&!t.sees[i][j]));
        });
        if(repeat.length!==1)return;
        const z=repeat[0],spots=a.filter(i=>m[i]&bit(z));
        const cuts=pairs(t.cells.filter(i=>!a.includes(i)&&(m[i]&bit(z))&&spots.every(j=>t.sees[i][j])),z);
        if(!cuts.length)return;
        return result('wxyz','WXYZ-Wing',point(t,a)+' 只含 '+ds.join('、')+'。除 '+z+' 外，其余数的候选位置两两可见，各最多填一格。因此四格中至少一格要填 '+z+'。',cutMask(a,m,t.full),cuts);
      });
    });
  }
  function coloring(m,kind=''){
    const t=table(Math.sqrt(m.length));
    for(const d of t.nums){
      const locations=t.cells.filter(i=>m[i]&bit(d)),visited=new Set(),links=t.cells.map(()=>[]);
      for(const unit of t.units){
        const a=unit.filter(i=>m[i]&bit(d));if(a.length!==2)continue;
        links[a[0]].push(a[1]);links[a[1]].push(a[0]);
      }
      for(const i of locations){
        if(visited.has(i)||!links[i].length)continue;
        const sets=[[i],[]],queue=[[i,0]];
        visited.add(i);
        for(const [v,col] of queue)for(const j of links[v])if(!visited.has(j)){
          visited.add(j);queue.push([j,1-col]);sets[1-col].push(j);
        }
        if(queue.length<3)continue;
        const all=sets.flat(),info={sets,d},text='数字 '+d+' 的强链两端必然一真一假。交替染色后，同色候选的真假相同。';
        for(const set of sets)if(!kind||kind==='wrap'){
          const a=set.find(v=>set.some(j=>t.sees[v][j]));if(a===undefined)continue;
          const b=set.find(v=>t.sees[v][a]);
          return result('wrap','简单染色 · 同色矛盾',text+t.coord(a)+' 与 '+t.coord(b)+' 同色却互斥，所以这一色全为假。',pairs(all,d),pairs(set,d),null,info);
        }
        if(!kind||kind==='trap'){
          const cuts=pairs(locations.filter(j=>!all.includes(j)&&sets.every(set=>set.some(v=>t.sees[v][j]))),d);
          if(cuts.length)return result('trap','简单染色 · 异色夹击',text+'能同时看见两种颜色的外部候选，无论哪一色为真都不成立。',pairs(all,d),cuts,null,info);
        }
      }
    }
  }
  function emptyRectangle(m){
    const t=table(Math.sqrt(m.length)),n=t.n;
    for(const d of t.nums)for(let b=0;b<n;b++){
      const block=t.units[2*n+b],spots=block.filter(i=>m[i]&bit(d));
      if(spots.length<3)continue;
      for(const p of block){
        if(!spots.every(i=>t.row[i]===t.row[p]||t.col[i]===t.col[p])||spots.some(i=>i===p))continue;
        for(const side of [0,1]){
          const [row,col]=side?[t.col,t.row]:[t.row,t.col];
          if(!spots.some(i=>row[i]===row[p])||!spots.some(i=>col[i]===col[p]))continue;
          const outer=t.units[side*n+row[p]].filter(i=>t.box[i]!==b&&m[i]&bit(d));
          for(const a of outer){
            const u=(1-side)*n+col[a],line=t.units[u].filter(i=>m[i]&bit(d));
            if(line.length!==2)continue;
            const q=line.find(i=>i!==a);
            const z=t.cells.find(i=>row[i]===row[q]&&col[i]===col[p]);
            if(t.box[z]===b||!(m[z]&bit(d)))continue;
            return result('er','空矩形','宫内 '+d+' 集中在穿过 '+t.coord(p)+' 的两条线上。若 '+t.coord(z)+' 填 '+d+'，宫内 '+d+' 会迫使 '+t.coord(a)+' 排除 '+d+'，而 '+t.label(u)+' 的另一处 '+t.coord(q)+' 也被排除，产生矛盾。',pairs(spots.concat([a,q]),d),[[z,d]],null,{pivot:p,side,bridge:u});
          }
        }
      }
    }
  }

  function fallback(m,solution){
    const t=table(Math.sqrt(m.length)),i=t.cells.filter(i=>m[i]).sort((a,b)=>pop[m[a]]-pop[m[b]])[0];
    if(i!==undefined&&solution)return result('search','分支验证','已用完整搜索验证唯一解。'+t.coord(i)+' 的候选 '+digits[m[i]].join('、')+' 中，只有 '+solution[i]+' 能完成整盘。',[[i,solution[i]]],[],[i,solution[i]]);
  }
  const api={moreRect,wxyz,coloring,emptyRectangle,basics,locked,subsets,findPairs,fish,wing,wWing,twoLinks,uniqueRectangle,bug,alsxz,chainHint,forcing,nested,refute,describeCuts,fallback,cutMask,result};
  return (typeof module!=='undefined'&&module.exports?require('./advanced'):Advanced)(S,C,api);
})(...(typeof module!=='undefined'&&module.exports?[require('./core'),require('./chain')]:[Sudoku,Chains]));
if(typeof module!=='undefined'&&module.exports)module.exports=Logic;
