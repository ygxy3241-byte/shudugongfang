// A tutorial belongs to the review screen (or the open lesson), never a save.
// "step" remains the original proof. Only its final conclusion can be applied.
function createGuide(ex){
  const lesson=Coach.build(ex.p,ex.remove,ex.step);
  return {...lesson,ex,index:0,whole:false,answers:{}};
}
function startGuide(review){
  review.guide=createGuide({p:g.board.join(''),remove:g.excluded.slice(),step:review.step});
}
function offerGuide(){
  if(prefs.guide!==false&&(L.coeff[view.step.id]>=3||view.step.trials))startGuide(view);
}
function displayStep(guide){
  const f=guide.frames[guide.index];
  return guide.whole&&f.trace?{...f,path:f.trace,startTrue:f.traceStart}:f;
}
function reviewStep(){return view?.guide?displayStep(view.guide):view?.step}
function shortTitle(s){
  const name=titles[s.id]||s.title;
  const short=name.includes(' · ')?name.split(' · ').at(-1):name;
  return /^(fish|fin|sash)/.test(s.id)?short:name.length>22?short:name;
}
function highText(str){
  // Prevent coordinates like H5 and a multi-digit list from breaking awkwardly.
  return safe(str).replace(/([一-龥])([A-I][1-9])/g,'$1 $2').replace(/([A-I][1-9])([一-龥])/g,'$1 $2').replace(/([A-I][1-9]|第 [1-9] [行宫]|[A-I] 列)/g,'<b class="ref">$1</b>');
}
function guideFacts(c){
  const f=displayStep(c);
  if(f.final)return f.cuts.length?[['cut','红线可删']]:f.place?[['good','绿色可填']]:[];
  if(f.tint)return [['purple','紫色'],['green','绿色']].concat(f.alt?.length?[['orange','核对']]:[]);
  if(f.sets)return [['purple','紫色组'],['green','绿色组']];
  if(f.path)return [['blue','假设下为真'],['yellow','假设下为假']];
  if(f.board)return f.conflict?[['cut','出现矛盾'],['trial','临时填数']]:[['blue','本步候选'],['trial','临时填数']];
  return (f.marks.length?[['blue','重点候选']]:[]).concat(f.alt?.length?[['orange','对照']]:[]);
}
function guideKey(c){
  return '<div class="guide-key">'+guideFacts(c).map(([color,title])=>'<span><i class="key-'+color+'"></i>'+title+'</span>').join('')+'</div>';
}
function guideJump(c,index,draw){
  c.index=clamp(index,0,c.frames.length-1);
  draw();
}
function guideUI(c,lesson=false,back=null){
  const f=c.frames[c.index],s=c.ex.step;
  const draw=lesson?()=>guideLesson(c,back):()=>render();
  const button=(action,fn,title,sym='',other='')=>smallBtn(lesson?modalAction(fn):action,title,sym,other);
  const jump=(k)=>guideJump(c,k,draw);
  const overview=()=>guideMenu(c,draw);
  const progress=button('guideMenu',overview,(c.index+1)+' / '+c.frames.length+' 步','menu','guide-progress');
  const mode=button(f.final?'guideFirst':'guideLast',()=>jump(f.final?0:c.frames.length-1),f.final?'从头看':'看结论','','blue');
  const read=button('guideWhy',()=>guideDetail(c,draw),'为什么','help','blue');
  const self=f.question?button('guideQuiz',()=>guideQuestion(c,draw),'试一试','bulb','blue'):'';
  const route=f.trace?button('guidePath',()=>{c.whole=!c.whole;draw()},c.whole?'只看这段':'显示前段','chain','blue'):'';
  const proofBtn=s.path&&(!f.trace||f.final)?button('proof',()=>proof(c.ex,draw),s.branches?'分支对照':s.cycle?'双向看环':'双向看链','chain','blue'):'';
  const restart=!lesson&&view.scanned!=null?smallBtn('rescan','返回扫描','','blue'):'';
  const heading=lesson?'':'<div class="spread guide-title"><div>'+icon('bulb',21)+'<h2>'+safe(shortTitle(s))+'</h2></div>'+ib('backReview','关闭分析','close','',21)+'</div>';
  const counter='<div class="spread guide-counter"><div class="row">'+progress+'<span class="guide-stage">'+safe(f.stage)+'</span></div>'+mode+'</div>'+bar(c.index+1,c.frames.length);
  const text='<section class="guide-copy" role="status" aria-live="polite" aria-atomic="true"><h3>'+highText(f.title)+'</h3><p>'+highText(f.text)+'</p>'+(f.final?'<small>'+safe(f.why)+'</small>':'')+'</section>';
  const sub=f.sub?button('guideExplore',()=>exploreProof(c,draw),'展开推演','chain','blue'):'';
  const more='<div class="guide-links">'+sub+(f.final?button('guideMenu',overview,'回看步骤','book','blue'):read)+self+route+proofBtn+restart+'</div>';
  const edges=f.final&&s.ring?'<details class="ring-cuts"><summary>逐段查看删数依据（'+s.edges.length+' 段）</summary>'+proofDetails(s,table(Math.sqrt(c.ex.p.length)),2)+'</details>':'';
  const rule=!lesson&&!f.final?'<aside class="guide-rule desktop"><b>'+icon('book',17)+'这一步的依据</b><p>'+highText(f.why)+'</p></aside>':'';
  const foot=lesson?'':'<div class="guide-actions">'+
    (c.index?btn('guidePrev','上一步','','secondary'):btn('backReview','返回盘面','','secondary'))+
    (f.final?(s.place||s.cuts.length?btn('applyReview',s.place?'填入 '+s.place[1]:'删去 '+s.cuts.length+' 个候选','check','primary'):btn('backReview','完成','','primary')):btn('guideNext',c.index===c.frames.length-2?'查看结论':'下一步','','primary'))+'</div>';
  const screen=lesson?guideDemo(c):'';
  return '<article class="guide'+(lesson?' in-lesson':' review-tools')+'">'+heading+counter+screen+'<div class="guide-context">'+guideKey(c)+'<span>点格查依据</span></div>'+text+edges+more+rule+foot+'</article>';
}
function guideDemo(c){
  const f=displayStep(c);
  return demoBoard({...c.ex,step:f,p:f.board?f.board.join(''):c.ex.p,initial:c.ex.initial||c.ex.p},f.final?2:1);
}
function exploreProof(c,back){
  const f=displayStep(c);
  if(!f.sub)return;
  const sub=createGuide({p:f.board.join(''),initial:c.ex.initial||c.ex.p,remove:c.ex.remove,step:f.sub});
  guideLesson(sub,view?.guide===c?closeDialog:back);
}
function guideLesson(c,back){
  const f=c.frames[c.index],go=k=>guideJump(c,k,()=>guideLesson(c,back));
  if(f.final&&Object.hasOwn(examples,c.id)&&!meta.learned.includes(c.id)){
    meta.learned.push(c.id);storage.save();
  }
  modal('guideLesson',shortTitle(c.ex.step),()=>guideUI(c,true,back),{
    back,width:520,onopen:()=>{
      const board=$('.guide .demo-board'),tab=table(Math.sqrt(c.ex.p.length));
      board.addEventListener('click',e=>{
        const pt=new DOMPoint(e.clientX,e.clientY).matrixTransform(board.getScreenCTM().inverse());
        if(pt.x>=0&&pt.x<tab.n&&pt.y>=0&&pt.y<tab.n)guideCell(c,Math.floor(pt.y)*tab.n+Math.floor(pt.x),()=>guideLesson(c,back));
      });
    },foot:()=>callBtn(c.index?()=>go(c.index-1):back,c.index?'上一步':c.id==='argument'?'返回上层':'返回例题','','secondary')+
      callBtn(f.final?back:()=>go(c.index+1),f.final?(c.id==='argument'?'返回上层':'完成推理'):c.index===c.frames.length-2?'查看结论':'下一步','','primary')
  });
}
function guideMenu(c,back){
  const go=i=>{if(view?.guide===c)closeDialog();guideJump(c,i,back)};
  modal('guideMenu','讲解步骤',()=>'<div class="guide-list">'+c.frames.map((f,i)=>act(modalAction(()=>go(i)),'第 '+(i+1)+' 步 '+f.stage,'<span>'+(i+1)+'</span><b>'+safe(f.final?'查看结论':f.title)+'</b><small>'+safe(f.stage)+'</small>','guide-item'+active(i===c.index),i===c.index?'aria-current="step"':'')).join('')+'</div>',{
    width:470,back:view?.guide===c?closeDialog:back,onopen:()=>$('.guide-item.active')?.scrollIntoView({block:'nearest'})});
}
function guideDetail(c,back){
  const f=c.frames[c.index],s=c.ex.step,live=view?.guide===c;
  const topic=s.path?[['什么叫真和假','某格的候选为真，就是这格填这个数。为假，就是不填它。推理中用的蓝点和黄点只在当前假设下有效。'],['实线和虚线',Coach.linksInfo]]:[];
  if(s.path?.some(v=>v.a.length>1))topic.push(['区块节点',Coach.groupInfo]);
  if(s.groups||s.path?.some(v=>v.via==='ALS')||s.center!=null)topic.push(['什么是待定数组',Coach.alsInfo]);
  const t=table(Math.sqrt(c.ex.p.length));
  const ref=f.focus[0]??s.focus?.[0]??0,cell=t.coord(ref);
  const defaultTerms=[
    ['怎样看坐标',cell+' 是 '+cell[0]+' 列、第 '+cell[1]+' 行，位于第 '+(t.box[ref]+1)+' 宫。棋盘下边是列字母，左边是行号。宫按从左到右、从上到下编号。'],
    ['什么是候选数','一个空格还可能填的数，叫作候选。讲解临时展示合法候选，扣除你已明确删掉的数。手写时漏记的数仍参与推理。'],
    ['什么叫看得见','两个不同的格子在同一行、同一列或同一宫，就能互相看见。它们不能填相同的数。同一格里的两个数也不能同时成立。']
  ];
  const info=tips[s.id];
  modal('guideWhy','为什么这一步成立',()=>'<div class="why-intro"><b>'+highText(f.title)+'</b><p>'+highText(f.why)+'</p></div>'+
    guideDemo(c)+guideKey(c)+'<section class="guide-glossary"><h3>看懂这一步</h3>'+
    [...(info?[[shortTitle(s)+'怎么找',info]]:[]),...topic,...defaultTerms].map(([title,text])=>'<details><summary>'+safe(title)+'</summary><p>'+highText(text)+'</p></details>').join('')+'</section>',
  {width:498,back:live?closeDialog:back,foot:()=>callBtn(live?closeDialog:back,'继续推理','','primary')});
}
function guideQuestion(c,back){
  const f=c.frames[c.index],q=f.question,k=c.index,selected=c.answers[k],live=view?.guide===c;
  const choose=i=>{c.answers[k]=i;guideQuestion(c,back)};
  modal('guideQuestion','试一试',()=>'<span class="sm dim">只练这一步，不计入游戏错误</span>'+guideDemo(c)+
    '<strong class="guide-question">'+highText(q.question)+'</strong><div class="guide-answers">'+q.answers.map((a,i)=>callBtn(()=>choose(i),a,'',selected===i?i===q.correct?'answer-ok':'answer-no':'secondary')).join('')+'</div>'+
    (selected==null?'':'<div class="why-intro" role="status"><b class="'+(selected===q.correct?'good':'bad')+'">'+(selected===q.correct?'答对了':'再想一步')+'</b><p>'+highText(q.reason)+'</p></div>'),
    {width:485,back:live?closeDialog:back,foot:()=>callBtn(live?closeDialog:back,'继续推理','','primary')});
}
function guideClick(action){
  if(action==='teach'){startGuide(view);render();return}
  const c=view.guide,draw=()=>render();
  if(!c)return;
  if(action==='guideExplore')return exploreProof(c,draw);
  if(action==='guideWhy')return guideDetail(c,draw);
  if(action==='guideMenu')return guideMenu(c,draw);
  if(action==='guideQuiz')return guideQuestion(c,draw);
  if(action==='guidePath'){c.whole=!c.whole;draw();return}
  const next={guideFirst:0,guideLast:c.frames.length-1,guideNext:c.index+1,guidePrev:c.index-1};
  if(action in next)guideJump(c,next[action],draw);
}
/** Explain a single square from the actual frame, including hypothetical digits. */
function guideCell(c,i,back){
  const f=displayStep(c),a=f.board||S.array(c.ex.p),tab=table(Math.sqrt(a.length));
  if(!tab.cells.includes(i))return;
  const cell=tab.coord(i),here=tab.houses[i],original=S.array(c.ex.initial||c.ex.p),candidate=S.candidates(a,c.ex.remove)[i];
  const addresses=here.map(tab.label).join('、'),simulated=a[i]&&!original[i];
  const where=['同行','同列','同宫'];
  function reason(d){
    const known=here.flatMap((u,k)=>{
      const other=tab.units[u].find(j=>j!==i&&a[j]===d);
      return other==null?[]:[{other,k}];
    });
    if(known.length){
      const seen=new Set();
      return known.filter(({other:j})=>!seen.has(j)&&seen.add(j)).map(({other:j,k})=>where[k]+'的 '+tab.coord(j)+(original[j]?' 已填 ':' 临时填了 ')+d).join('，')+'。';
    }
    return '这格的 '+d+' 在本步之前已从候选里划掉。';
  }
  const group=(title,text)=>'<p><strong>'+safe(title)+'</strong><span>'+highText(text)+'</span></p>';
  const board=demoBoard({p:a.join(''),remove:c.ex.remove,initial:original.join(''),step:{marks:digits[candidate].map(d=>[i,d]),focus:[i],cuts:[],regions:here.map(u=>tab.units[u])}},1);
  const explanation=a[i]?(simulated?'这是按照当前假设临时推得的 '+a[i]+'，不会写入原盘。':'这里已经有 '+a[i]+'。它所在的行、列和宫都不能再填 '+a[i]+'。'):
    (candidate?'这里还能考虑 '+digits[candidate].join('、')+'。':'这格已经没有候选，当前假设产生了矛盾。');
  modal('guideCell',cell+' 的候选依据',()=>'<div class="why-intro"><b>'+safe(addresses)+'</b><p>'+highText(explanation)+'</p></div>'+
    board+(!a[i]?'<div class="candidate-why">'+tab.nums.filter(d=>!(candidate&bit(d))).map(d=>group(d,reason(d))).join('')+'</div>':'')+
    '<p class="prose">继续推理前，可以对照这个格子所在的行、列和宫。尚未排除的候选也可能在后面的步骤中排除。</p>',
  {back,width:482,foot:()=>callBtn(back,'继续推理','','primary')});
}
function guideFromLink(){
  const params=new URLSearchParams(location.hash.slice(1)),id=params.get('learn');
  if(!id||!Object.hasOwn(examples,id)||g.defeated)return;
  const v=Math.max(0,Number(params.get('example'))-1||0);
  const item=examples[id],ex=v?item.more?.[v-1]:item;
  if(ex)guideLesson(createGuide(ex),()=>lesson(id,0,()=>study(courses.findIndex(r=>r[1].includes(id))),v));
}
