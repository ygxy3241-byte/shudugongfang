const $=q=>document.querySelector(q), $$=q=>Array.from(document.querySelectorAll(q));
const {icon,logo}=Art, S=Sudoku, C=Chains, L=Logic;
const {bit,digits,pop,table,range}=S;
const names=['新手练习','简单','中级','困难','专家','极端','六宫格','深渊'];
const tiers=[0,1,2,3,4,5,7],originalLimits=[0,500,500,500,500,550,100,700];
const limits=originalLimits.map((n,k)=>n+bank[k].length-originalSizes[k]);
const clueCount=p=>p.replaceAll('0','').length;
const seventeen=bank.map(group=>group.map(([p])=>clueCount(p)===17));
const topBand=only17=>only17?1900:2100;
function practiceIndices(k,band,only17){
  return range(bank[k].length).filter(i=>{
    const score=bank[k][i][1];
    return (!only17||seventeen[k][i])&&(!band||score>=band&&(band===topBand(only17)||score<band+100));
  });
}
const bands=['200 分以下','200 – 399','400 – 599','600 – 799','800 – 999','1000 – 1199','','1200 分以上'];
const ratingVersion=3;
const rankNames=['启蒙','新秀','之星','奇才','达人','专家','宗师'];
const safe=s=>String(s??'').replace(/[&<>"']/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]));
const copy=o=>JSON.parse(JSON.stringify(o));
const clamp=(v,min,max)=>Math.min(max,Math.max(min,v));
const pad=n=>String(n).padStart(2,'0');
const dayKey=(d=new Date())=>d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());
const duration=s=>{s=Math.max(0,Math.floor(s));return (s>=3600?pad(Math.floor(s/3600))+':':'')+pad(Math.floor(s/60)%60)+':'+pad(s%60)};
const byId=x=>document.getElementById(x);
const prefs0={guide:true,theme:'paper',autoOnStart:false,clean:true,quick:false,lock:false,limit:true,error:true,peers:true,same:true,remaining:true,coordinates:true,timer:true,magnifier:true,scale:1,big:1,tiny:1};
// Legacy settings saved auto=true even when the player never chose it.
// Only a new, explicit opt-in applies to future games. Keep game.auto intact.
function loadPreferences(saved={}){
  const {auto,autoOnStart=false,...rest}=saved;
  return {guide:true,...rest,autoOnStart};
}
const storageKey='sudoku.studio.v2';
const blankMeta=()=>({done:{},recent:[],stars:[],stats:[],starts:0,saved:{},learned:[],lastTier:2});
let prefs={...prefs0}, meta=blankMeta(),g,t,view=null,drag=null,drawer=null,undo=[],redo=[];
let paused=false,modalName='',stamp=performance.now(),noticeTimer,failedSave=false;
let chainOptions=[],toolState=null;
const storage={
  read(){try{return JSON.parse(localStorage.getItem(storageKey)||'null')}catch{return null}},
  save(){
    if(!g)return;
    const data={v:2,prefs,meta,game:g,undo:undo.slice(-12),redo:redo.slice(-6)};
    try{
      localStorage.setItem(storageKey,JSON.stringify(data));
    }catch{
      try{
        data.undo=[];data.redo=[];data.meta={...meta,saved:{}};
        localStorage.setItem(storageKey,JSON.stringify(data));
        if(!failedSave)message('本机空间不足，仅保存当前题和成绩');
      }catch{if(!failedSave)message('浏览器未开放本地存储，请用“导出进度”手动保存')}
      failedSave=true;
    }
  }
};
function message(s,ms=2200){
  const e=$('#toast');clearTimeout(noticeTimer);e.textContent=s;
  e.classList.add('visible');noticeTimer=setTimeout(()=>e.classList.remove('visible'),ms);
}
const uid=()=>Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,8);
const reference=Rating.evaluate(S.sample);
function infoSample(){return {id:'example17',p:S.sample,level:reference.level,score:reference.score,mode:'sample',label:names[reference.level],grade:ratingVersion}}
function infoLevel(mode,level,index,date=dayKey(),band=0,only17=false){
  if(mode==='rank'){
    const k=tiers[level], rankI=originalLimits[k]+index;
    const [p,score]=bank[k][rankI];
    return {p,score,level:k,index,sourceIndex:rankI,rank:level,id:'rank-'+level+'-'+index,mode,label:rankNames[level]+' · '+(index+1),grade:ratingVersion};
  }
  const source=bank[level];
  if(mode==='daily'||mode==='practice'){
    const seed=mode==='daily'?date+level:uid();
    // A previous daily challenge must keep its puzzle for the same date.
    let choices=mode==='daily'?range(originalSizes[level]):practiceIndices(level,band,only17);
    if(!choices.length){choices=range(source.length);band=0;only17=false}
    if(mode==='practice'){
      const recent=new Set([g?.info.p,...meta.recent.map(v=>v.p)]);
      const fresh=choices.filter(i=>!recent.has(source[i][0]));
      if(fresh.length)choices=fresh;
      else if(choices.length>1)choices=choices.filter(i=>source[i][0]!==g?.info.p);
    }
    const i=choices[Math.floor(S.random(seed)()*choices.length)];
    const [p,score]=source[i];
    return {id:mode==='daily'?'daily-'+date+'-'+level:'free-'+seed,p,score,level,mode,date:mode==='daily'?date:'',index:i,band,only17,grade:ratingVersion,label:(mode==='daily'?'每日 · ':'')+names[level]};
  }
  const sourceIndex=mode==='level'&&index>=originalLimits[level]?originalSizes[level]+index-originalLimits[level]:index;
  const [p,score]=source[sourceIndex];
  return {id:mode+'-'+level+'-'+index,p,score,level,mode,index,sourceIndex,label:names[level]+' · '+(index+1),grade:ratingVersion};
}
function exampleFor(info){
  const ex=examples[info.lessonId];
  return info.variant?ex?.more?.[info.variant-1]:ex;
}
function unlimitedPractice(info){return info.level===0&&info.mode==='practice'}
function newState(info){
  const base=S.array(info.p),solved=S.solve(base);
  if(solved.count!==1||solved.aborted)throw Error('题目必须有唯一解');
  const n=Math.sqrt(base.length),empty=()=>Array(base.length).fill(0);
  const start=info.mode==='sample',example=info.mode==='lesson'?exampleFor(info):null;
  const prior=info.mode==='drill'?info.remove:example?.p===info.p?example.remove:null;
  return {info,uid:uid(),n,base,sol:solved.solution,board:base.slice(),excluded:prior?.slice()||empty(),notes:empty(),
    selected:-1,quickDigit:0,quick:prefs.quick,pencil:false,auto:prefs.autoOnStart===true,high:start?[1,2]:[],sameCell:false,
    entryVersion:1,screen:'fill',tool:'line',shape:'arrow',width:1,snap:true,color:0,penColor:0,cd:1,
    chain:[],opts:{groups:false,als:false,filter:'all',startTrue:false},
    fills:{},paints:{},strokes:[],elapsed:0,mistakes:0,hints:0,done:false,revealed:false,defeated:false,unlimited:unlimitedPractice(info),started:Date.now()};
}
// Browsing unopened ranks should not evict a game with notes or drawings.
function hasProgress(state){
  const initial=state.info.mode==='drill'?state.info.remove:exampleFor(state.info)?.remove;
  return !!(state.hints||state.mistakes||state.strokes?.length||state.chain?.length||
    Object.keys(state.fills||{}).length||Object.keys(state.paints||{}).length||
    state.board.some((d,i)=>d!==state.base[i]||state.notes[i]||state.excluded[i]!==(initial?.[i]||0)));
}
function remember(old){
  if(!old?.info)return;
  const id=old.info.id;
  const recent=[{...old.info,at:Date.now(),elapsed:old.elapsed,done:!!old.done,filled:old.board.filter(Boolean).length},...meta.recent.filter(s=>s.id!==id)];
  if(!old.done)meta.saved[id]=copy(old);else delete meta.saved[id];
  const played=[],opened=[];
  for(const item of recent){
    const state=meta.saved[item.id];
    if(state)(hasProgress(state)?played:opened).push(item.id);
  }
  const keep=new Set([...played,...opened].slice(0,12));
  for(const id of Object.keys(meta.saved))if(!keep.has(id))delete meta.saved[id];
  // Keep saved games reachable even after browsing more than 32 puzzles.
  let slots=32-keep.size;
  meta.recent=recent.filter(item=>keep.has(item.id)||slots-- > 0);
}
function separateLegacyBoards(){
  if(meta.catalog===ratingVersion)return;
  // Old level numbers may refer to different grids. Keep progress and unlocks,
  // but don't resume an old grid when the player requests a new stage.
  const archived=entry=>{
    if(entry&&!entry.grade&&['daily','rank','level'].includes(entry.mode)&&!entry.id.startsWith('old-')){
      entry.id='old-'+entry.id;
    }
  };
  for(const entry of [...meta.recent,...meta.stars,...meta.stats])archived(entry);
  for(const [id,state] of Object.entries(meta.saved)){
    archived(state.info);
    if(state.info.id!==id){delete meta.saved[id];meta.saved[state.info.id]=state}
  }
  meta.catalog=ratingVersion;
}
function useState(state,hist=[],future=[]){
  // The first release opened the sample in drawing mode and saved that state.
  // Reset only its temporary input mode on upgrade. All puzzle data stays put.
  if(!state.entryVersion)Object.assign(state,{entryVersion:1,screen:'fill',pencil:false,selected:-1,quickDigit:0});
  separateLegacyBoards();
  const info=state.info;
  if(info.grade!==ratingVersion&&info.mode!=='lesson'){
    const r=Rating.evaluate(info.p,state.sol);
    info.score=r.score;info.grade=ratingVersion;
    if(info.mode==='sample'||info.mode==='practice'){
      info.level=r.level;info.label=names[r.level];
      if(unlimitedPractice(info))state.unlimited=true;
    }else if(['level','rank','daily'].includes(info.mode)){
      // Preserve the old game separately when its stage now uses a new grid.
      if(!info.id.startsWith('old-'))info.id='old-'+info.id;
      info.label='旧局 · '+names[r.level];
    }
  }
  g=state;t=table(g.n);undo=hist;redo=future;view=null;drag=null;paused=false;
  stamp=performance.now();$('#lens').hidden=true;closeDialog();styleTheme();render();storage.save();
}
function start(info,force=false){
  if(!force&&g?.info.id===info.id){closeDialog();if(g.done)showFinish();return}
  tick();const next=!force&&meta.saved[info.id]?copy(meta.saved[info.id]):null;
  if(g&&g.info.id!==info.id)remember(g);
  delete meta.saved[info.id];
  if(!next)meta.starts++;
  useState(next||newState(info));
  window.scrollTo(0,0);
  if(next)message('已恢复上次进度');
}
function init(){
  const stored=storage.read();
  if(stored?.v===2){
    try{
      prefs={...prefs0,...loadPreferences(stored.prefs)};meta={...blankMeta(),...stored.meta};
      if(!stored.game||![6,9].includes(stored.game.n))throw Error();
      useState(stored.game,stored.undo||[],stored.redo||[]);
    }catch{prefs={...prefs0};meta=blankMeta();g=null}
  }
  if(!g)start(infoSample());
  const arg=new URLSearchParams(location.hash.slice(1)).get('p');
  if(arg&&/^(?:[0-9.]{81}|[0-6.]{36})$/.test(arg)&&g.info.p!==arg)openEditor(arg);
  if(g.defeated)lostDialog();
  else if(!arg)guideFromLink();
  window.addEventListener('hashchange',guideFromLink);
  setInterval(tick,450);setInterval(()=>{if(!g.done)storage.save()},10000);
  document.addEventListener('visibilitychange',()=>{tick();stamp=performance.now();if(document.hidden)storage.save()});
  window.addEventListener('pagehide',()=>{tick();storage.save()});
}
function tick(){
  const now=performance.now(), elapsed=(now-stamp)/1000;stamp=now;
  if(!g||paused||g.done||g.defeated||document.hidden||$('#dialog').open)return;
  g.elapsed+=elapsed;const time=$('#timer');
  if(time&&prefs.timer&&time.textContent!==duration(g.elapsed))time.textContent=duration(g.elapsed);
}
function pause(){
  if(g.done)return showFinish();
  tick();paused=!paused;drag=null;$('#lens').hidden=true;
  if(paused)storage.save();
  render();if(!paused)$('#board').focus({preventScroll:true});
}
function gameTitle(info=g.info){return info.mode==='sample'?'参考题 · 17 个已知数':info.mode==='daily'?info.date+' · '+names[info.level]:info.label}
function solved(){return g.board.every((d,i)=>d===g.sol[i])}
function correct(){return g.board.every((d,i)=>!d||d===g.sol[i])}
function legal(){return S.candidates(g.board,g.excluded)}
function blocked(){return !!(paused||g.defeated||g.done)}
function failSafe(m=legal()){
  if(!correct()){message('盘面中有误填的数字，请先检查');return false}
  const invalid=m.findIndex((b,i)=>!g.board[i]&&!(b&bit(g.sol[i])));
  if(invalid!==-1){
    ask('候选数有遗漏',t.coord(invalid)+' 的正确候选已被删去。恢复全部合法候选后再继续推理。','恢复候选',()=>fillNotes(),false);
    return false;
  }
  return true;
}
const dataFields=['board','excluded','notes','auto','selected','fills','paints','strokes','chain','opts'];
// Finished strokes and logical nodes are immutable. Share them between undo
// frames, otherwise a long freehand session would copy all points on each tap.
function snapshot(){
  return Object.fromEntries(dataFields.map(k=>[k,Array.isArray(g[k])?g[k].slice():
    typeof g[k]==='object'?{...g[k]}:g[k]]));
}
function logChange(){
  undo.push(snapshot());if(undo.length>100)undo.shift();redo.length=0;
}
function backStep(reverse=false){
  if(blocked())return;
  if(view){view=null;render();return}
  const prev=reverse?redo:undo,next=reverse?undo:redo;
  if(!prev.length){message(reverse?'没有可重做的操作':'没有可撤销的操作');return}
  next.push(snapshot());Object.assign(g,prev.pop());refresh();
}
function refresh(){storage.save();render()}
function finish(reveal=false){
  if(g.done)return;tick();g.done=true;g.revealed=reveal;view=null;g.selected=-1;g.high=[];g.screen='fill';
  if(!reveal){
    const r={...g.info,elapsed:Math.max(1,Math.floor(g.elapsed)),mistakes:g.mistakes,hints:g.hints,at:Date.now(),day:dayKey(),uid:g.uid};
    meta.stats.unshift(r);meta.stats=meta.stats.slice(0,1000);
    const best=meta.done[r.id];
    if(!best||r.elapsed<best.elapsed)meta.done[r.id]={elapsed:r.elapsed,mistakes:r.mistakes,hints:r.hints,at:r.at};
  }
  delete meta.saved[g.info.id];refresh();showFinish();
}
function enter(i,d,asNote=g.pencil){
  if(blocked()||view||i<0||i>=t.N||d>t.n||d<0)return;
  if(g.base[i]){message('这是题面给定的数字');return}
  if(g.board[i]&&prefs.lock&&g.board[i]===g.sol[i]){message('已锁定正确数字，可在设置中关闭');return}
  const old=g.board[i];g.selected=i;
  if(asNote&&d){
    if(old){message('请先选一个空格');return}
    const mask=bit(d);
    if(!(S.candidates(g.board)[i]&mask)){message('同行、同列或同宫已有 '+d);return}
    logChange();
    if(g.auto)g.excluded[i]^=mask;
    else{
      if(g.excluded[i]&mask){g.excluded[i]&=~mask;g.notes[i]|=mask}
      else if(g.notes[i]&mask){g.notes[i]&=~mask;g.excluded[i]|=mask}
      else g.notes[i]|=mask;
    }
    invalidateChain();refresh();return;
  }
  if(d===old&&d)return;
  if(!d&&!old&&!g.excluded[i]&&!g.notes[i]&&!g.auto)return;
  logChange();
  if(!d&&!old){
    if(g.auto)g.excluded[i]|=S.candidates(g.board)[i];
    else g.notes[i]=0;
  }
  g.board[i]=d;
  if(d&&d!==g.sol[i]&&prefs.error){
    g.mistakes++;
    if(prefs.limit&&!g.unlimited&&g.mistakes>=3){g.defeated=true;invalidateChain();refresh();lostDialog();return}
  }
  invalidateChain();
  if(solved()){finish();return}
  refresh();
}
function inputDigit(d) {
  if(blocked()||view||!t.nums.includes(d))return;
  if(g.screen==='draw'){
    if(g.tool==='chain'||g.tool==='note'){g.cd=d;refresh();return}
    switchMode('fill');
  }
  // A manually selected cell always accepts a number. A number selected
  // first stays armed for repeated entry only in quick mode.
  if(g.selected===-1||g.base[g.selected]||g.quickDigit){
    g.quickDigit=g.quickDigit===d?0:d;
    g.selected=-1;refresh();return;
  }
  enter(g.selected,d);
}
function tapFill(i){
  if(blocked()||view)return;
  if(g.quickDigit&&!g.base[i]){
    const quick=g.quick;
    const d=g.quickDigit;if(!quick)g.quickDigit=0;
    enter(i,d);return;
  }
  if(!g.quick)g.quickDigit=0;
  // Retapping an editable cell must keep it ready for input, including
  // when selection was restored by undo or returning from drawing.
  g.selected=g.base[i]&&g.selected===i?-1:i;refresh();
}
function erase(){
  if(g.selected<0||g.base[g.selected]){message('请先选择要擦除的格子');return}
  enter(g.selected,0,false);
}
function fillNotes(){
  if(blocked())return;
  logChange();g.auto=true;g.excluded.fill(0);g.notes.fill(0);invalidateChain();refresh();message('已补全所有合法候选');
}
function clearNotes(){
  if(blocked())return;
  logChange();g.auto=false;g.notes.fill(0);g.excluded.fill(0);invalidateChain();refresh();
  message('已清空笔记');
}
function wand(){
  if(blocked()||!correct())return message('请先检查盘面');
  const list=[];
  for(const u of t.units){
    const a=u.filter(i=>!g.board[i]);if(a.length===1&&!list.includes(a[0]))list.push(a[0]);
  }
  if(!list.length){message('暂无只剩一个空格的行、列或宫');return}
  logChange();for(const i of list)g.board[i]=g.sol[i];
  g.hints++;invalidateChain();if(solved())finish();else{refresh();message('已补齐 '+list.length+' 格')}
}
function flashDigit(d){
  if(!t.nums.includes(d))return;
  view=null;
  if(g.high.includes(d))g.high=g.high.filter(x=>x!==d);else g.high.push(d);
  if(g.high.length<2)g.sameCell=false;
  refresh();
}
function switchMode(mode,tool){
  if(blocked())return;
  if(!view&&mode==='draw'&&g.screen==='fill'){
    const d=g.quickDigit||g.board[g.selected];
    if(d)g.cd=d;
  }
  if(mode==='fill'){g.pencil=false;g.quickDigit=0}
  g.screen=mode;view=null;drag=null;
  if(tool)g.tool=tool;
  refresh();
}
function showPairs(){
  if(blocked()||!failSafe())return;
  const list=L.findPairs(legal(),g.high);
  const sorted=list.sort((a,b)=>a.unit-b.unit);
  if(!list.length){
    const ds=g.high.slice().sort().join('、');
    view={kind:'none',title:'未找到匹配的数对',desc:(ds?'当前选中的 '+ds+' 在盘面上':'当前盘面')+' 暂未形成显性或隐性数对。可以改选数字，或清空高亮后检查全部数字。'};
  }else view={kind:'pairs',list:sorted,index:0,step:sorted[0]};
  render();
}
// A drill targets the actual masks, never the user's incomplete pencil marks.
// Only request the alternative proof at the exact indexed position. Otherwise
// normal hints stay in sync with the original grading trace.
function targetProof(m){
  const {target,targetStage,level,index,mode,p,origin,remove}=g.info;
  if(!targetStage||!target||!Object.hasOwn(packs,target))return;
  const source=origin||p;
  if(bank[level]?.[index]?.[0]!==source)return;
  const stage=mode==='drill'?{p,remove}:Rating.replay(p,trails.rows[level][index],trails.names,targetStage);
  if(!stage||g.board.join('')!==stage.p||S.candidates(g.board,stage.remove).some((v,i)=>v!==m[i]))return;
  return L.analysis(m).find(target);
}
function playerHint(m){
  const requested=targetProof(m);
  if(requested)return requested;
  let step=L.hint(m,g.sol);
  if(!step)return;
  // Prefer a demonstration over a forcing/search tree when another route
  // is available. Keep the indexed path unchanged for targeted full games.
  if(!g.info.target&&(step.id==='forcing'||step.id==='search')){
    const extra=L.analysis(m).first(['remote','chaindouble','chaindiff','chainsame','loopweak','loopstrong','loopturn','ring','medusa','groupring','groupcycle','alsring','alscycle']);
    if(extra)return extra;
  }
  // Label the same proof more specifically without changing its effects.
  if(!g.info.target&&['chainmixed','cycle','chaingroup'].includes(step.id)&&step.path){
    const kinds=L.patterns.families(step.path,t);
    const id=kinds.includes('chaindiff')?'chaindiff':kinds[0];
    if(id&&L.patterns.titles[id]){
      const effect=C.conclusion(step.path,m,step.startTrue);
      step=L.chainResult(id,step.path,effect,t,step.startTrue);
    }
  }
  return step;
}
function showHint(){
  if(blocked()||!failSafe())return;
  const lesson=g.info.mode==='lesson'?exampleFor(g.info):null;
  const initial=lesson&&g.board.join('')===lesson.p&&g.excluded.every((x,i)=>x===(lesson.remove?.[i]||0));
  let s=initial?lesson.step:playerHint(legal());
  if(s?.id==='search')s=L.nested(legal(),g.sol)||s;
  if(!s)return message('没有可用的提示');
  view={kind:'hint',step:s};offerGuide();g.hints++;refresh();
}
function applyStep(step,fromHint=false) {
  if(blocked()||!step||!failSafe())return;
  const {cuts=[],place}=step;
  if((place&&g.sol[place[0]]!==place[1])||cuts.some(([i,d])=>g.sol[i]===d)){message('当前推理与唯一解不符，未更改盘面');return}
  if(!place&&!cuts.length){view=null;render();return}
  logChange();if(view?.kind==='chain')g.chain=[];view=null;
  if(!fromHint)g.hints++;
  if(place){const [i,d]=place;g.board[i]=d;g.selected=i}
  for(const [i,d] of cuts){g.excluded[i]|=bit(d);g.notes[i]&=~bit(d)}
  invalidateChain();if(solved())finish();else{refresh();message(place?'已填入 '+t.coord(place[0])+' = '+place[1]:'已移除 '+cuts.length+' 个候选')}
}
function changeReview(delta){
  if(view?.list){view.index=(view.index+delta+view.list.length)%view.list.length;view.step=view.list[view.index];render()}
}
function checkBoard(){
  const wrong=t.cells.filter(i=>g.board[i]&&g.board[i]!==g.sol[i]),m=legal();
  const missed=t.cells.filter(i=>!g.board[i]&&!(m[i]&bit(g.sol[i])));
  if(wrong.length){g.selected=wrong[0];g.screen='fill';refresh();message('请检查 '+wrong.map(t.coord).join('、')+' 的填数',3400)}
  else if(missed.length)failSafe(m);
  else message('已填的数字和候选删减均正确');
}
function setStar(){
  const i=meta.stars.findIndex(s=>s.p===g.info.p);
  if(i<0){meta.stars.unshift(copy(g.info));message('已加入收藏')}
  else {meta.stars.splice(i,1);message('已取消收藏')}
  refresh();
}
