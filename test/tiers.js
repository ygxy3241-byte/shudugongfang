const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const examples=require('../src/examples.json'),S=require('../src/core');
(async()=>{
 const server=await require('./server')();
 const browser=await chromium.launch({executablePath:'/usr/bin/chromium',headless:true,args:['--no-sandbox']});
 try{
 for(const width of process.argv.length>2?process.argv.slice(2).map(Number):[390,1440]){
  const touch=width<900;
  const page=await browser.newPage({viewport:{width,height:width===320?640:touch?844:900},hasTouch:touch,isMobile:touch,reducedMotion:'reduce'});
  const issues=[];page.on('pageerror',e=>issues.push(e.message));
  const tap=el=>touch?el.tap():el.click();
  const cmd=id=>tap(page.locator('[data-act="'+id+'"]:visible').first());
  const btn=label=>tap(page.getByRole('button',{name:label,exact:true}).filter({visible:true}).first());
  const dlg=label=>tap(page.locator('#dialog [aria-label="'+label+'"]').first());
  const state=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('sudoku.studio.v2')).game);
  const snap=async name=>{
    await page.screenshot({path:'scratch/screens/'+name+width+'.png',fullPage:true});
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),true,name);
    assert.equal(await page.evaluate(()=>[...document.querySelectorAll('.dialog-body')].every(b=>b.scrollWidth<=b.clientWidth+1)),true,'overflow '+name);
  };
  page.setDefaultTimeout(9500);
  try{
    await page.goto(server.url);
    const clean=async()=>{const g=await state();assert(!g.auto);assert.equal(await page.locator('.cand').count(),0)};
    await clean();
    for(const [k,name,lo,hi] of [[0,'新手练习',0,200],[1,'简单',200,400],[2,'中级',400,600],[3,'困难',600,800],[4,'专家',800,1000],[5,'极端',1000,1200],[7,'深渊',1200,3000]]){
      await cmd('new');if(k===0)await snap('tiers');await dlg(name);
      const g=await state();await clean();assert.equal(g.info.level,k);assert(g.info.score>=lo&&g.info.score<hi);
      if(k>=5)assert.equal(g.base.filter(Boolean).length,17);
      if(k===0)assert.equal(g.unlimited,true);
    }
    await snap('deep');await cmd('new');await dlg('按分数');await snap('bands');await dlg('1500 – 1599');
    assert.equal((await state()).info.band,1500);await clean();
    await cmd('new');await dlg('难度解析');await snap('rating');
    assert.match(await page.locator('#dialog').innerText(),/推理路径/);await cmd('close');
    await cmd('new');await dlg('链与环');await snap('specials');await dlg('AIC Ring · 连续环');await snap('special');
    await dlg('从关键一步开始');await clean();
    const drill=await state();assert.equal(drill.info.mode,'drill');assert.equal(S.array(drill.info.origin).filter(Boolean).length,17);
    await cmd('hint');await snap('ringReview');assert(await page.locator('.guide').isVisible());await cmd('guideLast');
    await tap(page.locator('.ring-cuts summary'));assert(await page.locator('.ring-cuts .edge-list').isVisible());await snap('ringEvidence');
    await tap(page.locator('.ring-cuts summary'));assert.match(await page.locator('#tools').innerText(),/连续环/);
    await cmd('proof');await snap('ringProof');await dlg('反向推理');await dlg('下一步');await snap('reverse');await cmd('close');
    await cmd('applyReview');await clean();await cmd('undo');await clean();
    assert.deepEqual((await state()).excluded,drill.excluded);
    await cmd('draw');await cmd('tool:chain');await cmd('ring');await snap('autoRing');
    const path=(await state()).chain;
    assert(path.length>=5&&path.length%2===1);await cmd('chainApply');await snap('ringAction');
    await cmd('proof');await cmd('close');await cmd('backReview');await cmd('resetChain');await cmd('fill');
    await cmd('more');await dlg('技巧扫描');await page.waitForFunction(()=>document.querySelector('#scanState')?.textContent.includes('可用'));
    await snap('scan');await dlg('AIC Ring · 连续环');await cmd('rescan');await cmd('close');
    await cmd('more');await dlg('技巧库');await snap('chainList');await dlg('AIC Ring · 连续环');await snap('ringObserve');await dlg('例题 2');await dlg('下一步');
    await snap('ringDeduce');await dlg('逐步看链');await dlg('反向推理');await snap('proofBackwards');await cmd('dialogBack');await dlg('下一步');await snap('ringConclusion');
    await dlg('上盘练习');await clean();assert.equal((await state()).info.p,examples.ring.more[0].p);
    await cmd('hint');await cmd('backReview');await clean();
    await cmd('more');await dlg('技巧库');await dlg('Region Chains · 区域强制链组');await dlg('下一步');await dlg('逐条看分支');await dlg('分支 2');await snap('regionProof');
    await cmd('dialogBack');await cmd('dialogBack');
    for(const label of ['初级','中级','高级','进阶','链']){await dlg(label)}
    await page.locator('#studySearch').fill('ALS');await snap('searchALS');await dlg('ALS-XY-Wing · 待定数组翼');await dlg('下一步');await snap('alsProof');
    await cmd('close');
    await cmd('new');await dlg('链与环');await dlg('Grouped AIC · 组交替推理链');await dlg('从完整题面开始');await clean();
    assert.equal((await state()).base.filter(Boolean).length,17);
    await cmd('hub');await dlg('选关与闯关');await dlg('深渊');await snap('abyssGrid');
    await dlg('第 1 关');await clean();assert.equal((await state()).info.level,7);
    await cmd('hub');await dlg('每日挑战');await dlg('第 6 题 · 深渊');await clean();assert((await state()).info.score>=1200);
    assert.deepEqual(issues,[]);console.log(width,'new tiers, bands, drills, rings, scans, proofs, lessons, daily and levels passed');
  }catch(e){await page.screenshot({path:'scratch/screens/tiers-fail'+width+'.png',fullPage:true});console.error(issues);throw e}
  finally{await page.close()}
 }
 }finally{await browser.close();server.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
