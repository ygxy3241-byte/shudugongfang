function dispatch(action,e){
  $('#toast').classList.remove('visible');
  const [cmd,v,arg3,arg4]=action.split(':'),n=+v;
  if(cmd==='modalItem'){const fn=modalClicks[n];if(fn)fn(e);return}
  if(cmd==='close'){closeDialog();return}
  if(cmd==='dialogBack'){const fn=modalBack;if(fn)fn();else closeDialog();return}
  if(cmd==='dialogConfirm'){const fn=confirmFn;closeDialog();fn?.();return}
  if(cmd==='pause'){pause();return}
  if(cmd==='hub'){hub();return}
  if(cmd==='levels'){levels();return}
  if(cmd==='daily'){daily();return}
  if(cmd==='study'){study();return}
  if(cmd==='stats'){stats();return}
  if(cmd==='settings'){settings();return}
  if(cmd==='theme'){theme();return}
  if(cmd==='more'){moreMenu();return}
  if(cmd==='new'){newGame();return}
  if(cmd==='next'){nextGame();return}
  if(cmd==='replay'){start(g.info,true);return}
  if(cmd==='star'){setStar();return}
  if(cmd==='chainHelp'){chainHelp();return}
  if(cmd==='backup'){backup();return}
  if(blocked())return;
  if(view&&(cmd==='teach'||cmd.startsWith('guide'))){guideClick(cmd);return}
  switch(cmd){
    case 'undo':backStep();break;
    case 'redo':backStep(true);break;
    case 'digit':inputDigit(n);break;
    case 'erase':erase();break;
    case 'hint':showHint();break;
    case 'notes':notesMenu();break;
    case 'pencil':g.pencil=!g.pencil;refresh();break;
    case 'quick':g.quick=!g.quick;g.selected=-1;g.quickDigit=0;refresh();message(g.quick?'快捷输入已开启，先选数字，再连续点格':'已切换为先点格子再填数');break;
    case 'wand':wand();break;
    case 'light':flashDigit(n);break;
    case 'lightClear':g.high=[];g.sameCell=false;refresh();break;
    case 'sameCell':g.sameCell=!g.sameCell;refresh();break;
    case 'pairs':showPairs();break;
    case 'pairsAll':g.high=[];g.sameCell=false;showPairs();break;
    case 'backReview':view=null;render();break;
    case 'applyReview':applyStep(view.step,view.kind==='hint');break;
    case 'prevReview':changeReview(-1);break;
    case 'nextReview':changeReview(1);break;
    case 'draw':case 'fill':switchMode(cmd);break;
    case 'tool':switchMode('draw',v);break;
    case 'shape':g.shape=v;refresh();break;
    case 'snap':g.snap=!g.snap;refresh();break;
    case 'color':if(g.tool==='line')g.penColor=n;else g.color=n;refresh();break;
    case 'width':g.width=n;refresh();break;
    case 'clearDraw':clearDrawing();break;
    case 'assume':if(!g.chain.length){g.opts.startTrue=!g.opts.startTrue;refresh()}break;
    case 'groups':case 'als':g.opts[cmd]=!g.opts[cmd];refresh();break;
    case 'suggest':suggestChain();break;
    case 'ring':suggestChain(true);break;
    case 'shapeMenu':shapeMenu();break;
    case 'proof':openCurrentProof();break;
    case 'rescan':{const i=view.scanned;view=null;render();scanMenu(i);break}
    case 'scan':scanMenu(4);break;
    case 'truncate':logChange();g.chain.splice(n+1);g.cd=g.chain.at(-1).d;refresh();break;
    case 'resetChain':logChange();g.chain=[];refresh();break;
    case 'chainApply':{
      const r=C.conclusion(g.chain,legal(),g.opts.startTrue),a=C.name(g.chain[0],t),b=C.name(g.chain.at(-1),t);
      const kind=chainKind(g.chain);
      if(kind&&g.chain.at(-1).goal===kind){
        view={kind:'chain',step:L.chainResult(kind,g.chain,r,t,g.opts.startTrue)};
        offerGuide();render();break;
      }
      view={kind:'chain',step:{...r,id:kind||(r.ring?'ring':'manual'),startTrue:g.opts.startTrue,path:g.chain,title:titles[kind]||C.type(g.chain),desc:r.ring?
        '首尾强弱交替，起点真假一致。环上每条弱链都变成恰好一真，排除与其两端同时冲突的候选。':r.cycle?
        '若 '+a+' 为'+(g.opts.startTrue?'真':'假')+'，沿链推理却得到它为'+(g.opts.startTrue?'假':'真')+'，所以起点必为'+(g.opts.startTrue?'假。':'真。'):
        '若 '+a+' 为假，则沿强弱链可推出 '+b+' 为真。两端至少有一个为真，可排除同时与两端互斥的候选数。'}};
      render();break;
    }
  }
}
// Handle genuine taps explicitly. A drag on the board can suppress the compatibility
// click of the next touch in mobile Chromium. Cancel the compatibility click only
// when the tap stayed on a live button, leaving ordinary scrolling untouched.
let pendingTap=null;
document.addEventListener('touchstart',e=>{
  const button=e.target.closest('#app button[data-act],#topbar button[data-act]');
  const p=e.touches[0];
  pendingTap=button&&!button.disabled&&e.touches.length===1?{button,x:p.clientX,y:p.clientY}:null;
},{passive:true});
document.addEventListener('touchmove',e=>{
  if(!pendingTap)return;
  const p=e.touches[0];if(e.touches.length!==1||Math.hypot(p.clientX-pendingTap.x,p.clientY-pendingTap.y)>12)pendingTap=null;
},{passive:true});
document.addEventListener('touchcancel',()=>{pendingTap=null},{passive:true});
document.addEventListener('touchend',e=>{
  const tap=pendingTap;pendingTap=null;
  if(!tap||e.touches.length||!tap.button.isConnected||!e.cancelable)return;
  const p=e.changedTouches[0],r=tap.button.getBoundingClientRect();
  if(p.clientX<r.left-3||p.clientX>r.right+3||p.clientY<r.top-3||p.clientY>r.bottom+3)return;
  e.preventDefault();dispatch(tap.button.dataset.act,e);
},{passive:false});
document.addEventListener('click',e=>{
  const b=e.target.closest('button[data-act]');
  if(!b||b.disabled)return;
  const action=b.dataset.act,byKeyboard=e.detail===0;
  dispatch(action,e);
  if(byKeyboard&&!$('#dialog').open&&!b.isConnected){
    const replacement=$$('button[data-act]').find(a=>a.dataset.act===action&&a.offsetWidth);
    if(replacement)replacement.focus({preventScroll:true});
  }
});
document.addEventListener('change',e=>{
  if(e.target.id==='chainFilter'){g.opts.filter=e.target.value;refresh()}
});
const boardEl=$('#board');
boardEl.addEventListener('click',e=>{
  if(!view?.guide||blocked()||$('#dialog').open)return;
  const target=e.target.closest('.cell[data-i]');
  if(target)guideCell(view.guide,Number(target.dataset.i),closeDialog);
});
boardEl.addEventListener('pointerdown',startStroke);
boardEl.addEventListener('pointermove',moveStroke);
boardEl.addEventListener('pointerup',e=>endStroke(e));
boardEl.addEventListener('pointercancel',e=>endStroke(e,true));
boardEl.addEventListener('lostpointercapture',e=>endStroke(e,true));
boardEl.addEventListener('contextmenu',e=>{e.preventDefault();if(g.screen==='draw')backStep()});
function dismissDialog(){
  if(g.defeated)return;
  if(modalBack&&['photoCheck','crop','photoBusy'].includes(modalName))modalBack();
  else closeDialog();
}
$('#dialog').addEventListener('click',e=>{
  if(e.target!==$('#dialog')||g.defeated)return;
  const r=e.target.getBoundingClientRect();
  if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dismissDialog();
});
$('#dialog').addEventListener('cancel',e=>{e.preventDefault();dismissDialog()});
document.addEventListener('keydown',e=>{
  const ctrl=e.ctrlKey||e.metaKey,key=e.key.toLowerCase();
  if($('#dialog').open){if(typeof editorKey==='function')editorKey(e);return}
  if(e.target.closest('input,select,textarea'))return;
  if(key==='escape'){
    if(drag)endStroke({pointerId:drag.id},true);
    else if(paused)pause();
    else if(view){view=null;render()}
    else if(g.screen==='draw')switchMode('fill');
    else{g.selected=-1;g.quickDigit=0;refresh()}
    return;
  }
  if(key===' '&&!e.target.closest('button')){e.preventDefault();pause();return}
  if(blocked())return;
  if(ctrl){
    if(key==='z'||key==='y'){e.preventDefault();backStep(key==='y'||e.shiftKey)}
    return;
  }
  if(view?.guide&&['arrowright','arrowleft'].includes(key)){e.preventDefault();guideClick(key==='arrowright'?'guideNext':'guidePrev');return}
  if(view)return;
  if(/^Digit[1-9]$/.test(e.code)&&e.shiftKey){e.preventDefault();flashDigit(+e.code.at(-1));return}
  if(+key>=1&&+key<=t.n){e.preventDefault();inputDigit(+key);return}
  if(key==='d'){switchMode(g.screen==='draw'?'fill':'draw');return}
  if(key==='h'){showHint();return}
  if(key==='p'||key==='n'){if(g.screen!=='fill')switchMode('fill');g.pencil=!g.pencil;refresh();return}
  if(key==='q'){dispatch('quick');return}
  if(key==='a'&&e.altKey){e.preventDefault();fillNotes();return}
  if(key==='?'||key==='f1'){e.preventDefault();help();return}
  if(key==='backspace'||key==='delete'||key==='0'){e.preventDefault();g.screen==='fill'?erase():backStep();return}
  if(key.startsWith('arrow')){
    e.preventDefault();g.screen='fill';
    const delta={arrowleft:-1,arrowright:1,arrowdown:t.n,arrowup:-t.n}[key]||0;
    g.selected=g.selected<0?0:(g.selected+delta+t.N)%t.N;g.quickDigit=0;refresh();
    boardEl.focus({preventScroll:true});
  }
});
init();
