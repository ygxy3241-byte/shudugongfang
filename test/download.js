const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
(async()=>{
 const srv=await require('./server')();
 const browser=await chromium.launch({executablePath:'/usr/bin/chromium',headless:true,args:['--no-sandbox']});
 try{
   const page=await browser.newPage({viewport:{width:1280,height:800},reducedMotion:'reduce'});
   const errors=[];page.on('pageerror',e=>errors.push(e.message));
   await page.goto(srv.url);
   const click=async(name)=>page.getByRole('button',{name,exact:true}).filter({visible:true}).first().click({timeout:3000});
   await click('设置');await click('本地数据与备份');
   const [download]=await Promise.all([page.waitForEvent('download',{timeout:3500}),click('下载离线 HTML')]);
   const filename='scratch/downloaded.html';
   await download.saveAs(filename);
   const bytes=fs.readFileSync(filename);
   assert.ok(bytes.equals(fs.readFileSync('sudoku-workshop.html')));
   assert.ok(bytes.equals(fs.readFileSync('public/index.html')));
   // Simulate an offline single document with all subresource requests rejected.
   const pc=await browser.newContext({offline:true,viewport:{width:390,height:844},hasTouch:true,isMobile:true,reducedMotion:'reduce'});
   const trial=await pc.newPage();
   trial.on('pageerror',e=>errors.push(e.message));
   trial.on('request',req=>{if(!req.url().startsWith('data:')&&!req.url().startsWith('blob:'))errors.push(req.url())});
   await trial.setContent(bytes.toString(),{waitUntil:'load'});
   assert.equal(await trial.locator('.cell').count(),81);
   assert.equal(await trial.locator('.cand').count(),0);
   await trial.locator('[data-act="light:4"]').tap();
   assert.equal(await trial.locator('.cand').count(),0);
   assert.equal(await trial.locator('.watchnum.active').count(),3);
   await trial.locator('[data-act="light:4"]').tap();await trial.locator('[data-act=pairs]:visible').first().tap();
   await trial.locator('[data-act=applyReview]').tap();
   assert.equal(await trial.locator('.cand').count(),0);
   await trial.locator('[data-act=notes]').tap();
   await trial.getByRole('button',{name:'开启自动候选',exact:true}).tap();
   assert.equal(await trial.locator('[data-pos=B7] .cand').count(),2);
   await trial.locator('[data-act=undo]').tap();
   assert.equal(await trial.locator('.cand').count(),0);
   await trial.locator('[data-act=undo]').tap();
   await trial.locator('[data-act=notes]').tap();
   await trial.getByRole('button',{name:'开启自动候选',exact:true}).tap();
   assert.equal(await trial.locator('[data-pos=B7] .cand').count(),6);
   assert.equal(await trial.locator('#board').getAttribute('data-mode'),'fill');
   await trial.locator('[data-pos=A1]').tap();await trial.locator('[data-act="digit:5"]').tap();
   assert.equal(await trial.locator('[data-pos=A1] .digit').innerText(),'5');
   await trial.locator('[data-act=notes]').tap();
   await trial.getByRole('button',{name:'清空全部笔记',exact:true}).tap();
   await trial.locator('[data-act="light:5"]').tap();
   assert.equal(await trial.locator('.cand').count(),0);
   assert.equal(await trial.locator('[data-pos=A1] .digit.lit').count(),1);
   assert.deepEqual(errors,[]);
   console.log('Offline copy passed',bytes.length,'bytes, downloaded filename',download.suggestedFilename());
 }finally{srv.close();await browser.close()}
})().catch(e=>{console.error(e);process.exit(1)})
