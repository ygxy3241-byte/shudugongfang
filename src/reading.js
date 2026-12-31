// The Android and Windows hosts open a deliberate link tap in an external browser.
// When using the standalone HTML, leave the current game open in its own tab.
function referenceLink(url,title){
  const app=window.AndroidSave||location.hostname==='sudoku-workshop-test.invalid'||location.hostname==='appassets.androidplatform.net';
  return `<a class="study-source" href="${safe(url)}" target="${app?'_self':'_blank'}" rel="noopener noreferrer" referrerpolicy="no-referrer">${safe(title)} <span aria-hidden="true">↗</span></a>`;
}

// These readings teach recognition and reasoning. Keep them out of the solver,
// the scored practice packs and the count of fully worked board examples.
const Reading=(()=>{
  const {groups,topics}=readingData;
  const valid=list=>Array.isArray(list)&&list.length<=topics.length&&new Set(list).size===list.length&&
    list.every(id=>Number.isInteger(id)&&topics.some(t=>t.id===id));
  const passed=()=>valid(meta.readingPassed)?meta.readingPassed:[];
  const normalize=s=>s.toLowerCase().replace(/[\s·、+/_-]/g,'');
  const matches=q=>{
    const words=normalize(q);
    return topics.filter(t=>normalize([t.name,t.en,t.signal,t.detail,groups[t.group][0]].join(' ')).includes(words));
  };
  const entry=back=>tile(()=>open(back),'进阶阅读','28 个方向 · 随堂题','library');
  const shortcut=(back,q,list)=>{
    const title=q.trim()?(list.length===1?'进阶阅读 · '+list[0].name:'进阶阅读 · '+list.length+' 项匹配'):'进阶阅读 · 28 个方向';
    return callBtn(()=>q.trim()&&list.length===1?article(list[0],back):open(back,0,q),title,'library','secondary small reading-jump');
  };

  function open(back,group=0,q='',scroll=0){
    const searching=!!q.trim(),list=searching?matches(q):topics.filter(t=>t.group===group);
    const done=passed(),show=t=>{
      const y=$('#dialog .dialog-body').scrollTop;
      article(t,()=>open(back,group,q,y));
    };
    modal('readings','进阶阅读',()=>`
      <div class="reading-count">
        <div class="spread"><b>标准数独 · ${topics.length} 个方向</b><span>答对 ${done.length} / ${topics.length}</span></div>
        ${bar(done.length,topics.length)}
        <p>每项有识别线索、推理和一道随堂题。这里的内容不参与自动找链或难度评分。</p>
      </div>
      <input id="readingSearch" type="search" aria-label="搜索进阶阅读" placeholder="搜索全部方向，如飞鱼、AHS" autocomplete="off" value="${safe(q)}">
      ${searching?
        '<div class="spread"><span class="sm dim">全部分类 · 找到 '+list.length+' 项</span>'+callSm(()=>open(back,group),'清除搜索','close','blue')+'</div>':
        segments(groups.map(g=>g[0]),group,i=>open(back,i))+'<p class="reading-note">'+safe(groups[group][1])+'</p>'}
      ${list.length?tiles(list.map(t=>tile(()=>show(t),t.name,t.en,done.includes(t.id)?'check':['chain','grid','pair','bulb'][t.group],done.includes(t.id)?'已答对':pad(t.id),'reading-row'+(done.includes(t.id)?' passed':''),'data-topic="'+t.id+'"'))):empty('search','没有找到相关内容，试试中文名或英文缩写')}
      `,{back,width:510,onopen:()=>{
        const field=$('#readingSearch');
        let composing=false;
        const apply=()=>{
          if(composing||field.value===q)return;
          const pos=field.selectionStart;
          open(back,group,field.value);
          const next=$('#readingSearch');
          next.focus({preventScroll:true});next.setSelectionRange(pos,pos);
        };
        field.oncompositionstart=()=>composing=true;
        field.oncompositionend=()=>{composing=false;apply()};field.oninput=apply;
        $('.dialog-body').scrollTop=scroll;
      }});
  }

  function article(t,back,answer=-1){
    const answered=answer>=0,correct=answer===t.answer,i=topics.indexOf(t);
    const go=()=>article(t,back,answer);
    const choose=which=>{
      if(which===t.answer&&!passed().includes(t.id)){
        meta.readingPassed=[...passed(),t.id];
        storage.save();
      }
      article(t,back,which);
    };
    // A direct search result still shows its category's essential preconditions.
    const premise=t.group===1?'<p class="reading-premise">'+safe(groups[t.group][1])+'</p>':'';
    modal('reading','进阶阅读',()=>`
      <div class="reading-title">
        <div class="spread"><span>${safe(groups[t.group][0])}　${pad(t.id)} / ${topics.length}</span>
        ${passed().includes(t.id)?'<span class="good">'+icon('check',16)+' 已答对</span>':''}</div>
        <h3>${safe(t.name)}</h3><small>${safe(t.en)}</small>
      </div>
      ${premise}
      <div class="reading-body"><h4>先看哪里</h4><p>${safe(t.signal)}</p>
        <h4>怎么推</h4><p>${safe(t.detail)}</p></div>
      <section class="reading-question" aria-label="随堂题">
        <b>${icon('bulb',18)} 随堂题</b><p>${safe(t.question)}</p>
        ${t.options.map((s,k)=>callBtn(()=>choose(k),s,answer===k?(correct?'check':'close'):'','reading-option'+(answer===k?(correct?' correct':' incorrect'):''),pressed(answer===k)+' data-answer="'+k+'"')).join('')}
        <div id="readingResult" role="status" aria-live="polite">${answered?'<strong class="'+(correct?'good':'bad')+'">'+(correct?'答对了':'再想一想')+'</strong>　'+safe(t.why):''}</div>
      </section>
      <div class="reading-related"><p class="sm dim">可先复习的基础例题</p>
        ${tile(()=>lesson(t.lesson,0,go),lessonName(t.lesson),'','book','','','data-prerequisite="'+t.lesson+'"')}
        <div class="spread"><span class="sm dim">在线参考资料</span>${referenceLink(t.url,t.source)}</div>
      </div>`,{
        width:490,back,keepScroll:answered,
        foot:()=>callBtn(back,'返回目录','library')+(i+1<topics.length?callBtn(()=>article(topics[i+1],back),'下一项','right','primary'):callBtn(()=>article(topics[0],back),'回到第一项','reset','secondary')),
        onopen:()=>{
          const feedback=$('#readingResult');
          if(answered)feedback.scrollIntoView({block:'nearest'});
        }});
  }
  return {valid,tile:entry,shortcut,matches};
})();
