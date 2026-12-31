/* Choose by tier, target score or a proof found on a full 17-clue grid. */
const practiceSkills=['chaindouble','chaindiff','ring','cycle','loopweak','loopstrong','loopturn',
  'chainx','chainxy','chainsame','remote','chainmixed','ringx','ringy','bicycle','chaingroup','groupring','groupcycle',
  'medusa','alsxz','alsxy','chainals','alsring','alscycle','forcex','cellchain','regionchain','forcing','blossom','vwxyz','uvwxyz'];
function openPractice(k,band=0,only17=!band&&(k===5||k===7)){
  meta.lastTier=k;
  start(infoLevel('practice',k,0,dayKey(),band,only17));
}
function skillPool(id,only17){
  const list=packs[id]||[];
  return only17?list.filter(([k,i])=>seventeen[k][i]):list;
}
function newGame(back=null,tab=0,only17=false,skill17=true){
  const go=i=>newGame(back,i,only17,skill17),again=()=>go(tab);
  const clues=['无错误次数限制','唯一数与基础排除','交叉排除与区块','数组、短链与鱼形','复杂图形与组合推理','17 数 · 多步进阶推理','','17 数 · 长链与连续推理'];
  const tierList=()=>'<div class="difficulty-list">'+tiers.map((k,i)=>act(modalAction(()=>openPractice(k)),names[k],
    '<span class="grade-glyph" data-step="'+i+'">'+icon(['sun','puzzle','grid','bars','medal','quick','chain'][i],21)+'</span>'+
    '<span class="tile-main"><b>'+names[k]+'</b><small>'+clues[k]+'</small></span><span class="tile-tail">'+bands[k]+'</span>'+icon('right',16),'tile difficulty-row')).join('')+'</div>';
  const chooseBand=()=>{
    const options=[];
    const last=topBand(only17);
    for(let lo=600;lo<=last;lo+=100){
      const k=Rating.tier(lo),count=practiceIndices(k,lo,only17).length;
      const title=lo+(lo===last?' 及以上':' – '+(lo+99));
      if(count)options.push(act(modalAction(()=>openPractice(k,lo,only17)),title,'<strong>'+title+'</strong><small>'+names[k]+' · '+count+' 题</small>','score-band'));
    }
    const count=[4,5,7].reduce((n,k)=>n+practiceIndices(k,0,only17).length,0);
    return '<div class="spread"><span class="sm dim">800 分及以上 · '+count+' 题</span>'+
      checkBox(modalAction(()=>newGame(back,1,!only17,skill17)),'只看 17 数',only17)+'</div>'+
      '<div class="band-list">'+options.join('')+'</div>';
  };
  const specials=()=>'<div class="spread"><span class="sm dim">整题或关键一步</span>'+
    checkBox(modalAction(()=>newGame(back,2,only17,!skill17)),'只看 17 数',skill17)+'</div>'+
    tiles(practiceSkills.map(id=>{
      const count=skillPool(id,skill17).length;
      return count?tile(()=>specialMenu(id,again,null,skill17),lessonName(id),'',id==='ring'?'reset':'chain',count+' 题'):'';
    }));
  modal('new','新游戏',()=>segments(['按难度','按分数','链与环'],tab,go)+[tierList,chooseBand,specials][tab]()+
   '<div class="row">'+callBtn(()=>levelGrid('six',6,0,again),'六宫格','six','flex')+callBtn(()=>openEditor('',again),'自定义','pencil','flex')+'</div>'+
   (tab===0?Borders.tile(again,'border-shortcut'):'')+
   '<div class="spread">'+callSm(()=>start(infoSample()),'17 数参考题','puzzle','blue')+callSm(()=>ratingDialog(again),'难度解析','bars','blue')+'</div>',{back,width:462});
}
function specialMenu(id,back,fixed=null,only17=false){
  const pool=skillPool(id,only17),recent=new Set([g.info.origin||g.info.p,...meta.recent.map(x=>x.origin||x.p)]);
  const lookup=([k,i])=>bank[k][i][0];
  const fresh=pool.filter(n=>!recent.has(lookup(n))),choices=fresh.length?fresh:pool.filter(n=>lookup(n)!==(g.info.origin||g.info.p));
  const pick=fixed??(choices.length?choices[Math.floor(Math.random()*choices.length)]:pool[0]);
  const [k,index,targetStage]=pick,[p,score]=bank[k][index];
  const begin=skip=>{
    const info={p,score,level:k,index,id:'free-'+uid(),mode:'practice',label:names[k],target:id,targetStage,only17,grade:ratingVersion};
    if(!skip){start(info);return}
    const stage=Rating.replay(p,trails.rows[k][index],trails.names,targetStage||id);
    if(!stage)return message('这道题的推理顺序已改变，请换一题');
    start({...info,...stage,id:'drill-'+uid(),origin:p,mode:'drill',label:'专项练习',score:0});
    message('已到关键一步，点“提示”查看推理');
  };
  modal('special',lessonName(id),()=>'<div class="spread"><span class="tag">'+clueCount(p)+' 数 · '+names[k]+' '+score+' 分</span>'+callSm(()=>specialMenu(id,back,null,only17),'换一题','reset','blue')+'</div>'+
    '<p class="prose">'+tips[id]+'</p>'+(targetStage?'<p class="sm dim">关键一步按当前候选识别目标技巧。整题有多种走法，自己先删数后可能会绕过它。</p>':'')+tiles([
      tile(()=>begin(false),'从完整题面开始','独立解题，提示会按逻辑顺序给出','puzzle'),
      tile(()=>begin(true),'从关键一步开始','保留此前的推理删数，自行开启候选','quick'),
      tile(()=>lesson(id,0,()=>specialMenu(id,back,pick,only17)),'先看分步例题','观察、推理，再验证结论','book')]),{back});
}
function ratingDialog(back=null){
  const info=g.info,p=info.origin||info.p;
  const k=info.level,index=info.sourceIndex??info.index;
  const row=bank[k]?.[index]?.[0]===p?trails.rows[k][index]:null;
  const r=info.mode==='lesson'?{}:row?Rating.unpack(p,row,trails.names):Rating.evaluate(p,info.origin?S.solve(p).solution:g.sol);
  const practice=packs[r.hardest]?.some(([tier,i])=>tier===k&&i===index)&&row&&info.mode!=='drill';
  const ids=Object.keys(r.counts||{}).sort((a,b)=>L.coeff[b]-L.coeff[a]);
  const intro=info.mode==='lesson'?'技巧例题从中途局面开始，按目标技巧标注系数。':info.origin?'以下是这道专项练习的完整原题评分。':'分数按原题推理过程估算，用时、错误、提示和笔记都不影响难度。';
  const heading=info.mode==='lesson'?lessonName(info.lessonId):r.partial?'暂不定级':names[r.level]+' · '+r.score+' 分';
  modal('rating','难度解析',()=>'<div class="modal-action highlight"><b>'+safe(heading)+'</b><p class="sm">'+intro+'</p></div>'+
    (info.mode==='lesson'?tile(()=>lesson(info.lessonId,0,()=>ratingDialog(back),info.variant||0),'查看技巧','难度系数 '+L.coeff[info.lessonId].toFixed(1),'book'):
    r.partial?'<p class="prose">当前逻辑解法未能完整解出本题。搜索分支数不计为难度分。</p>':
    r.level===6?'<p class="prose">六宫格按每个空格 4 分计算。</p>':
    '<div class="hero-stat">'+metric('已知数',r.clues)+metric('链式步骤',r.chains)+metric('最长连接',r.longest)+'</div>'+
    '<div class="score-breakdown">'+[['基础难度',r.base],['推理工作量',r.load],['复杂组合与链长',r.links]].map(([name,v])=>'<div class="spread"><span>'+name+'</span><b>'+v+' 分</b></div>').join('')+'</div>'+
    '<p class="sm dim">优先采用简单解法。主要看最难技巧、重复推理次数和链长。不同解法的难度感受可能不同。</p>'+
    (practice?callBtn(()=>specialMenu(r.hardest,()=>ratingDialog(back),[k,index]),'练习本题最难的一步','chain','wide primary'):'')+
    (ids.length?'<h3>推理路径中的技巧</h3>'+tiles(ids.map(id=>tile(()=>lesson(id,0,()=>ratingDialog(back)),lessonName(id),'难度系数 '+L.coeff[id].toFixed(1),'',r.counts[id]+' 次'))):'<p class="prose">仅用唯一数即可解完本题。基础难度由空格数量和隐性唯一数的使用次数估算。</p>')),{back,width:464});
}

function scanMenu(tab=4,back=null,cache=null){
  if(blocked()||!failSafe())return;
  const m=legal(),search=cache||{engine:L.analysis(m,g.sol),steps:{}};
  const ids=courses[tab][1],again=()=>scanMenu(tab,back,search);
  const check=id=>{
    if(!Object.hasOwn(search.steps,id))search.steps[id]=search.engine.find(id)||null;
    return search.steps[id];
  };
  const choose=id=>{
    const step=check(id);
    if(!step){
      modal('noPattern',lessonName(id),()=>'<p class="prose">本盘暂未找到能用这招填数或删数的结构。</p><p class="modal-action">'+tips[id]+'</p>',
        {back:again,foot:()=>callBtn(again,'返回扫描')+callBtn(()=>lesson(id,0,again),'查看例题','book','primary')});
      return;
    }
    closeDialog();view={kind:'hint',step,scanned:tab};offerGuide();g.hints++;refresh();
  };
  modal('scan','技巧扫描',()=>segments(courses.map(c=>c[0]),tab,i=>scanMenu(i,back,search))+
    '<div class="spread sm"><span class="dim">按合法候选与已有删数查找</span><b id="scanState" class="blue">正在检查</b></div>'+
    '<div id="scanItems" class="tile-list">'+ids.map(id=>tile(()=>choose(id),lessonName(id),'','', '检查中','scan-row')).join('')+'</div>'+
    '<p class="sm dim">每项展示一个可用步骤。长链与待定数组有搜索上限，未找到时仍可手动推理。</p>',{back,width:498,onopen:()=>{
      const el=$('#scanItems'),buttons=[...el.children],counter=$('#scanState');
      let n=0,hits=0;
      function advance(){
        if(!el.isConnected)return;
        const start=performance.now();
        while(n<ids.length&&performance.now()-start<18){
          const s=check(ids[n]),b=buttons[n++];
          b.querySelector('.tile-tail').textContent=s?(s.place?'可填数':'可删 '+s.cuts.length+' 项'):'看例题';
          if(s){hits++;b.classList.add('possible')}
        }
        counter.textContent=n===ids.length?'可用 '+hits+' 项':n+' / '+ids.length;
        if(n<ids.length)requestAnimationFrame(advance);
        else if(el.parentElement.scrollTop===0)buttons.filter(b=>b.classList.contains('possible')).reverse().forEach(b=>el.prepend(b));
      }
      requestAnimationFrame(advance);
    }});
}
