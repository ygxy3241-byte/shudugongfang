let modalClicks=[],modalBack=null,confirmFn=null;
const modalAction=fn=>typeof fn==='function'?'modalItem:'+(modalClicks.push(fn)-1):fn;
const callBtn=(fn,label,symbol='',cls='',extra='')=>btn(modalAction(fn),label,symbol,cls,extra);
const callSm=(fn,label,symbol='',cls='',extra='')=>smallBtn(modalAction(fn),label,symbol,cls,extra);
const tile=(fn,title,sub='',symbol='',tail='',cls='',extra='')=>act(modalAction(fn),title,
  (symbol?`<span class="tile-icon">${icon(symbol,22)}</span>`:'')+
  `<span class="tile-main"><b>${safe(title)}</b>${sub?'<small>'+safe(sub)+'</small>':''}</span>`+
  (tail?'<span class="tile-tail">'+safe(tail)+'</span>':'')+icon('right',17),'tile '+cls,extra);
const tiles=items=>'<div class="tile-list">'+items.join('')+'</div>';
const grid=items=>'<div class="tiled">'+items.join('')+'</div>';
const segments=(items,current,select)=>'<div class="segments">'+items.map((label,i)=>act(modalAction(()=>select(i)),label,safe(label),active(current===i),pressed(current===i))).join('')+'</div>';
const empty=(symbol,desc)=>`<div class="empty-state">${icon(symbol,36)}<span>${safe(desc)}</span></div>`;
const metric=(label,value)=>`<div class="metric"><strong>${safe(value)}</strong><small>${safe(label)}</small></div>`;
const bar=(v,max)=>`<div class="progress-bar"><span style="width:${100*clamp(v/max,0,1)}%"></span></div>`;
function modal(name,title,content,options={}){
  tick();
  const el=$('#dialog'),toast=$('#toast');
  const y=options.keepScroll&&modalName===name?($('.dialog-body')?.scrollTop||0):0;
  modalName=name;modalClicks=[];modalBack=options.back||null;
  el.dataset.page=name;
  if(toast)document.body.appendChild(toast);
  el.style.setProperty('--dialog-width',(options.width||476)+'px');
  const body=typeof content==='function'?content():content;
  const foot=options.foot?'<div class="dialog-foot">'+options.foot()+'</div>':'';
  el.innerHTML=`<div class="dialog-head">${modalBack?ib('dialogBack','上一级','left','back',20):''}
    <h2 id="dialogTitle" tabindex="-1" autofocus>${safe(title)}</h2>${options.head?options.head():options.fixed?'':ib('close','关闭','close','',21)}</div>
    <div class="dialog-body">${body}</div>${foot}`;
  if(!el.open)el.showModal();el.appendChild(toast);
  $('.dialog-body').scrollTop=y;
  if(options.onopen)options.onopen();
}
function closeDialog(){
  if(modalName==='editor')editor=null;
  const el=$('#dialog');
  if(el.open){
    const toast=$('#toast');if(toast)document.body.appendChild(toast);
    el.close();el.replaceChildren();
  }
  modalName='';modalClicks=[];modalBack=null;stamp=performance.now();
}
function ask(title,content,accept,fn,danger=false,back=null){
  confirmFn=fn;
  modal('confirm',title,()=>`<p class="prose">${safe(content)}</p>`,{width:399,back,foot:()=>btn(back?'dialogBack':'close','取消')+btn('dialogConfirm',accept,'',danger?'danger':'primary')});
}
function after(fn){return ()=>{closeDialog();fn()}}
function lostDialog(){
  modal('lost','已达到 3 次错误',()=>`<div class="result-art">${icon('reset',34)}</div>
    <p class="prose">可以保留进度继续推理，本题接下来不再限制错误次数。也可以从头再试。</p>`,
    {fixed:true,foot:()=>callBtn(()=>start(g.info,true),'重做本题','reset')+
      callBtn(()=>{g.defeated=false;g.unlimited=true;closeDialog();backStep();refresh()},'继续解题','play','primary')});
}
function showFinish(){
  const date=g.info.mode==='daily',done=g.done&&!g.revealed;
  modal('finish',done?'完成本题':'已显示完整答案',()=>`<div class="result-art">${icon(done?'trophy':'eye',37)}</div>
    <h3 class="center">${safe(gameTitle())}</h3>
    <div class="hero-stat">${metric('用时',duration(g.elapsed))+metric('错误',g.mistakes)+metric('提示',g.hints)}</div>
    ${done?'<p class="sm dim center">'+(g.mistakes===0?'零失误完成，':'')+'成绩已存入本机记录。</p>':'<p class="sm dim center">查看答案的对局不计入通关成绩。</p>'}
    <div class="row">${callBtn(()=>shareGame(showFinish),'分享题目','share','flex')+callBtn(()=>start(g.info,true),'再做一次','reset','flex')}</div>
    ${btn(date?'daily':'next',date?'返回每日挑战':'下一题','right','primary wide')}`);
}
function nextGame(){
  const inf=g.info,{mode,level,index}=inf;
  if(mode==='daily'){daily(inf.date);return}
  if(mode==='level'||mode==='six'){
    const max=limits[level];
    if(index+1<max&&(mode==='level'||meta.done[inf.id]))start(infoLevel(mode,level,index+1));
    else levelGrid(mode,level,Math.floor(index/(mode==='six'?25:50)));
  }else if(mode==='rank'){
    if(meta.done[inf.id]&&index<50)start(infoLevel(mode,inf.rank,index+1));
    else levels(1);
  }else if(mode==='drill'||inf.target)specialMenu(inf.target,()=>newGame(null,2,false,inf.only17??true),null,inf.only17??true);
  else if(mode==='lesson')lesson(inf.lessonId,0,()=>study(),((inf.variant||0)+1)%(1+(examples[inf.lessonId]?.more?.length||0)));
  else openPractice(mode==='sample'?5:level??2,inf.band||0,inf.only17);
}
function hub(){
  modal('hub','练习场',()=>`
   <div class="modal-action highlight spread"><div class="stack"><b>${safe(gameTitle())}</b>
    <span class="sm">${duration(g.elapsed)}　已填 ${g.board.filter(Boolean).length} / ${t.N}</span></div>
     ${callBtn(after(()=>{if(paused)pause()}),g.done?'查看盘面':'继续解题','play','primary small')}</div>
   ${grid([tile(()=>newGame(hub),'新游戏','按难度自由练习','plus'),tile(()=>daily(dayKey(),hub),'每日挑战','每天 6 道新题','calendar'),
     tile(()=>levels(0,hub),'选关与闯关','关卡、段位、六宫格','flag'),tile(()=>openEditor('',hub),'自定义题目','录入、粘贴或拍照','pencil'),
     tile(()=>study(0,hub),'技巧库','分步推理与例题','book'),tile(()=>stats(hub),'数据统计','用时和完成记录','stats'),
     Borders.tile(hub),Reading.tile(hub)])}
   <div class="row">${callBtn(()=>library(0,hub),'历史与收藏','history','flex')+callBtn(()=>help(hub),'操作说明','help','flex')}</div>
   ${callBtn(()=>start(infoSample()),'打开 17 个已知数的参考题','puzzle','secondary wide')}`,{width:512});
}
function progress(mode,k){
  const max=mode==='level'?limits[k]:mode==='rank'?51:100;
  let done=0,next=0;
  for(let j=0;j<max;j++)if(meta.done[mode+'-'+k+'-'+j]){done++;if(j===next)next++}
  return {done,max,next};
}
function levels(tab=0,back=null){
  const mode=tab===0?'level':tab===1?'rank':'six',levelKeys=tab===0?tiers.slice(1):tab===1?range(rankNames.length):[6];
  const go=()=>{window.requestAnimationFrame(()=>levels(tab,back))};
  modal('levels','选关与闯关',()=>segments(['自由选关','段位晋级','六宫格'],tab,i=>levels(i,back))+
   `<p class="dim sm">${['专家、极端、深渊新增 6,000 关，可直接选题。','任选段位开始。每段 51 关，段内逐关挑战。','每行、每列和每个 2×3 宫都要填入 1 至 6。'][tab]}</p>`+
   `<div class="stack${mode==='rank'?' rank-list':''}">`+levelKeys.map(k=>{
     const {done,max,next}=progress(mode,k);
     const title=tab===1?'数独'+rankNames[k]:names[k],per=tab===0?50:tab===2?25:51;
     const sub=done===max?'已全部完成':mode==='rank'
       ?'第 '+(next+1)+' 关 · '+infoLevel(mode,k,next).score+' 分'
       :'下一题 · 第 '+(next+1)+' 关';
     return `<div class="level-block">
       ${tile(()=>levelGrid(mode,k,Math.floor(Math.min(max-1,next)/per),go),title,sub,tab===1?'medal':tab===2?'six':'grid',done+' / '+max)}
       ${bar(done,max)}</div>`;
   }).join('')+'</div>',{back,width:514});
}
function levelGrid(mode,k,page=0,back=null){
  const size=mode==='level'?50:mode==='six'?25:51,{done,next,max}=progress(mode,k);
  const head=mode==='rank'?'数独'+rankNames[k]:names[k]+'选关';
  const target=infoLevel(mode,k,Math.min(next,max-1));
  const freshRank=mode==='rank'&&next===0&&g.info.id!==target.id&&!meta.saved[target.id];
  const jump=p=>levelGrid(mode,k,p,back),startAt=page*size;
  const tier=mode==='rank'?tiers[k]:k,firstNew=originalLimits[tier];
  const extra=limits[tier]-firstNew;
  const added=extra>0&&mode==='level';
  const newPage=firstNew/50;
  const jumpToNew=()=>mode==='rank'?levelGrid('level',tier,newPage,()=>jump(page)):jump(newPage);
  const pageLabel=n=>'第 '+(n*size+1)+' – '+Math.min(max,(n+1)*size)+' 关';
  modal('levelsGrid',head,()=>`
    <div class="spread"><span class="sm dim">已完成 ${done} / ${max}</span>
      ${callBtn(()=>start(target),next===max?'重做最后一题':freshRank?'开始第 1 关':'继续第 '+(next+1)+' 关','play','primary small')}</div>
    ${bar(done,max)}
    ${extra>0?`<div class="spread level-extra"><span>${mode==='rank'?names[tier]+'加练 · '+extra+' 题':'新增第 '+(firstNew+1)+' – '+max+' 关'}</span>
      ${added&&page>=newPage?callSm(()=>jump(0),'回到首关','left','blue'):callSm(jumpToNew,'查看新增','right','blue')}</div>`:''}
    ${max>size?`<div class="spread">${ib(modalAction(()=>jump(page-1)),'上一页','left','',19,disabled(page<=0))}
    ${added?`<select id="levelPage" aria-label="跳转关卡">${range(Math.ceil(max/size)).map(n=>`<option value="${n}" ${n===page?'selected':''}>${pageLabel(n)}${n===newPage?' · 新增':''}</option>`).join('')}</select>`:`<b>${pageLabel(page)}</b>`}
    ${ib(modalAction(()=>jump(page+1)),'下一页','right','',19,disabled(startAt+size>=max))}</div>`:''}
    <div class="level-list">${range(size).map(offset=>{
      const j=startAt+offset,inf=infoLevel(mode,k,j),stat=meta.done[inf.id],lock=mode!=='level'&&j>next;
      const inPlay=inf.id===g.info.id||meta.saved[inf.id];
      return act(modalAction(()=>start(inf)),'第 '+(j+1)+' 关','<b>'+(j+1)+'</b><small>'+(stat?duration(stat.elapsed):lock?icon('lock',14):inPlay?'进行中':inf.score+' 分')+'</small>',(stat?'won':'')+(inPlay?' current':''),disabled(lock));
    }).join('')}</div>`,{back:back||(()=>levels(mode==='level'?0:mode==='rank'?1:2)),width:502});
  if(added)$('#levelPage').onchange=e=>jump(Number(e.target.value));
}
function streak(){
  const days=new Set(meta.stats.filter(r=>r.mode==='daily'&&r.date===r.day).map(r=>r.date));
  const d=new Date();let n=0;if(!days.has(dayKey(d)))d.setDate(d.getDate()-1);
  while(days.has(dayKey(d))){n++;d.setDate(d.getDate()-1)}
  return n;
}
function daily(date=dayKey(),back=null){
  if(!/^\d{4}-\d{2}-\d{2}$/.test(date)||date>dayKey())date=dayKey();
  const change=delta=>{const d=new Date(date+'T12:00:00');d.setDate(d.getDate()+delta);daily(dayKey(d),back)};
  const list=tiers.slice(1).map(level=>infoLevel('daily',level,0,date));
  const done=list.filter(info=>meta.done[info.id]).length;
  modal('daily','每日挑战',()=>`<div class="date-row">${ib(modalAction(()=>change(-1)),'前一天','left')}
    <input type="date" id="dailyDate" value="${date}" max="${dayKey()}" aria-label="挑战日期">
    ${ib(modalAction(()=>change(1)),'后一天','right','',20,disabled(date===dayKey()))}</div>
    <div class="spread sm"><b>当日进度 ${done} / ${list.length}</b><span class="dim">连续打卡 ${streak()} 天</span></div>${bar(done,list.length)}
    ${tiles(list.map((inf,i)=>{
      const r=meta.done[inf.id], current=g.info.id===inf.id||meta.saved[inf.id];
      return tile(()=>start(inf),'第 '+(i+1)+' 题 · '+names[inf.level],r?'最佳 '+duration(r.elapsed)+'　错误 '+r.mistakes+'　提示 '+r.hints:inf.score+' 分',r?'check':current?'pencil':'puzzle',r?'已完成':current?'继续':'开始');
    }))}
    <div class="spread">${callSm(()=>daily(dayKey(),back),'回到今天','calendar','blue')+
    callSm(()=>dailyScores(date,()=>daily(date,back)),'本机成绩榜','trophy','blue')}</div>`,
    {back,onopen:()=>{$('#dailyDate').onchange=e=>daily(e.target.value,back)}});
}
function dailyScores(date,back){
  const records=meta.stats.filter(r=>r.mode==='daily'&&r.date===date).sort((x,y)=>x.level-y.level||x.elapsed-y.elapsed);
  modal('dayScores','本机成绩榜',()=>'<p class="dim sm">'+date+'　只统计当前浏览器中的完成记录。</p>'+
    (!records.length?empty('trophy','当天暂无完成记录'):`<table class="stats-table"><thead><tr><th>难度</th><th>用时</th><th>错误</th><th>提示</th></tr></thead><tbody>
    ${records.map(r=>`<tr><td>${names[r.level]}</td><td>${duration(r.elapsed)}</td><td>${r.mistakes}</td><td>${r.hints}</td></tr>`).join('')}</tbody></table>`),{back});
}

function library(tab=0,back=null){
  const r=g.info,items=tab===0?[{...r,elapsed:g.elapsed,done:g.done},...meta.recent.filter(v=>v.id!==r.id)]:tab===1?meta.stars:meta.stats.slice(0,75);
  modal('library','我的题库',()=>segments(['最近','收藏','已完成'],tab,i=>library(i,back))+
    (items.length?tiles(items.map(inf=>{
      const curr=inf.id===g.info.id,star=meta.stars.some(s=>s.p===inf.p),finished=meta.done[inf.id];
      const tip=tab===2?inf.day+' · '+duration(inf.elapsed):curr?'当前题目':finished?'最佳 '+duration(finished.elapsed):meta.saved[inf.id]?'已保存 · '+duration(meta.saved[inf.id].elapsed):'可重新练习';
      return tile(()=>{if(tab===2||curr&&g.done)start(inf,true);else start(inf)},gameTitle(inf),tip,star?'star':curr?'pencil':finished?'check':'history',tab===2?'重做':curr?'当前':meta.saved[inf.id]?'继续':'开始');
    })):empty(tab===1?'star':'history',tab===1?'点盘面旁的星标可收藏题目。':'完成一题后会在这里留下记录。')),{back});
}
function stats(back=null){
  const records=meta.stats,total=records.length,cnt=records.filter(r=>!r.mistakes).length;
  const avg=a=>a.length?duration(a.reduce((n,r)=>n+r.elapsed,0)/a.length):'—';
  modal('stats','数据统计',()=>`<div class="hero-stat">${metric('完成局数',total)+metric('零失误',cnt)+metric('平均用时',avg(records))}</div>
    <div class="row wrap"><span class="tag">已开局 ${meta.starts}</span><span class="tag">连续打卡 ${streak()} 天</span>
    <span class="tag">已收藏 ${meta.stars.length}</span></div>
    <table class="stats-table"><thead><tr><th>难度</th><th>完成</th><th>最佳用时</th><th>平均用时</th></tr></thead><tbody>
    ${[...tiers,6].map(i=>{const name=names[i];
      const a=records.filter(r=>r.level===i);
      return `<tr><td>${name}</td><td>${a.length}</td><td>${a.length?duration(Math.min(...a.map(v=>v.elapsed))):'—'}</td><td>${avg(a)}</td></tr>`;
    }).join('')}</tbody></table>
    <p class="dim sm">记录保存在此浏览器中，统计最近 1,000 次完成的对局。显示完整答案的题目不计入成绩。</p>
    <div class="row">${callBtn(()=>library(2,()=>stats(back)),'完成记录','history','flex')+callBtn(()=>library(1,()=>stats(back)),'我的收藏','star','flex')}</div>`,{back});
}
function moreMenu(){
  modal('more','更多操作',()=>grid([
    tile(()=>newGame(moreMenu),'新游戏','难度、分数、链与环','plus'),
    tile(()=>ratingDialog(moreMenu),'难度解析','分数与解题技巧','bars'),
    ...(!g.done?[tile(()=>scanMenu(4,moreMenu),'技巧扫描','在本题中查找技巧','search')]:[]),
    tile(()=>study(4,moreMenu),'技巧库','强弱链与环的练习','book'),
    Borders.tile(moreMenu),Reading.tile(moreMenu),
    tile(()=>openEditor('',moreMenu),'导入题目','拍照、粘贴、手动','camera'),
    tile(after(setStar),starOn()?'取消收藏':'收藏本题','保存原始题面','star'),
    tile(()=>library(0,moreMenu),'历史与收藏','恢复最近进度','history'),
    tile(()=>shareGame(moreMenu),'分享题目','题面码与盘面图','share'),
    tile(()=>notesMenu(moreMenu),'候选与笔记','自动标记、清除','grid')])+
    tiles([
      ...(!g.done&&redo.length?[tile(after(()=>backStep(true)),'重做上一步','','redo')]:[]),
      ...(!g.done?[tile(after(checkBoard),'检查盘面','核对填数与删减的候选','check')]:[]),
      tile(()=>ask('重新开始本题','本题的填数、标记和用时将重置，其他题目的进度会保留。','重新开始',()=>start(g.info,true),true,moreMenu),'重新开始本题','','reset'),
      ...(!g.done?[tile(()=>ask('显示完整答案','将结束这局练习，成绩不会计入通关记录。','显示答案',()=>{
        g.board=g.sol.slice();g.fills={};g.paints={};g.strokes=[];g.chain=[];finish(true);
      },false,moreMenu),'显示完整答案','','eye')]:[]),
      tile(()=>help(moreMenu),'操作与快捷键','','help')
    ]),{width:494});
}
function notesMenu(back=null){
  if(g.done){message('本局已结束');return}
  modal('notes','候选与笔记',()=>tiles([
    tile(after(()=>{logChange();g.auto=!g.auto;invalidateChain();refresh()}),g.auto?'切换为手写笔记':'开启自动候选',g.auto?'隐藏自动候选，保留推理删数和手写笔记':'仅本局显示合法候选，保留已有的删数','pencil'),
    tile(after(fillNotes),'一键补全候选','按当前盘面重算并恢复删除的候选','noteAuto'),
    tile(after(clearNotes),'清空全部笔记','关闭自动候选，清除笔记与删数，可撤销','eraser')
  ])+'<p class="modal-action">开启“笔记”再点数字，可用同一按键添加或移除候选。多选高亮只给盘面已有的数字和候选数上色。</p>',{back,width:429});
}
function theme(back=null){
  const list=[['paper','素白','#ffffff','#1e293b','#dcecff','#276de4'],['leaf','青柠','#fbfcee','#20382a','#d8ebca','#287b51'],['blue','晴蓝','#eff7ff','#163252','#d0e5ff','#0368cc'],['night','夜幕','#1b2431','#f1f6ff','#2d537f','#8dc1ff']];
  modal('theme','主题配色',()=>grid(list.map(([id,name,bg,ink,sel,activeColor])=>{
    const on=prefs.theme===id;
    const example=`<div class="theme-example" style="background:${bg};color:${ink}">${[8,2,4,6,5,1].map((d,i)=>`<span style="${i===1?'background:'+sel+';color:'+activeColor:i===3?'color:'+activeColor:''}">${d}</span>`).join('')}</div>`;
    return act(modalAction(()=>{prefs.theme=id;styleTheme();refresh();theme(back)}),name,example+'<span>'+name+(on?icon('check',17):'')+'</span>','color-card'+active(on),pressed(on));
  })),{back,width:428,foot:()=>btn('close','完成','','primary')});
}
function toggleRow(key,label,desc='',use=prefs,extra=null){
  return act(modalAction(e=>{
    use[key]=!use[key];const el=e.target.closest('button');el.setAttribute('aria-checked',String(!!use[key]));
    if(extra)extra();styleTheme();refresh();
  }),label,`<span class="tile-main"><b>${label}</b>${desc?'<small>'+desc+'</small>':''}</span><span class="switch-btn"></span>`,
    'switch-row','role="switch" aria-checked="'+!!use[key]+'"');
}
function slider(key,label,lo,hi){
  return `<label class="slider"><span>${label}</span><input type="range" data-setting="${key}" min="${lo}" max="${hi}" step="5" value="${Math.round(prefs[key]*100)}" aria-label="${label}"><output>${Math.round(prefs[key]*100)}%</output></label>`;
}
function settings(){
  modal('settings','设置',()=>`<div>${tile(()=>theme(settings),'主题配色','','palette',{paper:'素白',night:'夜幕',leaf:'青柠',blue:'晴蓝'}[prefs.theme])}</div>
    <div class="stack"><h3 class="group-name">显示</h3><div>
    ${slider('scale','棋盘比例',75,100)+slider('big','数字字号',80,120)+slider('tiny','候选字号',85,115)}
    ${toggleRow('coordinates','显示行列坐标')+toggleRow('remaining','显示剩余数字')+toggleRow('timer','显示计时器')+toggleRow('peers','高亮同行、同列、同宫')+toggleRow('same','高亮相同数字')}
    </div></div>
    <div class="stack"><h3 class="group-name">输入与解题</h3><div>
    ${toggleRow('quick','快捷输入','选一个数后可连续填入多个格子',g,()=>{prefs.quick=g.quick;g.quickDigit=0})}
    ${toggleRow('guide','高级技巧分步讲解','提示时先看盘面，再逐步推理。随时可以跳到结论。')}
    ${toggleRow('autoOnStart','新题自动标记候选数','默认关闭。仅影响新开局，不改变已有进度。')+toggleRow('clean','自动清理相关笔记','填数后隐藏受影响的手写笔记，擦除后恢复')+
    toggleRow('lock','保护填对的数字','仍可通过撤销修改')+toggleRow('error','标记错误数字')+toggleRow('limit','限制 3 次错误','开启错误标记时生效，达到上限后可选择继续')+toggleRow('magnifier','触屏候选放大镜','画线吸附时放大当前格')}
    </div></div>
    ${tiles([tile(()=>help(settings),'操作与快捷键','','keyboard'),tile(()=>backup(settings),'本地数据与备份','','download')])}
    ${callBtn(()=>{const theme=prefs.theme;prefs={...prefs0,theme};g.quick=false;g.quickDigit=0;styleTheme();refresh();settings()},'恢复默认设置','reset','wide')}
    <p class="dim sm center">数独　${safe(appVersion)}</p>`,
    {width:490,keepScroll:true,onopen:()=>$$('input[data-setting]').forEach(el=>{el.oninput=()=>{
      prefs[el.dataset.setting]=+el.value/100;el.nextElementSibling.textContent=el.value+'%';styleTheme();storage.save();
    }})});
}
function selectChainNode(options){
  modal('node','选择链节点',()=>'<p class="dim sm">同一候选可以表示单点，也可以代表组内至少有一处成立。</p>'+tiles(options.map(v=>tile(after(()=>chainMove(v)),C.name(v,t),v.via==='ALS'?'近锁定集 '+v.region.map(t.coord).join('、'):v.via|| (v.a.length===1?'单个候选':'组合候选'),'chain'))));
}
function chainHelp(back=null){
  modal('chainHelp','找链说明',()=>`<div class="stack prose"><p><b>起点</b>　选数字再点一个含它的格子。默认假设链首为假。选点前可点“链首为假”切换为真，尝试从弱链出发构造矛盾环。</p>
    <p><b>按类型找</b>　点找链区左边带下拉箭头的按钮，可指定双数链、异数链或各类环。先点几步再打开，它会沿着已有路径继续找。也可勾选「只用」限制为当前高亮的数字。</p>
    <p><b>双数与双值</b>　双数链限制全链只出现两种数字。双值链限制每格只有两个候选，不限制数字种类。</p>
    <p><b>异数链</b>　首尾异数、两格互见且至少一端为真。可以交叉检查另一端的数字在本格能否排除。</p>
    <p><b>同格首尾链</b>　首尾回到同一格的不同候选，且至少一个为真。这一格就只能填这两个数之一。可用「技巧库 → AIC → 例题 4」练习。</p>
    <p><b>强链</b>　黄色节点为假，点绿色候选可推出下一点为真。实线连接强链。</p>
    <p><b>弱链</b>　蓝色节点为真，绿色候选与它互斥。虚线连接弱链。</p>
    <p><b>连续环</b>　当强弱交替的链回到起点，且起点真假不变，环上每条弱链的两端恰有一个成立。点“找环”可自动找环，也能沿已选路径继续。点“可删”后可逐步看链。</p>
    <p><b>不连续环</b>　回到起点时真假颠倒。双弱断点能删数，双强断点能填数。同格异数也能通过格内弱链回到原候选。</p>
    <p><b>区块</b>　可把同一行或列与宫交叠处的候选合成一个节点。蓝色表示其中至少一个为真。</p>
    <p><b>ALS</b>　同一区域内 N 个空格合计有 N+1 种候选。本工具会枚举最多四格的近锁定集，自动搜索时最多三格。</p>
    <p><b>结论</b>　若从假推到真，两端至少有一个为真，同时看见两端的同数可删。若从真出发回到同一节点且为假，就能删去起点。</p>
    <p><b>保留标记</b>　点已选节点可回退。连好两点后可切换到画线、笔记、格子或填数继续标注。点“重新选点”只清除链。</p></div>
    <div class="modal-action">在参考题上，先选 1，点 C9，再点 B7 的绿色 1。此时 I7 和 B 列部分格子会出现下一步标记。</div>`,{back,width:482});
}
function help(back=null){
  const content=[
    ['如何填数与记笔记','先点一个空格，再点“填数”区的数字。也可以先选数字再点格，开启“快捷输入”后能连续填写。打开“笔记”可添加或删除候选，点“切回填数”恢复正常输入。画图时可点“返回填数”或“填数”。'],
    ['同时高亮多个数字','点选多个数字，每个数字有独立颜色。只高亮已知数、已填数和当前可见的候选数，空白格保持空白。再点一次取消，清空可全部取消。点“同格”可框出同时显示所有所选候选数的格子。它只统计共现位置，不代表已构成数对。'],
    ['高级技巧分步讲解','点“提示”后，用“下一步”逐段推理。点棋盘上的格子核对候选来源，点“为什么”复习规则。点左上角步数可跳到任意一段，点“看结论”直达最后。临时推演不会写入原盘，确认填数或删数才会生效。'],
    ['查找显性、隐性数对','只选两个数可精确筛选这组数对，选择三个及以上可找出其中所有两数组合。清空高亮后查找整盘。只有点确认删数才会修改候选。'],
    ['画线、涂格与撤销','画图下有自由笔、实线、虚线、两种箭头、椭圆和矩形。按住拖动即可画线。吸附开启时端点会贴到候选中心。选笔记、候选与颜色后，点格子给候选涂色。选格子后可滑动涂多个格。同色再点一次取消。清屏仅清绘图，撤销可恢复。'],
    ['找链与删数','先选数字再点含该候选的格子。绿色表示可以连接的节点。由假接强链，由真接弱链。支持区块和最多四格的 ALS。点击自动找链可搜索短链。推理仅使用合法候选及明确的删数，不把漏写的笔记当作排除依据。'],
    ['十七数与难度','按难度选择极端或深渊，仍然只抽取十七数题。按分数和自由选关包含更多已知数的高分题，在“按分数”中勾选“只看 17 数”即可筛选。“更多 → 难度解析”可以查看原题的推理步骤统计。'],
    ['混沌边界','在「更多 → 混沌边界」中，先看单层和双层的提示怎么算，再做四阶练习。切换到「划宫界」，点两格之间的短线。点「分步讲解」先看线索，再点「看推理」核对。讲解不会修改自己的填数或宫界。'],
    ['进阶阅读','在「更多 → 进阶阅读」中按中文名或英文名搜索。每个方向有一道随堂题和一条相关例题链接。答对的记录随本地进度一起备份。阅读和答题都可离线使用，点在线资料会打开外部浏览器。'],
    ['练习与进度','点左上角进入练习场，可选题、挑战、查看技巧和统计。最多保存 12 道未完成题，优先保留填过数、做过笔记或画过图的对局。本机每日榜不关联任何账号。可从设置导出进度。'],
    ['技巧与题目来源','技巧按 HoDoKu、SudokuWiki 与 Sukaku Explainer 的公开规则实现。题库含本地生成题及 Sudoku Exchange 的公共领域题。题库中的 3,086 道十七数题和另附的参考题源自 Gordon Royle 的 17-clue collection；署名 Gordon Royle 与 The University of Western Australia。上游还致谢 Glenn Fowler、Kohei Noshita、Håvard Graff 等贡献者。本项目筛选题目、调整等价布局或数字、独立评分，并生成推理记录。许可：<a href="https://creativecommons.org/licenses/by/2.5/">CC BY 2.5</a>（https://creativecommons.org/licenses/by/2.5/）；来源：<a href="https://github.com/Quuxplusone/MetaSudoku/blob/a66aae2e67b48a3c003c45664357f3f47adb9f71/gordon-royle.txt">MetaSudoku / gordon-royle.txt</a>。原创代码另按 MIT 许可。'],
    ['键盘操作','方向键选格，1–9 填数，Shift + 数字切换高亮。D 切换画图，N 切换笔记，Q 切换快捷输入，H 查看提示。退格键擦除，Ctrl / ⌘ + Z 撤销，Ctrl / ⌘ + Shift + Z 重做。Esc 返回，空格暂停。']
  ];
  modal('help','操作说明',()=>content.map(([title,text],i)=>`<details ${i===1?'open':''}><summary>${title}</summary><p>${text}</p></details>`).join(''),{back});
}

function download(blob,filename){
  const link=document.createElement('a'),url=URL.createObjectURL(blob);
  link.href=url;link.download=filename;document.body.appendChild(link);link.click();link.remove();
  setTimeout(()=>URL.revokeObjectURL(url),10000);
}
async function copyText(text,el){
  if(el)el.value=text;
  try{if(!navigator.clipboard?.writeText)throw Error();await navigator.clipboard.writeText(text);message('已复制到剪贴板')}
  catch{
    el?.focus();el?.select();
    let copied=false;
    try{copied=!!document.execCommand('copy')}catch{}
    message(copied?'已复制到剪贴板':'请长按所选内容复制');
  }
}
async function exportBoard(){
  const w=1440,pad=58,canvas=document.createElement('canvas'),ctx=canvas.getContext('2d');
  canvas.width=canvas.height=w+pad*2;
  const cs=getComputedStyle(document.documentElement),color=k=>cs.getPropertyValue(k).trim();
  ctx.fillStyle=color('--paper');ctx.fillRect(0,0,canvas.width,canvas.height);
  ctx.font='40px Arial';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle=color('--mid');
  for(const d of t.nums){
    ctx.fillText(String.fromCharCode(64+d),pad+(d-.5)*w/t.n,pad+w+28);
    ctx.fillText(d,pad/2,pad+(d-.5)*w/t.n);
  }
  const board=$('#board').getBoundingClientRect(),r=w/board.width;
  ctx.translate(pad,pad);ctx.scale(r,r);
  function rect(el,pseudo){
    const box=el.getBoundingClientRect(),style=getComputedStyle(el,pseudo);
    const x=box.left-board.left,y=box.top-board.top;
    if(style.backgroundColor!=='rgba(0, 0, 0, 0)'&&style.backgroundColor!=='transparent'&&(!pseudo||style.content!=='none')){
      ctx.fillStyle=style.backgroundColor;
      const size=pseudo?parseFloat(style.width):box.width,height=pseudo?parseFloat(style.height):box.height;
      const radius=style.borderRadius.endsWith('%')?Math.min(size,height)*.01*parseFloat(style.borderRadius):0;
      ctx.beginPath();ctx.roundRect(x+(box.width-size)/2,y+(box.height-height)/2,size,height,Math.max(0,radius));ctx.fill();
    }
    if(!pseudo&&el.matches('.common,.selected,.found,.digit.wrong')){
      const lw=el.matches('.selected')?2.5:el.matches('.common')?clamp(board.width*.0034,1.5,3):2;
      ctx.strokeStyle=color(el.matches('.wrong')?'--bad':'--blue');ctx.lineWidth=lw;
      ctx.strokeRect(x+lw/2,y+lw/2,box.width-lw,box.height-lw);
    }
    return {x:x+box.width/2,y:y+box.height/2,style,box};
  }
  for(const cell of $$('.cell')){
    rect(cell);
    for(const el of cell.querySelectorAll('.cand,.digit')){
      const {x,y,style,box}=rect(el);
      if(el.classList.contains('lit')||el.classList.contains('single-lit'))rect(el,'::before');
      if(el.matches('.paint,.chain-mark,.evidence')&&!el.matches('.cut'))rect(el,'::after');
      ctx.font=style.fontWeight+' '+style.fontSize+' Arial';ctx.fillStyle=style.color;
      ctx.fillText(el.dataset.d,x,y+parseFloat(style.fontSize)*.05);
      if(el.matches('.cut')){
        const len=.38*Math.min(box.width,box.height);
        ctx.strokeStyle=color('--bad');ctx.lineWidth=1.5;
        ctx.beginPath();ctx.moveTo(x-len,y+len);ctx.lineTo(x+len,y-len);ctx.stroke();
      }
    }
  }
  const q=t.n;
  const layer=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${q} ${q}" width="${w}" height="${w}">${$('#marks').innerHTML}${gridRules()}</svg>`.replace(/var\((--[\w-]+)\)/g,(_,k)=>color(k));
  const img=new Image();img.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(layer);
  try{await img.decode();ctx.drawImage(img,0,0,board.width,board.width);
    canvas.toBlob(blob=>{if(blob)download(blob,'数独-'+dayKey()+'.png');else message('无法保存图片')},'image/png');
  }catch{message('此浏览器暂不支持保存盘面图')}
}
function shareGame(back=null){
  const link=location.protocol.startsWith('http')?location.origin+location.pathname+'#p='+g.info.p:null;
  modal('share','分享题目',()=>`<div class="spread"><b>${safe(gameTitle())}</b><span class="tag">${g.n} × ${g.n}</span></div>
    <p class="sm dim">题面码只包含已知数，0 代表空格。可在自定义题目中粘贴打开。</p>
    <textarea id="shareText" readonly rows="3" aria-label="题面码">${safe(g.info.p)}</textarea>
    ${callBtn(()=>copyText(g.info.p,$('#shareText')),'复制题面码','copy','primary wide')}
    ${link?callBtn(()=>copyText(link,$('#shareText')),'复制本页题目链接','chain','wide')+'<p class="sm dim">打开链接需要能访问此页面。离线分享建议复制题面码。</p>':''}
    ${callBtn(exportBoard,'保存带标记的盘面图','download','wide')}`,{back,width:430});
}
function offlineCopy(){
  const link=document.createElement('a');
  link.href=location.href.split('#')[0];link.download='sudoku-workshop.html';
  document.body.appendChild(link);link.click();link.remove();
}
function backup(back=null){
  modal('backup','本地数据与备份',()=>`<p class="prose">题目、绘图、混沌边界练习和答题记录保存在本机。换设备或清除数据前，可以导出为 JSON 文件。</p>
    <div class="hero-stat">${metric('已完成',Object.keys(meta.done).length)+metric('收藏',meta.stars.length)+metric('已学技巧',meta.learned.length)}</div>
    ${callBtn(()=>{storage.save();download(new Blob([JSON.stringify({v:2,prefs,meta,game:g})],{type:'application/json'}),'数独-'+dayKey()+'.json')},'导出当前进度','download','primary wide')}
    ${callBtn(()=>$('#dataFile').click(),'从备份恢复','upload','wide')}
    <p class="dim sm">导入前会检查文件格式并请你确认。</p>
    <div class="section-rule"></div>
    ${callBtn(offlineCopy,'下载离线 HTML','download','wide')}
    <p class="dim sm">离线文件可直接在浏览器中运行。要一起带走本机成绩和绘图，请另行导出进度。</p>`,{back});
}
function readBackup(data){
  const guard=x=>{if(!x)throw Error('备份格式有误')},ints=(items,lo,hi)=>Array.isArray(items)&&items.every(v=>Number.isInteger(v)&&v>=lo&&v<=hi);
  guard(data.v===2&&data.meta&&data.game&&data.prefs);
  const p=loadPreferences(data.prefs);
  guard(['paper','leaf','blue','night'].includes(p.theme));
  for(const [key,v] of Object.entries(prefs0)){
    guard(typeof p[key]===typeof v);
    if(typeof v==='number')guard(p[key]>.65&&p[key]<1.3);
  }
  const entry=info=>{
    guard(typeof info.p==='string'&&/^(?:[0-9]{81}|[0-6]{36})$/.test(info.p));
    guard(typeof info.id==='string'&&/^[a-z0-9_-]{1,80}$/i.test(info.id)&&!['__proto__','constructor','prototype'].includes(info.id));
    guard(['practice','level','rank','daily','custom','sample','six','lesson','drill'].includes(info.mode));
    guard(Number.isInteger(info.level)&&info.level>=0&&info.level<=7);
    if(info.band!=null)guard(Number.isInteger(info.band)&&info.band>=0&&info.band<=topBand(false));
    if(info.only17!=null)guard(typeof info.only17==='boolean');
    if(info.sourceIndex!=null)guard(Number.isInteger(info.sourceIndex)&&info.sourceIndex>=0&&bank[info.level]?.[info.sourceIndex]?.[0]===info.p);
    if(info.target)guard(typeof info.target==='string'&&Object.hasOwn(packs,info.target));
    if(info.targetStage!=null)guard(Number.isInteger(info.targetStage)&&info.targetStage>0&&
       packs[info.target]?.some(([k,j,n])=>k===info.level&&j===info.index&&n===info.targetStage));
    if(info.origin!=null)guard(info.mode==='drill'&&typeof info.origin==='string');
    if(info.mode==='lesson')guard(Object.hasOwn(examples,info.lessonId)&&!!exampleFor(info)&&(!info.variant||Number.isInteger(info.variant)));
    if(info.mode==='drill'){
      guard(Object.hasOwn(packs,info.target)&&/^[0-9]{81}$/.test(info.origin)&&ints(info.remove,0,511)&&info.remove.length===81);
      const sol=S.solve(info.origin);
      guard(sol.count===1&&!sol.aborted&&info.p.length===81&&S.array(info.p).every((d,i)=>(!d||d===sol.solution[i])&&!(info.remove[i]&bit(sol.solution[i]))));
    }
    guard(typeof info.label==='string'&&info.label.length<=36);
    for(const k of ['score','rank','index','elapsed','mistakes','hints','at'])if(info[k]!=null)guard(Number.isFinite(info[k]));
    for(const k of ['date','day'])if(info[k])guard(typeof info[k]==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(info[k]));
  };
  const state=obj=>{
    entry(obj.info);
    const base=newState(obj.info),n=base.n,tab=table(n);
    guard(obj.n===n&&ints(obj.board,0,n)&&obj.board.length===tab.N&&base.base.every((d,i)=>!d||obj.board[i]===d));
    for(const a of [obj.excluded,obj.notes])guard(ints(a,0,tab.full)&&a.length===tab.N);
    guard(ints(obj.high,1,n)&&ints([obj.color,obj.penColor,obj.cd,obj.quickDigit],0,9)&&ints([obj.selected],-1,tab.N-1)&&ints([obj.width],0,2));
    guard(['draw','fill'].includes(obj.screen)&&['line','note','cell','chain'].includes(obj.tool)&&Object.hasOwn(lineTypes,obj.shape));
    for(const field of [obj.fills,obj.paints])guard(Object.entries(field).every(([k,v])=>/^\d{1,3}$/.test(k)&&ints([v],0,8)));
    const point=p=>p&&Number.isFinite(p.x)&&Number.isFinite(p.y)&&p.x>=0&&p.x<=n&&p.y>=0&&p.y<=n&&ints([p.i],0,tab.N-1)&&ints([p.d],0,n);
    guard(obj.strokes.every(s=>Object.hasOwn(lineTypes,s.type)&&strokes.includes(s.color)&&strokeWidths.includes(s.width)&&point(s.a)&&point(s.b)&&(s.type!=='free'||s.points.every(point))));
    guard(obj.chain.every(v=>ints(v.a,0,tab.N-1)&&v.a.length>0&&ints([v.d],1,n)&&(!v.region||ints(v.region,0,tab.N-1))));
    guard(obj.opts&&['all','same','house','cell','bivalue'].includes(obj.opts.filter));
    guard([obj.elapsed,obj.mistakes,obj.hints].every(Number.isFinite));
    return {...obj,base:base.base,sol:base.sol};
  };
  const m=data.meta;
  guard(Array.isArray(m.recent)&&Array.isArray(m.stars)&&Array.isArray(m.stats)&&Array.isArray(m.learned)&&Number.isInteger(m.starts));
  for(const entryData of [...m.recent,...m.stars,...m.stats])entry(entryData);
  for(const r of Object.values(m.done))guard([r.elapsed,r.mistakes,r.hints,r.at].every(Number.isFinite));
  for(const [id,v] of Object.entries(m.saved))m.saved[id]=state(v);
  if(m.borderPractice!=null)guard(Borders.valid(m.borderPractice));
  if(m.readingPassed!=null)guard(Reading.valid(m.readingPassed));
  return {game:state(data.game),meta:m,prefs:p};
}
$('#dataFile').addEventListener('change',async e=>{
  const f=e.target.files[0];e.target.value='';if(!f)return;
  if(f.size>12000000){message('备份文件过大');return}
  try{
    const data=readBackup(JSON.parse(await f.text()));
    ask('恢复进度','将以备份文件替换当前浏览器的收藏、记录和设置。','确认恢复',()=>{prefs=data.prefs;meta=data.meta;useState(data.game);if(g.defeated)lostDialog();message('已恢复进度')},true,backup);
  }catch{message('文件不完整或格式不正确，未修改现有数据')}
});
