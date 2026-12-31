// Run on the standalone page or the actual HTML extracted from the signed APK.
// All content runs offline. Fail on unsolicited requests or edits to a normal game.
const {chromium}=require('playwright'),fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {topics,groups}=require('../src/reading.json');
const origin='https://appassets.androidplatform.net/index.html';
const file=path.resolve(process.env.APK_HTML||'sudoku-workshop.html'),dir='scratch/qa107';
const variants={320:568,360:740,390:844,430:932,576:1280,768:1024,844:390,1366:768};
const selection=process.argv.slice(2).map(Number);
const solution=[4,1,2,3,1,4,3,2,2,3,1,4,3,2,4,1];
const walls=['5-6','6-7','1-5','5-9','2-3','0-4','6-10','8-9','12-13','11-15','9-10','10-14'];
fs.mkdirSync(dir,{recursive:true});
(async()=>{
 const browser=await chromium.launch({executablePath:'/usr/bin/chromium',headless:true,args:['--no-sandbox']});
 try{
  for(const width of selection.length?selection:[390,320,1366]){
   const height=variants[width],touch=width<900,errors=[];
   const p=await browser.newPage({viewport:{width,height},hasTouch:touch,isMobile:touch,reducedMotion:'reduce',offline:true,acceptDownloads:true});
   p.setDefaultTimeout(9000);p.setDefaultNavigationTimeout(60000);
   p.on('pageerror',e=>errors.push(e.message));
   await p.route('**/*',r=>{
     if(r.request().url()===origin)return r.fulfill({path:file,contentType:'text/html; charset=utf-8',headers:{'Cache-Control':'no-store'}});
     errors.push('Unexpected request '+r.request().url());return r.abort();
   });
   const el=s=>p.locator(s).first(),tap=async l=>{if(touch)await l.first().tap();else await l.first().click()};
   const cmd=k=>tap(el('[data-act="'+k+'"]:visible'));
   const press=n=>tap(p.locator('#dialog').getByRole('button',{name:n,exact:true}));
   const state=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('sudoku.studio.v2')));
   const border=async()=>(await state()).meta.borderPractice;
   const cell=i=>tap(el('[data-mini-cell="'+i+'"]')),digit=n=>tap(el('[data-number="'+n+'"]'));
   const wall=w=>tap(el('[data-mini-edge="'+w+'"]'));
   const screen=()=>el('#dialog').getAttribute('data-page');
   const back=async()=>{if(await p.evaluate(()=>!!window.androidBack))assert(await p.evaluate(()=>window.androidBack()));else await cmd('dialogBack')};
   const status=()=>el('#miniStatus').innerText();
   const shot=async label=>{
    const measure=await p.evaluate(()=>{
     const b=document.querySelector('.dialog-body'),dlg=document.querySelector('#dialog');
     return {x:b.scrollWidth-b.clientWidth,y:b.scrollHeight-b.clientHeight,dlg:dlg.scrollWidth-dlg.clientWidth};
    });
    assert(measure.x<2&&measure.dlg<2,JSON.stringify({width,label,measure}));
    if(['play','wall'].includes(label)&&height>540)assert(measure.y<2,JSON.stringify({width,label,measure}));
    await p.screenshot({path:dir+'/'+label+'-'+width+'.png'});
   };
   const open=async n=>{await cmd('more');await press(n)};
   const validateGame=async before=>{
     const after=(await state()).game;
     for(const k of ['uid','board','notes','high','pencil','auto','fills','paints','strokes','excluded','info','mistakes','hints','screen'])
       assert.deepEqual(after[k],before[k],k);
   };
   try{
    await p.goto(origin);
    if([360,430,768,844].includes(width)){
      await cmd('theme');await press(({360:'夜幕',430:'青柠',768:'晴蓝',844:'夜幕'})[width]);await press('完成');
    }
    const start=(await state()).game;
    const i=start.board.indexOf(0);
    await tap(el('[data-i="'+i+'"]'));await cmd('digit:'+start.sol[i]);
    await cmd('light:3');await cmd('light:7');
    const before=(await state()).game;
    assert.equal(before.board[i],before.sol[i]);assert.equal(await p.locator('.cand').count(),0);
    await cmd('more');await shot('menu');await press('混沌边界');
    await shot('rules');await press('单层');assert.match(await el('.border-math').innerText(),/9 ＋ 1/);
    await press('双层 · 两格');assert.match(await el('.border-math').innerText(),/2 和 4/);
    await press('开始练习');await shot('play');
    assert.equal(await p.locator('[data-mini-cell]').count(),16);
    await cell(6);await digit(4);await press('检查');assert.match(await status(),/C2/);
    await digit(0);assert.equal((await border()).nums[6],0);await digit(3);
    await cell(7);await digit(2);
    await press('划宫界');await shot('wall');
    assert.equal(await p.locator('[data-mini-edge]').count(),24);
    await wall('0-1');await press('检查');assert.match(await status(),/A1 和 B1/);await wall('0-1');
    for(const w of walls.slice(0,2))await wall(w);
    assert.deepEqual((await border()).walls,walls.slice(0,2));
    await press('撤销');assert.deepEqual((await border()).walls,[walls[0]]);await press('重做');
    await press('检查');assert.match(await status(),/正确/);await shot('partial');
    const partial=await border();
    await press('分步讲解');assert.match(await el('.border-step').innerText(),/第 2 步/);
    await press('上一步');assert.match(await el('.border-step').innerText(),/第 1 步/);
    await press('再想想');
    for(let k=1;k<=5;k++){
      assert.match(await el('.border-explain').innerText(),/先想一想/);
      await press('看推理');assert.match(await el('.border-explain').innerText(),/推理过程/);
      assert((await el('.border-step').innerText()).includes('第 '+k+' 步'));
      await shot('lesson'+k);
      if(k<5)await press('下一步');
    }
    await back();assert.equal(await screen(),'borderPlay');assert.deepEqual(await border(),partial);
    await press('规则');await back();assert.equal(await screen(),'borderPlay');
    await cmd('close');await validateGame(before);await p.reload();
    await cmd('new');await press('混沌边界');assert.equal(await screen(),'borderPlay');assert.deepEqual(await border(),partial);
    await press('填数字');
    if(!touch){
      await cell(0);await p.keyboard.press('4');await p.keyboard.press('ArrowRight');await p.keyboard.press('1');
      assert.deepEqual((await border()).nums.slice(0,2),[4,1]);
      await p.keyboard.press('Control+z');assert.equal((await border()).nums[1],0);await p.keyboard.press('Control+Shift+z');
    }
    for(const [j,d]of solution.entries()){await cell(j);await digit(d)}
    await press('划宫界');
    for(const w of walls.slice(2))await wall(w);
    await press('检查');assert.match(await status(),/答对/);
    assert.equal(await p.locator('[data-mini-edge]').count(),12);await shot('solved');
    assert.deepEqual((await border()).nums,solution);assert.deepEqual((await border()).walls,walls);
    await press('重置');await cmd('dialogConfirm');assert.equal((await border()).walls.length,0);
    await press('撤销');assert.match(await status(),/答对/);await cmd('close');
    await validateGame(before);
    await open('进阶阅读');await shot('reading');
    for(const [label] of groups){await press(label);assert.equal(await p.locator('.reading-row').count(),7)}
    await el('#readingSearch').fill('AHS');assert.equal(await p.locator('.reading-row').count(),1);
    await press('隐性待定数组链');assert.equal(await screen(),'reading');
    await tap(el('[data-prerequisite]'));await back();assert.equal(await screen(),'reading');
    await back();assert.equal(await el('#readingSearch').inputValue(),'AHS');
    await press('清除搜索');await press('链与环');await press('隐性待定数组链');
    const all=width===390;
    for(const t of all?topics:topics.slice(0,2)){
      assert.equal(await el('.reading-title h3').innerText(),t.name);
      assert.equal(await el('.study-source').getAttribute('href'),t.url);
      assert.equal(await el('.study-source').getAttribute('target'),'_self');
      await tap(el('[data-answer="'+(1-t.answer)+'"]'));assert.match(await el('#readingResult').innerText(),/再想/);
      assert(!(await state()).meta.readingPassed?.includes(t.id));
      await tap(el('[data-answer="'+t.answer+'"]'));assert.match(await el('#readingResult').innerText(),/答对/);
      assert((await state()).meta.readingPassed.includes(t.id));
      if([1,10,21,27].includes(t.id))await shot('topic'+t.id);
      if(t.id===1){await tap(el('[data-answer="'+t.answer+'"]'));assert.deepEqual((await state()).meta.readingPassed,[1])}
      if(t.id<topics.length)await press('下一项');
    }
    await press('返回目录');await cmd('close');await validateGame(before);
    await open('技巧库');await el('#studySearch').fill('Double Exocet');await tap(el('.reading-jump'));
    assert.equal(await el('.reading-title h3').innerText(),'双飞鱼');
    await back();assert.equal(await el('#studySearch').inputValue(),'Double Exocet');
    await cmd('close');await p.reload();await open('进阶阅读');
    assert.equal((await state()).meta.readingPassed.length,all?28:2);await cmd('close');
    if(all){
      await cmd('settings');assert.match(await el('.dialog-body').innerText(), /数独\s+1\.0\.7/);await press('本地数据与备份');
      const [download]=await Promise.all([p.waitForEvent('download'),press('导出当前进度')]);
      const data=JSON.parse(fs.readFileSync(await download.path(),'utf8'));
      assert.deepEqual(data.meta.readingPassed,topics.map(t=>t.id));
      assert.deepEqual(data.meta.borderPractice.walls,walls);
      const upload=json=>el('#dataFile').setInputFiles({name:'local.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(json))});
      const bad=structuredClone(data);bad.meta.borderPractice.walls.push('2-4');await upload(bad);
      await p.waitForFunction(()=>document.querySelector('#toast').textContent.includes('格式不正确'));
      assert.equal(await screen(),'backup');
      await cmd('close');await open('混沌边界');await press('重置');await cmd('dialogConfirm');await cmd('close');
      await cmd('settings');await press('本地数据与备份');await upload(data);await press('确认恢复');
      await open('混沌边界');assert.match(await status(),/答对/);await cmd('close');
    }
    await validateGame(before);assert.deepEqual(errors,[]);
    console.log(width,'Passed offline puzzle, checking, walkthrough, undo/redo, learning and restoration.',all?'All 28 questions and JSON backups verified.':'');
   }catch(e){console.error(width,errors);await p.screenshot({path:dir+'/failure-'+width+'.png'});throw e}
   finally{await p.close()}
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
