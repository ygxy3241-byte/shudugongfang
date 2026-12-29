/* Visit every published lesson, all its teaching frames and the alternate
 * proof panels using only the bundled UI. Hash links select each example. */
const {chromium}=require('playwright'),fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const lessons=require('../src/examples.json'),Coach=require('../src/coach');
const src=path.resolve(process.env.APK_HTML||'sudoku-workshop.html');
const url='https://sudoku.test/index.html',dir='scratch/qa106';
fs.mkdirSync(dir,{recursive:true});
const list=[];
for(const [id,material] of Object.entries(lessons))for(const [idx,ex] of [material,...material.more||[]].entries()){
 const {step:s}=ex;
 list.push({id,variant:idx+1,frames:Coach.build(ex.p,ex.remove,s).frames.length,
  lengths:(s.branches||[s.path]).map(b=>b?.length-1||0),force:s.log?.length||0,branches:!!s.branches});
}
(async()=>{
 const b=await chromium.launch({executablePath:'/usr/bin/chromium',headless:true,args:['--no-sandbox']});
 const p=await b.newPage({offline:true,hasTouch:true,isMobile:true,reducedMotion:'reduce',viewport:{width:360,height:740}});
 let active;
 const errors=[];p.on('pageerror',e=>errors.push([active,e.message]));
 await p.route('**/*',r=>{if(r.request().url()===url)return r.fulfill({path:src,contentType:'text/html; charset=utf-8'});errors.push(r.request().url());return r.abort()});
 const state=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('sudoku.studio.v2')));
 try{
  await p.goto(url);
  const before=(await state()).game;
  let checked=0;
  for(const [idx,ex] of list.entries()){
   active=ex.id+'-'+ex.variant;
   checked+=await p.evaluate(async({id,variant,frames,lengths,force,branches})=>{
    let checks=0;
    const dialog=document.querySelector('#dialog'),q=s=>dialog.querySelector(s);
    const click=label=>{
      const button=Array.from(dialog.querySelectorAll('button')).find(e=>e.getAttribute('aria-label')===label);
      if(!button||button.disabled)throw Error('Missing '+label+' in '+dialog.dataset.page+' '+dialog.innerText.slice(-95));
      button.click();
    };
    const check=name=>{
      checks++;
      if(!dialog.open||dialog.dataset.page!==name||!q('svg.demo-board'))throw Error('Expected '+name+' got '+dialog.dataset.page);
      if(/undefined|NaN|null|\[object/.test(dialog.innerHTML))throw Error('Invalid value on '+name);
      const body=q('.dialog-body');
      if(body.scrollWidth>body.clientWidth+1||document.documentElement.scrollWidth>innerWidth+1)throw Error('Horizontal overflow '+name);
    };
    await new Promise(resolve=>{window.addEventListener('hashchange',resolve,{once:true});location.hash='learn='+id+'&example='+variant});
    for(let i=0;i<frames;i++){
      check('guideLesson');
      if(!q('.guide-progress').textContent.includes((i+1)+' / '+frames+' 步'))throw Error('Guide position');
      click(i===frames-1?'完成推理':i===frames-2?'查看结论':'下一步');
    }
    check('lesson');click('下一步');check('lesson');
    if(lengths[0]){
      click(branches?'逐条看分支':'逐步看链');
      if(!branches)click('反向推理');
      for(const [j,n] of lengths.entries())for(let i=0;i<n;i++){
        check('proof');click(i+1<n?'下一步':j+1<lengths.length?'下一分支':'完成推理');
      }
      check('lesson');
    }else if(force){
      click('逐步验证');
      for(let i=0;i<=force;i++){check('forced');click(i<force?'下一步':'完成推理')}
      check('lesson');
    }
    click('下一步');check('lesson');q('[data-act=close]').click();
    return checks;
   },ex);
   if(errors.length)throw Error(JSON.stringify(errors));
   if(idx%40===39)console.log(idx+1,'lessons checked');
  }
  const after=await state();
  assert.equal(after.meta.learned.length,Object.keys(lessons).length);
  for(const k of ['info','notes','board','high','excluded','chain','hints','strokes','auto','mistakes'])assert.deepEqual(after.game[k],before[k]);
  console.log({skills:after.meta.learned.length,examples:list.length,screens:checked});
 }catch(e){console.error(active,errors);await p.screenshot({path:dir+'/lesson-error.png',fullPage:true});throw e}
 finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
