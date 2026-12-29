// Compare first examples with the same coordinates and link order used in the
// detailed lesson. Real paths keep diagrams and interactive proofs in sync.
const mapTabs=[
  ['看数字',[
    ['chainx','单数链','从头到尾只追一个数字，换格时沿行、列或宫。'],
    ['chaindouble','双数链','数整条链上用了几种数字。一共两种，格里可以还有别的候选。'],
    ['chainxy','双值链','数每一格里还剩几个候选。每格两个，整条链却可以用到三种或更多数字。']]],
  ['看首尾',[
    ['chainsame','同数首尾链','两端是同一个数。删去同时看见两端的同数候选。'],
    ['chaindiff','异数链','两端数字不同，两格互相看得见。在每个端点格里检查另一端的数字。'],
    ['chainmixed','同格首尾链','首尾两个数落在同一格。若其中一个为假就能推出另一个为真，这格只能在两数中选一个。',3]]],
  ['看闭环',[
    ['ring','连续环','回到同一候选，真假不变。每条虚线两端恰好一真，沿虚线逐段查删数。'],
    ['loopweak','不连续环 · 双弱','从真出发，回来变成假。断点两边都是虚线，删掉这个候选。'],
    ['loopstrong','不连续环 · 双强','从假出发，回来变成真。断点两边都是实线，填入这个数字。'],
    ['loopturn','不连续环 · 异数断点','回到同一格的另一个数，补上格内互斥的虚线，推翻最初假设。']]],
  ['看分组',[
    ['groupring','区块连续环','把同一数字的几个位置合成一个节点，整组为真只要求至少有一处为真。'],
    ['groupcycle','区块不连续环','组节点参与推导。回到起点时若与假设矛盾，就推翻假设。'],
    ['alsring','ALS 连续环','在待定数组中少用一种候选，其余候选就必须全部用上。用这条强关系闭环。'],
    ['alscycle','ALS 不连续环','经待定数组换数后回到起点，反证起点应当成立或应当排除。']]]
];
function chainStrip(step){
  const path=step.path,t=S.table(),size=Math.max(292,path.length*32),dx=size/path.length;
  let lines='',nodes='';
  const desc=[];
  for(const [k,v] of path.entries()){
    const x=(k+.5)*dx,yes=C.truth(k,step.startTrue);
    if(k)lines+='<line x1="'+(x-dx+11)+'" x2="'+(x-11)+'" y1="15" y2="15" stroke="'+(v.strong?'#2275d7':'#d6801a')+'" stroke-width="2" '+(v.strong?'':'stroke-dasharray="4 3"')+'/>';
    const label=v.a.map(t.coord).join('·');
    nodes+='<g transform="translate('+x+' 15)"><circle r="10.5" fill="'+(yes?'#226bd2':'#ffca54')+'"/><text y="4.5" font-size="13" font-weight="600" fill="'+(yes?'#fff':'#432900')+'">'+v.d+'</text><text y="26" font-size="'+(v.a.length>1?10:12)+'" fill="var(--mid)">'+label+'</text></g>';
    desc.push((k?v.strong?'强链到':'弱链到':'')+C.name(v,t)+(yes?'为真':'为假'));
  }
  return '<svg class="chain-diagram" role="img" aria-label="'+safe(desc.join('，'))+'" viewBox="0 0 '+size+' 47" text-anchor="middle">'+lines+nodes+'</svg>';
}
function chainMap(back,tab=0){
  const again=()=>chainMap(back,tab),t=S.table();
  const card=([id,label,description,variant=0])=>{
    const ex=variant?examples[id].more[variant-1]:examples[id],s=ex.step;
    const action=()=>guideLesson(createGuide(ex),()=>lesson(id,0,again,variant));
    const where=s.place?'填 '+t.coord(s.place[0])+' 的 '+s.place[1]:'删 '+L.describeCuts(s.cuts.slice(0,2),t)+(s.cuts.length>2?' 等 '+s.cuts.length+' 项':'');
    return act(modalAction(action),'跟盘学'+label,
      '<span class="spread"><b>'+label+'</b><span class="map-jump">跟盘学'+icon('right',15)+'</span></span>'+
      '<span class="map-text">'+description+'</span>'+chainStrip(s)+'<span class="map-result">'+where+'</span>','map-card');
  };
  modal('chainMap','链与环辨析',()=>segments(mapTabs.map(a=>a[0]),tab,i=>chainMap(back,i))+
    '<div class="map-key"><span class="mk-strong">强链</span><span class="mk-weak">弱链</span><span><i class="key-blue"></i>推得真</span><span><i class="key-yellow"></i>推得假</span></div>'+
    '<div class="map-cards">'+mapTabs[tab][1].map(card).join('')+'</div><p class="sm dim">圆里是候选数，下方是格子坐标。蓝黄只表示当前假设下的真假。点图可以逐段核对。</p>',
    {back,width:514});
}
function chainKind(path){
  const goal=path.at(-1)?.goal,opts=L.patterns.families(path,t);
  if(opts.includes(goal))return goal;
  if(opts.includes('chaindiff'))return 'chaindiff';
  return opts[0];
}
function shapeMenu(tab=0,restrict=false){
  if(blocked()||!failSafe())return;
  const closed=g.chain.length>1&&C.equal(g.chain[0],g.chain.at(-1));
  const path=closed?[]:g.chain,have=path.length>0;
  const sections=[L.patterns.openIds,['ring','cycle','loopweak','loopstrong','loopturn'],['groupring','groupcycle','alsring','alscycle']];
  const choices=sections[tab],matches=new Map(),again=()=>shapeMenu(tab,restrict);
  const hint={
    chainx:'全程追踪同一个数',chainxy:'只走双值格，首尾同数',chaindouble:'全链恰好用两种数字',
    chaindiff:'首尾不同数，两格互相看得见',chainsame:'中途换数，首尾数字相同',chainmixed:'回到同一格，排除首尾以外的数',
    ring:'真假不变，逐段检查虚线',cycle:'真假相反，推翻起点假设',
    loopweak:'两条虚线相接，可以排除起点',loopstrong:'两条实线相接，可以确定起点',loopturn:'回到同格的另一个数',
    groupring:'将一组候选合为一个节点',groupcycle:'用区块推翻起点假设',
    alsring:'用待定数组的强关系闭环',alscycle:'用待定数组推翻起点假设'
  };
  const names={...L.patterns.short,loopweak:'双弱断点 · 删数',loopstrong:'双强断点 · 填数',loopturn:'异数断点 · 删数'};
  const m=legal(),engine=L.analysis(m);
  const opts={digit:g.cd,filter:g.opts.filter,prefix:path,only:restrict?g.high:undefined,startTrue:have?g.opts.startTrue:undefined};
  function search(id){
    if(!matches.has(id))matches.set(id,engine.byShape(id,opts));
    return matches.get(id);
  }
  function choose(id){
    const s=search(id);
    if(!s){
      const detail=have?'已保留当前路径和链首假设。可以回退到上一个节点后再试。':'可以更换找链限制，或先看一个有完整推理的例题。';
      modal('chainMiss',names[id],()=>'<p class="prose">在当前限制和搜索长度内，暂未找到能用的'+L.patterns.short[id]+'。'+detail+'</p><p class="modal-action">'+tips[id]+'</p>',
        {back:again,foot:()=>callBtn(again,'返回找链')+callBtn(()=>lesson(id,0,again,id==='chainmixed'?3:0),'查看例题','book','primary')});
      return;
    }
    closeDialog();logChange();
    // Mark only the completed path. Truncating a route also removes its tag.
    g.chain=s.path.slice(0,-1).concat({...s.path.at(-1),goal:id});
    g.opts.startTrue=s.startTrue;
    if(id.startsWith('group'))g.opts.groups=true;
    if(id.startsWith('als'))g.opts.als=true;
    g.cd=g.chain.at(-1).d;refresh();
    message(names[id]+' · '+(s.path.length-1)+' 段，点结论查看推理');
  }
  const left=closed?'已闭环。选新结果会替换本环，可撤销。':have?'从 '+C.name(path.at(-1),t)+' 续接，保留前 '+(path.length-1)+' 段':'自动匹配链首真假';
  const high=()=>g.high.length?checkBox(modalAction(()=>shapeMenu(tab,!restrict)),'只用 '+g.high.join('、'),restrict):'';
  const rewind=g.chain.length>1?'<select id="shapeBack" aria-label="回退到节点"><option value="">回退到节点…</option>'+
    g.chain.slice(0,-1).map((v,k)=>'<option value="'+k+'">'+(k+1)+' · '+C.name(v,t)+'　'+(C.truth(k,g.opts.startTrue)?'真':'假')+'</option>').join('')+'</select>':'';
  modal('shape','按类型找链',()=>segments(['链','环','区块与 ALS'],tab,i=>shapeMenu(i,restrict))+
    '<div class="spread shape-scope"><span class="sm dim">'+safe(left)+'</span>'+rewind+high()+'</div>'+
    '<div class="tile-list" id="shapeList">'+choices.map(id=>tile(()=>choose(id),names[id],hint[id],'','查找中','scan-row')).join('')+'</div>'+
    '<p class="sm dim">选中结果会在盘面上画出这条链，确认后才填数或删数。普通链与环使用单个候选，组合节点请选「区块与 ALS」。</p>'+
    '<div class="spread">'+callSm(()=>chainMap(again),'链与环辨析','book','blue')+callSm(()=>chainHelp(again),'找链说明','help','blue')+'</div>',
    {width:476,onopen:()=>{
      const list=$('#shapeList'),picker=$('#shapeBack');
      if(picker)picker.onchange=()=>{
        if(picker.value==='')return;
        logChange();g.chain.splice(Number(picker.value)+1);
        g.cd=g.chain.at(-1).d;refresh();again();
      };
      let j=0;
      function scan(){
        if(!list.isConnected)return;
        const then=performance.now();
        while(j<choices.length&&performance.now()-then<14){
          const hit=search(choices[j]),button=list.children[j++];
          button.querySelector('.tile-tail').textContent=hit?hit.place?'填 '+t.coord(hit.place[0]):'删 '+hit.cuts.length+' 项':'看例题';
          button.classList.toggle('possible',!!hit);
        }
        if(j<choices.length)requestAnimationFrame(scan);
      }
      requestAnimationFrame(scan);
    }});
}
