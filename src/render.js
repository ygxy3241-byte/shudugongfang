const act=(action,label,body,cls='',extra='')=>`<button type="button" class="${cls}" data-act="${action}" title="${safe(label)}" aria-label="${safe(label)}" ${extra}>${body}</button>`;
const active=v=>v?' active':'';
const pressed=v=>'aria-pressed="'+!!v+'"';
const disabled=v=>v?'disabled':'';
const btn=(action,label,symbol='',cls='',extra='')=>act(action,label,(symbol?icon(symbol,19):'')+safe(label),'btn '+cls,extra);
const ib=(action,label,symbol,cls='',size=22,extra='')=>act(action,label,icon(symbol,size),'icon-btn '+cls,extra);
const smallBtn=(action,label,symbol='',cls='',extra='')=>act(action,label,(symbol?icon(symbol,18):'')+'<span>'+safe(label)+'</span>','text-btn '+cls,extra);
const tool=(action,label,symbol,on=false,extra='',description=label)=>act(action,description,icon(symbol,25)+'<span>'+safe(label)+'</span>','tool'+active(on),extra);
const checkBox=(action,label,on)=>act(action,label,safe(label),'checker'+active(on),pressed(on));
const dot=(color)=>`<span class="logic-dot" style="--dot:${color}"></span>`;
const starOn=()=>meta.stars.some(s=>s.p===g.info.p);
function styleTheme(){
  const r=document.documentElement;r.dataset.theme=prefs.theme;
  for(const k of ['scale','big','tiny'])r.style.setProperty('--'+k,prefs[k]);
  $('meta[name=theme-color]').content=getComputedStyle(r).getPropertyValue('--paper').trim();
}
function topNav(){
  const nav=[['hub','练习场','puzzle'],['daily','每日挑战','calendar'],['levels','闯关','flag'],['study','技巧库','book']];
  const match={daily:1,level:2,rank:2,six:2}[g.info.mode]||0;
  $('#top').innerHTML=ib('hub','返回练习场','left','mobile')+act('hub','数独',logo+'<span>数独</span>','brand')+
   '<nav aria-label="主导航">'+nav.map(([action,label,img],i)=>act(action,label,icon(img,19)+label,active(match===i))).join('')+'</nav>'+
    '<div class="top-tools">'+ib('stats','数据统计','stats','desktop',22)+ib('theme','主题配色','palette')+ib('settings','设置','gear')+'</div>';
}
function renderStatus(){
  const label=g.info.label, cap=g.unlimited||!prefs.limit?'':'/3';
  const nDone=g.board.filter(Boolean).length;
  $('#status').innerHTML=`<div class="error-meter">${prefs.error?'错误 <b class="'+(g.mistakes?'bad':'')+'">'+g.mistakes+cap+'</b>':'已填 <b>'+nDone+'/'+t.N+'</b>'}</div>`+
    act('new','选择题目与难度','<span>'+safe(label)+'</span>'+(g.info.score?'<span class="score">('+g.info.score+'分)</span>':'')+icon('down',15).replace('class="icon','class="desktop icon'),'difficulty')+
    act('pause',g.done?'查看本局成绩':paused?'继续':'暂停',icon(g.done?'check':paused?'play':'pause',20)+'<span id="timer">'+(prefs.timer?duration(g.elapsed):g.done?'成绩':paused?'继续':'暂停')+'</span>','time');
  $('#shade').hidden=!paused;$('#shade').innerHTML=paused?`<span>解题已暂停</span><span class="pause-clock">${duration(g.elapsed)}</span>${btn('pause','继续解题','play','primary')}`:'';
}
function render(){
  if(!g)return;
  const frame=$('#boardFrame'),board=$('#board');
  document.documentElement.style.setProperty('--n',t.n);
  board.style.setProperty('--h',t.h);board.style.setProperty('--coeff',t.n===9?'.251':'.269');
  board.dataset.mode=view?'review':g.screen==='draw'?g.tool:'fill';
  board.setAttribute('aria-rowcount',t.n);board.setAttribute('aria-colcount',t.n);
  board.setAttribute('aria-disabled',!!blocked());
  if(frame.dataset.n!==String(t.n)){
    frame.dataset.n=t.n;
    for(const el of $$('#board>svg'))el.setAttribute('viewBox','0 0 '+t.n+' '+t.n);
    $('#rows').innerHTML=t.nums.map(d=>'<span>'+d+'</span>').join('');
    $('#cols').innerHTML=t.nums.map(d=>'<span>'+String.fromCharCode(64+d)+'</span>').join('');
    $('#rules').innerHTML=gridRules();
  }
  frame.classList.toggle('no-label',!prefs.coordinates&&!view?.guide);
  board.classList.toggle('teaching',!!view?.guide);
  topNav();renderStatus();
  const overlapCount=renderCells();
  drawLayer();renderTools();renderLights(overlapCount);renderActions();
  const seq=$('.chain-seq');if(seq)seq.scrollLeft=seq.scrollWidth;
}
function litStyle(d,candidate=false){
  const night=prefs.theme==='night';
  const [accent,light,ink]=colors[d-1];
  const [tile,text,darkTile]=candidateColors[d-1];
  const bg=candidate?(night?darkTile:tile):(night?accent+'77':light);
  return '--lit:'+bg+';--tone:'+(night?'#fff':candidate?text:ink)+';';
}
// Drawing and hit testing must use the candidates visible on the board.
// The solver continues to use the full legal set regardless of handwritten notes.
let visibleCandidates=[];
function renderCells(){
  const step=reviewStep(),shown=step?.board||g.board;
  const m=step?.board?S.candidates(shown,g.excluded):legal(),painted={},suggested=new Set(),effects=new Set(),marks=new Set();
  const drawing=!view&&g.screen==='draw',chain=drawing&&g.tool==='chain',noting=drawing&&g.tool==='note';
  const path=visibleChain(),selected=!drawing&&!view?g.selected:-1;
  const target=noting||chain?g.cd:selected>=0&&g.board[selected]?g.board[selected]:g.quickDigit;
  const hi=view?.guide?0:g.high.reduce((v,d)=>v|bit(d),0), invalid=prefs.error?new Set():S.conflicts(g.board);
  const idOf=(i,d)=>i*9+d-1;
  if(step){
    for(const [i,d] of step.marks||[])marks.add(idOf(i,d));
    for(const [i,d] of step.cuts||[])effects.add(idOf(i,d));
  }
  if(step?.alt)for(const [i,d] of step.alt)painted[idOf(i,d)]=['#c25c13','#fff'];
  if(step?.final&&step.place)painted[idOf(...step.place)]=['#087e58','#fff'];
  if(step?.fins)for(const i of step.fins)painted[idOf(i,step.fishDigit)]=['#bf5c19','#fff'];
  if(step?.sets)for(const [k,a] of step.sets.entries())for(const i of a)painted[idOf(i,step.d)]=[k?'#19976b':'#7753c9','#fff'];
  if(step?.tint)for(const [k,a] of step.tint.entries())for(const [i,d] of a)painted[idOf(i,d)]=[colorInk[k],'#fff'];
  chainOptions=[];
  if(chain&&g.chain.length){
    chainOptions=C.moves(path,m,g.opts);
    for(const v of chainOptions)for(const id of C.ids(v))suggested.add(id);
  }
  if(!view&&path.length){
    const result=C.conclusion(path,m,g.opts.startTrue);
    for(const [i,d] of result.cuts)effects.add(idOf(i,d));
  }
  for(const [k,v] of path.entries()){
    const truth=C.truth(k,step?!!step.startTrue:g.opts.startTrue);
    for(const id of C.ids(v))painted[id]=truth?['#2079df','#fff']:['#ffbf27','#503708'];
  }
  if(!view)for(const stroke of g.strokes)if(stroke.snap&&stroke.b.d&&['line','arrow','dashed','dash'].includes(stroke.type)){
    const id=idOf(stroke.b.i,stroke.b.d);if(!painted[id])painted[id]=[stroke.color,'#fff'];
  }
  const manualMarks=t.cells.map(()=>0);
  if(!g.auto&&!view){
    for(const k of Object.keys(g.paints))manualMarks[Math.floor(k/9)]|=bit(1+k%9);
    for(const v of path)for(const i of v.a)manualMarks[i]|=bit(v.d);
    for(const k of effects)manualMarks[Math.floor(k/9)]|=bit(1+k%9);
    for(const k of suggested)manualMarks[Math.floor(k/9)]|=bit(1+k%9);
    for(const s of g.strokes)if(s.snap)for(const p of [s.a,s.b])if(p.d)manualMarks[p.i]|=bit(p.d);
  }
  visibleCandidates=g.auto||step?m:m.map((legalMask,i)=>{
    if(g.board[i])return 0;
    const written=g.notes[i]&(prefs.clean?legalMask:t.full)&~g.excluded[i];
    return written|(legalMask&manualMarks[i]);
  });
  const html=[];
  let overlapCount=0;
  for(const i of t.cells){
    const d=shown[i],trial=d&&d!==g.board[i],entry=d&&!g.base[i];
    const wrong=!trial&&d&&(prefs.error?d!==g.sol[i]:invalid.has(i));
    const tinted=!view&&Object.hasOwn(g.fills,i),paint=g.fills[i];
    let cellClass='cell',style='';
    if(tinted){style='background:'+fills[paint]+';';cellClass+=(paint===3||paint===4||paint===5||paint===7?' color-light':' color-dark')}
    if(selected===i)cellClass+=' selected';
    else if(prefs.peers&&selected>=0&&t.sees[selected][i])cellClass+=' focus-peer';
    if(step?.unit!=null&&t.houses[i].includes(step.unit))cellClass+=' focus-peer';
    if(step?.focus?.includes(i))cellClass+=' important'+(view.kind==='pairs'?' found':'');
    if(Array.isArray(step?.conflict)&&step.conflict.includes(i))cellClass+=' contradiction';
    if(trial)cellClass+=' simulated';
    let body='',desc='';
    if(d){
      const on=hi&bit(d);
      if(!on&&prefs.same&&target===d&&!view)cellClass+=' same';
      const state=(entry?' entered':'')+(wrong?' wrong':'')+(on?' lit':'');
      body=`<span class="digit${state}" data-d="${d}" style="${on?litStyle(d):''}"><span class="value">${d}</span></span>`;
      desc=(trial?'推演临时填入 ':entry?'填入 ':'已知 ')+d;
    }else{
      // Resolve visible candidates first. Highlights and overlap may only read them.
      const mask=visibleCandidates[i];
      if(!view&&g.high.length>1&&(mask&hi)===hi){
        overlapCount++;
        if(g.sameCell)cellClass+=' common';
      }
      desc=mask?'候选 '+digits[mask].join('、'):'空格';
      let mini='';
      for(const v of digits[mask]){
        const id=idOf(i,v), isLit=hi&bit(v),match=!view&&target===v&&(noting||chain||prefs.same);
        let cl='cand',css='grid-area:'+(Math.floor((v-1)/3)+1)+' / '+((v-1)%3+1)+';';
        if(isLit){cl+=' lit';css+=litStyle(v,true)}
        else if(match)cl+=' single-lit';
        if(!view&&Object.hasOwn(g.paints,id)){
          const color=g.paints[id];cl+=' paint';css+='--paint:'+fills[color]+';--paint-ink:'+([3,4,5,7].includes(color)?'#192535':'#fff')+';';
        }
        if(marks.has(id)&&!isLit){cl+=' evidence';css+='--paint:var(--btn);--paint-ink:#fff;'}
        const badge=painted[id]||(suggested.has(id)?['#35a354','#fff']:null);
        if(badge){cl+=' chain-mark';css+='--paint:'+badge[0]+';--paint-ink:'+badge[1]+';'}
        if(effects.has(id))cl+=' cut';
        if(view?.kind==='pairs'&&!view.guide&&!marks.has(id)&&!effects.has(id))cl+=' soft-cand';
        if(view?.guide&&!marks.has(id)&&!effects.has(id)&&!badge&&!step?.focus?.includes(i))cl+=' quiet';
        if(!(m[i]&bit(v)))cl+=' manual-off';
        mini+=`<span class="${cl}" data-d="${v}" style="${css}"><span class="value">${v}</span></span>`;
      }
      if(mini)body='<span class="mini">'+mini+'</span>';
    }
    const label=t.coord(i)+' '+desc;
    html.push(`<div role="gridcell" aria-label="${label}" aria-selected="${selected===i}" aria-rowindex="${t.row[i]+1}" aria-colindex="${t.col[i]+1}" class="${cellClass}" data-i="${i}" data-pos="${t.coord(i)}" style="${style}">${body}</div>`);
  }
  $('#squares').innerHTML=html.join('');
  return overlapCount;
}
function tabRow(){
  return '<div class="tabs desktop">'+[['fill','填数','keypad'],['draw','画图','pen']].map(([k,l,i])=>act(k,l,icon(i,21)+l,active(g.screen===k),pressed(g.screen===k))).join('')+'</div>';
}
function renderLights(common){
  $('#lightbox').hidden=!!view||g.done;
  if(view||g.done)return;
  const overlap=g.high.length>1?act('sameCell','标出同时含有这些候选的 '+common+' 格','同格 '+common,'overlap'+active(g.sameCell),pressed(g.sameCell)):'';
  const header=`<h2 class="card-title"><span class="duo"></span>多选高亮${overlap}</h2>`;
  const watch=t.nums.map(d=>act('light:'+d,(g.high.includes(d)?'取消高亮 ':'高亮 ')+d,d,'watchnum'+active(g.high.includes(d)),`style="--tint:${colors[d-1][0]}" ${pressed(g.high.includes(d))}`)).join('');
  const cancel=act('lightClear','清空高亮',icon('close',15)+'清空','clear-lights',disabled(!g.high.length));
  const pair=act('pairs','查找数对','<span class="center">'+icon('pairFind',18)+'查找数对</span>'+icon('right',16),'pair-link');
  $('#lightbox').innerHTML=`<div class="spread">${header}<div class="row">${cancel}<span class="mobile">${pair}</span></div></div>
   <div class="litrow">${watch}</div><div class="spread desktop"><span class="light-hint">同时标记数字与候选数</span>${pair}</div>`;
}
function renderActions(){
  const a=$('#actions'),showStar=starOn();
  a.classList.toggle('spaced',g.screen==='draw');
  const main=btn('new','新游戏','plus','primary desktop')+act('star',showStar?'取消收藏':'收藏题目',icon('star',22),'btn more desktop'+(showStar?' starred':''),pressed(showStar))+act('more','更多操作',icon('more',24),'btn more desktop');
  const mobile=(g.done?tool('hub','练习场','home')+tool('new','新游戏','plus'):g.screen==='fill'?tool('more','更多','more')+tool('draw','画图','pen')+tool('wand','魔棒','wand')+tool('quick','快捷输入','quick',g.quick,pressed(g.quick)):tool('fill','返回填数','keypad')+(redo.length?tool('redo','重做','redo'):'')+tool('clearDraw','清屏','broom'));
  a.innerHTML=main+mobile.replaceAll('class="tool','class="mobile tool');
  if(view?.guide){a.innerHTML='';return}
  if(view)a.innerHTML='<span class="desktop flex">'+btn('backReview','返回盘面','back','wide')+'</span>';
}
function palettes(line=false){
  return '<div class="palette">'+(line?strokes:fills).map((c,i)=>{
    const on=(line?g.penColor:g.color)===i;
    return act('color:'+i,(line?strokeNames[i]:colorNames[i])+'色',on?icon('check',21,3.4):'','swatch'+active(on),`style="--paint:${c}" ${pressed(on)}`);
  }).join('')+'</div>';
}
function numberPicks(){
  return '<div class="picks">'+t.nums.map(d=>act('digit:'+d,'候选数 '+d,d,active(g.cd===d),pressed(g.cd===d))).join('')+'</div>';
}
function drawingControls(){
  const top=tool('undo','撤销','undo',false,disabled(!undo.length))+
    [['chain','找链','chain'],['line','画线','pen'],['note','笔记','grid'],['cell','格子','hash']].map(([id,l,ic])=>tool('tool:'+id,l,ic,g.tool===id,pressed(g.tool===id))).join('');
  let content='';
  if(g.tool==='line'){
    const icons=Object.entries(lineTypes).map(([id,l])=>act('shape:'+id,l,icon(id,25,1.65),active(g.shape===id),pressed(g.shape===id))).join('');
    const weights=range(3).map(i=>act('width:'+i,['细线','中线','粗线'][i],`<span class="size-icon" style="--sw:${10+i*5}px;--st:${1+i*.65}px"></span>`,active(g.width===i),pressed(g.width===i))).join('');
    content=`<div class="shapes">${icons}</div>
      <div class="bold-colors"><div class="weights">${weights}</div><span class="separator"></span>${palettes(true)}</div>
      <div class="drawbar">${act('snap','吸附',(g.snap?icon('check',15,2.8):icon('snap',15))+'吸附','snap'+active(g.snap),pressed(g.snap))}
      <span class="draw-help">${g.shape==='free'?'自由笔跟随手指或鼠标轨迹':g.snap?'线的两端自动对齐候选数':'自由定位端点，不吸附候选数'}</span></div>`;
  }else if(g.tool==='note'){
    content=numberPicks()+palettes()+'<p class="draw-help">选一个候选数和颜色，点格子给这个候选数上色</p>';
  }else if(g.tool==='cell'){
    content=palettes()+'<p class="draw-help">选一个颜色，点格子涂色，同色再点一次取消</p>';
  }else content=chainControls();
  return `<div class="toolbar">${top}</div><div class="section-rule desktop"></div>
    <div class="drawer">${content}</div>
    <div class="draw-foot">${smallBtn('redo','重做','redo','',disabled(!redo.length))}${smallBtn('clearDraw','清屏','broom')}</div>`;
}
function chainControls(){
  const path=g.chain,isTrue=C.truth(path.length-1,g.opts.startTrue),done=path.length>2&&C.equal(path[0],path.at(-1));
  const effect=C.conclusion(path,legal(),g.opts.startTrue),progress=effect.place||effect.cuts.length;
  const filters={all:'不限',same:'同数',house:'行列宫',cell:'格内',bivalue:'双值格'};
  const text=done?(effect.ring?(progress?'连续环闭合，检查每条弱链的共同可见候选':'连续环闭合，当前没有可删除的候选'):'矛盾环闭合，可查看推理结论'):!path.length?'选数字后点格子设为链首，先接'+(g.opts.startTrue?'弱链':'强链')+'。':
    (isTrue?'链尾为真（蓝），':'链尾为假（黄），')+(chainOptions.length?'点绿色的数接'+(isTrue?'弱链':'强链'):'暂无可接的'+(isTrue?'弱链':'强链')+'，可回退');
  const kind=chainKind(path),caption=path.length?(L.patterns.short[kind]||C.type(path)):'按类型找';
  let s=numberPicks()+`<div class="spread chain-opts">${act('shapeMenu','按类型找链','<span>'+safe(caption)+'</span>'+icon('down',13),'chain-type shape-choose','aria-haspopup="dialog"')}
  <div class="row">${checkBox('groups','区块',g.opts.groups)}${checkBox('als','ALS',g.opts.als)}
  <select id="chainFilter" aria-label="找链限制">${Object.entries(filters).map(([k,l])=>`<option value="${k}" ${g.opts.filter===k?'selected':''}>${l}</option>`).join('')}</select></div></div>
  <p class="chain-help">${text}</p>`;
  if(path.length)s+='<div class="chain-seq">'+path.map((v,k)=>(k?v.strong?' = ':' – ':'')+act('truncate:'+k,'回到 '+C.name(v,t),C.name(v,t))).join('')+'</div>';
  s+='<div class="chain-more">'+(done?'':smallBtn('suggest',path.length?'自动续链':'自动找链','search','blue'))+
    (!done?smallBtn('ring','找环','reset','blue'):'')+
    (!path.length?smallBtn('assume',g.opts.startTrue?'链首为真':'链首为假','reset',g.opts.startTrue?'blue':'',pressed(g.opts.startTrue)):'')+
    (path.length?smallBtn('resetChain','重新选点','reset'):smallBtn('chainHelp','说明','help'))+
    (progress?smallBtn('chainApply',effect.place?'查看填数':'可删 '+effect.cuts.length+' 项','bulb','blue'):path.length?smallBtn('chainHelp','说明','help'):'')+'</div>';
  return s;
}
function fillingControls(){
  const top=tool('undo','撤销','undo',false,disabled(!undo.length))+tool('erase','擦除','eraser')+
    tool('notes','候选','noteAuto',g.auto,pressed(g.auto),'候选')+tool('pencil','笔记','pencil',g.pencil,pressed(g.pencil))+tool('hint','提示','bulb');
  // Mirror the notes already on screen, even when only some have been written.
  const showNotes=g.pencil&&!g.quick&&!g.quickDigit&&!blocked()&&g.selected>=0&&!g.board[g.selected];
  const noteMask=showNotes?visibleCandidates[g.selected]:0;
  const keys=t.nums.map(d=>{
    const left=t.n-g.board.filter(v=>v===d).length;
    const label=d+(prefs.remaining?`<span class="remain">${Math.max(0,left)}</span>`:'');
    const on=noteMask?!!(noteMask&bit(d)):g.quickDigit===d;
    return act('digit:'+d,(g.pencil?'笔记 ':'输入 ')+d,label,'key'+active(on)+(left<=0?' done':''),pressed(on));
  }).join('');
  const pos=g.selected>=0?t.coord(g.selected):'';
  const guide=g.quickDigit?'已选 '+g.quickDigit+'，'+(g.quick?'可连续点格':'请点空格'):
    pos&&g.base[g.selected]?pos+' 是题面数字，请点空格':
    pos?pos+' 已选，点数字'+(g.pencil?'改笔记':'填入'):
    g.quick?'先选数字，可连续点格':'先点空格，再点数字';
  const caption=g.pencil?act('fill','切回填数',icon('pencil',17)+'笔记中 · 切回填数','exit-pencil'):
    '<h2 class="card-title">'+icon('keypad',18)+'填数</h2>';
  return `<div class="toolbar">${top}</div><div class="entry-block">
    <div class="entry-caption">${caption}<span aria-live="polite">${guide}</span></div>
    <div class="keys${noteMask?' has-notes':''}" role="group" aria-label="${g.pencil?'候选笔记':'填入数字'}">${keys}</div></div>
  <div class="fill-foot desktop">${smallBtn('redo','重做','redo','',disabled(!redo.length))}${smallBtn('wand','魔棒','wand')}${smallBtn('quick','快捷输入','quick',active(g.quick),pressed(g.quick))}</div>`;
}
function reviewControls(){
  if(view.guide)return guideUI(view.guide);
  if(view.kind==='none')return `<div class="review-tools"><h2>${view.title}</h2><p>${view.desc}</p><div class="row">${btn('backReview','返回')+btn('pairsAll','查找全部数对','search','primary flex')}</div></div>`;
  const s=view.step,pairs=view.kind==='pairs',count=view.list?.length||1;
  const intro={'hint':'智能提示','pairs':'数对分析','chain':'链式推理'}[view.kind];
  const nav=count>1?`<div class="row">${ib('prevReview','上一组','left','',17)}<span class="num sm">${view.index+1} / ${count}</span>${ib('nextReview','下一组','right','',17)}</div>`:'';
  const detail=s.place?'在 '+t.coord(s.place[0])+' 填入 '+s.place[1]:s.cuts.length?'排除 '+L.describeCuts(s.cuts,t):'这个数对无需再删减候选数。';
  const apply=s.place||s.cuts.length?btn('applyReview',s.place?'填入 '+s.place[1]:'删去 '+s.cuts.length+' 个候选','check','primary flex'):'';
  return `<div class="review-tools">
    <div class="spread"><div class="row blue">${icon(pairs?'pair':'bulb',21)}<b>${intro}</b></div>${ib('backReview','关闭分析','close','',21)}</div>
    <div class="spread"><h2>${s.title}</h2>${nav}</div>
    ${smallBtn('teach','分步讲解','book','guide-start blue')}
    ${s.path||s.log||view.scanned!=null?'<div class="spread review-trace">'+(s.path||s.log?smallBtn('proof',s.log?'逐步验证':s.branches?'逐条看分支':'逐步看链','chain','blue'):'')+(view.scanned!=null?smallBtn('rescan','返回扫描','search','blue'):'')+'</div>':''}
    <p>${s.ring?'环内强弱交替，绕一圈回到起点时真假不变。每段弱链的两端恰好一真，可排除同时与两端冲突的候选。':s.desc}</p>
    ${s.ring?'<details class="ring-cuts"><summary>逐段查看删数依据（'+s.edges.length+' 段）</summary>'+proofDetails(s,t,2)+'</details>':''}
    ${s.cases?proofDetails(s,t,1):s.log?'<details class="sm"><summary>查看推理顺序</summary><p>'+s.log.map(([i,d])=>t.coord(i)+'='+d).join(' → ')+'</p></details>':''}
    <p class="effect">${detail}</p>
    <div class="row wrap">${btn('backReview','取消','','flex')}${apply}</div></div>`;
}
function renderTools(){
  const el=$('#tools');
  if(g.done){el.innerHTML=`<div class="review-tools center"><div class="center blue">${icon(g.revealed?'eye':'trophy',48)}</div><h2>${g.revealed?'已显示答案':'本题已完成'}</h2><p>用时 ${duration(g.elapsed)}　错误 ${g.mistakes}　提示 ${g.hints}</p>${btn('replay','重做本题','reset','secondary wide')+btn('next','下一题','right','primary wide')}</div>`;return}
  el.innerHTML=view?reviewControls():tabRow()+(g.screen==='draw'?drawingControls():fillingControls());
  if(paused||g.defeated){
    for(const item of document.querySelectorAll('#tools button,#tools select'))item.disabled=true;
  }
}
