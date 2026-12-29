/* Board-specific teaching notes. Propositions use the original candidate masks,
   including deliberate eliminations. The guide never edits the live puzzle. */
const Coach=((S,C,L)=>{
  const {bit,digits,pop}=S;
  const unique=a=>Array.from(new Set(a)),list=a=>a.join('、');
  const only=(a,d)=>a.map(i=>[i,d]);
  const spots=v=>only(v.a,v.d);
  const linksInfo='实线是强链，两端至少有一个成立。排除一端，另一端就必须成立。虚线是弱链，两端不能都成立。确定一端，才可以排除另一端。';
  const groupInfo='把同一个数字的几个位置合起来看。组为真，表示其中至少有一格填这个数，暂时不知道是哪格。组为假，表示这一组里没有一格填它。';
  const alsInfo='同一区域里的几格，要填互不相同的数字。如果候选种类比格数多一，最多只能少用一种。这样的格子叫待定数组，也写作 ALS。';
  const scope=(t,arr)=>t.houses[arr[0]].filter(u=>arr.every(i=>t.houses[i].includes(u)));
  const unitFor=(t,m,u,v)=>{
    if(u.d!==v.d)return;
    const a=unique(u.a.concat(v.a)),all=scope(t,a);
    return all.find(h=>t.label(h)===v.via&&(!v.strong||t.units[h].filter(i=>m[i]&bit(v.d)).length===a.length))
      ??all.find(h=>!v.strong||t.units[h].filter(i=>m[i]&bit(v.d)).length===a.length);
  };
  const who=(v,t)=>list(v.a.map(t.coord))+(v.a.length>1?' 这一组的 ':' 的 ')+v.d;
  function say(v,yes,t){
    const target=list(v.a.map(t.coord));
    if(v.a.length===1)return target+(yes?' 填 ':' 不填 ')+v.d;
    return target+(yes?' 中至少有一格填 ':' 都不填 ')+v.d;
  }
  function conflict(t,i,d,v){
    if(i===v.a[0]&&v.a.length===1&&v.d!==d)return '同一格不能同时填 '+d+' 和 '+v.d;
    const all=scope(t,[i,...v.a]);
    if(all.length)return list(v.a.map(t.coord))+' 和它同在'+t.label(all[0]);
    return v.a.map(j=>t.coord(j)+' 和它同在'+t.label(scope(t,[i,j])[0])).join('，');
  }
  // A link is justified by the house that actually supplied the conjugate
  // pair, which need not be the first house shared by the two cells.
  function link(m,u,v){
    const t=S.table(Math.sqrt(m.length)),coord=t.coord;
    const cells=unique(u.a.concat(v.a)),left=say(u,!v.strong,t),right=say(v,v.strong,t);
    const group=u.a.length>1||v.a.length>1;
    const unit=unitFor(t,m,u,v);
    const cap=v.strong?'强链（实线）· 从排除到确定':'弱链（虚线）· 从确定到排除';
    const more=linksInfo+(group?' '+groupInfo:'');
    let text,why=more,focus=cells;
    if(v.via==='ALS'){
      const a=v.region,mask=a.reduce((b,i)=>b|m[i],0);
      const leftOver=digits[mask&~bit(u.d)];
      text=list(a.map(coord))+' 这 '+a.length+' 格共能选 '+list(digits[mask])+'。前面已推出'+left+'，只剩 '+list(leftOver)+'，每个都要用。因此'+right+'。';
      focus=a;
      why=alsInfo+' 这组里能填 '+u.d+' 的位置只有 '+list(u.a.map(coord))+'，能填 '+v.d+' 的位置只有 '+list(v.a.map(coord))+'。';
    }else if(u.d!==v.d&&cells.length===1){
      text=v.strong?coord(cells[0])+' 只剩 '+list(digits[m[cells[0]]])+' 两个候选。既然它不填 '+u.d+'，这一格就只能填 '+v.d+'。':
        '刚才已推出'+left+'。同一格只能放一个数，所以'+right+'。';
      why=(v.strong?'两个候选恰好有一个是真的，才能这样推。多出第三个候选，这条强链就不能用。':'即使这一格还有其他候选，一旦填了 '+u.d+'，包括 '+v.d+' 在内的其他数字就都不能填。')+' '+more;
    }else if(v.strong){
      text=t.label(unit)+'必须有一个 '+v.d+'，能填的位置只有 '+list(cells.map(coord))+'。既然'+left+'，就能确定'+right+'。';
      why='沿着框出的'+t.label(unit)+'找 '+v.d+'，确认除 '+list(cells.map(coord))+' 以外没有其他位置。'+more;
    }else if(unit!=null){
      text='按前一步，'+left+'。'+t.label(unit)+' 不能出现两个 '+v.d+'，所以'+right+'。';
      why='这两个位置'+(group?'组':'')+'都在'+t.label(unit)+'。即便这里还有别的 '+v.d+' 候选，这个方向的推理仍然成立。'+more;
    }else{
      text='已知'+left+'。无论是哪一格填 '+v.d+'，都会挡住 '+list(v.a.map(coord))+'，所以'+right+'。';
      why=v.a.map(i=>coord(i)+' 受到限制，因为'+conflict(t,i,v.d,u)+'。').join('')+' '+groupInfo;
    }
    return {title:cap,text,why,unit,focus,marks:spots(u).concat(spots(v)),path:[u,v],startTrue:!v.strong};
  }
  function build(input,remove,s){
    const board=S.array(input),m=S.candidates(board,remove),t=S.table(Math.sqrt(m.length));
    const {coord,label,units,houses}=t,{id,marks=[],cuts=[],place}=s,frames=[];
    const print=a=>list(a.map(coord)),loc=(a,d)=>a.filter(i=>m[i]&bit(d));
    const mask=a=>a.reduce((z,i)=>z|m[i],0);
    const options=i=>list(digits[m[i]]);
    const what=(i,d)=>coord(i)+' 的 '+d;
    const notes=(a,ds=t.nums)=>a.flatMap(i=>digits[m[i]].filter(d=>ds.includes(d)).map(d=>[i,d]));
    const cellsOf=a=>unique(a.map(v=>v[0]));
    const fmt=a=>L.describeCuts(a,t);
    const all=s.focus||cellsOf(marks);
    const sets=a=>a.map(i=>coord(i)+' 可填 '+options(i)).join('，');
    const same=(i,j)=>label(scope(t,[i,j])[0]);
    const byDigit=ds=>ds.map(d=>d+' 只在 '+print(loc(units[s.unit],d))).join('，');
    function add(title,text,why,info={}){
      const r={stage:frames.length?'推理':'观察',title,text,why,marks:[],cuts:[],...info};
      r.focus??=cellsOf(r.marks.concat(r.alt||[]));frames.push(r);
      return r;
    }
    function cover(a,d,targets=cuts){
      const [i]=targets[0],which=targets.map(x=>x[0]);
      const why=which.map(j=>coord(j)+' 与这些位置的关系为 '+a.map(k=>coord(k)+'（'+same(j,k)+'）').join('、')+'。').join('');
      add('检查哪些格子会冲突','如果 '+coord(i)+' 填 '+d+'，就会使 '+print(a)+' 全都不能填 '+d+'。前面已经证明，至少一处要填 '+d+'。'+(which.length>1?'其余橙圈也会造成相同冲突。':''),why,{marks:only(a,d),alt:targets,stage:'核对'});
    }
    function chooseWhy(v,w,targets){
      return targets.map(([i,d])=>coord(i)+' 填 '+d+' 会挡住两端。对 '+who(v,t)+'，'+conflict(t,i,d,v)+'。对 '+who(w,t)+'，'+conflict(t,i,d,w)+'。').join('');
    }
    const assertion=place?'在 '+coord(place[0])+' 填入 '+place[1]+'。':cuts.length?'删去 '+fmt(cuts)+'。':'这里的数对已锁定，其他格子里没有需要删的候选。';
    const hints={};
    function challenge(question,answers,correct,reason){frames.at(-1).question={question,answers,correct,reason}}
    function base(){
      const [i,d]=place;
      if(id==='full'){
        const filled=units[s.unit].filter(k=>board[k]);
        add('数一数还缺什么',label(s.unit)+' 只剩 '+coord(i)+' 没填。已经有 '+list(filled.map(j=>board[j]).sort())+'。','每一行、每一列和每一宫，都要将 1 到 '+t.n+' 各用一次。',{unit:s.unit,focus:[i]});
        return;
      }
      if(id==='naked'){
        add('逐个排除不能填的数字','看 '+coord(i)+' 所在的行、列和宫。这里已经排除了 '+list(t.nums.filter(n=>n!==d))+'，只剩一个候选。',
          houses[i].map(h=>label(h)+' 已有 '+(list(units[h].map(j=>board[j]).filter(Boolean))||'零个数字')+'。').join('')+((remove?.[i])?'还要排除已划掉的 '+list(digits[remove[i]])+'。':''),{focus:[i],regions:houses[i].map(h=>units[h])});
        return;
      }
      const u=s.unit,why=units[u].filter(k=>!board[k]&&k!==i).map(j=>{
        const other=t.peers[j].find(k=>board[k]===d);
        return coord(j)+(other==null?' 的这个候选先前已经排除。':' 与 '+coord(other)+' 同在'+same(j,other)+'，不能再填 '+d+'。');
      }).join('');
      add('只找数字 '+d,'从'+label(u)+'找能填 '+d+' 的空格。即使一个格子有多个候选，也可能是整个区域里放 '+d+' 的唯一位置。',why||'这个区域只剩一个空格。',{unit:u});
      add('确认只剩一个落点','把其他位置都排除后，'+label(u)+' 只有 '+coord(i)+' 能填 '+d+'。','这里数的是 '+d+' 在整个区域里有几个位置，不需要这格只剩一个候选。',{marks,unit:u});
    }
    function subset(){
      const hidden=id[0]==='h'||id==='direct3',a=cellsOf(marks),ds=s.ds,k=a.length;
      const u=label(s.unit),info={marks,unit:s.unit};
      if(hidden){
        add('先在'+u+'里找 '+list(ds),'只看这 '+k+' 个数，暂时忽略别的候选。'+byDigit(ds)+'。','隐性数组要按数字找位置。每个数都得在'+u+'出现一次。'+print(a)+' 里即使还写着别的数，也要计入。',info);
        add(k+' 个数正好占满 '+k+' 格','把落点合在一起，只有 '+print(a)+'。这 '+k+' 个数不能挤在同一格，所以必须把这些格子全部占满。','如果其中一格填了别的数，就要把 '+k+' 个数塞进 '+(k-1)+' 格，做不到。先不用判断哪个数填哪格。',info);
        if(id==='direct3'){
          const [i,d]=place,targets=s.intermediate.filter(([j,x])=>x===d&&houses[j].includes(s.targetUnit));
          add('换到'+label(s.targetUnit)+'看 '+d,'刚才的三格已被占满，'+print(cellsOf(targets))+' 不能再放 '+d+'。这样'+label(s.targetUnit)+' 只剩 '+coord(i)+' 一个落点。','这里只用三数组排掉与 '+d+' 有关的候选，再找唯一位置。真正应用时只填结果格。',{marks:place?[place]:[],alt:targets,unit:s.targetUnit});
        }else{
          challenge('哪些候选可以删？',['这几格内的其他数字','区域外所有同数'],0,'这些数字只能占这几格，所以格内的其他数字要让位。');
        }
      }else{
        add('在'+u+'找候选少的格子',sets(a)+'。把它们的候选放在一起，去掉重复数字后只剩 '+list(ds)+'。','显性数组要先选格，再数候选种类。每格不必写满这 '+k+' 种数，但不能混入第 '+(k+1)+' 种。',info);
        add('为什么能把这些数留给它们','同在'+u+'的 '+k+' 格不能重复。它们合计刚好有 '+k+' 种选择，所以 '+list(ds)+' 都要在 '+print(a)+' 里用掉。','如果其中一种数字被区域里别的格子占用，这 '+k+' 格就只剩 '+(k-1)+' 种数，至少两格会重复。',info);
        challenge('现在能确定什么？',['已经知道每格的值','同一区域的其他格要让位'],1,'知道哪些格子占用这组数就够了，每格的具体取值仍可能不确定。');
      }
      if(cuts.length)add('把范围限制在'+u,'橙圈中的候选'+(hidden?'会挤占已锁定的位置。':'会抢走这组格子必须使用的数字。')+'看看 '+coord(cuts[0][0])+'，它的 '+cuts[0][1]+' 就有这个问题。','只删橙圈标记的候选。'+(hidden?'其他格里的数字不受这一步影响。':'不要删掉蓝圈里这组数本身。'),{...info,alt:cuts,stage:'核对'});
    }
    function locked(){
      const d=marks[0][1],v=scope(t,all.concat(cellsOf(cuts))).find(u=>u!==s.unit);
      add('从'+label(s.unit)+'找 '+d,label(s.unit)+' 缺一个 '+d+'，候选只在 '+print(all)+'。','把它们当成一组。虽然还不能确定是哪格，但这一组里必须放一个 '+d+'。',{marks,unit:s.unit});
      add('再沿'+label(v)+'看过去','这些候选全部落在'+label(v)+'。无论哪格填 '+d+'，都会占用'+label(v)+'里唯一的 '+d+' 名额。','只有这些候选全部集中在同一条行、列或同一宫时，这个排除才成立。',{marks,alt:cuts,unit:v});
    }
    function fish(){
      const {bases,covers,fins,fishDigit:d}=s;
      const bs=list(bases.map(label)),cs=list(covers.map(label)),k=bases.length;
      const body=all.filter(i=>!fins.includes(i)),fish=only(body,d),fin=only(fins,d);
      const info={marks:fish,alt:fin,regions:bases.map(h=>units[h])};
      const byBase=bases.map(h=>label(h)+' 在 '+print(loc(units[h],d))).join('，');
      add('沿'+(bases[0]<t.n?'行':'列')+'找数字 '+d,'先看 '+bs+'。每条线都必须放一个 '+d+'。'+(fins.length?'橙圈是超出主要范围的候选，叫作“鳍”。':'蓝圈是这几条线上全部可能的位置。'),byBase+'。逐条确认没有漏掉任何一个 '+d+'。',info);
      add((fins.length?'情况一 · 鳍都不成立':'换个方向数位置'),(fins.length?'暂时排除 '+print(fins)+' 的 '+d+'。':'')+bs+' 各要放一个 '+d+'，现在全部挤在 '+cs+' 里。每条线只能放一个，所以这 '+k+' 条线都会用上。',
        (id.startsWith('sash')?'退化鱼形少了常规鱼形的部分交点，仍可按必需的名额推理。':'')+'需要 '+k+' 个 '+d+'，只有 '+k+' 条线可放。若有一条被线外候选占掉，余下 '+(k-1)+' 条线就不够用了。',{marks:fish,regions:covers.map(h=>units[h])});
      if(fins.length){
        add('情况二 · 有一个鳍成立','若 '+print(fins)+' 中有一格填 '+d+'，所有与每个鳍都同行、同列或同宫的 '+d+' 就会被排除。','具体看 '+coord(cuts[0][0])+'。'+conflict(t,cuts[0][0],d,{a:fins,d})+'。鳍的位置还不能确定，所以必须检查每一个。',{marks:fin,alt:cuts,regions:[units[houses[fins[0]][2]]]});
      }
      add('检查目标是否满足条件','看 '+coord(cuts[0][0])+'。它在 '+label(covers.find(h=>houses[cuts[0][0]].includes(h)))+'，却不在最初的 '+bs+' 内。'+(fins.length?'它还与每个鳍冲突。两种情况下都不能填 '+d+'。':'这条线的 '+d+' 已被刚才的结构占用。'),'橙圈是逐格核对后的目标。'+cuts.map(([j])=>coord(j)+' 属于'+label(covers.find(h=>houses[j].includes(h)))+(fins.length?'，也与全部鳍冲突':'')+'。').join(''),{marks:fish.concat(fin),alt:cuts,stage:'核对'});
      if(fins.length)challenge('只满足第一种情况能删吗？',['能','不能'],1,'只要还有一种情况允许这个候选数成立，就不能排除它。');
    }
    function wing(){
      const [p,a,b]=all,z=cuts[0][1],piv=options(p);
      add('找出中间格和两翼',coord(p)+' 可填 '+piv+'，分别和 '+coord(a)+'、'+coord(b)+' 相邻。'+sets([a,b])+'。两翼都能填 '+z+'。',
        '中间格叫枢纽。'+coord(p)+' 与 '+coord(a)+' 同在'+same(p,a)+'，与 '+coord(b)+' 同在'+same(p,b)+'。两翼各只有两种选择，它们之间不必互相看得见。',{marks:notes([p]),alt:notes([a,b])});
      for(const d of digits[m[p]]){
        if(d===z){
          add('如果 '+coord(p)+' 填 '+d,'这时中间格自己就是 '+z+'。所以最后检查目标时，它必须连中间格也能看见。','这一步解释了 XYZ 翼和 XY 翼的区别。XYZ 翼的中间格多了两翼共有的候选。',{marks:[[p,z]]});
          continue;
        }
        const j=[a,b].find(i=>m[i]&bit(d));
        add('如果 '+coord(p)+' 填 '+d,coord(j)+' 和它同在'+same(p,j)+'，不能再填 '+d+'。'+coord(j)+' 原本只有 '+options(j)+'，因此必须填 '+z+'。','这里是假设其中一种情况。回到原盘，再对中间格的其他候选做同样的检查。',{marks:[[p,d],[j,z]],alt:[[j,d]],unit:scope(t,[p,j])[0]});
      }
      const targets=loc(all,z);
      add('把所有情况放在一起',coord(p)+' 只有 '+piv+' 这些选择。不论实际是哪种，'+print(targets)+' 里至少有一格填 '+z+'。','我们并不知道哪一格一定填 '+z+'。但是想要在别处排除 '+z+'，知道至少有一格成立就够了。',{marks:only(targets,z)});
      challenge('目标格需要能看见哪些位置？',['任意一个蓝圈','所有蓝圈'],1,'如果漏了一处，那一处成立时就无法排除目标。');
      cover(targets,z);
    }
    function wWing(){
      const [a,b,c,d]=all,x=marks.at(-1)[1],z=cuts[0][1];
      const ordered=t.sees[a][c]&&t.sees[b][d]?[a,b]:[b,a];
      add('找两组相同的双值格',print([a,b])+' 各自只剩 '+options(a)+' 两种选择。两个格子不在同一区域，需要借助另外两个位置把它们连起来。','双值格就是只剩两种候选的格子。这里不能当作同一区域的显性数对。',{marks:notes([a,b])});
      add('用 '+x+' 搭桥',label(s.bridge)+' 的 '+x+' 只可能在 '+print([c,d])+'。必须正好有一处填 '+x+'。','同一区域只能填一个 '+x+'，也不能少。把这两种情况都检查一遍。',{marks:only([c,d],x),unit:s.bridge});
      for(const [k,i] of [c,d].entries()){
        const j=ordered[k];
        add('若 '+coord(i)+' 填 '+x,coord(j)+' 与它同在'+same(i,j)+'，就不能填 '+x+'。它只有 '+options(j)+' 可选，只好填 '+z+'。','这两个假设已经包含了'+label(s.bridge)+'所有能放 '+x+' 的位置。',{marks:[[i,x],[j,z]],alt:[[j,x]],unit:scope(t,[i,j])[0]});
      }
      cover([a,b],z);
    }
    function wxyz(){
      const z=cuts[0][1],ds=digits[mask(all)],rest=ds.filter(d=>d!==z);
      add('数清这四格有哪些数字',print(all)+' 四格的全部候选合起来是 '+list(ds)+'。先单独检查 '+list(rest)+'。',sets(all)+'。',{marks});
      for(const d of rest){
        const a=loc(all,d);
        add('数字 '+d+' 最多用一次',a.length===1?'这四格中只有 '+coord(a[0])+' 能放 '+d+'。':print(a)+' 是能填 '+d+' 的全部位置，任意两个都同行、同列或同宫，因此不能同时填 '+d+'。','即使这四格分布在不同区域，也可逐个数字检查是否能重复。',{marks:only(a,d)});
      }
      add('剩下的数字一定要用','如果这四格都不填 '+z+'，就只剩 '+list(rest)+'。它们各最多用一次，只能填三格，第四格会空着。','只要求 '+z+' 出现至少一次，不需要知道具体填在哪里。',{marks:only(loc(all,z),z)});
      cover(loc(all,z),z);
    }
    function rectangle(){
      const rect=all.slice(0,4),a=rect.slice(0,2),roof=rect.slice(2),mask2=m[a[0]],ds=digits[mask2],nums=list(ds);
      const double=rect.filter(i=>m[i]===mask2),extra=rect.filter(i=>m[i]!==mask2),opts=digits[mask(extra)&~mask2];
      const boxNames=list(unique(rect.map(i=>label(houses[i][2]))));
      add('从四个角找一对数',print(rect)+' 是一个矩形的四角，正好跨 '+boxNames+'。'+print(double)+' 只剩 '+nums+'，另外的角也有这两个候选。','唯一矩形依赖题目只有一个解。检查四角必须分布在两行、两列和恰好两个宫。',{marks:notes(rect,ds),regions:[rect]});
      const ordered=rect.slice().sort((a,b)=>a-b);
      const pattern=k=>ordered.map((j,q)=>coord(j)+' 填 '+ds[k^Number(q===1||q===2)]).join('，');
      add('为什么四角不能只用 '+nums,'如果四角只填这两个数，交换两种数字后，每行、每列和每宫仍各有一个。这样会得到两个解，与本题唯一解矛盾。',
        '把两种排法写出来看看。第一种为 '+pattern(0)+'。交换后为 '+pattern(1)+'。其他格完全不用动。',{marks:notes(rect,ds),alt:notes(extra,opts),regions:[rect]});
      if(id==='ur1'){
        add('只有一角能打破互换','另外三格都没有别的选择。要避开双解，'+coord(extra[0])+' 只能从 '+list(opts)+' 里选，因此要排除 '+nums+'。','橙圈标出了这格中不能保留的两个数。',{marks:notes(extra,opts),alt:cuts});
      }else if(id==='ur2'){
        const z=opts[0];
        add('两角共有一种额外选择',print(roof)+' 除了 '+nums+'，都只多了 '+z+'。至少有一角必须用 '+z+' 才能避免互换。',sets(roof)+'。',{marks:only(roof,z)});
        cover(roof,z);
      }else if(id==='ur3'){
        const helper=all.slice(4),pool=digits[(mask(roof)&~mask2)|mask(helper)],u=label(s.unit);
        add('把额外选择看成一个位置',print(roof)+' 至少有一格要用 '+list(opts)+' 里的数。先给它预留一个位置，叫作虚拟格。','虚拟格只是为了数名额，不能在盘面上直接填它。这两格都属于'+u+'。',{marks:notes(roof,opts),unit:s.unit});
        add('和旁边的格子凑成数组',sets(helper)+'。加上预留的位置，'+u+'里至少有 '+pool.length+' 格要用 '+list(pool)+'。恰好占满，所以其他格不能再用这些数。','这些格子不能重复。如果在别处用掉一个，只剩 '+(pool.length-1)+' 个数，就不够分了。',{marks:notes(roof,opts).concat(notes(helper)),alt:cuts,unit:s.unit});
      }else{
        const y=cuts[0][1],x=ds.find(d=>d!==y);
        add('在两角之间找强链',label(s.bridge)+' 的 '+x+' 只有 '+print(roof)+' 两个落点，必须用掉其中一格。另一格就得用额外的候选。','两角中无论哪一格填了 '+x+'，另一格如果填 '+y+'，四角就会回到可互换的状态。',{marks:only(roof,x),alt:cuts,unit:s.bridge});
      }
    }
    function color(){
      const [a,b]=s.sets,d=s.d,remaining=a.concat(b),arr=[a[0]],seen=new Set(arr);
      for(const i of arr)for(const u of houses[i]){
        const pos=loc(units[u],d);if(pos.length!==2)continue;
        const j=pos.find(k=>k!==i);if(seen.has(j)||!remaining.includes(j))continue;
        seen.add(j);arr.push(j);
        const current=[a.filter(k=>seen.has(k)),b.filter(k=>seen.has(k))];
        add('沿'+label(u)+'给 '+d+' 分色',label(u)+' 的 '+d+' 只有 '+print(pos)+' 两个位置，必定一真一假。把 '+coord(i)+' 和 '+coord(j)+' 涂成不同颜色。','从第一个位置出发，每经过一对只有两个落点的强链就换一种颜色。最终同色的位置真假相同。',{d,sets:current,unit:u,focus:pos,marks:only(arr,d)});
      }
      if(id==='wrap'){
        const bad=cuts.map(a=>a[0]),i=bad.find(i=>bad.some(j=>t.sees[i][j])),j=bad.find(j=>t.sees[i][j]);
        add('检查同色的两个位置',coord(i)+' 和 '+coord(j)+' 同在'+same(i,j)+'，不能都填 '+d+'。可它们是同一种颜色，要么都填，要么都不填，所以这种颜色全部不成立。','同色的位置通过偶数次真假切换连在一起，结论相同。',{sets:s.sets,d,focus:[i,j],unit:scope(t,[i,j])[0]});
      }else{
        for(const [i] of cuts){
          const u=a.find(j=>t.sees[i][j]),v=b.find(j=>t.sees[i][j]);
          add('检查 '+what(i,d),'若紫色成立，'+coord(u)+' 会在'+same(i,u)+'挡住它。若绿色成立，'+coord(v)+' 会在'+same(i,v)+'挡住它。两种情况都不能填。','同一组强链连起来后，紫色与绿色恰好有一色为真。这里只检查能同时看到两色的格子。',{sets:s.sets,d,focus:[i,u,v],alt:[[i,d]]});
        }
      }
    }
    function er(){
      const d=cuts[0][1],z=cuts[0][0],core=all.slice(0,-2),[a,q]=all.slice(-2),p=s.pivot;
      const one=core.filter(j=>t.sees[j][z]),two=core.filter(j=>!one.includes(j));
      add('观察宫内的空交点',label(houses[p][2])+' 的 '+d+' 全在穿过 '+coord(p)+' 的一行和一列上。交点 '+coord(p)+' 本身不能填 '+d+'。','这就是空矩形。这里的“空”表示交点没有这个候选，它可以已经填了别的数。',{marks:only(one,d),alt:only(two,d),unit:houses[p][2],focus:core.concat(p)});
      add('假设 '+coord(z)+' 填 '+d,'这会通过'+same(z,one[0])+'排除 '+print(one)+' 的 '+d+'。宫里的 '+d+' 只好落在 '+print(two)+'。','假设只用于推理，不会改变你的盘面。',{marks:only([z,...two],d),alt:only(one,d)});
      add('检查另一条线',label(s.bridge)+' 的 '+d+' 只有 '+print([a,q])+'。'+coord(a)+' 会被宫中剩下的 '+d+' 挡住，'+coord(q)+' 又被假设的 '+coord(z)+' 挡住。这条线就无处放 '+d+'。','前者同在'+same(a,two[0])+'，后者同在'+same(q,z)+'。因此最初的假设不成立。',{marks:only([z,...two],d),alt:only([a,q],d),unit:s.bridge});
    }
    function als(arr,k){
      const ds=digits[mask(arr)];
      return (k!=null?'第 '+(k+1)+' 组 ':'')+print(arr)+'，'+arr.length+' 格共有 '+ds.length+' 种候选（'+list(ds)+'）';
    }
    function alsPair(){
      const [a,b]=s.groups,x=s.restricted,z=cuts[0][1],left=loc(a,x),right=loc(b,x),zs=loc(a.concat(b),z);
      add('先数格子，再数候选',als(a,0)+'。'+als(b,1)+'。每组的候选种类都只比格数多一。',alsInfo+' '+sets(a.concat(b))+'。',{marks:notes(a),alt:notes(b),regions:s.groups});
      add('找到不能共用的 '+x,'第一组的 '+x+' 只在 '+print(left)+'，第二组只在 '+print(right)+'。一个组用了 '+x+'，另一组就不能再用。这叫受限公共数。',left.map(i=>coord(i)+' 的 '+x+' 会挡住另一组，因为'+conflict(t,i,x,{a:right,d:x})+'。').join(''),{marks:only(left,x),alt:only(right,x),regions:s.groups});
      add('假设两组都不用 '+z,'每组都只能少用一种数。如果两组都缺 '+z+'，它们就都得用 '+x+'。这与前一步矛盾，所以至少有一组要用 '+z+'。','第一组缺 '+z+' 时必须用 '+list(digits[mask(a)&~bit(z)])+'。第二组缺 '+z+' 时必须用 '+list(digits[mask(b)&~bit(z)])+'。',{marks:only(zs,z),alt:only(left.concat(right),x),regions:s.groups});
      cover(zs,z);
    }
    function blossom(){
      const p=s.center,z=cuts[0][1],groups=s.regions;
      add('先找花心',coord(p)+' 是花心，只有 '+options(p)+' 可选。对每种取值，找一组会因此少掉一种候选的格子，这组叫花瓣。',alsInfo+' 每片花瓣都是这样的数组。',{marks:notes([p]),regions:groups,focus:[p]});
      for(const [k,a] of groups.entries()){
        const x=digits[m[p]][k],ds=digits[mask(a)&~bit(x)];
        add('如果花心填 '+x,als(a)+'。'+coord(p)+' 填 '+x+' 会排除 '+print(loc(a,x))+' 中的 '+x+'，于是这组必须把 '+list(ds)+' 都用上，其中就有 '+z+'。',loc(a,x).map(i=>coord(i)+' 与花心同在'+same(i,p)+'。').join('')+alsInfo,{marks:[[p,x],...only(loc(a,z),z)],alt:only(loc(a,x),x),regions:[a]});
      }
      add('哪一个数每次都会出现','花心的所有选项都检查过了。无论最终选哪一个，总有一片花瓣得填 '+z+'。','这不表示每片花瓣都要填 '+z+'，所以找目标时要能看到各片花瓣中所有可能的 '+z+'。',{marks:only(loc(groups.flat(),z),z),regions:groups});
      cover(loc(groups.flat(),z),z);
    }
    function alp(){
      const [a,b]=s.outside,[u,v]=s.houses,g=s.overlap,ds=digits[m[a]];
      add('观察两个区域交叠的地方',label(u)+' 和'+label(v)+' 都含有 '+print(g)+'。'+label(u)+' 里的 '+list(ds)+' 只可能放在这些格子和 '+coord(b)+'。','先把只在同一行、列或宫相交处出现的候选圈起来。再检查两边各自的剩余位置。',{marks:notes(g,ds),alt:notes([b],ds),unit:u});
      add('交集里至少有一个',coord(b)+' 只有一格，装不下 '+list(ds)+' 两个数字。交集 '+print(g)+' 至少要放其中一个。','这里仅用到'+label(u)+'需要这两个数各出现一次。',{unit:u,marks:notes(g,ds),alt:notes([b],ds)});
      add('交集里至多有一个','再看'+label(v)+'。'+coord(a)+' 本身只有 '+list(ds)+' 可选，会先用掉其中一个，所以交集也不能把两个数都用掉。','合起来看，交集里必须恰好放一个。具体是哪一个还不清楚。',{unit:v,marks:notes(g,ds),alt:notes([a])});
      add('两边各留一个位置',label(u)+' 的 '+coord(b)+' 必须放这对数中剩下的那个。'+label(v)+' 的两个名额都给了交集和 '+coord(a)+'，其他格子只能用别的数。','这两个区域都要把这对数用全。橙圈标出了可以排除的选择。',{marks,alt:cuts,regions:[g,[a],[b]]});
    }
    function sue(){
      const [core,...groups]=s.groups,K=mask(core),n=core.length,[a,b]=groups;
      const extra=digits[K&~(mask(a)|mask(b))];
      add('先找行列和宫相交的格子',print(core)+' 同时位于'+s.houses.map(label).join('和')+'。这 '+n+' 格共有 '+list(digits[K])+'，比格数多出两种。','每侧分别寻找一组候选种类比格数多一的格子。两组之间没有共同候选。',{marks:notes(core),regions:[core]});
      groups.forEach((part,k)=>{
        const shared=digits[mask(part)&K],u=s.houses[k];
        add('看'+label(u)+'这一侧',als(part)+'。这些格子最多能少用一种，因此交集里的 '+list(shared)+' 也至多用一个。',alsInfo+' 这一侧的所有格子都和交集在'+label(u)+'，同一个数不能重复。',{unit:u,marks:notes(part),alt:notes(core,shared)});
      });
      add('算清交集的名额','两组的候选互不重叠，各自最多给交集留一种。'+(extra.length?'交集还有独立的 '+list(extra)+'。':'')+'这样最多有 '+(2+extra.length)+' 种可选，恰好要填 '+n+' 格。所以两侧都得让出一个名额，交集必须用掉它们。','一侧少留一个，交集必定填不满。'+(extra.length?'未分组的数也都必须填在交集。':''),{marks:notes(core),regions:s.groups});
      groups.forEach((part,k)=>{
        const u=s.houses[k],used=unique([...digits[mask(part)],...extra]);
        const target=cuts.filter(([i,d])=>houses[i].includes(u)&&used.includes(d));
        if(target.length)add('核对'+label(u)+'的排除','这一侧的 '+optionsList(part)+' 由 '+print(part)+' 和交集共同占满。'+(extra.length?'交集还必须用 '+list(extra)+'。':'')+'所以 '+fmt(target)+' 没有位置了。','只对这一侧的行、列或宫删数，不能把另一侧的数字一起排除。',{unit:u,marks:notes(core.concat(part),used),alt:target,stage:'核对'});
      });
      function optionsList(a){return list(digits[mask(a)])}
    }
    function bug(){
      const d=place?place[1]:cuts[0][1],multi=place?[place[0]]:cellsOf(marks);
      const u=houses[multi[0]].find(u=>loc(units[u],d).length>=3);
      add('找出多一个候选的格子','除 '+print(multi)+' 以外，所有空格都只剩两个候选。'+sets(multi)+'。先检查多出来的 '+d+'。','BUG 利用了唯一解。只凭有三候选的格子还不够，还要核对每个区域里每个未填数字都成对出现。',{marks:notes(multi,[d]),alt:notes(multi,t.nums.filter(x=>x!==d))});
      const sample=loc(units[u],d),left=sample.filter(i=>!multi.includes(i));
      add('暂时划掉多出来的 '+d,'以'+label(u)+'为例，原来 '+d+' 可在 '+print(sample)+'。如果 '+print(multi)+' 都不填 '+d+'，这里只剩 '+print(left)+' 两个落点。','逐行、逐列、逐宫数过后，所有空格都是双值格，每个未填数也都恰好有两个落点。两个条件缺一不可。',{unit:u,marks:only(left,d),alt:only(sample.filter(i=>!left.includes(i)),d)});
      add('为什么这种状态不允许出现','假如这样能填完，把每个空格改成它的另一个候选。每个数字的两个落点正好互换，仍是合法解。这与题目只有一个解矛盾。','所以刚才划掉的 '+d+' 至少有一处要成立。'+(place?'这里只有一个多出的候选，所以可以直接确定。':'还不清楚是哪一格，只能排除同时与它们冲突的候选。'),{marks:only(multi,d)});
      if(!place)cover(multi,d);
    }
    function aligned(){
      const a=s.cells;
      add('先固定这三个格子',sets(a)+'。每格各选一个数字，凡是同行、同列或同宫中数字相同的搭配，先去掉。','接下来要核对选定的三个数，是否会让另一个空格连一个候选都没有。这里只列出涉及目标候选的组合。',{marks:notes(a)});
      for(const [i,d] of cuts){
        const cases=s.cases.filter(c=>c.v[a.indexOf(i)]===d);
        add('试着让 '+coord(i)+' 填 '+d,'把另外两格的取值配上去，剔除直接违反数独规则的组合，剩下 '+cases.length+' 种。逐个检查它们会挡住什么。','要排除一个候选，必须把包含它的每种合法搭配都排除。',{marks:[[i,d]],focus:a});
        for(const [k,{v,i:j}] of cases.entries()){
          const trial=a.map((n,l)=>[n,v[l]]);
          add('组合 '+(k+1)+' / '+cases.length,trial.map(([i,d])=>coord(i)+' 填 '+d).join('，')+'。'+coord(j)+' 只有 '+options(j)+'，它们都被挡住，这种搭配不行。',digits[m[j]].map(x=>{const b=a[v.indexOf(x)];return coord(b)+' 与 '+coord(j)+' 同在'+same(b,j)+'，挡住 '+x+'。'}).join(''),{marks:trial,alt:notes([j])});
        }
      }
      add('回到最初的候选','含有 '+fmt(cuts)+' 的搭配全部失败，所以这些候选都不能保留。','这里仅排除了必然引发矛盾的候选，未被排除的候选未必是最后答案。',{marks:notes(a).filter(([i,d])=>!cuts.some(([j,x])=>i===j&&d===x)),alt:cuts});
    }
    function remotePair(){
      const {cells,pair,tint,lines}=s,[x,y]=pair,a=cells[0],b=cells.at(-1);
      const colors='紫色是一套填法，绿色是另一套填法。同一套里的数必须一起成立，暂时还不知道是哪一套。';
      add('先找只剩 '+x+' 和 '+y+' 的格子',print(cells)+' 只剩这一对。沿线看，相邻两格都在同一行、同一列或同一宫。首尾却不能直接互相看见。',sets(cells)+'。多出第三个候选的格子不能当作这条链的一环。',{marks,lines,focus:cells});
      add('从第一格的两种选择出发','先把 '+what(a,x)+' 标成紫色，把 '+what(a,y)+' 标成绿色。两种填法都要考虑。',colors,{tint:tint.map(v=>v.slice(0,1)),marks:notes([a])});
      for(let k=1;k<cells.length;k++){
        const i=cells[k-1],j=cells[k],h=scope(t,[i,j])[0];
        const branch=([v,w])=>'若 '+coord(i)+' 填 '+v+'，'+coord(j)+' 就只能填 '+w+'。';
        add('第 '+(k+1)+' 格要换一个数',coord(i)+' 和 '+coord(j)+' 同在'+label(h)+'，不能重复。'+branch([tint[0][k-1][1],tint[0][k][1]])+branch([tint[1][k-1][1],tint[1][k][1]]),
          colors+'每次换到相邻的下一格，就交换两个数字。',{tint:tint.map(v=>v.slice(0,k+1)),marks:notes(cells.slice(0,k+1)),unit:h,lines:lines.slice(0,k),focus:[i,j],stage:'第 '+k+' 段'});
      }
      add('首尾一定各占一个数','走完 '+cells.length+' 格，交换了 '+(cells.length-1)+' 次。'+coord(a)+' 填 '+x+' 时 '+coord(b)+' 填 '+y+'，反过来也成立。','交换奇数次，两端取不同的数。若交换偶数次，首尾就相同，不能这样排除。',{tint,lines,marks,stage:'汇总'});
      challenge('如果链上只有三个格子，还能这样删掉两种数吗？',['可以','不能'],1,'三格只交换两次，首尾相同。这里要找的是一条有偶数个格子的链。');
      for(const i of cellsOf(cuts)){
        const v=cuts.filter(([j])=>j===i);
        add('核对 '+coord(i)+' 看得见哪两格',coord(i)+' 和 '+coord(a)+' 同在'+same(i,a)+'，和 '+coord(b)+' 同在'+same(i,b)+'。首尾合起来必占 '+x+' 和 '+y+'，所以排除 '+fmt(v)+'。','只检查本来存在的候选。看不见两端中任意一端的格子，不能用这条结论删数。',{tint,marks,alt:v,focus:[a,i,b],stage:'核对'});
      }
    }
    function medusa(){
      const {tint,lines,rule,witness:w}=s,color=['紫色','绿色'];
      const printPair=([i,d])=>what(i,d),side=([i,d])=>tint[0].some(([j,x])=>j===i&&x===d)?0:1;
      const describe=(a,b)=>a[0]===b[0]?'在同一格里只能填一个数':'在'+same(a[0],b[0])+'里不能重复填 '+a[1];
      const premise='只用“恰好一真”的关系染色。双值格内的两个数、同一区域内一个数仅剩的两个位置，都满足这个条件。';
      add('给互相牵动的候选染两色','从 '+printPair(lines[0][0])+' 开始，给它染紫色。遇到恰好一真一假的两个候选，就给另一端染相反的颜色。',premise+'普通的弱链只能保证不能同时成立，不能直接用于交替染色。',{marks:[lines[0][0]],tint:[[lines[0][0]],[]]});
      const visible=[[lines[0][0]],[]];
      for(const [k,[a,b]] of lines.entries()){
        const [i,d]=a,[j,x]=b;
        const u=i===j?undefined:scope(t,[i,j]).find(h=>loc(units[h],d).length===2);
        const detail=i===j?coord(i)+' 只剩 '+d+' 和 '+x+' 两个候选。':label(u)+' 的 '+d+' 只能放在 '+coord(i)+' 或 '+coord(j)+'。';
        visible[side(b)].push(b);
        add('给 '+printPair(b)+' 染'+color[side(b)],detail+printPair(a)+' 是'+color[side(a)]+'，另一端一定取相反颜色。',premise+'每一步的颜色只表示与起点的关系，不表示已经确定了答案。',
          {marks:[a,b],tint:visible.map(group=>group.slice()),lines:[lines[k]],unit:u,stage:'染色 '+(k+1)});
      }
      const net={tint,marks,lines};
      add('现在只有两种可能','要么紫色 '+tint[0].length+' 项都成立，要么绿色 '+tint[1].length+' 项都成立。两种情况只可能发生一种。','每条连线两端都恰好一真。任选一个候选确定真假，整个连通的网络就都随之确定。',net);
      challenge('可以用一条普通弱链给另一端染相反颜色吗？',['可以','不能'],1,'弱链的两端也可能都不成立，只有恰好一真才能确定对方的颜色。');
      const reason=L.patterns.ruleNames[rule],stage='核对',target=cuts[0];
      if(rule<=2){
        const [a,b]=w.blockers,c=color[w.side];
        add(reason,printPair(a)+' 和 '+printPair(b)+' 都是'+c+'。如果这一色为真，两个候选就要同时成立。可是'+describe(a,b)+'，所以'+c+'整组都必须排除。','同色候选共同进退。只要一对同色候选互斥，就能推翻整组，不限于眼前这两个。',{...net,stage,focus:cellsOf(w.blockers),unit:rule===2?scope(t,cellsOf(w.blockers))[0]:undefined});
      }else if(rule<=5){
        for(const [k,b] of w.blockers.entries()){
          add('假如'+color[k]+'成立',printPair(b)+' 就会成立。它和 '+printPair(target)+' 冲突，因为'+describe(b,target)+'。','现在只检验一种颜色。两种情况都能挡住这个候选，才可以删。',{tint,marks:[b],alt:[target],focus:[b[0],target[0]],stage});
        }
        add(reason,'若紫色成立，'+printPair(w.blockers[0])+' 挡住它。若绿色成立，'+printPair(w.blockers[1])+' 挡住它。'+printPair(target)+' 无论如何都不成立。','这里没有确定哪一色成立。只排除同时受两色限制的那个候选。',{...net,alt:[target],focus:cellsOf([target,...w.blockers]),stage});
      }else{
        const c=color[w.side],where=rule===6?coord(w.i)+' 的候选':label(w.u)+' 中 '+w.d+' 的落点';
        add('暂时假设'+c+'全部成立',where+' 只剩 '+(rule===6?options(w.i):print(cellsOf(w.targets)))+'。逐个检查能否保住至少一种选择。','这一步要考虑所有候选或所有落点，少看一个就无法证明矛盾。',{...net,alt:w.targets,stage,unit:w.u});
        for(const [k,v] of w.targets.entries()){
          const b=w.blockers[k];
          add('检查 '+printPair(v),c+'的 '+printPair(b)+' 会让这个候选落空，因为'+describe(v,b)+'。','这只是暂时排除，用来检查假设会不会造成矛盾。',{tint,marks:[b],alt:[v],focus:[v[0],b[0]],stage});
        }
        add(reason,where+' 都会消失。'+(rule===6?'空格必须有数可填。':'每个区域都要有 '+w.d+'。')+'所以最初的假设不成立，应排除所有'+c+'候选。','撤回刚才的假设。橙色圈出的备选项只用来证明矛盾，真正删除的是导致矛盾的整组颜色。',{...net,alt:w.targets,stage,unit:w.u});
      }
    }
    function chains(){
      const routes=s.branches||[s.path],start=!!s.startTrue;
      const path=routes[0],first=path[0],last=path.at(-1),hasALS=path.some(v=>v.via==='ALS'),group=path.some(v=>v.a.length>1);
      const head=who(first,t),tail=who(last,t);
      const kinds=s.branches?[]:L.patterns.families(path,t);
      const chainDigits=unique(path.map(v=>v.d)),a=first.a[0],b=last.a[0];
      const term='候选数为真，表示在当前假设下这格填它。为假，表示不填它。这里只做推理，不动原盘。';
      const seen=new Set();
      if(s.branches){
        const roots=routes.map(p=>p[0]),d=roots[0].d,i=roots[0].a[0];
        const line=id==='cellchain'?coord(i)+' 只剩 '+options(i)+' 可填。':label(s.unit)+' 的 '+d+' 只能放在 '+print(roots.flatMap(r=>r.a))+'。';
        add('先把所有可能列出来',line+'这里一共 '+routes.length+' 种情况，必定有一种为真。每次只假设其中一种，最后比较它们的结论。','把每种情况单独推一遍就是分支。只要漏掉一个分支，就不能把共同结论当作必然结果。'+term,{marks:roots.flatMap(spots),unit:s.unit});
      }else{
        const sec=path[1],pair=first.a.concat(sec.a),h=unitFor(t,m,first,sec);
        let title='从 '+head+' 开始';
        let msg=sec.via==='ALS'?als(sec.region)+'。先看这里的 '+first.d+' 和 '+sec.d+'。':
          first.d!==sec.d?coord(first.a[0])+' 现在能填 '+options(first.a[0])+'。先看同一格里的 '+first.d+' 和 '+sec.d+'。':
          h!=null?label(h)+'里的 '+first.d+(sec.strong?' 只可能在 ':' 可能在 ')+print(loc(units[h],first.d))+'。':'从 '+head+' 与 '+who(sec,t)+' 的关系入手。';
        if(['sky','sky3','strong2','strong3','kite','empty','turbot'].includes(id)){
          title='先找数字 '+first.d+' 的两处落点';
          msg+='这两个位置必有一个要填 '+first.d+'。';
        }else if(s.ring)msg+='这次要沿线推回同一个候选，再检查环上的虚线。';
        else if(s.cycle)msg+='沿链走一圈，看看会不会与假设矛盾。';
        else msg+='先看起点。如果'+say(first,false,t)+'，会逼出什么结果？';
        add(title,msg,term+' '+(hasALS?alsInfo:group?groupInfo:linksInfo),{marks:spots(first).concat(spots(sec)),unit:h,regions:sec.region?[sec.region]:[]});
      }
      if(id==='chaindouble'){
        const changes=unique(path.filter((v,k)=>k&&v.d!==path[k-1].d).map(v=>v.a[0]));
        add('沿链只追踪 '+list(chainDigits),'蓝圈是链上用到的两个数字。切换数字的位置是 '+print(changes)+'。看看哪些换数依靠双值格，哪些只是排除同格的另一个候选。','双数链限制整条链用到的数字种类。双值链限制每一格只有两个候选，全链却可以出现很多种数。这两种条件可以同时满足。',{marks:path.flatMap(spots),focus:changes});
        challenge('某格还有第三个候选，可以在格内从“填一个”推出“不填另一个”吗？',['可以','不可以'],0,'同一格只填一个数。多出第三个候选也可以用弱链，但不能从排除一个直接推出另一个必填。');
      }
      if(id==='chaindiff'||id==='chainsame'){
        const sameEnds=first.d===last.d;
        add(sameEnds?'先认出相同的首尾数字':'先看首尾是不是邻格',sameEnds?
          '起点 '+head+' 和终点 '+tail+' 都是 '+first.d+'。中途可以换数。待会要找同时看得见两端的格子。':
          '起点是 '+head+'，终点是 '+tail+'。两个数字不同，但这两格同在'+same(a,b)+'。记住这个关系，最后要用到它。',
          '首尾都接强链，中间强弱交替。如果起点不成立，就必须能沿线推到终点成立。'+(sameEnds?'这就是同数首尾的 AIC Ⅰ型。':'首尾可互见，即可检查另一端的数字能否出现在本格。'),
          {marks:spots(first).concat(spots(last)),unit:sameEnds?undefined:scope(t,[a,b])[0]});
      }
      if(!s.branches&&s.cycle&&!s.ring){
        const after=path[1],before=path.at(-2),turn=kinds.includes('loopturn');
        const detail=turn?'首尾回到同一格，却涉及两个不同数字。把同格两数不能同时成立这条弱链也画出来，就能看见矛盾发生在哪里。':
          start?'起点两侧都是弱链。先假设它为真，沿虚线排除下一点。':'起点两侧都是强链。先假设它为假，沿实线确定下一点。';
        const lines=[[first,after],[before,last]].filter(pair=>pair.every(v=>v.a.length===1)).map(([u,v])=>[spots(u)[0],spots(v)[0],v.strong]);
        add('找出不连续的位置',detail,'沿着环走，只有在 '+head+' 这里打破了强弱交替。连续环回到相同真假，不连续环回到相反真假。'+term,{marks:[...spots(before),...spots(first),...spots(after)],lines,focus:first.a});
      }
      if(group){
        const node=path.find(v=>v.a.length>1);
        add('把几个候选合起来看','这里把 '+print(node.a)+' 的 '+node.d+' 看成一组。组成立时，至少有一格填 '+node.d+'，这不代表每格都填。',groupInfo,{marks:spots(node),regions:[node.a]});
      }
      for(const [idx,path] of routes.entries()){
        const a=path[0],conditional=s.branches?'分支 '+(idx+1):'假设';
        const line=(s.branches&&idx?'先放下上个分支。':'')+'暂时假设'+say(a,start,t)+'。'+(start?'从这个位置出发，找出不能和它一起成立的候选。':'找出失去这个选择后，哪里只剩一种可能。');
        add(conditional+' · '+say(a,start,t),line,term+' '+linksInfo,{stage:conditional,marks:spots(a),path:[a],startTrue:start,branch:s.branches?idx:null});
        for(let k=1;k<path.length;k++){
          const u=path[k-1],v=path[k],data=link(m,u,v);
          const f=add(data.title,data.text,data.why,{...data,branch:s.branches?idx:null,stage:(s.branches?'分支 '+(idx+1)+' · ':'')+'第 '+k+' 段',trace:path.slice(0,k+1),traceStart:start});
          if(!seen.has(v.strong)){
            seen.add(v.strong);
            if(v.strong)challenge('强链的两端能不能同时为假？',['能','不能'],1,'两端至少有一个为真。如果一端被排除，另一端就必须成立。');
            else challenge('只知道弱链的一端为假，能确定另一端为真吗？',['可以','还不能'],1,'弱链只保证两端不能同时为真。单靠这条关系，排除一端后，另一端也可能不成立。');
          }
          if(s.branches&&k===path.length-1){
            f.why+=' 本分支从“'+say(a,true,t)+'”出发，推到“'+say(v,v.strong,t)+'”。还要检查其他分支。';
          }
        }
      }
      if(s.branches){
        const end=routes[0].at(-1),summary=say(end,end.strong,t);
        add('对照每一条分支','所有 '+routes.length+' 种情况都推到同一件事，'+summary+'。无论实际是哪种情况，这个结论都不会变。',routes.map((p,j)=>'分支 '+(j+1)+' 假设'+say(p[0],true,t)+'，推出'+say(p.at(-1),p.at(-1).strong,t)+'。').join(''),{marks:routes.flatMap(p=>spots(p[0])),alt:spots(end),stage:'汇总'});
      }else if(s.ring){
        const n=(path.length-1)/2;
        add('为什么闭合后还能删数','任意一段虚线的两端不能都真。若一端为假，从实线沿环绕到另一端，必然推得它为真。所以两端恰好一真。','绕一圈回到同一个候选，真假没变。也可以直接计数。环上 '+(2*n)+' 个节点由 '+n+' 条强链两两配对，至少有 '+n+' 个真。换成 '+n+' 条弱链配对，又至多有 '+n+' 个真。所以每条弱链都必须恰好有一个真。若一个节点代表一组位置，就把整组算作一个节点。',{marks:path.flatMap(spots),path,startTrue:start,stage:'闭环'});
        challenge('闭环后，每段弱链为什么能用来删数？',['两端都为假','两端恰好一个为真'],1,'弱链本身只保证至多一个为真。闭环从另一侧补上至少一个为真，合起来才是恰好一个。');
        for(const [k,e] of s.edges.entries()){
          const u=path[e.j-1],v=path[e.j],target=e.cuts,[i,d]=target[0];
          const sameCell=u.a.length===1&&v.a.length===1&&u.a[0]===v.a[0];
          const desc=sameCell?coord(i)+' 一定要在 '+u.d+' 和 '+v.d+' 中选一个。填 '+d+' 会让这两个都落空。':
            who(u,t)+' 与 '+who(v,t)+' 恰好有一端成立。'+coord(i)+' 如果填 '+d+'，两端就都不能成立。';
          add('看第 '+(k+1)+' 段可删数的虚线',desc+'因此能排除 '+fmt(target)+'。',chooseWhy(u,v,target),{stage:'核对',marks:[...spots(u),...spots(v)],alt:target,connection:[u,v],unit:unitFor(t,m,u,v)});
        }
      }else if(s.cycle||C.equal(first,last)){
        const intro='起初假设'+say(first,start,t)+'，沿链却得出'+say(last,!start,t)+'。同一个候选不能既真又假，所以假设不成立。';
        const turn=kinds.includes('loopturn');
        const explanation=turn?'在格子的写法里，这个断点是一强一弱、数字不同。把同格互斥画成虚线，就能看到同一候选处有两条虚线。':
          start?'两条虚线在起点相接。假设它为真却推出假，所以要删去它。':'两条实线在起点相接。假设它为假却推出真，所以起点成立。';
        add('回到起点时出现矛盾',intro+'因此'+say(first,!start,t)+'。',explanation+'前面每次推理都是必然的。遇到矛盾时，要推翻的是最初的假设。',{marks:spots(first),stage:'反证'});
        challenge('推翻起点的假设后，应该怎么做？',['排除起点','确定起点成立'],start?0:1,explanation);
        if(!start&&first.a.length>1&&cuts.length)cover(first.a,first.d);
      }else{
        add('起点和终点至少有一端成立','如果'+say(first,false,t)+'，刚才已推出'+say(last,true,t)+'。如果起点原本就成立，那它自己已经满足条件。两种情况都不会让两端同时落空。','我们只证明了“至少一个”，没有断言一定是哪一个，也不需要判断两端能否同时成立。'+(group?groupInfo:''),{marks:[...spots(first),...spots(last)],stage:'汇总'});
        challenge('如果有个候选一旦成立就会让首尾都为假，该怎么办？',['保留','排除'],1,'首尾至少有一端为真，所以与两端都冲突的候选不可能成立。');
        if(kinds.includes('chaindiff')){
          for(const [i,d] of cuts){
            const [own,other]=i===a?[first,last]:[last,first],j=other.a[0];
            const reason=coord(i)+' 若填 '+d+'，同格就放不下 '+own.d+'。它又与 '+coord(j)+' 同在'+same(i,j)+'，还会让 '+coord(j)+' 不能填 '+d+'。这样两端都不成立，产生矛盾。';
            add('交叉检查 '+what(i,d),reason,'如果 '+who(own,t)+' 成立，同格不能再填 '+d+'。如果 '+who(other,t)+' 成立，'+coord(i)+' 也不能重复填 '+d+'。这两种情况已经覆盖了全部可能。',{marks:[...spots(first),...spots(last)],alt:[[i,d]],unit:scope(t,[i,j])[0],stage:'核对'});
          }
          if(cuts.length===1){
            const [i]=cuts[0],j=i===a?b:a,d=i===a?first.d:last.d;
            add('另一边还要删吗？',what(j,d)+' 已经不在候选里，所以这次只删 '+fmt(cuts)+'。','异数链最多有两个交叉删数。只有实际存在的候选需要划掉。',{marks:spots(first).concat(spots(last)),alt:cuts,stage:'核对'});
          }
        }else if(cuts.length){
          const [i,d]=cuts[0],oneCell=first.a.length===1&&last.a.length===1&&first.a[0]===last.a[0];
          const why=oneCell?'同一个格子只能填一个数。'+coord(i)+' 如果填 '+d+'，就既不能填 '+first.d+'，也不能填 '+last.d+'。可是刚才已经证明这两个数至少有一个成立。':'若 '+coord(i)+' 填 '+d+'，'+head+' 和 '+tail+' 就都不能成立。这与刚才的结论冲突。';
          add('拿 '+what(i,d)+' 来验证',why+(cuts.length>1?'其余橙圈同理。':''),chooseWhy(first,last,cuts),{marks:[...spots(first),...spots(last)],alt:cuts,stage:'核对'});
        }
      }
    }
    // A temporary board lets the reader verify every forced placement.
    // None of these arrays are references to the player's board.
    function replay(log,origin,conflict,branch=null){
      const a=origin.slice(),nested=branch!==null;
      const suffix=nested?'分支 '+(branch+1):'假设';
      for(let k=0;k<log.length;k++){
        const [i,d]=log[k],mm=S.candidates(a,remove),now=coord(i)+' 填 '+d;
        const info={stage:k?(nested?suffix+' · ':'')+'推演 '+k:suffix,board:a.slice(),marks:[[i,d]],branch};
        if(!k){
          add((nested?suffix+' · ':'先假设')+now,(branch===1?'回到分叉前的临时盘面，清掉分支 1 的推演。':'')+'暂时让 '+now+'。接下来只走必然成立的步骤，观察有没有空格失去所有候选，或某个数在一个区域无处可填。',
            '临时填数会限制同行、同列和同宫的候选。它只出现在讲解里，退出时你的数字和笔记都保留。',info);
        }else{
          const step=L.basics(mm),u=step.unit;
          const details=step.id==='naked'?t.nums.filter(x=>x!==d).map(x=>{
            const j=t.peers[i].find(j=>a[j]===x);
            return j==null?x+' 先前已排除':x+' 受 '+coord(j)+' 限制';
          }).join('，')+'。':units[u].filter(j=>!a[j]&&j!==i).map(j=>{
            const l=t.peers[j].find(k=>a[k]===d);
            return l==null?coord(j)+' 的 '+d+' 先前已排除。':coord(j)+' 与 '+coord(l)+' 同在'+same(j,l)+'，不能填 '+d+'。';
          }).join('');
          add('因此 '+now,step.id==='naked'?coord(i)+' 的其他数字已经被排除，检查格内的小数字，只剩 '+d+' 可用。':step.desc,details||'把这个区域已经填入的数字依次数一遍，只有 '+d+' 还没出现。',{...info,unit:u});
        }
        a[i]=d;
      }
      if(conflict){
        const {i,d,unit:u}=conflict,prev=a.slice(),[j,x]=log.at(-1);
        prev[j]=0;
        const before=S.candidates(prev,remove);
        const cells=i!=null?[i]:units[u].filter(j=>before[j]&bit(d));
        const msg=i!=null?coord(i)+' 之前只剩 '+list(digits[before[i]])+'。'+coord(j)+' 填 '+x+' 后，'+same(i,j)+' 不能再填 '+x+'。'+coord(i)+' 没有任何数字可填。':
          label(u)+' 还缺 '+d+'，原来可放在 '+print(cells)+'。但 '+coord(j)+' 填 '+x+' 后，这些位置都不能填 '+d+' 了。';
        const detail=i!=null?'每个格子最终都要填入一个数字。':cells.map(k=>k===j?coord(j)+' 已经填了 '+x+'。':coord(k)+' 和 '+coord(j)+' 同在'+same(k,j)+'，不能再填 '+d+'。').join('');
        add('出现矛盾',msg+(nested?'所以这个分支行不通。':'所以开始的假设行不通。'),detail+' 回到上一步，可以对照临时填数前后的候选。',{stage:nested?suffix:'反证',branch,unit:u,focus:cells,conflict:cells,board:a.slice()});
      }
      return a;
    }
    function force(){
      const [i,d]=cuts[0];
      add('从一个候选做反证','看 '+coord(i)+' 的候选 '+options(i)+'。我们要检验它能不能填 '+d+'。先保留所有可能，接下来用一张临时盘面推演。','如果一个假设无论怎样都导致矛盾，就能把它排除。'+(s.trials?'中途会分成两种可能，要检查两种，不能只看其中之一。':''),{marks:[[i,d]],focus:[i]});
      if(s.trials){
        const a=replay(s.trunk,board),{split:b}=s;
        const sentence=b.i!=null?coord(b.i)+' 只能在 '+list(b.choices.map(v=>v[1]))+' 中选一个。':label(b.unit)+' 必须有一个 '+b.d+'，只剩 '+print(cellsOf(b.choices))+' 可选。';
        add('接下来只有两种可能',sentence+'这两种情况必有一种成立。保留最初的假设，分别试一遍。','假设条件暂时保留。分支 2 会从这里重新开始，不会沿用分支 1 的任何临时填数。',{stage:'分支',marks:b.choices,unit:b.unit,board:a.slice()});
        for(const [k,r] of s.trials.entries())replay(r.log,a,r.conflict,k);
        add('两种情况为什么都行不通',s.trials.map(({reason,log})=>'若 '+coord(log[0][0])+' 填 '+log[0][1]+'，会让'+reason+'。').join('')+'两条路都失败了，最初对 '+coord(i)+' 的假设不能成立。','刚才已经列完所有选择。只出现一处矛盾时，仅能否定那条分支。现在两条都矛盾，才能否定共同的起点。',{marks:b.choices,unit:b.unit,board:a.slice(),stage:'汇总'});
      }else replay(s.log,board,s.conflict);
      challenge('推演结束后要保留什么？',['推演里的所有填数','只排除最初的假设'],1,'临时填数都建立在错误假设上，不能当成原盘的答案。');
    }
    function branchSummary(node,origin,depth){
      const [i,x]=node.log[0],start=coord(i)+' 填 '+x;
      const desc=node.conflict?'从这个假设出发，最后会出现矛盾。'+node.reason+'。':'从这个假设出发，继续检查所有选择，共有 '+node.leaves+' 条走到矛盾的路径。';
      add('如果 '+start,desc+'点“展开推演”，可以跟着临时盘面检查。','展开后每次只走一条分支。查看另一条分支时，临时填数会自动退回分叉前的状态。',{marks:[[i,x]],board:origin.slice(),stage:'验证',sub:{id:'argument',title:'第 '+depth+' 层 · '+start,tree:node,depth,marks:[],focus:[i],cuts:[]}});
    }
    function argument(){
      const r=s.tree,[i,d]=r.log[0],name=coord(i)+' 填 '+d;
      const a=replay(r.log,board,r.conflict);
      if(r.children){
        const b=r.split;
        const choices=b.i!=null?coord(b.i)+' 还可以填 '+list(b.choices.map(v=>v[1]))+'。':label(b.unit)+' 的 '+b.d+' 只可能在 '+print(cellsOf(b.choices))+'。';
        add('在这里分开考虑',choices+'共 '+b.choices.length+' 种可能，逐一检查是否能继续。','保留已经推得的临时数字。各条分支互相独立，一条分支里的填数不会用于另一条。',{stage:'分支',marks:b.choices,unit:b.unit,board:a});
        for(const child of r.children)branchSummary(child,a,s.depth+1);
      }
      const sentence=(r.children?'上面的 '+r.children.length+' 种情况已全部排除。':'这条路会产生矛盾。')+'在本层假设之前的盘面上，'+name+' 行不通。';
      add('返回分叉前',sentence,'这个结论只在前面各层假设同时成立时有效。返回上一层，再看其余可能。',{stage:'结论',marks:[[i,d]],board:board.slice(),final:true});
      return {id,frames,assertion:sentence,title:s.title};
    }
    function exhaustive(){
      const [i,d]=place;
      add('这个局面需要更深的搜索',coord(i)+' 还可以填 '+options(i)+'。当前技巧没有找到简短的推法。接下来用电脑搜索，检查每种选择能否完成整盘。','完整搜索会系统地试完各个分支。遇到分叉时，可以逐层展开其中一条，检查每一个临时数字。',{marks:notes([i])});
      for(const x of digits[m[i]])if(x!==d){
        const node=L.refute(m,i,x);
        if(node){branchSummary(node,board,1);continue}
        const a=board.slice();a[i]=x;
        const result=S.solve(a,1,null,100000);
        const why=result.aborted?'此分支较长，单独复算达到上限。原题已经验证唯一解，此候选与唯一解不符。':'程序依次检查了 '+result.steps+' 个局面，每条路最终都会产生冲突，找不到完整解。';
        add('试填 '+coord(i)+' 的 '+x,why,'分支数超过本机的讲解上限，无法逐层展示。每次从选择较少的格子继续，遇到矛盾就退回上一层。',{marks:[[i,x]]});
      }
      add('只剩一种能完成整盘的选择',coord(i)+' 的其他候选都不能完成本题。已验证这道题有唯一解，剩下的候选就是这格的值。','可以回到前一步，点“展开推演”逐条核对矛盾。',{marks:notes([i])});
    }
    if(id==='argument')return argument();
    if(id==='remote')remotePair();
    else if(id==='medusa')medusa();
    else if(s.path)chains();
    else if(s.log||s.trials)force();
    else if(id==='search')exhaustive();
    else if(id==='direct3'||/^[nh]p[234]$/.test(id))subset();
    else if(/^(fish|fin|sash)[234]$/.test(id))fish();
    else if(/^ur[1-4]$/.test(id))rectangle();
    else if(['xy','xyz'].includes(id))wing();
    else if(id==='w')wWing();
    else if(id==='wxyz')wxyz();
    else if(id==='alsxz'||id==='vwxyz'||id==='uvwxyz')alsPair();
    else if(id==='blossom')blossom();
    else if(id==='sdc')sue();
    else if(id==='alp')alp();
    else if(id==='er')er();
    else if(id==='bug'||id==='bug2')bug();
    else if(id==='trap'||id==='wrap')color();
    else if(id==='ate')aligned();
    else if(['point2','point3','claim'].includes(id))locked();
    else base();
    const closing=place?'这一步只确定这一格。':cuts.length?'只划掉红线标出的候选，不会填入这些数字。':'可以返回盘面继续寻找下一步。';
    const finish=add('回到原盘',assertion,closing+'在你确认之前，原盘和手写笔记都不会改变。',{stage:'结论',marks:s.path||s.log||s.trials||s.tint?[]:marks,cuts,place,focus:place?[place[0]]:cellsOf(cuts),unit:s.unit,final:true});
    if(place)finish.marks=[place];
    if(s.log||s.trials)finish.text+='推演中的临时数字已全部撤回。';
    return {id,frames,assertion,title:s.title};
  }
  return {build,link,linksInfo,alsInfo,groupInfo};
})(...(typeof module!=='undefined'&&module.exports?[require('./core'),require('./chain'),require('./logic')]:[Sudoku,Chains,Logic]));
if(typeof module!=='undefined'&&module.exports)module.exports=Coach;
