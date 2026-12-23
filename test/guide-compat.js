// Load a pre-guide backup, preserve pencil marks across teaching and undo, and
// exercise older summary actions and the optional no-guide setting offline.
const {chromium}=require('playwright'),fs=require('node:fs'),assert=require('node:assert/strict');
const html=fs.readFileSync('sudoku-workshop.html','utf8');
(async()=>{
 const browser=await chromium.launch({executablePath:'/usr/bin/chromium',headless:true,args:['--no-sandbox']});
 const page=await browser.newPage({viewport:{width:390,height:844},reducedMotion:'reduce',acceptDownloads:true,isMobile:true,hasTouch:true,offline:true});
 const errors=[];page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(5500);
 const tap=l=>l.first().tap();
 const act=s=>tap(page.locator('[data-act="'+s+'"]:visible'));
 const press=s=>tap(page.getByRole('button',{name:s,exact:true}).filter({visible:true}));
 const exportGame=async()=>{
   await act('settings');await press('本地数据与备份');
   const [download]=await Promise.all([page.waitForEvent('download'),press('导出当前进度')]);
   const saved=JSON.parse(fs.readFileSync(await download.path(),'utf8'));await act('close');return saved;
 };
 const load=async data=>{
   await page.locator('#dataFile').setInputFiles({name:'progress.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(data))});
   await press('确认恢复');
 };
 try{
  await page.setContent(html);
  await act('light:4');assert.equal(await page.locator('.cand').count(),0);
  await act('light:4');await act('pairs');await act('teach');await act('guideNext');await act('guideLast');
  await act('applyReview');assert.equal(await page.locator('.cand').count(),0);await act('undo');
  await act('draw');await act('tool:chain');await act('assume');await act('suggest');
  await act('chainApply');await act('teach');await act('guideLast');await act('applyReview');await act('undo');
  await act('resetChain');await act('fill');await act('more');await press('技巧库');await press('强弱链入门 · 跟盘学三段推理');
  await press('看结论');await press('完成推理');await press('上盘练习');
  await act('light:1');await act('light:2');await act('pencil');await tap(page.locator('[data-pos=A5]'));await act('digit:1');
  const old=await exportGame();delete old.prefs.guide;
  await act('new');await press('简单');await load(old);
  const before=await exportGame();
  assert.equal(before.prefs.guide,true);
  assert.equal(before.game.info.p,old.game.info.p);
  assert.equal(before.game.info.variant,3);
  assert.deepEqual(before.game.notes,old.game.notes);
  await act('hint');assert.equal(await page.locator('.guide').count(),1);
  await act('guideNext');await act('guideNext');await act('guideNext');await act('backReview');
  const after=await exportGame();
  assert.equal(after.game.hints,old.game.hints+1);
  const unchanged=(save)=>{for(const k of ['base','notes','board','excluded','auto','high','mistakes','pencil','strokes','paints'])assert.deepEqual(save.game[k],old.game[k],k)};
  unchanged(after);
  await act('more');await press('技巧扫描');await page.waitForFunction(()=>document.querySelector('#scanState')?.textContent.includes('可用'));
  await press('AIC · 交替推理链');assert.equal(await page.locator('.guide').count(),1);await act('rescan');await act('close');
  await act('hint');await act('guideLast');await act('applyReview');
  assert((await exportGame()).game.excluded[36]&2);
  await act('undo');unchanged(await exportGame());
  await act('settings');await tap(page.getByRole('switch',{name:'高级技巧分步讲解'}));await act('close');
  await act('hint');assert.equal(await page.locator('.guide').count(),0);await act('teach');await act('backReview');
  await act('pencil');await tap(page.locator('[data-pos=A5]'));await act('digit:1');
  assert.equal(await page.locator('[data-pos=A5] .digit').count(),1);
  assert.deepEqual(errors,[]);
  console.log('Old saves, settings, pairs, manual chain, scan, intro lesson, annotations, change/undo & original input OK');
 }catch(e){await page.screenshot({path:'scratch/compat-failure.png',fullPage:true});console.log(errors);throw e}
 finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
