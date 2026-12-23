const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const S=require('../src/core'),bank=require('../src/bank.json');
const {bit}=S;
(async()=>{
 const server=await require('./server')(), b=await chromium.launch({executablePath:'/usr/bin/chromium',headless:true,args:['--no-sandbox']});
 const errors=[];
 for(const [w,h] of [[390,844],[1366,840],[576,1280]]){
  const mobile=w<=900, page=await b.newPage({viewport:{width:w,height:h},hasTouch:mobile,isMobile:mobile});
  page.setDefaultTimeout(3500);
  page.on('pageerror',e=>{errors.push(e.message);console.error(e)});
  await page.goto(server.url);
  if(process.env.DEBUGDRAW){
    page.on('console',m=>console.log(m.text()));
    await page.evaluate(()=>{for(const name of ['click','touchstart','touchend','pointerdown','pointerup'])document.addEventListener(name,e=>console.log(e.type,e.target?.closest('button')?.dataset?.act,e.target?.id,JSON.parse(localStorage.getItem('sudoku.studio.v2')).game.strokes.length),true)});
  }
  const board=page.locator('#board'),find=id=>page.locator('[data-act="'+id+'"]:visible').first();
  const grid=await board.boundingBox();
  const cell=(p,d)=>page.locator('[data-pos="'+p+'"]'+(d?' [data-d="'+d+'"]':''));
  const tap=async el=>{if(mobile)await el.tap();else await el.click();await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r()))));};
  const click=async id=>tap(find(id));
  const game=async()=>page.evaluate(()=>JSON.parse(localStorage.getItem('sudoku.studio.v2')).game);
  const snap=async tag=>page.screenshot({path:'scratch/screens/'+tag+w+'.png',fullPage:true});
  const draw=async(a,d,c,e)=>{
    const start=await cell(a,d).boundingBox(),end=await cell(c,e).boundingBox();
    const p={x:start.x+start.width/2,y:start.y+start.height/2},q={x:end.x+end.width/2,y:end.y+end.height/2};
    if(mobile){
      const session=await page.context().newCDPSession(page);
      const touch=(type,points)=>session.send('Input.dispatchTouchEvent',{type,touchPoints:points});
      await touch('touchStart',[p]);
      for(let j=1;j<=8;j++)await touch('touchMove',[{x:p.x+(q.x-p.x)*j/8,y:p.y+(q.y-p.y)*j/8}]);
      await touch('touchEnd',[]);await session.detach();
    }else{
      await page.mouse.move(p.x,p.y);await page.mouse.down();await page.mouse.move(q.x,q.y,{steps:12});await page.mouse.up();
    }
  };
  try{
    assert.equal(await page.locator('.cell').count(),81);
    assert.equal(await page.locator('.cand').count(),0);
    await click('notes');await tap(page.getByRole('button',{name:'开启自动候选',exact:true}));
    for(const d of [1,2]){
      const mask=S.candidates(S.array(S.sample)),qt=mask.filter(m=>m&bit(d)).length;
      assert.equal(await page.locator('.cand.lit[data-d="'+d+'"]').count(),qt);
      assert.equal(await page.locator('.digit.lit[data-d="'+d+'"]').count(),S.array(S.sample).filter(v=>v===d).length);
    }
    await click('light:3');await click('light:2');await click('light:8');
    assert.deepEqual((await game()).high,[1,3,8]);await snap('high');
    await click('lightClear');assert.equal(await page.locator('.lit').count(),0);
    await click('light:1');await click('draw');await draw('C9',1,'F9',3);
    let s=await game();assert.equal(s.strokes.length,1);
    assert.equal(s.strokes[0].a.i,74);assert.equal(s.strokes[0].a.d,1);assert.equal(s.strokes[0].b.i,77);assert.equal(s.strokes[0].b.d,3);
    await snap('arrow');await draw('C9',1,'F9',3);
    assert.match(await page.locator('#marks').innerHTML(),/Q/);
    await click('undo');assert.equal((await game()).strokes.length,1);
    await page.reload();assert.equal(await page.locator('#marks circle').count(),1);
    await click('clearDraw');await click('tool:note');await tap(cell('C9'));await click('color:1');await tap(cell('B7'));
    assert.equal(await page.locator('.cand.paint').count(),2);await snap('note');
    await tap(cell('B7'));assert.equal(await page.locator('.cand.paint').count(),1);
    await click('clearDraw');await click('tool:cell');await click('color:0');await tap(cell('B7'));await click('color:1');await tap(cell('C9'));
    assert.equal(Object.keys((await game()).fills).length,2);await snap('cell');
    await click('clearDraw');await click('tool:chain');await click('digit:1');await tap(cell('C9'));await tap(cell('B7',1));
    const chain=(await game()).chain;
    assert.equal(chain.length,2);assert.equal(chain[0].a[0],74);assert.equal(chain[1].a[0],55);
    assert.equal(await page.locator('.chain-mark').count(),10);await snap('chain');
    await click('resetChain');await click('suggest');assert.ok((await game()).chain.length>2);
    await click('chainApply');await snap('chainExplanation');await click('backReview');
    await click('clearDraw');await click('light:2');await click('pairs');await snap('pair');
    assert.match(await page.locator('#tools').innerText(),/B7、I7/);
    await click('nextReview');assert.match(await page.locator('#tools').innerText(),/B7、C9/);
    await click('applyReview');assert.deepEqual(S.digits[S.candidates((await game()).board,(await game()).excluded)[74]],[1,2]);
    await click('undo');assert.equal((await game()).excluded[74],0);
    await click('fill');await snap('fill');await tap(cell('A1'));await click('digit:5');assert.equal((await game()).board[0],5);
    await click('erase');assert.equal((await game()).board[0],0);
    await click('pencil');await tap(cell('B1'));await click('digit:4');assert.equal((await game()).excluded[1],8);
    await click('undo');await click('pencil');await click('hint');await snap('hint');await click('applyReview');
    assert.equal((await game()).board[67],5);await click('pause');assert.ok(await page.locator('#shade').isVisible());
    await click('pause');await click('hub');await snap('hub');await click('close');
    await click('settings');await snap('settings');await click('close');
    await click('new');await snap('new');await click('close');
    assert.equal(errors.length,0);
    console.log('ok',w,grid);
  }catch(e){console.log('size',w);await snap('failed');throw e}
  await page.close();
 }
 await b.close();server.close();
})().catch(e=>{console.error(e);process.exit(1)})
