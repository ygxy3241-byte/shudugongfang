// Fresh install, number-first and cell-first entry, and saved games from the drawing-first release.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');

(async()=>{
 const server=await require('./server')();
 const browser=await chromium.launch({executablePath:'/usr/bin/chromium',headless:true,args:['--no-sandbox']});
 try{
  for(const [width,height] of [[390,844],[1366,768],[320,568]]){
    const mobile=width<900;
    const page=await browser.newPage({viewport:{width,height},hasTouch:mobile,isMobile:mobile,reducedMotion:'reduce'});
    page.setDefaultTimeout(4000);
    const errors=[];page.on('pageerror',e=>errors.push(e.message));
    const tap=el=>mobile?el.tap():el.click();
    const cmd=name=>tap(page.locator('[data-act="'+name+'"]:visible').first());
    const cell=pos=>tap(page.locator('[data-pos="'+pos+'"]'));
    const state=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('sudoku.studio.v2')).game);
    const shot=name=>page.screenshot({path:'scratch/screens/'+name+width+'.png',fullPage:true});
    const value=async(pos,d)=>assert.equal(await page.locator('[data-pos="'+pos+'"] .entered').innerText(),String(d));
    await page.goto(server.url);
    assert.equal((await state()).screen,'fill');
    assert.equal(await page.locator('.cand').count(),0);
    assert.equal(await page.locator('.keys .key:visible').count(),9);
    await cell('A1');assert.match(await page.locator('.entry-caption').innerText(),/A1/);
    await shot('choose-cell');
    await cmd('digit:5');await value('A1',5);await shot('entered');
    await cmd('light:5');await value('A1',5);assert.equal((await state()).mistakes,0);
    await cmd('erase');assert.equal((await state()).board[0],0);
    await page.keyboard.press('Escape');await cmd('digit:5');
    assert.equal((await state()).board[0],0);await cell('A1');await value('A1',5);
    await cell('A1');await cell('A1');assert.equal((await state()).selected,0);
    await cmd('quick');await cell('B1');await cmd('digit:1');await value('B1',1);
    await cmd('quick');await cmd('quick');await cmd('digit:9');
    await cell('C1');await cell('E2');await value('C1',9);await value('E2',9);
    assert.equal((await state()).quickDigit,9);
    await cmd('quick');await cmd('pencil');await cell('D1');await cmd('digit:4');
    assert.equal((await state()).notes[3],8);
    assert.equal(await page.locator('.cand').count(),1);
    await tap(page.locator('.exit-pencil'));await cmd('digit:7');await value('D1',7);
    await cmd('draw');await cmd('tool:cell');await cell('G4');
    await cmd('fill');await cell('F1');await page.keyboard.press('8');await value('F1',8);
    const before=await state();assert.equal(before.mistakes,0);
    assert.equal(Object.keys(before.fills).length,1);
    await page.addInitScript(()=>{
      if(sessionStorage.getItem('oldFixture'))return;
      const key='sudoku.studio.v2',data=JSON.parse(localStorage.getItem(key));
      delete data.game.entryVersion;
      Object.assign(data.game,{screen:'draw',pencil:true,quickDigit:4,selected:8});
      localStorage.setItem(key,JSON.stringify(data));sessionStorage.setItem('oldFixture','1');
    });
    await page.reload();const after=await state();
    assert.equal(after.screen,'fill');assert(!after.pencil&&!after.quickDigit);
    for(const k of ['uid','board','excluded','fills','notes','high'])assert.deepEqual(after[k],before[k]);
    await cell('H1');await cmd('digit:4');await value('H1',4);
    await cmd('undo');assert.equal((await state()).board[7],0);
    await cmd('draw');await page.reload();assert.equal((await state()).screen,'draw');
    await cmd('fill');await cell('H1');await cmd('digit:4');await value('H1',4);
    assert.deepEqual(errors,[]);
    console.log(width,'fresh, both input orders, quick, pencil, keyboard, migration, drawing and undo OK');
    await page.close();
  }
 }finally{await browser.close();server.close()}
})().catch(e=>{console.error(e);process.exit(1)});
