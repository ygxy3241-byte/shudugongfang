const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const S=require('../src/core'),C=require('../src/chain');
(async()=>{
 const srv=await require('./server')(),browser=await chromium.launch({executablePath:'/usr/bin/chromium',headless:true,args:['--no-sandbox']});
 const page=await browser.newPage({viewport:{width:1380,height:868},reducedMotion:'reduce'});
 const issues=[];page.on('pageerror',e=>issues.push(e.message));
 page.setDefaultTimeout(3500);await page.goto(srv.url);
 const state=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('sudoku.studio.v2')).game);
 const cmd=s=>page.locator('[data-act="'+s+'"]:visible').first().click();
 const cell=(i,d)=>page.locator('[data-i="'+i+'"]'+(d?' [data-d="'+d+'"]':''));
 const drag=async(i,d,j,e)=>{
   const a=await cell(i,d).boundingBox(),b=await cell(j,e).boundingBox();
   await page.mouse.move(a.x+a.width/2,a.y+a.height/2);await page.mouse.down();
   await page.mouse.move(b.x+b.width/2,b.y+b.height/2,{steps:14});await page.mouse.up();
 };
 const snap=name=>page.screenshot({path:'scratch/screens/'+name+'.png',fullPage:true});
 const key=s=>page.keyboard.press(s);
 try{
   await cmd('notes');await page.getByRole('button',{name:'开启自动候选',exact:true}).click();
   await cmd('sameCell');assert.equal(await page.locator('.common').count(),10);await snap('sameCell');
   await key('Shift+3');assert.equal(await page.locator('.common').count(),2);
   await cmd('lightClear');
   for(const d of S.table().nums)await cmd('light:'+d);
   // Small candidates use stronger shades than full-sized digits. Each
   // palette must independently give every visible digit a distinct color.
   for(const kind of ['cand','digit']){
     const entries=await page.locator('.'+kind+'.lit').evaluateAll(l=>l.map(el=>[el.dataset.d,getComputedStyle(el,'::before').backgroundColor]));
     const unique=new Map(entries);
     assert.equal(unique.size,kind==='cand'?9:new Set(S.sample.replaceAll('0','')).size);
     assert.equal(new Set(unique.values()).size,unique.size);
     assert(entries.every(([d,c])=>unique.get(d)===c&&c!=='rgba(0, 0, 0, 0)'));
   }
   await snap('allColors');
   await page.reload();assert.equal((await state()).high.length,9);await cmd('lightClear');
   await cmd('draw');
   for(const [j,type] of ['free','line','dash','arrow','dashed','circle','square'].entries()){
     await cmd('shape:'+type);await cmd('width:'+(j%3));await cmd('color:'+(j%5));
     await drag(9*j+1,0,9*j+6,0);
     const s=(await state()).strokes.at(-1);
     assert.equal(s.type,type);
     if(type==='free')assert.ok(s.points.length>=4);
   }
   await snap('seven');assert.equal((await state()).strokes.length,7);
   await cmd('clearDraw');assert.equal((await state()).strokes.length,0);await cmd('undo');assert.equal((await state()).strokes.length,7);
   await cmd('redo');assert.equal((await state()).strokes.length,0);
   await cmd('snap');await cmd('shape:arrow');await drag(0,0,16,0);
   assert.equal((await state()).strokes[0].snap,false);await cmd('clearDraw');await cmd('snap');
   await cmd('tool:cell');await drag(0,0,8,0);assert.equal(Object.keys((await state()).fills).length,9);
   await cmd('tool:note');await cmd('color:4');await cmd('digit:1');await cell(74).click();
   await cmd('tool:line');await drag(74,1,77,3);
   await cmd('light:1');await cmd('light:2');await cmd('fill');
   assert.equal(await page.locator('.lit.paint').count(),1);assert.ok((await state()).strokes.length===1);
   await page.reload();assert.equal(Object.keys((await state()).fills).length,9);await snap('layers');
   await cmd('draw');await cmd('clearDraw');
   await cmd('tool:chain');await cmd('digit:1');await cell(74).click();await cell(55,1).click();
   await cell(55,1).click();assert.equal((await state()).chain.length,1);
   await cell(55,1).click();await cell(55,2).click();await cell(74,2).click();
   const path=(await state()).chain;assert.deepEqual(path.map(p=>p.d),[1,1,2,2]);
   await cmd('chainApply');assert.match(await page.locator('#tools').innerText(),/C9/);
   await cmd('backReview');await cmd('truncate:1');await cmd('suggest');
   assert.deepEqual((await state()).chain.slice(0,2),path.slice(0,2));await snap('extended');
   await cmd('resetChain');await cmd('groups');await cmd('als');
   await cmd('suggest');const chain=(await state()).chain;assert.ok(chain.some(v=>v.via==='ALS'));
   await snap('alsChain');await cmd('resetChain');await cmd('groups');await cmd('als');
   await page.locator('#chainFilter').selectOption('same');await cmd('digit:1');await cell(74).click();await cell(55,1).click();
   assert.equal(await page.locator('.chain-mark').count(),5);
   await cmd('resetChain');await page.locator('#chainFilter').selectOption('all');
   await cmd('fill');await key('ArrowRight');await key('5');
   assert.equal((await state()).board[0],5);await key('Control+z');assert.equal((await state()).board[0],0);
   await key('Control+Shift+z');assert.equal((await state()).board[0],5);await key('Backspace');assert.equal((await state()).board[0],0);
   await key('n');await key('4');assert.equal((await state()).excluded[0],8);await key('n');await key('Control+z');
   await cmd('lightClear');
   const original=await state();
   await cmd('pause');const seconds=await page.locator('#timer').innerText();
   await page.waitForTimeout(1200);assert.equal(await page.locator('#timer').innerText(),seconds);
   await key('Escape');assert.equal((await state()).uid,original.uid);
   await cmd('more');await page.getByRole('button',{name:'显示完整答案',exact:true}).click();await cmd('dialogConfirm');
   assert.deepEqual((await state()).board,original.sol);
   await cmd('close');await cmd('replay');assert.equal((await state()).info.p,S.sample);
   assert.deepEqual(issues,[]);
   console.log('Advanced UI assertions passed.');
 }catch(e){await snap('advanced-fail');console.error(issues);throw e}
 finally{await browser.close();srv.close()}
})().catch(e=>{console.error(e);process.exit(1)})
