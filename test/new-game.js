// Automatic notes belong to the current puzzle unless the new opt-in is set.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');

(async()=>{
 const server=await require('./server')();
 const browser=await chromium.launch({executablePath:'/usr/bin/chromium',headless:true,args:['--no-sandbox']});
 try{
  const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true,reducedMotion:'reduce'});
  page.setDefaultTimeout(5500);
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  const cmd=id=>page.locator('[data-act="'+id+'"]:visible').first().tap();
  const btn=name=>page.getByRole('button',{name,exact:true}).filter({visible:true}).first().tap();
  const state=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('sudoku.studio.v2')));
  const count=()=>page.locator('.cand').count();
  const empty=async()=>{
    const {game}=await state();
    assert.equal(game.auto,false);assert.ok(game.notes.every(v=>!v));
    assert.equal(await count(),0);
  };
  const next=async()=>{await cmd('new');await btn('新手练习')};
  const restart=async()=>{await cmd('more');await btn('重新开始本题');await cmd('dialogConfirm')};
  const toggle=async()=>{
    await cmd('settings');
    await page.getByRole('switch',{name:'新题自动标记候选数'}).tap();
    await cmd('close');
  };
  await page.goto(server.url);await empty();
  await cmd('notes');await btn('一键补全候选');
  assert.ok(await count()>100);
  const legacy=await state();
  assert.equal(legacy.game.auto,true);
  legacy.prefs.auto=true;delete legacy.prefs.autoOnStart;
  await page.addInitScript(data=>{
    if(!sessionStorage.getItem('legacyCase')){
      localStorage.setItem('sudoku.studio.v2',JSON.stringify(data));
      sessionStorage.setItem('legacyCase','1');
    }
  },legacy);
  const resumed=async()=>{
    const {prefs,game}=await state();
    assert.equal(game.uid,legacy.game.uid);assert.equal(game.auto,true);
    assert.equal(prefs.autoOnStart,false);assert.ok(await count()>100);
  };
  await page.reload();await resumed();
  await next();await empty();
  await cmd('notes');await btn('开启自动候选');assert.ok(await count()>0);
  await next();await empty();
  await cmd('notes');await btn('开启自动候选');await restart();await empty();
  await toggle();await empty();await page.reload();await empty();
  await next();assert.ok(await count()>0);
  await toggle();assert.ok(await count()>0);
  await next();await empty();
  await cmd('settings');await btn('本地数据与备份');
  await page.locator('#dataFile').setInputFiles({
    name:'old.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(legacy))
  });
  await btn('确认恢复');await resumed();
  await restart();await empty();
  await page.locator('[data-pos="B7"]').tap();await cmd('pencil');await cmd('digit:1');
  assert.equal(await count(),1);
  await page.reload();assert.equal(await count(),1);
  await next();await empty();
  assert.deepEqual(errors,[]);
  console.log('Default, per-game notes, opt-in, restart, legacy saves, manual notes and JSON backup OK');
 }finally{await browser.close();server.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
