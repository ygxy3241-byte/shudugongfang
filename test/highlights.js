// Selecting a highlight can change colors and the overlap count, never the notes.
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
(async()=>{
  const server=await require('./server')();
  const browser=await chromium.launch({executablePath:'/usr/bin/chromium',headless:true,args:['--no-sandbox']});
  try{
    for(const mobile of [true,false]){
      const width=mobile?390:1440,height=mobile?844:900;
      const page=await browser.newPage({viewport:{width,height},hasTouch:mobile,isMobile:mobile,reducedMotion:'reduce'});
      const errors=[];
      page.on('pageerror',e=>errors.push(e.message));
      page.setDefaultTimeout(3500);
      await page.goto(server.url);
      const tap=loc=>mobile?loc.tap():loc.click();
      const click=id=>tap(page.locator('[data-act="'+id+'"]:visible').first());
      const cell=pos=>tap(page.locator('[data-pos="'+pos+'"]'));
      const pick=async name=>{await click('notes');await tap(page.getByRole('button',{name,exact:true}))};
      const visible=(sel='.cand')=>page.locator(sel).evaluateAll(nodes=>nodes.map(n=>n.closest('.cell').dataset.pos+'-'+n.dataset.d));
      const content=()=>page.evaluate(()=>{
        const {game,undo,redo}=JSON.parse(localStorage.getItem('sudoku.studio.v2'));
        const {board,notes,auto,excluded}=game;
        return {board,notes,auto,excluded,undo:undo.length,redo:redo.length};
      });
      const overlap=async n=>assert.equal(await page.locator('.overlap').innerText(),'同格 '+n);
      assert.equal(await page.locator('#board').getAttribute('data-mode'),'fill');
      await click('lightClear');await pick('清空全部笔记');
      assert.equal((await visible()).length,0);
      const blank=await content();
      await click('light:1');await click('light:2');
      assert.equal((await visible()).length,0,'Selecting 1 and 2 revealed new candidates in an empty notebook');
      assert.equal((await visible('.digit.lit')).length,5);
      await overlap(0);await click('sameCell');
      assert.equal(await page.locator('.common').count(),0);
      assert.deepEqual(await content(),blank);
      await page.screenshot({path:'scratch/screens/no-notes'+width+'.png'});
      await click('draw');
      for(const tool of ['line','cell','note','chain']){
        await click('tool:'+tool);
        if(tool==='note'||tool==='chain')await click('digit:2');
        await click('light:3');await click('light:3');
        assert.equal((await visible()).length,0,tool+' revealed hidden candidates');
        await overlap(0);
      }
      await click('fill');assert.deepEqual(await content(),blank);
      await click('pencil');await cell('B7');await click('digit:1');await click('digit:2');
      await cell('I7');await click('digit:2');await click('digit:6');await click('pencil');
      await cell('A1');await click('digit:5');
      const manual=await content(),written=['B7-1','B7-2','I7-2','I7-6'];
      await overlap(1);assert.equal(await page.locator('.common').getAttribute('data-pos'),'B7');
      assert.deepEqual(await visible(),written);
      assert.deepEqual(await visible('.cand.lit'),written.slice(0,3));
      await page.keyboard.press('Shift+5');
      assert.deepEqual(await visible(),written);await overlap(0);
      assert.deepEqual(await visible('.entered.lit'),['A1-5']);
      await click('light:5');await page.reload();
      assert.deepEqual(await content(),manual);assert.deepEqual(await visible(),written);
      await overlap(1);await page.screenshot({path:'scratch/screens/handwritten'+width+'.png'});
      await click('draw');await click('tool:note');await click('digit:1');
      await click('light:6');assert.deepEqual(await visible(),written);
      await click('light:6');await cell('C9');
      assert.deepEqual(await visible(),written,'Painting should not introduce a hidden candidate');
      await click('tool:chain');await click('digit:1');await overlap(1);
      assert.deepEqual(await visible(),written);
      await cell('B7');
      assert.equal(await page.locator('[data-pos=C9] .chain-mark[data-d="1"]').count(),1);
      await click('undo');assert.deepEqual(await visible(),written);
      await click('fill');
      await click('lightClear');assert.deepEqual(await visible(),written);
      await cell('F8');assert.deepEqual(await visible('.cand.single-lit'),['B7-1']);
      await click('digit:2');assert.deepEqual(await visible('.cand.single-lit'),['B7-2','I7-2']);
      await click('digit:2');await click('light:1');await click('light:2');
      await pick('一键补全候选');
      const auto=await visible();assert(auto.length>100);
      await click('lightClear');assert.deepEqual(await visible(),auto);
      await click('pencil');await cell('B7');await click('digit:1');
      const reduced=await visible();assert(!reduced.includes('B7-1'));
      await click('light:1');await click('light:2');
      assert.deepEqual(await visible(),reduced);
      assert.deepEqual(await visible('.cand.lit'),reduced.filter(s=>/-(1|2)$/.test(s)));
      await pick('清空全部笔记');assert.equal((await visible()).length,0);await overlap(0);
      await click('undo');assert.deepEqual(await visible(),reduced);
      assert.deepEqual(errors,[]);console.log(width,'blank, partial, existing digits, overlap, automatic and removed candidates OK');
      await page.close();
    }
  }finally{await browser.close();server.close()}
})().catch(e=>{console.error(e);process.exit(1)});
