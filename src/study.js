const courses=[
  ['初级',['full','hbox','hrow','hcol','naked']],
  ['中级',['point2','point3','claim']],
  ['高级',['np2','direct3','fish2','hp2','fin2','sash2','np3','hp3','fish3','er','sky','xy','strong2','xyz','w','kite','turbot','empty']],
  ['进阶',['ur1','ur2','ur3','ur4','alp','fin3','sash3','sdc','fish4','sky3','fin4','wxyz','sash4','strong3','bug','bug2','vwxyz','uvwxyz','np4','hp4','wrap','trap']],
  ['链',['chainx','chaindouble','chainxy','remote','chainsame','chaindiff','chainmixed','ring','cycle','loopweak','loopstrong','loopturn','ringx','ringy','bicycle','chaingroup','groupring','groupcycle','forcex','forcing','medusa','alsxz','ate','alsxy','chainals','alsring','alscycle','blossom','cellchain','regionchain']]
];
const titles={
  ...L.patterns.titles,
  point2:'区块排除 · 宫内两格',point3:'区块排除 · 宫内三格',claim:'区块排除 · 行列指向宫',
  np2:'显性数对',direct3:'直观三数组',fish2:'X-Wing · X 翼',hp2:'隐性数对',fin2:'Finned X-Wing · 鳍形 X 翼',sash2:'Sashimi X-Wing · 退化 X 翼',
  fish3:'Swordfish · 剑鱼',fish4:'Jellyfish · 水母',fin3:'Finned Swordfish · 鳍剑鱼',sash3:'Sashimi Swordfish · 退化剑鱼',fin4:'Finned Jellyfish · 鳍水母',sash4:'Sashimi Jellyfish · 退化水母',
  er:'Empty Rectangle · 空矩形',sky:'Skyscraper · 摩天楼二数组',strong2:'Strong Links · 强链二数组',strong3:'Strong Links · 强链三数组',
  ur1:'唯一矩形类型 1',ur2:'唯一矩形类型 2',ur3:'唯一矩形类型 3',ur4:'唯一矩形类型 4',
  bug:'BUG + 1 · 二向值坟墓 I',bug2:'BUG + 2 · 二向值坟墓 II',
  chainx:'X-Chain · 单数链',chainxy:'XY-Chain · 双值链',chainmixed:'AIC · 交替推理链',chaingroup:'Grouped AIC · 组交替推理链',
  ring:'AIC Ring · 连续环',forcex:'Forcing X-Chain · 强制 X 链',forcing:'Forcing Chain · 强制链',cycle:'不连续环 · 矛盾环',
  alsxz:'ALS-XZ · 待定数组 XZ 法则',alsxy:'ALS-XY-Wing · 待定数组翼',chainals:'ALS Chain · 待定数组链',
  cellchain:'Cell Chains · 单元格强制链组',regionchain:'Region Chains · 区域强制链组'
};
const aliases={chaindouble:'双数字链 两数链 两数字链 二数链 双数强弱链 Double Digit Chain',
   chainxy:'双数链 双候选链 双值格链 Y链 Bivalue Chain',chainmixed:'异数链 多数链 多数字链 混合链 强弱链 同格首尾链 首尾同格 AIC',
   chainsame:'AIC1 AIC I 型 AIC Type 1 同数链 同数端点',chaindiff:'AIC2 AIC II 型 AIC Type 2 异数强弱链 异数头尾 交叉删数',
   chainx:'同数链 单数字链 X链',remote:'远对 遥对 远端数对 遥远数对 远程数对链',medusa:'3D 染色 美杜莎 三维着色 多数字染色',
   loopstrong:'强强断点 双强环 不连续环',loopweak:'弱弱断点 双弱环 不连续环',loopturn:'强弱断点 异数不连续环',
   ring:'连续回路 连续圈 Nice Loop AIC Loop',cycle:'非连续环 断环 非连续回路 Discontinuous Nice Loop',
   groupring:'分组连续环 Grouped AIC Ring',groupcycle:'分组不连续环 Grouped Nice Loop',alsring:'待定数组连续环',alscycle:'待定数组不连续环',
   np2:'显性2数对',hp2:'隐性2数对',np3:'显性3数对',hp3:'隐性3数对',direct3:'直观3数对',np4:'显性4数对',hp4:'隐性4数对',
   bug:'二向值坟墓1 二向值坟墓变型1 二向值坟墓类型1 BUG1',bug2:'二向值坟墓2 二向值坟墓变型2 BUG2',sky:'摩天楼2数组',sky3:'摩天楼3数组',strong2:'强链2数组',strong3:'强链3数组',fish4:'水怪',chainals:'ALS 链',sdc:'融合待定数组',alsxz:'近锁定集'};
const tips={
  chaindouble:'全链只用两种数字。沿行、列、宫连接同数，在同一格切换数字。双值格可以从排除一个推到另一个必填，多值格只能从确定一个推到排除另一个。最后检查首尾。',
  chaindiff:'首尾在两格，数字不同，两格要互相看得见。以强链开始和结束，推出首尾至少一真。在起点格检查终点的数，再到终点格检查起点的数。只删实际存在的交叉候选。',
  chainsame:'首尾是同一个数字，中间可以换数。首尾都接强链。如果起点为假，终点就为真。找同时能看见两个端点的格子，删去这个数字。',
  remote:'找至少四个只剩同一对候选的格子，依次让相邻两格看得见。格数为偶数时，首尾各占一个数。链外同时看见两端的格子，这两个数字都不能填。',
  loopweak:'两条弱链在同一候选处相接。先假设它为真，沿虚线、实线交替走，回到起点却变成假。这一候选可以删除。',
  loopstrong:'两条强链在同一候选处相接。先假设它为假，沿实线、虚线交替走，回到起点却变成真。这个候选必须填入。',
  loopturn:'从一格的某个数出发，沿环回到同一格的另一个数。若原假设迫使两数同格成立，就用格内互斥补上最后一条弱链，排除最初假设的数字。',
  groupring:'把行、列与宫交叠处的同数候选合成一组。强弱交替回到原节点，每条虚线恰好一真。目标必须与该段两端的所有位置都冲突。',
  groupcycle:'沿途允许用一组位置表示某个数字至少出现一次。回到起点时若真假相反，就推翻起点假设。一个组为真时，仍不能指定组内的某一格。',
  alsring:'找同一区域中 N 格、N+1 种数的待定数组。排除其中一种数，剩下每一种就都得出现。用这个强关系接成连续环，再逐条检查虚线能删哪些数。',
  alscycle:'用待定数组把一个数字的缺席推到另一个数字必须出现。若沿强弱链回到原候选并推翻初始假设，按断点的真假决定填数或删数。',
  medusa:'在双值格内换数，或沿某数在同一区域仅剩的两处位置换格，每次切换颜色。同色一起成立或一起排除。检查同色冲突、两色夹击，以及一种颜色是否会排空一格或一个区域。',
  direct3:'寻找仅能落在三格里的三个数。先在脑中锁定三格，如果能使另一行、列或宫的某个数字只剩一个落点，就可以直接填数。',
  sash2:'去掉鳍后，标准 X 翼的四角会缺一个。分鳍成立和不成立两种情况，只有两种情况下都冲突的候选才能删除。',
  sash3:'先圈出三条基线、三条覆盖线和同宫的鳍。假设鳍全为假，某条线只剩一个候选。排除既受鱼形限制又能看到全部鳍的目标。',
  sash4:'四条基线上的额外候选都在同一宫，去鳍后鱼形退化。检查四条覆盖线上既在基线外、又能看见所有鳍的候选。',
  strong2:'取同一数字的两对强链，用一条弱链连接内端。两外端至少一真，可删同时看见两端的同数候选。',
  strong3:'同数的三条强链之间插入两条弱链，形成强、弱、强、弱、强。若一端为假就能推出另一端为真。',
  sky3:'取三条平行的同数强链。相邻强链各对齐一个端点，以这些对齐点搭桥，寻找能同时看见两个外端的同数候选。',
  ur3:'唯一解题中，矩形的两个带额外候选的角不能都只用基础数对。把额外候选合成一个虚拟格，与相邻格组成数组再删数。',
  alp:'找行或列与宫的交集。两数在一个区域内只能放在交集和另一格，在另一区域又有一个双值格。交集必须刚好占这两数中的一个。',
  sdc:'先圈出宫与行列交集内的 N 格、N+2 种数。两侧各找一个待定数组，两组候选互斥，各给交集留出一个名额，再检查两侧的删数。',
  bug2:'仅用于唯一解题。若删去若干三值格中同一个额外数字，所有空格与区域都形成双值结构，则这几个额外候选至少有一个为真。',
  vwxyz:'四格共五数构成待定数组，再找一个双值格。若其中的 X 与数组中全部 X 互斥，就能利用两边共享的 Z 排除共同可见的 Z。',
  uvwxyz:'五格六数的待定数组与一个双值格通过受限公共数连接。若数组中没有 Z，其余五数就全要出现，双值格会被迫填 Z。',
  ringy:'只走双值格。格内用强链从假推真，格间沿同数弱链从真推假。闭环后，弱链两端也必有一真，可删共同可见候选。',
  ringx:'全程跟踪一个数字，交替使用共轭对和互斥关系，直到回到原候选且真假不变。检查每一段弱链的共同可见格。',
  forcex:'假定一个候选成立，只沿同一个数字的强弱关系推导。如果回到该候选却推出它不成立，就能删去它。反向矛盾可直接填数。',
  bicycle:'允许同时使用格内不同数字和区域中的同数联系。找一条可双向推理的闭环，检查两种交替真假的排列共同排除哪些候选。',
  ring:'连续环的强、弱链首尾交替，绕一圈回到起点时真假不变。环中每条弱链的两端恰好一真。若两端在同一格，删去格内其他数。若两端同数，删去共同可见的同数。',
  ate:'枚举三个格子的合法组合，检查它们的共同可见格。若某个候选出现在所有可能的组合中都会造成一个邻格没有候选，就可以删除它。',
  alsxy:'找首、中、尾三个待定数组。前后两条受限公共数必须不同。若首组没有 Z，依次推理会迫使尾组包含 Z。',
  blossom:'从一个多值花心出发，为每个候选找一组花瓣。花心取哪个数，都会使对应花瓣失去该数，从而必须含有公共数 Z。',
  cellchain:'穷尽同一格的全部候选，分别假设为真。若每个分支都能推到同一结论，该结论必然成立。逐条检查分支，不能漏掉任何一种取值。',
  regionchain:'穷尽同一行、列或宫中某个数字的所有落点。每个落点都发出一条链，取所有分支一致的结论。',
  full:'先找只剩一个空格的行、列或宫，用缺少的数字补齐。',
  naked:'合并空格所在行、列、宫已有的数字。排除后只剩一个数时，它就是答案。',
  hbox:'在同一个宫内追踪一个数，找出唯一仍能容纳它的格子。',
  hrow:'只看一行中某个数字的全部候选位置。即使某格还有其他候选，这个数也可能只能放在这里。',
  hcol:'顺着一列找同一个数字。若只有一格能填它，这格就被确定了。',
  point2:'当一个宫里某数仅剩两个位置，且在同一行或列时，那条线在宫外的位置不能再填它。',
  point3:'同一宫中某数的三个候选都在一条线上，可从这条线的其他宫里删去该数。',
  claim:'当一行或列里的某数只能落在一个宫时，同宫其他位置不能再出现该数。',
  np2:'找两个只有相同两种候选的格子。这两个数字已被它们占用，可以从同一区域其余格中删除。',
  hp2:'用多选高亮同时观察两个数。如果同一行、列或宫中，它们都只出现在相同的两个格子里，这两格就不能填第三种数。',
  np3:'三个格子的所有候选合起来只有三种，即使各格的候选并不完全相同，三个数也被它们占用。',
  hp3:'在一个区域中，若三个数字的候选落点合计只有三格，可排除这三格中的其他数字。',
  np4:'在行、列或宫找四个空格，若其中合计只有四种候选，其他空格就不能再填这四个数。',
  hp4:'反过来按数字查找。四个数字只分布在相同四格里，就只能由它们占据这四格。',
  fish2:'如果两行的某数各有两处候选，且对应的两列相同，就能排除这两列其他行的该数。行列可对调。',
  fish3:'从三行出发，某数的全部候选仅覆盖三列时，三列上其余位置都可排除它。行列可对调。',
  fish4:'同一个数字在四行中只落在四列时，四列的名额全部被占用。也可以从列出发。',
  fin2:'先找接近 X-Wing 的四角，再观察多出的候选。若目标既受标准鱼形排除，又能看到所有额外候选，就可以删除。',
  fin3:'把三行或三列中的额外位置视作鳍。只删除既能被无鳍结构排除，又与所有鳍互斥的候选。',
  fin4:'四阶鱼形允许带鳍。先判断鳍都不成立时的删减，再保留其中能看见全部鳍的候选。',
  sky:'两条平行强链的一端对齐。对齐的两格不能同时为真，因此两个不齐的顶端至少有一个成立。',
  kite:'一条行强链和一条列强链各取一端落在同宫，两端互斥，外侧两端就至少有一个成立。',
  turbot:'两个同数强链之间用弱链连接。两条强链的外端不可能同时为假。',
  empty:'宫内的强链可以与行或列内的强链搭接。找到两条强链中相互排斥的内端，再检查外端的共同可见格。',
  er:'宫内某候选只分布在一行与一列上，交叉处不含该候选。把这个结构和宫外一条强链配合，寻找矛盾。',
  xy:'三个双值格构成枢纽和两翼。分两种情况讨论枢纽，就会发现两翼中至少有一处必须取共同候选。',
  xyz:'枢纽有三个候选，两翼各有两个。目标格要同时看见枢纽与两翼，才能排除三者共有的数。',
  w:'两个相同的双值格不必互相可见。如果其中一种数被强链连接，就能利用另一种数删减。',
  wxyz:'观察含四种候选的四格。若三种数字各最多能出现一次，第四种就必须至少出现一次。',
  wrap:'沿同一个数字的强链交替涂两色。若同色的两个位置互相看见，则这一色全部为假。',
  trap:'一组连通的同数强链可以交替涂色。组外候选若同时看见两种颜色，就一定为假。',
  ur1:'仅适用于已确认唯一解的题目。跨两宫的四个矩形角若只使用同一对数字，交换两数后仍合法，会破坏唯一性。',
  ur2:'矩形两角都是同一数对，另两角都有同一个额外候选。为避免双解，额外候选至少有一处成立。',
  ur4:'若另两角中某个基础数字恰为强链，剩下的那个角就必须填额外候选。',
  bug:'全部空格都是双值格，且相关区域内各候选均成对，会带来无解或多解。只多一个候选时可借唯一性确定它。',
  alsxz:'近锁定集有 N 格和 N+1 种候选。两组的某个共享数字若无法同时成立，另一个共享数字就不能在两组中同时缺席。',
  chainx:'只用一种候选数。起点为假时沿强链得到真，再沿弱链得到假，交替走到一个为真的终点。',
  chainxy:'利用双值格内的强链，以及格与格之间同数的弱链。若首尾同数，则与两端都互斥的同数可以排除。',
  chainmixed:'交替推理链可以同时使用格内和区域中的强弱关系。实线从假推真，虚线从真推假。例题 4 的首尾落在同一格，能删掉这格里的其他候选。',
  chaingroup:'行列与宫交叠处的一组候选可以作为一个逻辑节点。该节点为真，表示组中有一个位置成立。',
  chainals:'若一个近锁定集缺少其中一种候选，就必须包含其余所有候选。两组候选命题之间因此具有强关系。',
  cycle:'回到同一候选时，若真假与起点相反，就要推翻原假设。双弱断点可删数，双强断点能填数。首尾同格异数时，别忘了补上格内互斥的弱链。',
  forcing:'试作一个假设，只沿确定的推论前进。一旦某格没有候选，或某区域找不到必需数字，原假设即被推翻。'
};
function lessonName(id){
  return titles[id]||examples[id].step.title;
}
function study(tab=0,back=null,query=''){
  const normalize=s=>s.toLowerCase().replace(/[·+、\s-]/g,'');
  const grouped=query?courses.flatMap(c=>c[1]).filter(id=>normalize(lessonName(id)+tips[id]+(aliases[id]||'')+id).includes(normalize(query))):courses[tab][1];
  const open=()=>study(tab,back,query),extra=Reading.matches(query);
  modal('study','解题技巧',()=>`
    <div class="spread"><span class="sm dim">已学习 ${meta.learned.length} / ${Object.keys(examples).length} 项</span>
      ${callBtn(()=>quiz(open),'技巧测验','medal','secondary small')}</div>
    ${bar(meta.learned.length,Object.keys(examples).length)}
    <input type="search" placeholder="搜索技巧，如双数链、异数链、环" id="studySearch" value="${safe(query)}" autocomplete="off" aria-label="搜索技巧">
    ${segments(courses.map(a=>a[0]),tab,i=>study(i,back))}
    ${tab===4&&!query?'<div class="chain-lessons">'+callBtn(()=>guideLesson(createGuide(examples.chainmixed.more[2]),()=>lesson('chainmixed',0,open,3)),'强弱链入门 · 跟盘学三段推理','bulb','secondary intro-link')+callBtn(()=>chainMap(open),'链与环辨析','chain','secondary intro-link')+'</div>':''}
    ${extra.length?Reading.shortcut(open,query,extra):''}
    ${grouped.length?tiles(grouped.map(id=>tile(()=>lesson(id,0,open),lessonName(id),'难度系数 '+L.coeff[id].toFixed(1)+'　·　'+(1+(examples[id].more?.length||0))+' 道例题',meta.learned.includes(id)?'check':tab===4?'chain':'book',meta.learned.includes(id)?'已学':''))):extra.length?'':empty('search','没有找到相关技巧')}`,
    {back,width:510,onopen:()=>{
      const el=$('#studySearch');let composing=false;
      const apply=()=>{if(composing||el.value===query)return;const pos=el.selectionStart;study(tab,back,el.value);const n=$('#studySearch');n.focus();n.setSelectionRange(pos,pos)};
      el.oncompositionstart=()=>composing=true;el.oncompositionend=()=>{composing=false;apply()};el.oninput=apply;
    }});
}
function demoBoard(ex,phase=1){
  const tab=table(Math.sqrt(ex.p.length)),{p,step:s,remove}=ex,base=S.array(p),m=S.candidates(base,remove);
  const key=(i,d)=>i*9+d-1,marks=new Set((s.marks||[]).map(([i,d])=>key(i,d)));
  const cut=new Set(s.cuts.map(([i,d])=>key(i,d))),nodeColors=new Map();
  for(const [i,d] of s.alt||[])nodeColors.set(key(i,d),'#c25c13');
  if(s.path)for(const [j,v] of s.path.entries())for(const id of C.ids(v))nodeColors.set(id,C.truth(j,s.startTrue)?'#2479dd':'#ffbf27');
  if(s.fins)for(const i of s.fins)nodeColors.set(key(i,s.fishDigit),'#bf5c19');
  if(s.sets)s.sets.forEach((a,j)=>a.forEach(i=>nodeColors.set(key(i,s.d),j?'#19976b':'#7753c9')));
  if(s.tint)s.tint.forEach((a,j)=>a.forEach(([i,d])=>nodeColors.set(key(i,d),colorInk[j])));
  const txt=(x,y,d,sz,c,weight=400)=>`<text x="${num(x)}" y="${num(y+sz*.34)}" text-anchor="middle" font-size="${sz}" font-weight="${weight}" fill="${c}">${d}</text>`;
  let out='';
  for(const d of tab.nums)out+=txt(-.21,d-.5,d,.28,'var(--mid)')+txt(d-.5,tab.n+.24,String.fromCharCode(d+64),.28,'var(--mid)');
  for(const i of tab.cells){
    const x=tab.col[i],y=tab.row[i],v=base[i],focus=s.focus?.includes(i);
    const inside=s.unit!=null&&tab.houses[i].includes(s.unit);
    if(focus||inside)out+=`<rect x="${x}" y="${y}" width="1" height="1" fill="${focus?'var(--selected)':'var(--related)'}"/>`;
    if(v){out+=txt(x+.5,y+.5,v,.65,ex.initial&&ex.initial[i]==='0'?'#bc5b18':'var(--digit)');continue}
    for(const d of digits[m[i]]){
      const pt=xy(i,d,tab),id=key(i,d),on=phase>0&&(marks.has(id)||nodeColors.has(id)),gone=phase===2&&cut.has(id);
      const put=phase===2&&s.place&&s.place[0]===i&&s.place[1]===d;
      if(put||on||gone)out+=unitDot(pt,.158,'none',0,put?'#15946b':gone?'#fff0f0':nodeColors.get(id)||'#266ee2');
      out+=txt(pt.x,pt.y,d,.26,gone?'#c91d32':on&&nodeColors.get(id)==='#ffbf27'?'#503708':on||put?'white':phase===0?'var(--note)':'var(--muted)',on||gone?600:400);
      if(gone)out+=`<path d="M${pt.x-.13} ${pt.y+.13}l.26-.26" stroke="#c91d32" stroke-width=".027"/>`;
    }
  }
  if(s.path&&phase)out+=chainSVG(s.path,tab);
  if(s.lines&&phase)out+=linksSVG(s.lines,tab);
  if(s.connection&&phase)out+=chainSVG(s.connection,tab);
  if(s.unit!=null&&phase)out+=regionOutline(tab.units[s.unit],'var(--blue)',false,tab);
  // The solver stores a contradiction descriptor. Only a replay frame
  // identifies the cells to outline on its temporary board.
  if(Array.isArray(s.conflict))for(const i of s.conflict)out+=regionOutline([i],'var(--bad)',false,tab);
  if(s.regions&&phase&&!s.path)out+=s.regions.map((a,j)=>regionOutline(a,['#069779','#8756c8','#da8b21','#2c71d4'][j],true,tab)).join('');
  if(phase===2&&s.place)out+=regionOutline([s.place[0]],'var(--good)',false,tab);
  return `<svg class="demo-board" role="img" aria-label="例题标记" style="font-family:Arial,sans-serif" viewBox="-.42 -.06 ${tab.n+.49} ${tab.n+.5}">${out}${gridRules(tab)}</svg>`;
}
function lesson(id,phase=0,back,variant=0){
  const item=examples[id],num=1+(item.more?.length||0);
  const ex=variant?item.more[variant-1]:item,s=ex.step,tab=table(9),list=courses.flatMap(c=>c[1]),idx=list.indexOf(id);
  const change=p=>lesson(id,p,back,variant),again=()=>change(phase);
  const conclusion=s.place?'在 '+tab.coord(s.place[0])+' 填入 '+s.place[1]+'。':'可以排除 '+L.describeCuts(s.cuts,tab)+'。';
  if(phase===2&&!meta.learned.includes(id)){meta.learned.push(id);storage.save()}
  modal('lesson',lessonName(id),()=>`
    <div class="spread lesson-pick"><span class="sm dim">难度系数 ${L.coeff[id].toFixed(1)}</span>${id==='medusa'?'<select id="colorRule" aria-label="三维染色例题">'+range(num).map(i=>'<option value="'+i+'" '+(i===variant?'selected':'')+'>'+(i+1)+' · '+L.patterns.ruleNames[i+1]+'</option>').join('')+'</select>':num>1?'<div class="row sm">例题 '+range(num).map(i=>act(modalAction(()=>lesson(id,0,back,i)),'例题 '+(i+1),i+1,'ex-pick'+active(variant===i),pressed(variant===i))).join('')+'</div>':''}</div>
    ${segments(['1 观察','2 推理','3 结论'],phase,change)}
    ${demoBoard(ex,phase)}
    <div class="lesson-caption">
    ${callSm(()=>guideLesson(createGuide(ex),again),"分步讲解","book","guide-start blue")}
    ${s.path&&phase?'<div class="spread proof-launch"><span class="sm dim">蓝实线为强链，橙虚线为弱链</span>'+callSm(()=>proof(ex,again),s.branches?'逐条看分支':'逐步看链','chain','blue')+'</div>':''}
    ${s.log&&phase?callSm(()=>forcingProof(ex,again),'逐步验证','chain','blue'):''}
    <p class="prose">${phase===0?tips[id]:phase===1?s.desc:conclusion}</p>
    ${proofDetails(s,tab,phase)}
    ${phase&&s.log?'<p class="sm">'+s.log.map(([i,d])=>tab.coord(i)+'='+d).join(' → ')+'</p>':''}
    ${phase===2?callSm(()=>openLessonGame(id,variant),'上盘练习','puzzle','blue'):''}</div>`,
    {width:516,back,onopen:()=>{if(id==='medusa')$('#colorRule').onchange=e=>lesson(id,0,back,+e.target.value)},foot:()=>callBtn(()=>phase?change(phase-1):openLessonGame(id,variant),phase?'上一步':'上盘练习',phase?'left':'puzzle','secondary')+
      callBtn(()=>phase<2?change(phase+1):lesson(list[(idx+1)%list.length],0,back),phase<2?'下一步':'下一课','right','primary')});
}
function proofDetails(s,tab,phase){
  if(!phase)return '';
  if(s.ring&&phase===2)return '<div class="edge-list">'+s.edges.map(e=>'<div><b>'+C.name(s.path[e.j-1],tab)+' – '+C.name(s.path[e.j],tab)+'</b>　排除 '+L.describeCuts(e.cuts,tab)+'</div>').join('')+'</div>';
  if(s.cases&&phase===1)return '<details class="sm"><summary>查看排除的组合</summary>'+s.cases.map(a=>'<p>'+s.cells.map((i,k)=>tab.coord(i)+'='+a.v[k]).join('，')+' → '+tab.coord(a.i)+' 无候选</p>').join('')+'</details>';
  if(s.path&&phase===1)return '<p class="chain-seq">'+s.path.map((v,i)=>(i?v.strong?' = ':' – ':'')+C.name(v,tab)).join('')+'</p>';
  return '';
}
function openLessonGame(id,variant=0){
  const ex=variant?examples[id].more[variant-1]:examples[id];
  start({id:'lesson-'+id+'-'+variant,mode:'lesson',p:ex.p,level:3,label:'技巧练习',lessonId:id,variant},true);
  message('请用“'+lessonName(id)+'”继续解题');
}
function proof(ex,back,k=1,branch=0,reverse=false){
  const s=ex.step,tab=table(Math.sqrt(ex.p.length)),base=s.branches?.[branch]||s.path;
  const path=reverse?base.slice().reverse().map((v,i)=>i?{a:v.a,d:v.d,strong:base[base.length-i].strong,via:base[base.length-i].via,region:base[base.length-i].region}:{a:v.a,d:v.d}):base;
  // Reversing an implication starts with the negation of the former tail.
  const begin=reverse?!C.truth(base.length-1,s.startTrue):!!s.startTrue;
  k=clamp(k,1,path.length-1);
  const seq=path.slice(0,k+1),v=path[k],u=path[k-1],last=k===path.length-1;
  const marks=seq.flatMap(v=>v.a.map(i=>[i,v.d]));
  const edge=s.edges?.find(edge=>edge.j===(reverse?path.length-k:k));
  const shown={...s,path:seq,startTrue:begin,marks,focus:v.a.concat(u.a),cuts:last?s.cuts:edge?.cuts||[]};
  const redraw=(i=k,j=branch,r=reverse)=>proof(ex,back,i,j,r);
  const evidence=Coach.link(S.candidates(S.array(ex.p),ex.remove),u,v);
  const explanation=evidence.text;shown.unit=evidence.unit;
  const color=(node,yes)=>'<b class="'+(yes?'truth-yes':'truth-no')+'">'+C.name(node,tab)+(yes?' 为真':' 为假')+'</b>';
  const result=s.place?'填入 '+tab.coord(s.place[0])+' 的 '+s.place[1]:'排除 '+L.describeCuts(s.cuts,tab);
  const source=evidence.unit!=null?tab.label(evidence.unit):v.via||'区域';
  modal('proof',s.branches?'逐条看分支':'逐步看链',()=>`
    <div class="spread"><span class="sm">第 ${k} / ${path.length-1} 步</span><span class="sm dim">蓝点为真，黄点为假</span></div>
    ${s.branches?segments(s.branches.map((_,i)=>'分支 '+(i+1)),branch,i=>redraw(1,i,false)):segments(['正向推理','反向推理'],reverse?1:0,i=>redraw(1,0,!!i))}
    ${demoBoard({...ex,step:shown},last||edge?2:1)}
    <div class="chain-trace">
      <div class="spread"><b>${v.strong?'强链 · 假推真':'弱链 · 真推假'}</b><span class="tag">${safe(source)}</span></div>
      <p class="prose">${color(u,!v.strong)} → ${color(v,v.strong)}。${explanation}</p>
      <details class="sm"><summary>这段为什么成立</summary><p class="prose">${safe(evidence.why)}</p></details>
      <p class="sm dim">假设 ${C.name(path[0],tab)} 为${begin?'真':'假'}。${path[0].a.length>1?'组节点为真表示组内至少一处成立。':''}</p>
      ${edge?'<p class="prose">闭环后，这两端恰好一真。这一段能排除 '+L.describeCuts(edge.cuts,tab)+'。</p>':''}
      ${last?'<p class="prose">'+(s.branches?'每一条分支结论相同。':s.ring?'闭环后逐条检查弱链两端的共同可见候选。':s.cycle?'与起点假设矛盾。':'')+result+'。</p>':''}
    </div>`,
    {width:505,back,foot:()=>callBtn(()=>redraw(k-1),'上一步','left','secondary',disabled(k===1))+
     (last?branch+1<(s.branches?.length||0)?callBtn(()=>redraw(1,branch+1,false),'下一分支','right','primary'):callBtn(back,'完成推理','check','primary'):callBtn(()=>redraw(k+1),'下一步','right','primary'))});
}
function openCurrentProof(){
  const s=view?.step;if(!s)return;
  const ex={p:g.board.join(''),remove:g.excluded,step:s};
  if(s.log)forcingProof(ex,closeDialog);
  else if(s.path)proof(ex,closeDialog);
}
function quiz(back){
  const ids=courses.map(c=>S.shuffle(c[1])[0]),questions=ids.map(id=>{
    const variant=Math.floor(Math.random()*(1+(examples[id].more?.length||0))),ex=variant?examples[id].more[variant-1]:examples[id],s=ex.step,a=S.array(ex.p),m=S.candidates(a,ex.remove),solution=S.solve(a).solution;
    const answer=s.place||s.cuts[0],others=m.flatMap((b,i)=>digits[b].filter(d=>s.place?d!==solution[i]:d===solution[i]).map(d=>[i,d]));
    const pool=S.shuffle(others).sort((x,y)=>Number(y[1]===answer[1])-Number(x[1]===answer[1]));
    return {id,variant,answer,choices:S.shuffle([answer,...pool.slice(0,2)])};
  });
  let score=0;
  function show(j,selected=null){
    if(j===questions.length){
      modal('quizResult','测验完成',()=>`<div class="result-art">${icon('medal',36)}</div><h2 class="center">答对 ${score} / 5 题</h2>
      ${tiles(questions.map(q=>tile(()=>lesson(q.id,0,()=>show(5),q.variant),lessonName(q.id),'',q.ok?'check':'book',q.ok?'正确':'复习')))}`,{back,foot:()=>callBtn(back,'返回技巧库')+callBtn(()=>quiz(back),'再测一次','reset','primary')});return;
    }
    const q=questions[j],ex=q.variant?examples[q.id].more[q.variant-1]:examples[q.id],s=ex.step;
    const answered=selected!==null,tab=table(9);
    modal('quiz','技巧测验 · '+(j+1)+' / 5',()=>`<div class="spread"><b>${lessonName(q.id)}</b><span class="tag">${s.place?'哪一格能确定填数？':'哪一项可以排除？'}</span></div>
      ${demoBoard(ex,answered?2:0)}
      <div class="row">${q.choices.map(c=>callBtn(()=>{q.ok=c===q.answer;if(q.ok)score++;show(j,c)},tab.coord(c[0])+' · '+c[1],'','flex '+(answered&&c===q.answer?'primary':answered&&c===selected?'danger':''),disabled(answered))).join('')}</div>
      ${answered?'<p class="prose"><b class="'+(q.ok?'good':'bad')+'">'+(q.ok?'正确。':'再看一下标记。')+'</b>'+s.desc+'</p>':''}`,
      {width:498,back,foot:answered?()=>callBtn(()=>show(j+1),j===4?'查看成绩':'下一题','right','primary'):null});
  }
  show(0);
}

function forcingProof(ex,back,k=0,frames=createGuide(ex).frames.filter(f=>f.board)){
  const f=frames[k],finish=k===frames.length-1,tab=table(Math.sqrt(ex.p.length));
  const label=([i,d])=>tab.coord(i)+' = '+d;
  const title=finish?'排除 '+label(ex.step.log[0]):label(ex.step.log[k]);
  const stage={p:f.board.join(''),remove:ex.remove,initial:ex.p,step:f};
  modal('forced','强制链 · 逐步验证',()=>
    '<div class="spread"><span class="tag">'+(finish?'出现矛盾':k?'被迫填数':'起点假设')+'</span><span class="sm dim">'+(k+1)+' / '+frames.length+'</span></div>'+
    demoBoard(stage,1)+'<div class="chain-trace"><b>'+title+'</b><p class="prose">'+highText(f.text)+'</p>'+
    '<details class="sm"><summary>这一步的依据</summary><p class="prose">'+highText(f.why)+'</p></details></div>',
    {width:498,back,foot:()=>callBtn(()=>forcingProof(ex,back,k-1,frames),'上一步','left','secondary',disabled(!k))+
      (finish?callBtn(back,'完成推理','check','primary'):callBtn(()=>forcingProof(ex,back,k+1,frames),'下一步','right','primary'))});
}
