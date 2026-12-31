// Exercise the same WebView origin with the actual packaged old and new pages.
// Only Android itself establishes whether an APK can replace an installed one.
const {chromium}=require('playwright'),{parse}=require('../android/make-update'),S=require('../src/core');
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const [target='Sudoku.apk',...inputs]=process.argv.slice(2),sources=inputs.length?inputs:
 ['../Sudoku-1.0.6.apk','../Sudoku-1.0.5.apk','../Sudoku-1.0.5-personal.apk','../Sudoku-1.0.4-personal.apk','../Sudoku-1.0.3.apk'];
const dir='scratch/qa107',origin="https://appassets.androidplatform.net/index.html";
const newer=parse(target).html;
fs.mkdirSync(dir,{recursive:true});
(async()=>{
 const browser=await chromium.launch({executablePath:'/usr/bin/chromium',headless:true,args:['--no-sandbox']});
 try{
  for(const old of sources){
   const name=path.basename(old),p=await browser.newPage({offline:true,isMobile:true,hasTouch:true,viewport:{width:390,height:844},reducedMotion:'reduce'}),errors=[];
   let doc=parse(old).html;
   p.setDefaultTimeout(15000);p.setDefaultNavigationTimeout(60000);p.on('pageerror',e=>errors.push(e.message));
   await p.route('**/*',r=>{if(r.request().url()===origin)return r.fulfill({body:doc,contentType:'text/html; charset=utf-8',headers:{'Cache-Control':'no-store'}});errors.push(r.request().url());return r.abort()});
   const tap=s=>p.locator(s).first().tap(),cmd=id=>tap('[data-act="'+id+'"]:visible'),cell=i=>tap('[data-i="'+i+'"]');
   const press=label=>p.locator('#dialog').getByRole('button',{name:label,exact:true}).first().tap();
   const state=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('sudoku.studio.v2')));
   const back=()=>p.evaluate(()=>window.androidBack());
   try{
     await p.goto(origin);
     const {game:g}=await state(),empty=S.table().cells.filter(i=>!g.board[i]);
     assert(!g.auto);await cell(empty[0]);await cmd('digit:'+g.sol[empty[0]]);
     await cmd('pencil');await cell(empty[1]);
     const digits=S.digits[S.candidates((await state()).game.board)[empty[1]]].slice(0,3);
     for(const d of digits)await cmd('digit:'+d);
     await cmd('lightClear');for(const d of digits.slice(0,2))await cmd('light:'+d);
     await cmd('draw');await cmd('tool:note');await cmd('color:2');await cmd('digit:'+digits[0]);await cell(empty[1]);
     await cmd('tool:cell');await cmd('color:3');await cell(empty[3]);
     await cmd('tool:line');await cmd('shape:arrow');await cmd('snap');
     const from=await p.locator('[data-i="29"]').boundingBox(),to=await p.locator('[data-i="33"]').boundingBox();
     await p.mouse.move(from.x+12,from.y+9);await p.mouse.down();await p.mouse.move(to.x+11,to.y+23,{steps:8});await p.mouse.up();
     await p.evaluate(()=>window.saveSudoku());
     const before=await state();
     assert.equal(before.game.board[empty[0]],g.sol[empty[0]]);
     assert.equal(before.game.strokes.length,1);assert.equal(Object.keys(before.game.paints).length,1);
     assert.equal(Object.keys(before.game.fills).length,1);assert.deepEqual(S.digits[before.game.notes[empty[1]]],digits);
     assert(before.undo.length>=5);assert.equal(before.v,2);
     doc=newer;await p.reload();
     const current=await state();
     for(const key of ['meta','prefs','undo','redo'])assert.deepEqual(current[key],before[key],key);
     const result={...current.game,elapsed:before.game.elapsed};
     assert.deepEqual(result,before.game);
     assert(current.game.elapsed>=before.game.elapsed);
     await cmd('undo');assert.equal((await state()).game.strokes.length,0);
     await cmd('redo');assert.deepEqual((await state()).game.strokes,before.game.strokes);
     await cmd('tool:chain');await cmd('shapeMenu');assert(await back());
     assert(!await p.locator('#dialog').isVisible());assert(await back());assert.equal((await state()).game.screen,'fill');
     if(!(await state()).game.pencil)await cmd('pencil');
     await cell(empty[1]);
     assert.deepEqual(await p.locator('.key.active').evaluateAll(nodes=>nodes.map(el=>Number(el.dataset.act.split(':')[1]))),digits);
     await cmd('new');await press('困难');
     const fresh=await state();assert(!fresh.game.auto);assert.equal(await p.locator('.cand').count(),0);
     assert.equal(fresh.meta.saved[g.info.id].uid,before.game.uid);
     await cmd('settings');await press('本地数据与备份');
     await p.locator('#dataFile').setInputFiles({name:'old-save.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(before))});
     await press('确认恢复');
     const restored=(await state()).game;
     for(const key of ['board','notes','high','fills','paints','strokes','excluded','info'])assert.deepEqual(restored[key],before.game[key]);
     await cmd('fill');await cmd('more');await press('技巧库');await press('链与环辨析');
     assert(await p.locator('.chain-diagram').count()===3);assert.deepEqual(errors,[]);
     console.log('Retained filled cells, notes, highlights, drawings, undo, preferences, old backup and Android back events',name);
   }catch(e){console.error(name,errors);await p.screenshot({path:dir+'/upgrade-fail.png',fullPage:true});throw e}
   finally{await p.close()}
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
