// Exercise the real bundled application offline using touch or mouse.
// Pass APK_HTML=... to run the same assertions on the Android asset.
const {chromium}=require('playwright'),path=require('node:path'),fs=require('node:fs'),assert=require('node:assert/strict');
const L=require('../src/logic'),S=require('../src/core');
const file=path.resolve(process.env.APK_HTML||'sudoku-workshop.html');
const origin='https://sudoku.test/index.html';
const labels=L.patterns.titles;
const sizes={320:618,360:740,390:844,430:932,576:1280,768:1024,844:390,1366:768};
const folder='scratch/qa106';fs.mkdirSync(folder,{recursive:true});
(async()=>{
const browser=await chromium.launch({executablePath:'/usr/bin/chromium',headless:true,args:['--no-sandbox']});
try{
 for(const w of process.argv.slice(2).map(Number).length?process.argv.slice(2).map(Number):[390,320,1366]){
  const touch=w<900,errors=[];
  const p=await browser.newPage({viewport:{width:w,height:sizes[w]},hasTouch:touch,isMobile:touch,offline:true,reducedMotion:'reduce'});
  p.setDefaultTimeout(15000);p.setDefaultNavigationTimeout(60000);p.on('pageerror',e=>errors.push(e.message));
  await p.route('**/*',r=>{
    if(r.request().url()===origin)return r.fulfill({contentType:'text/html; charset=utf-8',path:file});
    errors.push(r.request().url());return r.abort();
  });
  const el=q=>p.locator(q).first(),tap=l=>touch?l.first().tap():l.first().click();
  const cmd=id=>tap(p.locator('[data-act="'+id+'"]:visible'));
  const press=text=>tap(p.locator('#dialog').getByRole('button',{name:text,exact:true}));
  const stage=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('sudoku.studio.v2')).game);
  const main=async()=>{await cmd('more');await press('技巧库')};
  const shot=async name=>{
    const b=await p.evaluate(()=>{
      const q=document.querySelector('.dialog-body'),e=document.querySelector('.guide-actions');
      return {x:document.documentElement.scrollWidth-innerWidth,body:q?q.scrollWidth-q.clientWidth:0,foot:e?Math.ceil(e.getBoundingClientRect().bottom-innerHeight):0};
    });
    assert(b.x<=1&&b.body<=1,name+JSON.stringify(b));
    await p.screenshot({path:folder+'/'+name+'-'+w+'.png'});
  };
  const aim=async id=>{
    await main();await press(labels[id]);await press('上盘练习');
    const obj=await stage();assert.equal(obj.info.lessonId,id);assert.equal(await p.locator('.cand').count(),0);
  };
  const checkApplied=async before=>{
    const after=await stage();
    assert(after.board.some((x,i)=>before.board[i]!==x)||after.excluded.some((x,i)=>before.excluded[i]!==x));
    for(const [i,v]of after.board.entries())if(v)assert.equal(v,after.sol[i]);else assert(!(after.excluded[i]&S.bit(after.sol[i])));
    await cmd('undo');const restored=await stage();
    for(const key of ['excluded','board','auto','notes','high','chain'])assert.deepEqual(restored[key],before[key],key);
  };
  const guide=async(id,tag)=>{
    const before=await stage();
    assert(await el('.guide').isVisible(),id);
    if(tag==='draw'){
      await cmd('proof');await press('反向推理');
      const assumptions=await el('.chain-trace').innerText();
      const end=before.chain.at(-1),first=end.a.map(S.table().coord).join('·')+'('+end.d+')';
      assert(assumptions.includes('假设 '+first+' 为'+(end.strong?'假':'真')),assumptions);
      await press('下一步');await cmd('close');
    }
    if(id==='medusa'||id==='remote'){
      await cmd('guideNext');await cmd('guideNext');assert(await p.locator('.chain-mark').count()>=2);
      await shot(tag+'-tint-'+id);
    }
    if(id==='chaindiff'||id==='loopstrong'||id==='groupring'){
      await cmd('guideNext');await cmd('guideNext');await cmd('guideNext');await shot(tag+'-proof-'+id);
    }
    await cmd('guideLast');
    assert(await el('.guide-actions [data-act=applyReview]').isVisible(),id);
    const prev=await stage();
    assert.deepEqual(prev.board,before.board);assert.deepEqual(prev.excluded,before.excluded);
    await cmd('applyReview');await checkApplied(before);
    if((await stage()).screen==='draw')await cmd('fill');
  };
  try{
    await p.goto(origin);await main();await shot('study');
    await press('链与环辨析');await shot('numbers');
    await press('看首尾');await shot('endpoints');
    await press('看闭环');await shot('loops');
    await press('跟盘学不连续环 · 双强');await press('下一步');await press('为什么');await shot('breakpoint');await press('继续推理');
    await press('看结论');await press('完成推理');await cmd('dialogBack');
    await press('看分组');await shot('grouped');await cmd('dialogBack');
    for(const [word,id] of [['双数链','chaindouble'],['异数链','chaindiff'],['AIC2','chaindiff'],['强强断点','loopstrong'],['不连续环','loopturn']]){
      await el('#studySearch').fill(word);
      assert(await p.locator('#dialog [aria-label="'+labels[id]+'"]').count(),id);
    }
    await cmd('close');
    await main();await press(labels.medusa);
    for(let j=1;j<7;j++)await p.selectOption('#colorRule',''+j);
    await press('下一步');await shot('colorLesson');await cmd('close');
    await main();await press('AIC · 交替推理链');await press('例题 4');await press('上盘练习');
    await cmd('light:1');await cmd('light:6');await cmd('draw');await cmd('tool:chain');await cmd('shapeMenu');
    await press('只用 1、6');await press('同格首尾链');
    assert.deepEqual((await stage()).chain.map(v=>[v.a[0],v.d]),[[36,1],[45,1],[45,6],[36,6]]);
    await shot('same-cell');await cmd('chainApply');await guide('chainmixed','draw');
    await aim('chaindouble');await cmd('light:3');
    await cmd('draw');await cmd('tool:chain');await cmd('shapeMenu');await press('只用 3');await press('双数链');
    assert.equal(await el('#dialog').getAttribute('data-page'),'chainMiss');
    await press('返回找链');await cmd('close');await cmd('fill');
    await cmd('light:4');
    assert.equal(await p.locator('.cand').count(),0);
    await cmd('draw');await cmd('tool:chain');await cmd('shapeMenu');
    await press('只用 3、4');await p.waitForFunction(()=>!document.querySelector('#shapeList')?.innerText.includes('查找中'));
    assert.equal(await el('.shape-scope .checker').getAttribute('aria-pressed'),'true');
    await shot('picker');await press('双数链');const double=(await stage()).chain;
    assert.equal(new Set(double.map(v=>v.d)).size,2);assert(double.every(v=>v.d===3||v.d===4));
    await shot('double');
    if(await el('[data-act="truncate:1"]').isVisible()){await cmd('truncate:1');await cmd('shapeMenu')}
    else {await cmd('shapeMenu');await p.selectOption('#shapeBack','1')}
    assert.equal((await stage()).chain.length,2);
    await press('双数链');
    const kept=(await stage()).chain;assert.deepEqual(kept.slice(0,2),double.slice(0,2));
    await cmd('chainApply');await guide('chaindouble','draw');
    for(const id of ['chaindiff','loopweak','loopstrong','loopturn','groupring','alscycle']){
      await aim(id);await cmd('draw');await cmd('tool:chain');await cmd('shapeMenu');
      if(id.startsWith('loop'))await press('环');
      if(id.startsWith('group')||id.startsWith('als'))await press('区块与 ALS');
      const label=({loopstrong:'双强断点 · 填数',loopweak:'双弱断点 · 删数',loopturn:'异数断点 · 删数'})[id]||L.patterns.short[id];
      await press(label);
      const saved=await stage();
      assert.equal(saved.chain.at(-1)?.goal,id);
      assert(L.patterns.families(saved.chain,S.table()).includes(id));
      await p.reload();assert.deepEqual((await stage()).chain,saved.chain);
      if(id==='loopweak'){
        await cmd('shapeMenu');await press('环');await shot('redraw');
        assert.match(await el('.shape-scope').innerText(),/已闭环/);
        await press(label);await cmd('undo');assert.deepEqual((await stage()).chain,saved.chain);
      }
      await shot('draw-'+id);await cmd('chainApply');await guide(id,'draw');
    }
    if(w===390||w===1366){
      for(const id of Object.keys(labels)){
        await cmd('new');await press('链与环');
        if(id==='chaindouble')await shot('practice');
        await press(labels[id]);await press('从关键一步开始');
        const g=await stage();assert.equal(g.info.target,id);assert.equal(g.info.origin.replaceAll('0','').length,17);
        assert(!g.auto);assert.equal(await p.locator('.cand').count(),0);
        await cmd('hint');
        assert((await el('.guide-title').innerText()).includes(labels[id].split(' · ')[0]),id);
        await guide(id,'drill');
      }
      await aim('chaindiff');await cmd('more');await press('技巧扫描');await p.waitForFunction(()=>document.querySelector('#scanState').textContent.includes('可用'));
      await shot('scan');await press(labels.chaindiff);await cmd('guideMenu');await shot('steps');
      await tap(p.locator('.guide-item').filter({hasText:'交叉检查'}).first());await shot('cross');
      await cmd('guideWhy');await shot('cross-why');await press('继续推理');await cmd('rescan');await cmd('close');
      await cmd('settings');await press('本地数据与备份');
      const saved=await p.evaluate(()=>JSON.parse(localStorage.getItem('sudoku.studio.v2')));
      await el('#dataFile').setInputFiles({name:'sudoku.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(saved))});
      await press('确认恢复');assert.deepEqual((await stage()).info,saved.game.info);
    }
    assert.deepEqual(errors,[]);console.log('Chain practice, maps, filter, continuation, undo, scan OK',w);
  }catch(e){console.error('Page errors',errors);await p.screenshot({path:folder+'/failure-'+w+'.png',fullPage:true});throw e}
  finally{await p.close()}
 }
}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
