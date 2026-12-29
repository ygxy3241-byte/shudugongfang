const {chromium}=require('playwright'),assert=require('node:assert/strict'),bank=require('../src/bank.json'),S=require('../src/core');
(async()=>{
 const srv=await require('./server')(),browser=await chromium.launch({executablePath:'/usr/bin/chromium',headless:true,args:['--no-sandbox']});
 try{
  const p=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,reducedMotion:'reduce'});
  const errors=[];p.on('pageerror',e=>errors.push(e.message));
  p.setDefaultTimeout(10000);
  const act=k=>p.locator('[data-act="'+k+'"]:visible').first().tap();
  const button=async s=>{
    try{await p.getByRole('button',{name:s,exact:true}).filter({visible:true}).first().tap()}
    catch(err){console.error('During',s,await p.locator('#dialog').innerText(),errors);await snap('special-error');throw err}
  };
  const state=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('sudoku.studio.v2')));
  const snap=name=>p.screenshot({path:'scratch/screens/'+name+'390.png',fullPage:true});
  await p.goto(srv.url);
  await act('new');await button('按分数');await button('只看 17 数');await button('1900 及以上');
  const high=(await state()).game;
  assert.equal(high.base.filter(Boolean).length,17);
  assert(high.info.score>=1900);assert.equal(high.info.band,1900);
  await act('more');await button('难度解析');await snap('highScore');
  await button('练习本题最难的一步');await button('从关键一步开始');
  const drill=(await state()).game;
  assert.equal(drill.info.origin,high.info.p);
  assert.equal(await p.locator('.cand').count(),0);
  await act('hint');await snap('hardest');await act('backReview');
  await act('settings');await button('本地数据与备份');
  const backup=await state();
  await p.locator('#dataFile').setInputFiles({name:'v3.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(backup))});
  await button('确认恢复');assert.deepEqual((await state()).game.excluded,drill.excluded);
  await act('more');await button('技巧库');
  await button('Forcing Chain · 强制链');
  await button('下一步');
  await button('逐步验证');
  for(let k=0;k<20&&!await p.locator('[aria-label="完成推理"]').count();k++)await button('下一步');
  assert.match(await p.locator('#dialog').innerText(),/出现矛盾/);await snap('contradiction');await button('完成推理');await act('close');
  await act('new');await button('新手练习');
  let first=(await state()).game;
  for(let i=0,n=0;i<81&&n<4;i++)if(!first.board[i]){
   const d=first.sol[i]===1?2:1;
   await p.locator('[data-i="'+i+'"]').tap();await act('digit:'+d);n++;
  }
  const g=(await state()).game;
  assert.equal(g.mistakes,4);assert(!g.defeated);await snap('unlimited');
  const legacy=await state();delete legacy.meta.catalog;delete legacy.prefs.autoOnStart;legacy.prefs.auto=true;
  const old='000070000900000400081603500006091000050000010000860320004309760002000003000080004';
  const info={id:'level-5-0',mode:'level',p:old,score:923,level:5,label:'极端 · 1',index:0};
  const saved={...legacy.game,info,base:S.array(old),board:S.array(old),sol:S.solve(old).solution,auto:false,mistakes:0,selected:-1,unlimited:false};
  const pos=saved.board.findIndex(x=>x===0);saved.notes[pos]=S.bit(saved.sol[pos]);
  legacy.meta.saved={[info.id]:saved};legacy.meta.recent=[info];legacy.meta.stars=[info];
  await p.addInitScript(data=>localStorage.setItem('sudoku.studio.v2',JSON.stringify(data)),legacy);
  await p.reload();
  const migrated=await state();
  assert(migrated.meta.saved['old-level-5-0']);assert(!migrated.meta.saved['level-5-0']);
  assert.equal(migrated.prefs.autoOnStart,false);
  await act('hub');await button('选关与闯关');await button('极端');await button('第 1 关');
  assert.equal((await state()).game.info.p,bank[5][0][0]);
  await act('hub');await button('历史与收藏');await button('收藏');await button('极端 · 1');
  const resumed=(await state()).game;
  assert.equal(resumed.info.p,old);assert.equal(resumed.info.score,672);assert.equal(resumed.notes[pos],saved.notes[pos]);assert.equal(await p.locator('.cand').count(),1);
  assert.deepEqual(errors,[]);console.log('1900+, drills, forced proof, no error cap and v2/v3 save migration OK');
 }finally{await browser.close();srv.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
