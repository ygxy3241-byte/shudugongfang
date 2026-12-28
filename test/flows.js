const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const S=require('../src/core'),fs=require('node:fs'),path=require('node:path');
(async ()=>{
 const server=await require('./server')(),b=await chromium.launch({executablePath:'/usr/bin/chromium',headless:true,args:['--no-sandbox']});
 const width=Number(process.argv[2]||390),mobile=width<900,height=mobile?844:900;
 const page=await b.newPage({viewport:{width,height},hasTouch:mobile,isMobile:mobile,deviceScaleFactor:1,reducedMotion:'reduce'});
 const violations=[];
 page.on('pageerror',e=>{console.error(e);violations.push(e.message)});
 page.on('response',r=>{if(!r.url().startsWith('blob:'+server.url)&&!r.url().startsWith(server.url)&&!r.url().startsWith('data:'))violations.push(r.url())});
 page.setDefaultTimeout(4500);
 const label=name=>page.getByRole('button',{name,exact:true}).filter({visible:true}).first();
 const tap=async el=>{if(mobile)await el.tap();else await el.click()};
 const ctl=id=>page.locator('[data-act="'+id+'"]:visible').first();
 const click=async id=>tap(ctl(id)),doLabel=async name=>tap(label(name));
 const state=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('sudoku.studio.v2')));
 const game=async()=>(await state()).game;
 const cleanStart=async()=>{
   assert.equal((await game()).auto,false);
   assert.equal(await page.locator('.cand').count(),0);
 };
 const snap=async name=>page.screenshot({path:'scratch/screens/'+name+width+'.png',fullPage:true});
 const title=()=>page.locator('#dialogTitle').innerText();
 const text=()=>page.locator('#dialog').innerText();
 const dialogButton=async name=>tap(page.locator('#dialog button[aria-label="'+name+'"]').first());
 const close=()=>click('close');
 const getTo=async(name)=>{
   if(await page.locator('dialog').isVisible())await close();
   if(['daily','study','levels','stats','editor'].includes(name)){
     if(!mobile&&name!=='editor')await click(name);
     else{await click('hub');await dialogButton({daily:'每日挑战',study:'技巧库',levels:'选关与闯关',stats:'数据统计',editor:'自定义题目'}[name])}
   }else if(name==='more'){if(mobile&&await ctl('fill').isVisible())await click('fill');await click('more')}
   else await click(name);
 };
 async function download(label,filename){
   const [dl]=await Promise.all([page.waitForEvent('download'),dialogButton(label)]);
   await dl.saveAs('scratch/'+filename);return fs.statSync('scratch/'+filename).size;
 }
 try{
   await page.goto(server.url);
   await cleanStart();
   await snap('first');
   await getTo('settings');await snap('settings');await dialogButton('主题配色');await dialogButton('夜幕');
   await dialogButton('完成');await snap('dark');
   await click('theme');await dialogButton('素白');await close();
   console.log('themes ok');
   await getTo('daily');await snap('daily');await dialogButton('第 1 题 · 简单');
   await cleanStart();
   const today=await game();assert.equal(today.info.mode,'daily');await getTo('daily');await dialogButton('前一天');await dialogButton('第 1 题 · 简单');
   assert.notEqual((await game()).info.p,today.info.p);
   await getTo('daily');await dialogButton('第 1 题 · 简单');assert.equal((await game()).uid,today.uid);
   console.log('daily ok');
   await getTo('levels');await snap('levels');await dialogButton('自由选关');await dialogButton('专家');await snap('levelpicker');
   await dialogButton('下一页');await dialogButton('第 56 关');assert.equal((await game()).info.index,55);
   await cleanStart();
   await getTo('levels');await dialogButton('段位晋级');await dialogButton('数独启蒙');
   assert.equal(await label('第 2 关').isDisabled(),true);await dialogButton('第 1 关');
   assert.equal((await game()).info.mode,'rank');
   await cleanStart();
   await getTo('levels');await dialogButton('六宫格');await tap(page.locator('#dialog .tile[aria-label=六宫格]'));await dialogButton('第 1 关');
   assert.equal(await page.locator('.cell').count(),36);await snap('six');
   await cleanStart();
   const six=await game();
   const moves=six.board.map((d,i)=>d?null:[i,six.sol[i]]).filter(Boolean);
   for(const [i,d] of moves){await tap(page.locator('[data-i="'+i+'"]'));await click('digit:'+d)}
   await snap('won');assert.equal((await game()).done,true);assert.equal((await state()).stats,undefined);
   assert.equal((await state()).meta.stats.length,1);
   await dialogButton('下一题');assert.equal((await game()).info.index,1);
   await cleanStart();
   await getTo('stats');await snap('stats');assert.match(await text(),/零失误/);
   console.log('rank, levels, 6x6 solved, stats ok');
   await getTo('study');await snap('study');
   await dialogButton('高级');await dialogButton('隐性数对');await snap('lesson');
   await dialogButton('下一步');await dialogButton('下一步');await snap('lesson2');
   assert.match(await text(),/B7/);await dialogButton('上一级');await dialogButton('链');await dialogButton('ALS Chain · 待定数组链');await dialogButton('下一步');await snap('als');
   await dialogButton('上一步');await dialogButton('上盘练习');assert.equal((await game()).info.lessonId,'chainals');await cleanStart();await click('hint');
   assert.match(await page.locator('#tools').innerText(),/ALS/);await click('backReview');await cleanStart();
   await getTo('study');await dialogButton('技巧测验');
   for(let i=0;i<5;i++){
     await tap(page.locator('.dialog-body .row button').first());
     if(i===1)await snap('quiz');
     await dialogButton(i===4?'查看成绩':'下一题');
   }
   assert.equal(await title(),'测验完成');
   console.log('lessons, quiz ok');
   await getTo('editor');await snap('editor');
   const field=page.locator('#pasteField');
   await field.fill('11'+'0'.repeat(79));await dialogButton('检查题面');assert.match(await text(),/重复/);
   await field.fill('1'+'0'.repeat(80));await dialogButton('开始解题');assert.match(await text(),/多个解/);
   const uns='4'+S.sample.slice(1);
   assert.equal(S.solve(uns).count,0);await field.fill(uns);await dialogButton('检查题面');assert.match(await text(),/无解/);
   await field.fill(S.sample.replaceAll('0','.'));await dialogButton('检查题面');assert.match(await text(),/唯一解/);await snap('valid');
   await dialogButton('开始解题');assert.equal((await game()).info.p,S.sample);
   console.log('import validation ok');
   await cleanStart();await click('pencil');
   await tap(page.locator('[data-pos=A1]'));await click('digit:4');
   assert.equal((await game()).notes[0],8);await click('digit:4');assert.equal((await game()).notes[0],0);
   await click('light:4');assert.equal(await page.locator('[data-pos=A1] .lit').count(),0);
   await click('pencil');await click('notes');await dialogButton('一键补全候选');
   assert.equal(await page.locator('[data-pos=A1] .lit').count(),1);
   await click('lightClear');
   await click('quick');await click('digit:5');await tap(page.locator('[data-pos=A1]'));assert.equal((await game()).board[0],5);
   await click('undo');await click('quick');await tap(page.locator('[data-pos=A1]'));
   await click('digit:4');assert.equal((await game()).mistakes,1);
   await click('digit:8');await click('digit:9');assert.equal((await game()).defeated,true);
   await dialogButton('继续解题');assert.equal((await game()).unlimited,true);await click('erase');await click('light:1');await click('light:2');
   console.log('manual, automatic and quick input, errors ok');
   await getTo('more');await snap('more');await dialogButton('收藏本题');
   await getTo('more');await dialogButton('分享题目');await snap('share');
   const size=await download('保存带标记的盘面图','export'+width+'.png');assert.ok(size>10000);
   await close();await click('settings');await dialogButton('本地数据与备份');const fname='backup'+width+'.json';
   assert.ok((await download('导出当前进度',fname))>1000);
   await close();await getTo('new');await dialogButton('新手练习');assert.notEqual((await game()).info.p,S.sample);
   await cleanStart();
   await click('settings');await dialogButton('本地数据与备份');
   await page.locator('#dataFile').setInputFiles('scratch/'+fname);
   await dialogButton('确认恢复');assert.equal((await game()).info.p,S.sample);assert.equal((await state()).meta.stars.length,1);
   console.log('export, restore ok');
   await getTo('editor');await page.locator('#photoFile').setInputFiles('scratch/export'+width+'.png');await label('校对完毕').waitFor();
   await dialogButton('调整四角');await snap('crop');await dialogButton('识别数字');
   await label('校对完毕').waitFor();await snap('checkPhoto');await dialogButton('校对完毕');
   await label('开始解题').waitFor();await snap('ocr');
   const read=await page.locator('.edit-cell').evaluateAll(cells=>cells.map(c=>c.textContent||'0').join(''));
   console.log('ocr read',read,Array.from(read).filter((d,i)=>d!==S.sample[i]).length);
   await page.keyboard.press('Escape');
   assert.deepEqual(violations,[]);
   assert.equal(read,S.sample);console.log('all flows ok',width);
 }catch(e){
   await snap('flowfailed');
   console.log((await page.locator('#dialog').innerText({timeout:500}).catch(()=>'' )).slice(0,450));
   throw e;
 }finally{await b.close();server.close()}
})().catch(e=>{console.error(e);process.exit(1)})
