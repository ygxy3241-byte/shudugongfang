// Run after node build.js. Pass two extracted APK assets to also verify updates.
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const [prior,current]=process.argv.slice(2);
const ranks=['启蒙','新秀','之星','奇才','达人','专家','宗师'];
const levels=[0,1,2,3,4,5,7], offsets=[0,500,500,500,500,550,100,700];
const bank=require('../src/bank.json');
const extra=require('../src/extra.json');
(async()=>{
 const b=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox']});
 try{
  const p=await b.newPage({viewport:{width:360,height:760},hasTouch:true,isMobile:true,reducedMotion:'reduce'});
  p.setDefaultTimeout(5000);
  const errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  let path=prior||'public/index.html';
  await p.route('http://localhost:8080/',r=>r.fulfill({path,contentType:'text/html; charset=utf-8'}));
  await p.goto('http://localhost:8080/');
  const tap=name=>p.getByRole('button',{name,exact:true}).first().tap();
  const cmd=id=>p.locator('[data-act="'+id+'"]:visible').first().tap();
  const cell=pos=>p.locator('[data-pos="'+pos+'"]').tap();
  const state=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('sudoku.studio.v2')));
  const open=async()=>{await cmd('hub');await tap('选关与闯关')};
  if(prior){
   await open();await tap('深渊');await tap('第 1 关');
   let {game:g}=await state();const positions=g.board.map((v,i)=>v?-1:i).filter(i=>i>=0);
   const select=i=>cell('ABCDEFGHI'[i%9]+(1+Math.floor(i/9)));
   await select(positions[0]);await cmd('digit:'+g.sol[positions[0]]);
   await cmd('pencil');await select(positions[1]);await cmd('digit:'+g.sol[positions[1]]);
   await cmd('draw');await cmd('tool:cell');await select(positions[2]);await cmd('fill');
   const before=await state();
   assert(before.game.board[positions[0]]&&before.game.notes[positions[1]]&&Object.keys(before.game.fills).length);
   path=current||'public/index.html';await p.reload();
   const after=await state();
   for(const k of ['board','notes','fills','excluded','high','info','uid'])assert.deepEqual(after.game[k],before.game[k],k);
   assert.deepEqual(after.meta,before.meta);assert.deepEqual(after.prefs,before.prefs);
   console.log('Saved user data survived upgrade:',after.game.info.id);
  }
  for(let i=6;i>=0;i--){
   await open();await tap('段位晋级');await tap('数独'+ranks[i]);
   assert(await p.getByRole('button',{name:'第 2 关',exact:true}).isDisabled());
   await tap('开始第 1 关');const {game,meta}=await state();
   assert.equal(game.info.id,'rank-'+i+'-0');assert.equal(game.info.p,bank[levels[i]][offsets[levels[i]]][0]);
   assert.equal(game.auto,false);assert.deepEqual(meta.done,{});
  }
  console.log('All 7 first levels playable without previous ranks, no false completions');
  for(const [k,tier] of [[4,'专家'],[5,'极端'],[7,'深渊']]){
   await open();await tap(tier);await tap('查看新增');
   await tap('第 '+(offsets[k]+1)+' 关');
   assert.equal((await state()).game.info.p,extra[k][0][0]);
   await open();await tap(tier);
   const last=offsets[k]+extra[k].length;
   await p.selectOption('#levelPage',String(last/50-1));await tap('第 '+last+' 关');
   const {game:g}=await state();
   assert.equal(g.info.p,extra[k].at(-1)[0]);assert.equal(g.info.score,extra[k].at(-1)[1]);
   await cmd('more');await tap('难度解析');await cmd('close');
  }
  await cmd('new');await tap('按分数');await tap('只看 17 数');await tap('800 – 899');
  const g=(await state()).game;
  assert.equal(g.base.filter(Boolean).length,17);assert(g.info.score>=800&&g.info.score<900);
  await cmd('new');await tap('按分数');await tap('2100 及以上');
  assert((await state()).game.info.score>=2100);
  if(prior){
   await open();await tap('深渊');await tap('第 1 关');
   const {game:g}=await state();
   assert(g.notes.some(Boolean)&&Object.keys(g.fills).length&&g.board.filter(Boolean).length>g.base.filter(Boolean).length);
  }
  assert.deepEqual(errors,[]);
  console.log('First and last new levels, rating, 17 givens, highest band and resume passed');
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
