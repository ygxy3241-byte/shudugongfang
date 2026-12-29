/* Extra human strategies. All inferences use candidate masks only.
   The solution is never an input to the pattern or chain searches. */
function Advanced(S,C,L){
  const {table,bit,pop,digit,digits,combos}=S,{result,cutMask}=L;
  const patterns=(typeof module!=='undefined'&&module.exports?require('./patterns'):Patterns)(S,C);
  const tab=m=>table(Math.sqrt(m.length)),union=(a,m)=>a.reduce((s,i)=>s|m[i],0);
  const fmt=(t,a)=>a.map(t.coord).join('、'),pairs=(a,d)=>a.map(i=>[i,d]);
  const key=(i,d)=>9*i+d-1,decode=id=>[Math.floor(id/9),id%9+1];
  const uniqCuts=a=>Array.from(new Set(a.map(([i,d])=>key(i,d))),decode);
  const coeff={
    full:1,naked:2.3,hbox:1.2,hrow:1.5,hcol:1.5,point2:2.6,point3:2.6,claim:2.8,
    np2:3,direct3:3.1,fish2:3.2,hp2:3.4,fin2:3.4,sash2:3.5,np3:3.6,hp3:4,fish3:4,er:4,sky:4,xy:4.2,strong2:4.3,xyz:4.4,w:4.4,
    ur1:4.5,ur2:4.5,ur3:4.5,ur4:4.5,alp:4.5,fin3:4.6,sash3:4.7,sdc:5,fish4:5.4,sky3:5.4,fin4:5.5,wxyz:5.5,sash4:5.6,strong3:5.6,bug:5.6,bug2:5.7,vwxyz:6.4,uvwxyz:6.6,
    ringy:6.5,ringx:6.5,forcex:6.6,forcing:7,bicycle:7,chainmixed:7.2,chaingroup:7.3,ring:7.4,alsxz:7.5,ate:7.5,alsxy:8,chainals:8.1,blossom:8.2,cellchain:8.3,regionchain:8.4,
    np4:4.5,hp4:5.4,kite:4,turbot:4.3,empty:4.3,wrap:4.6,trap:4.6,chainx:6.1,chainxy:6.2,cycle:6.8,search:10,
    ...patterns.coeff
  };
  function direct3(m){
    const t=tab(m);
    for(const r of L.subsets(m,3,'hidden')){
      const a=m.slice();for(const [i,d] of r.cuts)a[i]&=~bit(d);
      for(const [u,unit] of t.units.entries())for(const d of t.nums){
        const pos=unit.filter(i=>a[i]&bit(d));
        if(pos.length!==1||!r.cuts.some(([i,v])=>d===v&&unit.includes(i)))continue;
        const i=pos[0];
        return result('direct3','直观三数组',t.label(r.unit)+' 的 '+r.ds.join('、')+' 占据 '+fmt(t,r.focus)+'。排除这些格里的 '+d+' 后，'+t.label(u)+' 只剩 '+t.coord(i)+' 能填 '+d+'。',r.marks,[],[i,d],{unit:r.unit,focus:[...r.focus,i],targetUnit:u,intermediate:r.cuts,ds:r.ds});
      }
    }
  }
  function ur3(m){
    const t=tab(m);
    return combos(t.cells.filter(i=>pop[m[i]]===2),2,([a,b])=>{
      const mask=m[a],row=t.row[a]===t.row[b];
      if(mask!==m[b]||!row&&t.col[a]!==t.col[b])return;
      for(let j=0;j<t.n;j++){
        const other=i=>row?j*t.n+t.col[i]:t.row[i]*t.n+j;
        const c=other(a),d=other(b),rect=[a,b,c,d];
        if(pop[m[c]]<3||pop[m[d]]<3||(m[c]&m[d]&mask)!==mask||new Set(rect.map(i=>t.box[i])).size!==2)continue;
        const z=(m[c]|m[d])&~mask;
        if(pop[z]<2||pop[z]>4)continue;
        for(const u of t.houses[c])if(t.houses[d].includes(u)){
          const free=t.units[u].filter(i=>!rect.includes(i)&&m[i]);
          for(let n=pop[z];n<=4;n++){
            const r=combos(free.filter(i=>pop[m[i]]>=2&&pop[m[i]]<=n&&!(m[i]&mask)),n-1,extra=>{
              const pool=union(extra,m)|z;
              if(pop[pool]!==n)return;
              const cuts=cutMask(free.filter(i=>!extra.includes(i)),m,pool);
              if(cuts.length)return result('ur3','唯一矩形 III','为了避免可互换的 '+digits[mask].join('、')+' 矩形，'+fmt(t,[c,d])+' 至少有一格要用 '+digits[z].join('、')+' 中的数。把它们视作一个虚拟格，与 '+fmt(t,extra)+' 组成 '+n+' 数组，排除'+t.label(u)+' 中其余位置的相应候选。',cutMask(rect.concat(extra),m,t.full),cuts,null,{unit:u});
            });if(r)return r;
          }
        }
      }
    });
  }
  function alp(m){
    const t=tab(m);
    for(let line=0;line<t.n*2;line++)for(const box of new Set(t.units[line].map(i=>t.houses[i][2]))){
      for(const [u,v] of [[line,box],[box,line]]){
        const shared=t.units[u].filter(i=>t.houses[i].includes(v)&&m[i]);
        if(shared.length<2)continue;
        for(const a of t.units[v])if(!shared.includes(a)&&pop[m[a]]===2){
          const xy=m[a],g=shared.filter(i=>m[i]&xy);
          if(g.length<2||(union(g,m)&xy)!==xy)continue;
          const other=t.units[u].filter(i=>!shared.includes(i)&&m[i]&xy);
          if(other.length!==1)continue;
          const b=other[0];
          if((m[b]&xy)!==xy)continue;
          const cuts=cutMask(t.units[v].filter(i=>i!==a&&!shared.includes(i)),m,xy).concat(cutMask([b],m,~xy));
          if(cuts.length)return result('alp','Almost Locked Pair · 欠一数对',t.label(u)+' 的 '+digits[xy].join('、')+' 只在交集 '+fmt(t,g)+' 和 '+t.coord(b)+' 中出现。交集至少要放一个，而 '+t.coord(a)+' 在'+t.label(v)+' 占去一个，所以交集恰好放一个。',cutMask(g.concat(a,b),m,xy),cuts,null,{overlap:g,outside:[a,b],houses:[u,v]});
        }
      }
    }
  }
  // A box/line intersection plus two disjoint subsets, one on either side.
  function sue(m){
    const t=tab(m);
    for(let line=0;line<t.n*2;line++)for(const box of new Set(t.units[line].map(i=>t.houses[i][2]))){
      const shared=t.units[line].filter(i=>t.houses[i].includes(box)&&m[i]);
      for(let size=2;size<=shared.length;size++){
        const hit=combos(shared,size,core=>{
          const mask=union(core,m);
          if(pop[mask]!==size+2)return;
          const sets=u=>{
            const cells=t.units[u].filter(i=>!shared.includes(i)&&pop[m[i]]>=2&&pop[m[i]]<=4);
            const found=[];
            for(let n=1;n<=3;n++)combos(cells,n,a=>{
              const z=union(a,m);
              if(pop[z]===n+1&&pop[z&mask]>=2)found.push({a,z});
            });
            return found;
          };
          const lines=sets(line);if(!lines.length)return;
          const boxes=sets(box);
          for(const l of lines)for(const b of boxes){
            if(l.z&b.z)continue;
            const all=core.concat(l.a,b.a);
            const side=(u,a,v)=>cutMask(t.units[u].filter(i=>!all.includes(i)),m,a.z|(mask&~v.z));
            const cuts=uniqCuts(side(line,l,b).concat(side(box,b,l)));
            if(cuts.length)return result('sdc','Sue de Coq · 融合待定数组','交集 '+fmt(t,core)+' 有 '+digits[mask].join('、')+'。'+fmt(t,l.a)+' 与 '+fmt(t,b.a)+' 是两组候选互不重叠的待定数组，各只能给交集留出一个数。两侧都被占满，可在对应行列和宫内删数。',cutMask(all,m,t.full),cuts,null,{groups:[core,l.a,b.a],houses:[line,box]});
          }
        });if(hit)return hit;
      }
    }
  }
  function bug2(m){
    const t=tab(m),open=t.cells.filter(i=>m[i]),multi=open.filter(i=>pop[m[i]]!==2);
    if(multi.length<2||multi.some(i=>pop[m[i]]!==3))return;
    for(const d of digits[multi.reduce((v,i)=>v&m[i],t.full)]){
      const b=bit(d),cuts=pairs(t.peers[multi[0]].filter(i=>(m[i]&b)&&multi.every(j=>t.sees[i][j])),d);
      if(!cuts.length)continue;
      const a=m.slice();for(const i of multi)a[i]&=~b;
      if(!t.units.every(u=>t.nums.every(x=>{
        const n=u.filter(i=>a[i]&bit(x)).length;
        return n===2||n===0&&!u.some(i=>m[i]&bit(x));
      })))continue;
      return result('bug2','BUG + 2 · 二向值坟墓 II','若 '+fmt(t,multi)+' 都不填 '+d+'，每个空格只剩两数，每个未填数在对应区域也只剩两处，违反唯一解。因此至少有一格填 '+d+'。',pairs(multi,d),cuts);
    }
  }
  function bigWing(m,k,sets=C.almost(m,k-1)){
    const t=tab(m),biv=t.cells.filter(i=>pop[m[i]]===2);
    for(const s of sets)if(s.cells.length===k-1)for(const a of biv){
      if(s.cells.includes(a)||(s.union&m[a])!==m[a])continue;
      for(const x of digits[m[a]]){
        const z=digit(m[a]^bit(x)),xs=s.cells.filter(i=>m[i]&bit(x)),zs=s.cells.filter(i=>m[i]&bit(z));
        if(!xs.every(i=>t.sees[a][i])||zs.every(i=>t.sees[a][i]))continue;
        const cuts=pairs(t.peers[a].filter(i=>!s.cells.includes(i)&&m[i]&bit(z)&&zs.every(j=>t.sees[i][j])),z);
        if(cuts.length){
          const id=k===5?'vwxyz':'uvwxyz';
          return result(id,id.toUpperCase()+'-Wing',fmt(t,s.cells)+' 共含 '+k+' 种候选。若这些格都不填 '+z+'，就一定有一格填 '+x+'，迫使 '+t.coord(a)+' 填 '+z+'。排除所有同时看见这些 '+z+' 的候选。',cutMask(s.cells.concat(a),m,t.full),cuts,null,{groups:[s.cells,[a]],restricted:x});
        }
      }
    }
  }

  function strongLinks(m,count=3,sky=false){
    const t=tab(m);
    for(const d of t.nums){
      const links=[];
      for(const [u,unit] of t.units.entries()){
        const a=unit.filter(i=>m[i]&bit(d));
        if(a.length===2)for(const i of [0,1])links.push([a[i],a[1-i],u]);
      }
      function join(cells,units){
        const start=cells[0],end=cells.at(-1),axis=Math.floor(units[0]/t.n);
        if(units.length===count){
          if(t.sees[start][end])return;
          const cuts=pairs(t.peers[start].filter(i=>!cells.includes(i)&&t.sees[i][end]&&m[i]&bit(d)),d);
          if(!cuts.length)return;
          const path=cells.map((i,k)=>k?{...C.node(i,d),strong:!!(k%2),via:t.label(k%2?units[k>>1]:t.houses[i].find(u=>t.houses[cells[k-1]].includes(u)))}:C.node(i,d));
          return result(sky?'sky3':'strong'+count,sky?'Skyscraper · 摩天楼三数组':'Strong Links · 强链'+count+'数组',units.map(t.label).join('、')+' 中的 '+d+' 各有两个位置。用弱链把这 '+count+' 对强链连起来，外端 '+fmt(t,[start,end])+' 至少有一处为真。',pairs(cells,d),cuts,null,{path});
        }
        for(const [i,j,u] of links){
          if(cells.includes(i)||cells.includes(j)||units.includes(u))continue;
          if(cells.length&&!t.sees[i][end])continue;
          if(sky&&(u>=2*t.n||cells.length&&(Math.floor(u/t.n)!==axis||(axis?t.row:t.col)[i]!==(axis?t.row:t.col)[end])))continue;
          const r=join(cells.concat(i,j),units.concat(u));if(r)return r;
        }
      }
      const r=join([],[]);if(r)return r;
    }
  }
  // Assign three base cells. A common peer must retain at least one option.
  function aligned(m){
    const t=tab(m),all=t.cells.filter(i=>pop[m[i]]>=2&&pop[m[i]]<=5);
    const watchers=all.filter(i=>pop[m[i]]<=3),patterns=new Set();
    for(const watch of watchers){
      const found=combos(all.filter(i=>t.sees[watch][i]),3,cells=>{
        const code=cells.join();if(patterns.has(code))return;patterns.add(code);
        const pool=union(cells,m),w=watchers.filter(i=>(m[i]&pool)===m[i]&&cells.every(j=>t.sees[i][j]));
        if(w.length<2)return;
        const [a,b,c]=cells,support=[0,0,0],blocked=[];
        for(const x of digits[m[a]])for(const y of digits[m[b]]){
          if(x===y&&t.sees[a][b])continue;
          for(const z of digits[m[c]]){
            if(x===z&&t.sees[a][c]||y===z&&t.sees[b][c])continue;
            const mask=bit(x)|bit(y)|bit(z),i=w.find(i=>(m[i]&mask)===m[i]);
            if(i!=null){blocked.push({v:[x,y,z],i});continue}
            support[0]|=bit(x);support[1]|=bit(y);support[2]|=bit(z);
          }
        }
        if(support.some(v=>!v))return;
        const cuts=cells.flatMap((i,k)=>cutMask([i],m,~support[k]));
        if(!cuts.length)return;
        const cases=blocked.filter(v=>cuts.some(([i,d])=>v.v[cells.indexOf(i)]===d));
        const peers=[...new Set(cases.map(v=>v.i))];if(peers.length<2)return;
        return result('ate','Aligned Triple Exclusion · 均衡三数组','逐一排列 '+fmt(t,cells)+' 的候选，忽略相互冲突的组合。含目标候选的 '+cases.length+' 个其余组合，都会让 '+fmt(t,peers)+' 中至少一格无数可填。',cutMask(cells.concat(peers),m,t.full),cuts,null,{cases,cells});
      });
      if(found)return found;
    }
  }
  function alsPath(m,count=3,sets=C.almost(m,4)){
    const t=tab(m),edges=sets.map(()=>[]),has=(s,d)=>s.props.find(p=>p.d===d);
    for(let i=0;i<sets.length;i++)for(let j=i+1;j<sets.length;j++){
      const l=sets[i],r=sets[j];
      if(!(l.union&r.union)||l.cells.some(k=>r.cells.includes(k)))continue;
      for(const x of digits[l.union&r.union])if(C.excludes(has(l,x),has(r,x),t)){
        edges[i].push([j,x]);edges[j].push([i,x]);
      }
    }
    let budget=40000;
    function go(list,rc,used){
      if(--budget<0)return;
      const head=sets[list[0]],end=sets[list.at(-1)];
      if(list.length===count){
        if(used.length<=count||list.at(-1)<list[0])return;
        for(const z of digits[head.union&end.union]){
          if(z===rc[0]||z===rc.at(-1))continue;
          const loc=has(head,z).a.concat(has(end,z).a);
          const cuts=pairs(t.peers[loc[0]].filter(i=>!used.includes(i)&&(m[i]&bit(z))&&loc.every(j=>t.sees[i][j])),z);
          if(!cuts.length)continue;
          const path=[],regions=list.map(i=>sets[i].cells),letters='ABCDE';
          list.forEach((id,k)=>{
            const s=sets[id];
            path.push({...has(s,k?rc[k-1]:z),...(k?{strong:false,via:'受限公共数'}:{})});
            path.push({...has(s,rc[k]||z),strong:true,via:'ALS',region:s.cells});
          });
          return result(count===3?'alsxy':'chainals',count===3?'ALS-XY-Wing · 待定数组翼':'ALS Chain · 待定数组链',
            regions.map((a,k)=>letters[k]+' 组 '+fmt(t,a)).join('，')+'。相邻组依次通过受限公共数 '+rc.join(' → ')+' 连接。若首组缺 '+z+'，则每组的另一个连接数被迫出现，末组必含 '+z+'。',cutMask(used,m,t.full),cuts,null,{path,regions,rc});
        }return;
      }
      for(const [j,x] of edges[list.at(-1)]){
        if(budget<0)return;
        if(x===rc.at(-1)||sets[j].cells.some(i=>used.includes(i)))continue;
        const r=go(list.concat(j),rc.concat(x),used.concat(sets[j].cells));if(r)return r;
      }
    }
    for(let i=0;i<sets.length&&budget>0;i++){
      const r=go([i],[],sets[i].cells);if(r)return r;
    }
  }
  function blossom(m,sets=C.almost(m,4)){
    const t=tab(m);
    for(const center of t.cells)if(pop[m[center]]===3||pop[m[center]]===4){
      const ds=digits[m[center]];
      const petals=ds.map(x=>sets.filter(s=>s.union&bit(x)&&!s.cells.includes(center)&&s.props.find(v=>v.d===x).a.every(i=>t.sees[i][center])));
      if(petals.some(a=>!a.length))continue;
      let budget=4500;
      function choose(list,used,mask){
        if(!mask||--budget<0)return;
        if(list.length===ds.length){
          if(list.every(s=>s.cells.length===1))return;
          for(const z of digits[mask]){
            const spots=used.filter(i=>m[i]&bit(z));
            const cuts=pairs(t.peers[spots[0]].filter(i=>!used.includes(i)&&(m[i]&bit(z))&&spots.every(j=>t.sees[i][j])),z);
            if(cuts.length){
              const regions=list.map(s=>s.cells);
              return result('blossom','Death Blossom · 死亡绽放','花心 '+t.coord(center)+' 有 '+ds.join('、')+'。'+regions.map((a,j)=>ds[j]+' 对应花瓣 '+fmt(t,a)).join('，')+'。无论花心取哪个数，都会让对应花瓣失去该数，从而必须包含 '+z+'。',cutMask(used,m,t.full),cuts,null,{regions,center});
            }
          }return;
        }
        for(const s of petals[list.length]){
          if(budget<0)return;
          if(s.cells.some(i=>used.includes(i)))continue;
          const r=choose(list.concat(s),used.concat(s.cells),mask&s.union);if(r)return r;
        }
      }
      const r=choose([],[center],t.full&~m[center]);if(r)return r;
    }
  }

  // Vertex 2*k is "k is false", 2*k+1 is "k is true". Search actual
  // implications, recording predecessor vertices for the on-board proof.
  function network(m){
    const t=tab(m),size=18*t.N,adj=Array.from({length:size},()=>[]),all=[],cell=[],house=[];
    function links(row){
      if(row.length<2)return;
      if(row.length===2){
        const [a,b]=row;adj[2*a].push(2*b+1);adj[2*b].push(2*a+1);
      }
      for(const a of row)for(const b of row)if(a!==b)adj[2*a+1].push(2*b);
    }
    for(const i of t.cells){
      const ids=digits[m[i]].map(d=>key(i,d));all.push(...ids);links(ids);
      if(ids.length>=3)cell.push({ids,i});
    }
    for(const [u,unit] of t.units.entries())for(const d of t.nums){
      const ids=unit.filter(i=>m[i]&bit(d)).map(i=>key(i,d));links(ids);
      if(ids.length>=3)house.push({ids,u,d});
    }
    function convert(list){
      return list.map((v,k)=>{
        const [i,d]=decode(v>>1),n=C.node(i,d);
        if(!k)return n;
        const [j]=decode(list[k-1]>>1);
        return {...n,strong:!!(v&1),via:j===i?'格内':t.label(t.houses[i].find(u=>t.houses[j].includes(u)))};
      });
    }
    const trace=(a,b,prev)=>{
      const path=[b];while(b!==a){b=prev[b];path.push(b)}return path.reverse();
    };
    const queue=new Int16Array(size),seen=new Int32Array(size),prev=new Int16Array(size),depth=new Int16Array(size);
    let marker=0;
    function find(kind='best',limit=15,opts={}){
      const x=kind==='ringx'||kind==='chainx'||kind==='forcex',y=kind==='ringy'||kind==='chainxy';
      const ring=['ring','ringx','ringy','bicycle','anyring'].includes(kind);
      const closed=kind==='forcex'||kind==='cycle',want=ring||closed;
      let best,dist=limit+1,budget=150000;
      const roots=opts.digit?all.slice().sort((a,b)=>Number(b%9===opts.digit-1)-Number(a%9===opts.digit-1)):all;
      for(const a of roots){
        if(opts.root!=null&&opts.root!==a||y&&pop[m[Math.floor(a/9)]]!==2)continue;
        const first=!!opts.startTrue||closed&&opts.startTrue!==false;
        const start=2*a+Number(first);
        let head=0,tail=1;queue[0]=start;depth[start]=0;seen[start]=++marker;
        while(head<tail){
          const p=queue[head++],k=depth[p]+1;
          if(k>=dist)continue;
          for(const q of adj[p]){
            if(--budget<=0)return best;
            const b=q>>1;
            if(x&&b%9!==a%9||y&&((q&1)?Math.floor(b/9)!==Math.floor(p/18):Math.floor(b/9)===Math.floor(p/18)||pop[m[Math.floor(b/9)]]!==2))continue;
            if(ring&&q===start&&k>=4){
              const seq=trace(start,p,prev);
              if(new Set(seq.map(s=>s>>1)).size!==seq.length)continue;
              const path=convert(seq.concat(start));
              if(kind==='bicycle'&&(path.every(v=>v.d===path[0].d)||path.every(v=>pop[m[v.a[0]]]===2)))continue;
              if(kind==='ring'&&(k<6||path.every(v=>v.d===path[0].d)))continue;
              const effect=C.conclusion(path,m,first);
              if(!effect.cuts.length)continue;
              best=chainResult(kind==='anyring'?'ring':kind,path,effect,t,first);dist=k;
              if(k<=6)return best;
              continue;
            }
            if(seen[q]===marker)continue;
            prev[q]=p;depth[q]=k;seen[q]=marker;queue[tail++]=q;
            if(k<3||k%2===0||ring||closed&&a!==b)continue;
            if(!want&&a!==b){
              if(y&&b%9!==a%9)continue;
              // Two endpoint propositions must share an incompatible candidate.
              if(a%9!==b%9&&Math.floor(a/9)!==Math.floor(b/9)){
                if(!t.sees[Math.floor(a/9)][Math.floor(b/9)])continue;
                if(!(m[Math.floor(a/9)]&bit(b%9+1))&&!(m[Math.floor(b/9)]&bit(a%9+1)))continue;
              }
              if(a%9===b%9&&!adj[2*a+1].some(z=>adj[q].includes(z)))continue;
            }
            const path=convert(trace(start,q,prev));
            if(kind==='chainmixed'&&C.type(path)!=='AIC 交替推理链')continue;
            if((kind==='chainx'||kind==='chainxy')&&(a===b||k<5))continue;
            const effect=C.conclusion(path,m,first);
            if(!effect.cuts.length&&!effect.place)continue;
            let id=kind;
            if(kind==='best')id=a===b?'cycle':path.every(v=>v.d===path[0].d)?'chainx':C.type(path)==='XY-Chain'?'chainxy':'chainmixed';
            best=chainResult(id,path,effect,t,first);dist=k;
            if(k<=3)return best;
            break;
          }
        }
      }
      return best;
    }
    function multi(region=false){
      const cache=new Map();
      function reachable(id){
        if(cache.has(id))return cache.get(id);
        const start=id*2+1;
        const parent=new Int16Array(size);parent.fill(-1);parent[start]=start;
        let head=0,tail=1;queue[0]=start;depth[start]=0;
        while(head<tail){
          const p=queue[head++];
          if(depth[p]>=13)continue;
          for(const q of adj[p])if(parent[q]===-1){
            parent[q]=p;depth[q]=depth[p]+1;queue[tail++]=q;
          }
        }
        const info={parent,reach:queue.slice(1,tail)};cache.set(id,info);return info;
      }
      let best,bestLen=Infinity;
      for(const {ids,i,u,d} of (region?house:cell)){
        if(ids.length>5)continue;
        const hit=ids.map(reachable);
        if(hit.some(a=>!a.reach.length))continue;
        for(const q of hit[0].reach){
          if(ids.includes(q>>1)||!hit.every(a=>a.parent[q]!==-1))continue;
          const proofs=ids.map((id,k)=>trace(id*2+1,q,hit[k].parent));
          const total=proofs.reduce((n,s)=>n+s.length,0);
          if(total>=bestLen||proofs.every(s=>s.length<=2))continue;
          const branches=proofs.map(convert),marks=ids.map(decode),end=decode(q>>1),v=t.coord(end[0])+' 的 '+end[1];
          const why=region?t.label(u)+' 的 '+d+' 只能落在 '+fmt(t,marks.map(a=>a[0])):t.coord(i)+' 只能填 '+digits[m[i]].join('、');
          best=result(region?'regionchain':'cellchain',region?'Region Chains · 区域强制链组':'Cell Chains · 单元格强制链组',why+'。分别假定每种情况为真，'+ids.length+' 条链都推出 '+v+((q&1)?' 成立。':' 不成立。'),marks,(q&1)?[]:[end],(q&1)?end:null,{branches,path:branches[0],startTrue:true,unit:u});
          bestLen=total;
        }
      }
      return best;
    }
    return {find,multi};
  }
  function chainResult(id,path,effect,t,startTrue=false){
    const head=C.name(path[0],t),tail=C.name(path.at(-1),t);
    const title=patterns.titles[id]||{chainx:'X-Chain · 单数链',chainxy:'XY-Chain · 双值链',chainmixed:'AIC · 交替推理链',chaingroup:'Grouped AIC · 组交替推理链',ringx:'Bidirectional X-Cycle · 双向 X 链',ringy:'Bidirectional Y-Cycle · 双向 Y 链',bicycle:'Bidirectional Cycle · 双向链',ring:'AIC Ring · 连续环',forcex:'Forcing X-Chain · 强制 X 链',cycle:'不连续环'}[id]||C.type(path);
    let desc;
    if(effect.ring){
      const link=effect.edges[0].j;
      desc='强弱交替闭环，正向和反向推理都成立。每条弱链的两端恰有一个为真。'+C.name(path[link-1],t)+' 与 '+C.name(path[link],t)+' 互斥且至少一真，可排除同时与它们冲突的候选。';
    }else if(effect.cycle)desc='假设 '+head+' 为'+(startTrue?'真':'假')+'，沿强弱链回到起点，反而得到它为'+(startTrue?'假':'真')+'。'+
      (path[0].a.length===1?'所以该候选必须'+(startTrue?'删除。':'成立。'):startTrue?'所以组内这些候选全部排除。':'所以组内至少一处成立，可以排除同时看见整组的同数。');
    else{
      const list=[...new Set(path.map(v=>v.d))];
      desc=(id==='chaindouble'?'全链只用 '+list.join(' 和 ')+'。':'')+'若 '+head+' 为假，沿强链（实线）和弱链（虚线）推出 '+tail+' 为真。首尾至少一端为真，'+
        (patterns.families(path,t).includes('chaindiff')?'两格又互相看得见，因此可以交叉排除 '+L.describeCuts(effect.cuts,t)+'。':
         patterns.families(path,t).includes('chainmixed')?'两端又在同一格，这格只能填 '+path[0].d+' 或 '+path.at(-1).d+'，其余候选都可以排除。':'可排除与两端都互斥的候选。');
    }
    return result(id,title,desc,path.flatMap(v=>pairs(v.a,v.d)),effect.cuts,effect.place,{path,startTrue,...effect});
  }

  function patternResult(id,hit,t){
    if(!hit)return;
    if(hit.path)return chainResult(id,hit.path,hit,t,hit.startTrue);
    const {tint,cuts,cells,pair,rule,witness}=hit;
    const color=i=>i?'绿色':'紫色';
    let desc;
    if(id==='remote'){
      desc=fmt(t,cells)+' 都只剩 '+pair.join('、')+'，相邻两格必须取不同数字。共有 '+cells.length+' 格，首尾必定各取一种。看见首尾的格子两个数都不能填。';
    }else{
      const reason=rule===1?'同一格不能填两个数':rule===2?'同一个数在同一区域不能填两次':
        rule===6?'会让 '+t.coord(witness.i)+' 没有数可填':rule===7?'会让'+t.label(witness.u)+' 无处放 '+witness.d:'';
      desc='每对强链都恰好一真一假。紫色和绿色中恰好有一整组为真。'+
        (witness.side!=null?'若'+color(witness.side)+'成立会出现矛盾，'+reason+'。这一色全部排除。':
         '无论哪一色成立，'+L.describeCuts(cuts,t)+' 都会与它冲突，因此可以删除。');
    }
    return result(id,patterns.titles[id],desc,tint.flat(),cuts,null,hit);
  }

  function analysis(m,solution){
    let sets,net,family;
    const byShape=(id,options)=>patternResult(id,(family??=patterns.create(m)).find(id,options),tab(m));
    const als=()=>sets??=C.almost(m,4),links=()=>net??=network(m);
    const detect={
      direct3:()=>direct3(m),ur1:()=>L.uniqueRectangle(m),ur2:()=>L.moreRect(m,2),ur3:()=>ur3(m),ur4:()=>L.moreRect(m,4),
      alp:()=>alp(m),sdc:()=>sue(m),er:()=>L.emptyRectangle(m),xy:()=>L.wing(m),xyz:()=>L.wing(m,true),w:()=>L.wWing(m),
      wxyz:()=>L.wxyz(m),vwxyz:()=>bigWing(m,5,C.almost(m,4)),uvwxyz:()=>bigWing(m,6,C.almost(m,5)),
      strong2:()=>strongLinks(m,2),strong3:()=>strongLinks(m),sky3:()=>strongLinks(m,3,true),
      bug:()=>L.bug(m),bug2:()=>bug2(m),alsxz:()=>L.alsxz(m),alsxy:()=>alsPath(m,3,als()),chainals:()=>alsPath(m,4,als())||alsPath(m,5,als()),
      blossom:()=>blossom(m,als()),ate:()=>aligned(m),cellchain:()=>links().multi(),regionchain:()=>links().multi(true),
      chaingroup:()=>{
        const r=C.find(m,'group',15);
        if(r)return chainResult('chaingroup',r.path,r,tab(m));
      },
      forcing:()=>L.forcing(m,solution)
    };
    function find(id){
      if(Object.hasOwn(patterns.coeff,id)||id==='cycle')return byShape(id);
      if(detect[id])return detect[id]();
      if(['full','naked','hbox','hrow','hcol'].includes(id))return L.basics(m,id);
      if(['point2','point3','claim'].includes(id))return L.locked(m,id);
      if(['sky','turbot','empty','kite'].includes(id))return L.twoLinks(m,id);
      if(id==='trap'||id==='wrap')return L.coloring(m,id);
      if(/^[nh]p[234]$/.test(id))return L.subsets(m,+id[2],id[0]==='n'?'naked':'hidden')[0];
      if(/^(fish|sash|fin)[234]$/.test(id))return L.fish(m,+id.at(-1),!id.startsWith('fish'),id.slice(0,-1));
      if(id==='ring')return links().find(id,18)||byShape(id);
      if(['chainx','chainxy','chainmixed','ringx','ringy','bicycle','anyring','forcex'].includes(id))return links().find(id,18)||(id==='forcex'&&links().find(id,18,{startTrue:false})||undefined);
    }
    function first(ids){for(const id of ids){const step=find(id);if(step)return step}}
    function advanced(){
      let step=L.wing(m)||L.twoLinks(m)||L.wing(m,true)||L.wWing(m)||L.fish(m,3)||L.emptyRectangle(m)||L.coloring(m)||
        L.uniqueRectangle(m)||L.moreRect(m,2)||ur3(m)||L.moreRect(m,4)||alp(m)||L.bug(m)||bug2(m)||L.fish(m,2,true)||L.fish(m,4)||
        L.fish(m,3,true)||sue(m)||L.wxyz(m)||strongLinks(m,3,true)||strongLinks(m)||L.fish(m,4,true);
      if(step)return step;
      step=bigWing(m,5,als())||bigWing(m,6);
      if(step)return step;
      const net=links();
      step=net.find('best',15);
      if(step){
        const ring=net.find('anyring',Math.min(14,step.path.length+2));
        if(ring&&ring.cuts.length>=step.cuts.length)return ring;
        return step;
      }
      return first(['chaingroup','alsxz','alsxy','chainals','blossom','ate','cellchain','regionchain','forcex','cycle','forcing']);
    }
    return {find,advanced,first,links,byShape};
  }
  function hint(m,solution){
    const easy=L.basics(m)||L.locked(m)||L.subsets(m,2)[0]||L.subsets(m,3)[0]||L.fish(m)||L.subsets(m,4)[0];
    if(easy)return easy;
    return analysis(m,solution).advanced()||L.fallback(m,solution);
  }
  const linkLength=s=>s.branches?Math.max(...s.branches.map(a=>a.length-1)):s.path?s.path.length-1:s.log?.length||0;
  return {...L,coeff,network,analysis,hint,linkLength,patterns,chainResult};
}
if(typeof module!=='undefined'&&module.exports)module.exports=Advanced;
