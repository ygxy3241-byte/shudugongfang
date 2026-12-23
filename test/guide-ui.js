/** Touch tests against the packaged HTML itself. No network or server required. */
const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs');
const html=fs.readFileSync('sudoku-workshop.html','utf8');
const puzzle='900800700080060050004003000800000020070020500000600001300900000010070005008004600';
const sizes=new Map([[320,640],[360,740],[390,844],[430,932],[768,1024],[844,390],[1100,760],[1440,900]]);
fs.mkdirSync('scratch/screens',{recursive:true});
(async()=>{
 const browser=await chromium.launch({executablePath:'/usr/bin/chromium',headless:true,args:['--no-sandbox']});
 try{
 for(const width of process.argv.slice(2).length?process.argv.slice(2).map(Number):[390,320,1440]){
  const height=sizes.get(width),touch=width<950;
  const page=await browser.newPage({offline:true,viewport:{width,height},isMobile:touch,hasTouch:touch,reducedMotion:'reduce'});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(4500);
  const press=l=>touch?l.tap():l.click();
  const cmd=id=>press(page.locator('[data-act="'+id+'"]:visible').first());
  const label=(s,inDialog=true)=>press((inDialog?page.locator('#dialog'):page).getByRole('button',{name:s,exact:true}).filter({visible:true}).first());
  const pos=i=>page.locator('[data-pos="'+i+'"]');
  const snap=async(name,save=true)=>{
    const bounds=await page.evaluate(()=>{
      const b=document.querySelector('.dialog-body'),a=document.querySelector('.guide-actions');
      return {x:document.documentElement.scrollWidth-innerWidth,y:document.documentElement.scrollHeight-innerHeight,d:b?b.scrollWidth-b.clientWidth:0,n:a?Math.ceil(a.getBoundingClientRect().bottom-innerHeight):null};
    });
    if(save)await page.screenshot({path:'scratch/screens/'+name+width+'.png',fullPage:true});
    assert(bounds.x<=1&&bounds.d<=1,name+' '+JSON.stringify(bounds));
    if(bounds.y>10||bounds.n>0)console.log('scroll',name,bounds);
  };
  const text=()=>page.locator('#tools').innerText();
  const load=async hash=>{await page.goto('about:blank'+hash);await page.setContent(html)};
  try{
    await load('#learn=chainmixed&example=4');
    await page.locator('.guide.in-lesson').waitFor();
    assert.match(await page.locator('#dialog').innerText(),/A5/);
    await snap('welcomeGuide');
    await label('下一步');await label('下一步');
    await label('为什么');await snap('guideModalWhy');await label('继续推理');
    await label('看结论');await snap('guideModalEnd');await label('完成推理');
    await label('上盘练习');assert.equal(await page.locator('.cand').count(),0);
    await press(pos('A5'));await cmd('pencil');await cmd('digit:1');
    assert.equal(await page.locator('.cand').count(),1);
    await cmd('light:4');await cmd('light:1');
    await cmd('hint');await snap('guideBegin');
    assert.equal(await page.locator('.cut').count(),0);
    assert.equal(await page.locator('[data-act=applyReview]').count(),0);
    await cmd('guideNext');await snap('guideAssume');
    await cmd('guideNext');await snap('guideStrong');
    const paints=await page.locator('#board .chain-mark').evaluateAll(els=>els.map(el=>getComputedStyle(el,'::after').backgroundColor));
    assert.equal(paints.length,2);assert.notEqual(paints[0],paints[1]);assert.match(await text(),/强链/);
    await press(pos('A5'));await snap('guideInspect');assert.match(await page.locator('#dialog').innerText(),/1、2、6/);await label('继续推理');
    await cmd('guideWhy');await snap('guideWhy');await label('继续推理');
    await cmd('guideQuiz');await label('能');await snap('guideSelf');assert.match(await page.locator('#dialog').innerText(),/再想一步/);
    await label('不能');await label('继续推理');assert.match(await page.locator('#status').innerText(),/0\/3/);
    await cmd('guideNext');await snap('guideWeak');assert.match(await text(),/弱链/);
    await cmd('guidePath');await snap('guidePath');assert.equal(await page.locator('#board .chain-mark').count(),3);
    await cmd('guideMenu');await snap('guideNav');await label('第 5 步 第 3 段');
    await cmd('guideNext');await cmd('guideNext');await snap('guideReason');
    await cmd('guideLast');await snap('guideEnd');assert.match(await text(),/A5 的 2/);
    assert.equal(await page.locator('.cand.cut').count(),1);
    await cmd('guideFirst');await cmd('backReview');
    assert.equal(await page.locator('.cand').count(),1);assert.equal(await page.locator('.watchnum.active').count(),2);
    await cmd('hint');await cmd('guideLast');await cmd('applyReview');
    assert.equal(await page.locator('.cand').count(),1);
    await cmd('undo');await cmd('hint');assert.match(await text(),/交替推理链/);await cmd('backReview');
    await cmd('more');await label('技巧库');await label('AIC Ring · 连续环');await label('上盘练习');await cmd('hint');
    await snap('guideRing');
    await cmd('proof');await label('反向推理');await label('下一步');await snap('guideReverse');await cmd('close');
    await cmd('guideMenu');await press(page.locator('.guide-item').filter({hasText:'闭环'}).last());await snap('guideClosed');
    await cmd('guideLast');await cmd('applyReview');await cmd('undo');assert.equal(await page.locator('.cand').count(),0);
    if(width===390||width===1440){
      await load('#p='+puzzle);await label('开始解题');await cmd('hint');
      await snap('guideNested');assert.match(await text(),/嵌套强制链/);
      await cmd('guideMenu');await press(page.locator('.guide-item').filter({hasText:'出现矛盾'}).first());await snap('guideConflict');
      assert.equal(await page.locator('.cell.simulated').count(),8);
      await cmd('guideNext');assert.equal(await page.locator('.cell.simulated').count(),4);
      await cmd('guideLast');await snap('guideDeepEnd');assert.equal(await page.locator('.cell.simulated').count(),0);
      await cmd('applyReview');assert.equal(await page.locator('.cand').count(),0);
      await cmd('hint');assert.match(await text(),/分支验证/);
      await cmd('guideNext');await cmd('guideExplore');await snap('guideExpand');
      await label('下一步');await label('下一步');await label('展开推演');await snap('guideExpand2');
      await label('返回上层');await label('上一级');await cmd('backReview');
      await cmd('undo');assert.equal(await page.locator('.digit').count(),23);
      await cmd('settings');await press(page.getByRole('switch',{name:'高级技巧分步讲解'}));await cmd('close');await cmd('hint');
      assert.equal(await page.locator('.guide').count(),0);await cmd('teach');await cmd('backReview');
    }
    assert.deepEqual(errors,[]);console.log(width,'guide OK');
  }catch(e){console.error(width,errors);await snap('guideError');throw e}
  finally{await page.close()}
 }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
