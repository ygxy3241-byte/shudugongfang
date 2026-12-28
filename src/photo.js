/* A photo stays in memory in this editor. Edits are staged until confirmation. */
let photoDraft=null;
function photoSource(canvas,n){
  const {width:w,height:h}=canvas;
  const gray=Reader.grayscale(canvas.getContext('2d').getImageData(0,0,w,h)),quality={coverage:0};
  const quad=Reader.locate(gray,w,h,n,quality);
  return {canvas,gray,quad,n,quality};
}
function rotatePhoto({canvas,n}){
  const turn=document.createElement('canvas');
  turn.width=canvas.height;turn.height=canvas.width;
  const ctx=turn.getContext('2d',{willReadFrequently:true});
  ctx.translate(turn.width,0);ctx.rotate(Math.PI/2);ctx.drawImage(canvas,0,0);
  return photoSource(turn,n);
}
async function loadPhoto(file){
  if(modalName!=='editor'||!editor)return;
  const ed=editor;
  ed.paste=$('#pasteField').value;ed.pasteStatus=$('#codeStatus').textContent;
  let cancelled=false;
  const cancel=()=>{cancelled=true;showEditor()};
  modal('photoBusy','正在识别棋盘',()=>'<div class="center sm dim photo-wait">图片仅在本机处理</div>',
    {width:370,back:cancel,fixed:true});
  const url=URL.createObjectURL(file);
  try{
    const el=new Image();el.src=url;await el.decode();
    if(cancelled||ed!==editor||modalName!=='photoBusy')return;
    const scale=Math.min(1,1700/Math.max(el.naturalWidth,el.naturalHeight));
    const canvas=document.createElement('canvas');
    canvas.width=Math.round(el.naturalWidth*scale);canvas.height=Math.round(el.naturalHeight*scale);
    if(Math.min(canvas.width,canvas.height)<145)throw Error('size');
    const ctx=canvas.getContext('2d',{willReadFrequently:true});
    ctx.fillStyle='white';ctx.fillRect(0,0,canvas.width,canvas.height);
    ctx.drawImage(el,0,0,canvas.width,canvas.height);
    const source=photoSource(canvas,ed.n);
    if(source.quality.coverage>=.34){
      try{if(showRecognition(source,true))return}
      catch(err){if(err.message!=='region')throw err}
    }
    cropDialog(source);
    message('请确认棋盘范围，再识别数字');
  }catch(err){
    if(cancelled||ed!==editor)return;
    showEditor();
    message(err.message==='size'?'图片太小，请选择更清晰的原图':'无法读取图片，请换一张清晰的 JPG 或 PNG');
  }finally{URL.revokeObjectURL(url)}
}
function showRecognition(source,automatic=false){
  const {board,uncertain}=Reader.read(source);
  if(automatic&&!board.some(Boolean))return false;
  const image=Reader.preview(source);
  image.setAttribute('aria-label','校正后的棋盘原图');
  const read={source,image};
  showPhotoReview(newPhotoDraft(read,board,uncertain));
  return true;
}
function newPhotoDraft(read,board,uncertain){
  return {read,board:board.slice(),uncertain:new Set(uncertain),stack:[],selected:-1,plain:false};
}
function reviewImported(ed){
  ed.paste=$('#pasteField').value;ed.pasteStatus=$('#codeStatus').textContent;
  showPhotoReview(newPhotoDraft(ed.read,ed.board,ed.uncertain));
}
function photoStatus(draft){
  const {board,uncertain}=draft;
  const count=board.filter(Boolean).length,conflicts=S.conflicts(board);
  const pending=new Set(uncertain);
  function status(tone,title,hint,targets=[]){return {tone,title,hint,targets,conflicts,pending}}
  if(conflicts.size)return status('error',conflicts.size+' 格数字重复','点红框检查同行、同列或同宫的数字',[...conflicts]);
  // Independently check weak readings using only the stronger ones. A missing
  // digit remains missing even if it could be deduced from the other givens.
  if(pending.size){
    const trusted=board.map((v,i)=>pending.has(i)?0:v);
    const check=S.solve(trusted,2,null,12000);
    if(!check.aborted&&check.count===1){
      for(const i of uncertain)if(board[i]&&board[i]===check.solution[i])pending.delete(i);
    }
    if(pending.size)return status('warn',pending.size+' 格待核对','请逐格确认橙框内的数字',[...pending]);
  }
  if(!count)return status('warn','没有识别到数字','请调整裁剪范围，或点格子补录');
  if(count===board.length)return status('warn','棋盘已填满','请检查是否把笔记识别成了题目数字');
  // Validation can warn about a misread. It never supplies or changes a given.
  const result=S.solve(board,2,null,20000);
  if(result.aborted)return status('warn','请再核对一次','已识别 '+count+' 个数字，暂时无法确认唯一解');
  if(result.count===0)return status('error','当前题面无解','请检查红字与原图中的数字是否一致');
  if(result.count>1)return status('warn','当前题面有多个解','请检查原图中是否有漏识别的数字');
  return status('ok','识别较稳','共 '+count+' 个数字，题目有唯一解');
}
function showPhotoReview(draft){
  photoDraft=draft;
  const {source,image}=draft.read,n=source.n,tab=table(n);
  const back=()=>{
    if(draft.selected>=0){selectPhotoCell(-1);return}
    photoDraft=null;showEditor();
  };
  function recrop(){
    const resume=()=>showPhotoReview(draft);
    cropDialog(source,resume);
  }
  function confirm(){
    if(!draft.board.some(Boolean))return;
    const ed=editor;
    if(ed.read!==draft.read){
      // One undo can recover the prior grid, without holding a history of large images.
      ed.stack=[];ed.read=null;
    }
    editSnapshot();
    ed.board=draft.board.slice();ed.uncertain.clear();ed.read=draft.read;
    ed.cursor=draft.status.targets[0]??0;
    ed.paste='';ed.pending=false;
    photoDraft=null;showEditor();
  }
  modal('photoCheck','识别结果核对',()=>`
    <p class="photo-lead" id="photoLead">对照原图核对红字，点格子可修改</p>
    <div class="photo-frame">
      <div class="photo-board" id="photoBoard" style="--n:${n}" role="group" aria-label="识别数字与原图对照">
        ${tab.cells.map(i=>`<button type="button" data-photo-cell="${i}"><span></span></button>`).join('')}
      </div>
    </div>
    <div id="photoFeedback" class="photo-feedback">
      <div class="photo-summary" id="photoSummary" role="status" aria-live="polite"></div>
      <div class="photo-controls">
        ${ib(modalAction(photoUndo),'撤销更正','undo','photo-undo',18,'hidden')}
        ${callSm(toggleOriginal,'原图','eye','photo-plain','aria-pressed="false"')}
      </div>
    </div>
    <div class="photo-editor" id="photoEditor" hidden>
      <div class="photo-selection">
        <canvas id="photoDetail" width="128" height="128" aria-label="当前格原图放大"></canvas>
        <div class="photo-inspect"><b id="photoCoord"></b><small id="photoReading"></small></div>
        ${callSm(()=>setPhotoValue(0),'擦除','eraser','photo-erase')}
        ${callSm(()=>setPhotoValue(draft.board[draft.selected]),'确认','check','photo-accept')}
      </div>
      <div class="photo-keys">${tab.nums.map(d=>callBtn(()=>setPhotoValue(d),String(d),'','','data-photo-key="'+d+'"')).join('')}</div>
    </div>`,{
    width:510,back,head:()=>callSm(recrop,'调整四角','crop','photo-crop'),
    foot:()=>callBtn(confirm,'校对完毕','','primary'),
    onopen:()=>{
      const board=$('#photoBoard');
      board.prepend(image);
      board.onclick=e=>{
        const b=e.target.closest('[data-photo-cell]');if(!b)return;
        const i=+b.dataset.photoCell;
        selectPhotoCell(i===draft.selected?-1:i);
      };
      updatePhotoReview();
    }
  });
}
function toggleOriginal(){
  const d=photoDraft;
  d.plain=!d.plain;renderPhotoReview();
}
function selectPhotoCell(i){
  const d=photoDraft;
  d.plain=false;d.selected=i;
  renderPhotoReview();
}
function setPhotoValue(value){
  const d=photoDraft,i=d.selected;
  if(i<0||value<0||value>d.read.source.n)return;
  if(d.board[i]!==value||d.uncertain.has(i)){
    d.stack.push({i,value:d.board[i],unsure:d.uncertain.has(i)});
    d.board[i]=value;d.uncertain.delete(i);
    if(d.stack.length>100)d.stack.shift();
  }
  d.selected=-1;updatePhotoReview();
}
function photoUndo(){
  const d=photoDraft,prev=d.stack.pop();
  if(!prev)return;
  d.board[prev.i]=prev.value;
  if(prev.unsure)d.uncertain.add(prev.i);else d.uncertain.delete(prev.i);
  d.plain=false;d.selected=-1;
  updatePhotoReview();
}
function updatePhotoReview(){
  photoDraft.status=photoStatus(photoDraft);renderPhotoReview();
}
function renderPhotoReview(){
  const d=photoDraft,{board,read,selected:i,status,plain}=d,{n}=read.source,tab=table(n);
  const cells=$$('[data-photo-cell]'),editing=i>=0;
  $('#dialog .dialog-foot .primary').disabled=!board.some(Boolean);
  const el=$('#photoBoard');
  el.classList.toggle('plain',plain);
  $('#photoLead').textContent=plain?'正在查看原图，点「红字」恢复标注':'对照原图核对红字，点格子可修改';
  for(const [j,b] of cells.entries()){
    const v=board[j],bad=status.conflicts.has(j),unsure=status.pending.has(j);
    b.firstChild.textContent=v||'';
    b.className=[bad?'conflict':unsure?'unsure':'',j===i?'focus-cell':''].join(' ').trim();
    b.setAttribute('aria-pressed',String(j===i));
    b.setAttribute('aria-label',tab.coord(j)+' '+(v||'空格')+(bad?' 重复':unsure?' 待核对':''));
    b.tabIndex=j===(editing?i:0)?0:-1;
  }
  const feedback=$('#photoFeedback'),edit=$('#photoEditor');
  feedback.hidden=editing;edit.hidden=!editing;
  if(editing){
    const tile=$('#photoDetail'),ctx=tile.getContext('2d'),w=read.image.width/n;
    ctx.drawImage(read.image,tab.col[i]*w,tab.row[i]*w,w,w,0,0,tile.width,tile.height);
    $('#photoCoord').textContent=tab.coord(i)+(status.conflicts.has(i)?' · 重复':status.pending.has(i)?' · 待核对':'');
    $('#photoReading').textContent=board[i]?'当前为 '+board[i]:'当前为空格';
    for(const b of $$('[data-photo-key]')){
      const chosen=+b.dataset.photoKey===board[i];
      b.classList.toggle('active',chosen);b.setAttribute('aria-pressed',String(chosen));
    }
  }else{
    feedback.dataset.tone=status.tone;
    const summary=$('#photoSummary');
    const hasTarget=status.targets.length>0;
    const label=icon(status.tone==='ok'?'verified':'warning',17,2)+
      '<b>'+safe(status.title)+'</b>'+(hasTarget?icon('right',14):'');
    summary.innerHTML=(hasTarget?'<button type="button" aria-label="定位待核对格">'+label+'</button>':'<div>'+label+'</div>')+
      '<p>'+safe(status.hint)+'</p>';
    if(hasTarget)summary.firstChild.onclick=()=>selectPhotoCell(status.targets[0]);
    $('.photo-undo').hidden=!d.stack.length;
    const toggle=$('.photo-plain'),labelText=plain?'红字':'原图';
    toggle.setAttribute('aria-pressed',String(plain));toggle.setAttribute('aria-label',labelText);
    toggle.title=plain?'显示识别结果':'只看原图';toggle.querySelector('span').textContent=labelText;
  }
}
function photoKey(e){
  const d=photoDraft;
  if(!d||e.altKey)return;
  if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='z'){e.preventDefault();photoUndo();return}
  if(e.ctrlKey||e.metaKey)return;
  const n=d.read.source.n,delta={ArrowLeft:-1,ArrowRight:1,ArrowDown:n,ArrowUp:-n}[e.key];
  if(delta){
    e.preventDefault();
    const pos=d.selected<0?0:clamp(d.selected+delta,0,d.board.length-1);
    selectPhotoCell(pos);$('[data-photo-cell="'+pos+'"]').focus({preventScroll:true});
    return;
  }
  if(d.selected<0)return;
  if(/^[0-9.]$/.test(e.key)||e.key==='Delete'||e.key==='Backspace'){
    e.preventDefault();setPhotoValue(+e.key||0);
  }
}
