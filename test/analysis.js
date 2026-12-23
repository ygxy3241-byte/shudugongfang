// Verify chain starts on both polarities and annotations across tool changes and exported files.
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const S=require('../src/core'),C=require('../src/chain');
const fs=require('node:fs');
const masks=S.candidates(S.array(S.sample)),sol=S.solve(S.sample).solution;
for(const mode of ['mixed','group','x','als']){
  const opts={startTrue:true,groups:mode==='group',als:mode==='als',digit:1};
  const loop=C.find(masks,mode,13,null,opts);
  assert(loop.cycle);
  assert(C.equal(loop.path[0],loop.path.at(-1)));
  assert(!loop.path[1].strong);
  assert(loop.cuts.every(([i,d])=>sol[i]!==d));
  for(let end=1;end<loop.path.length;end++){
    const prefix=loop.path.slice(0,end);
    assert(C.moves(prefix,masks,opts).some(v=>C.equal(v,loop.path[end])));
    const ext=C.find(masks,mode,13,prefix[0],{...opts,prefix});
    assert(ext?.cycle);
    assert.deepEqual(ext.path.slice(0,end),prefix);
  }
}
console.log('Chain assumption tests passed.');
(async()=>{
  const srv=await require('./server')();
  const browser=await chromium.launch({executablePath:'/usr/bin/chromium',headless:true,args:['--no-sandbox']});
  try{
    for(const [width,height] of [[390,844],[1440,900]]){
      const mobile=width===390;
      const page=await browser.newPage({viewport:{width,height},hasTouch:mobile,isMobile:mobile,reducedMotion:'reduce'});
      page.setDefaultTimeout(5000);
      const errors=[];page.on('pageerror',e=>errors.push(e.message));
      await page.goto(srv.url);
      const tap=locator=>mobile?locator.tap():locator.click();
      const cmd=s=>tap(page.locator('[data-act="'+s+'"]:visible').first());
      const button=name=>tap(page.getByRole('button',{name,exact:true}));
      const cell=(i,d)=>page.locator('[data-i="'+i+'"]'+(d?' [data-d="'+d+'"]':''));
      const state=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('sudoku.studio.v2')).game);
      const save=name=>page.screenshot({path:'scratch/screens/'+name+width+'.png',fullPage:true});
      await cmd('notes');await button('开启自动候选');
      await cmd('sameCell');await save('both');
      await cmd('draw');await cmd('tool:chain');await save('chainEmpty');
      await cmd('assume');await cmd('suggest');
      const g=await state();
      assert(g.opts.startTrue);assert.equal(g.chain.length,4);
      assert.deepEqual(g.chain.map(v=>[v.a[0],v.d]),[[13,3],[22,3],[23,3],[13,3]]);
      assert.equal(await page.locator('.cut').count(),1);await save('weakLoop');
      await cmd('chainApply');assert.match(await page.locator('#tools').innerText(),/起点必为假/);
      await cmd('applyReview');assert((await state()).excluded[13]&4);
      await cmd('undo');assert.equal((await state()).chain.length,4);
      await cmd('tool:line');assert.equal(await page.locator('.cut').count(),1);
      await cmd('tool:cell');assert.equal(await page.locator('.chain-mark').count(),3);
      await cmd('fill');assert.equal(await page.locator('.cut').count(),1);
      await cmd('more');await button('分享题目');
      // The manual-copy fallback must keep the correct visible string selected.
      await page.evaluate(()=>{
        Object.defineProperty(navigator,'clipboard',{value:null,configurable:true});
        document.execCommand=()=>false;
      });
      await button('复制本页题目链接');assert.equal(await page.locator('#shareText').inputValue(),srv.url+'#p='+S.sample);
      await button('复制题面码');assert.equal(await page.locator('#shareText').inputValue(),S.sample);
      const download=page.waitForEvent('download');await button('保存带标记的盘面图');
      const f='scratch/annotations'+width+'.png';
      await (await download).saveAs(f);
      // The saved image should include the frame of B7 and the elimination in E2(3).
      const pixels=await page.evaluate(async base64=>{
        const img=new Image();img.src='data:image/png;base64,'+base64;await img.decode();
        const c=document.createElement('canvas');c.width=c.height=img.width;
        const ctx=c.getContext('2d');ctx.drawImage(img,0,0);
        const count=(x,y,w,h,test)=>{
          const p=ctx.getImageData(58+x,58+y,w,h).data;
          let n=0;for(let j=0;j<p.length;j+=4)if(test(...p.subarray(j,j+3)))n++;
          return n;
        };
        return {w:c.width,frame:count(160,960,12,160,(r,g,b)=>b>185&&g>50&&g<160&&r<80),
          cut:count(744,164,43,43,(r,g,b)=>r>170&&g<100&&b<140)};
      },fs.readFileSync(f).toString('base64'));
      assert.equal(pixels.w,1556);assert(pixels.frame>200,JSON.stringify(pixels));assert(pixels.cut>30,JSON.stringify(pixels));
      await cmd('close');await cmd('draw');await cmd('tool:chain');await cmd('resetChain');await cmd('assume');
      await cmd('lightClear');await cmd('digit:1');
      const highlight=await cell(74,1).evaluate(el=>{const s=getComputedStyle(el,'::before');return [s.content,s.backgroundColor]});
      assert.notEqual(highlight[0],'none');assert.notEqual(highlight[1],'rgba(0, 0, 0, 0)');
      await tap(cell(74));await tap(cell(55,1));await cmd('tool:note');
      assert.equal(await page.locator('.chain-mark').count(),2);
      assert.equal(await page.locator('#marks path').count(),1);
      await cmd('clearDraw');assert.equal(await page.locator('.chain-mark').count(),0);
      assert.deepEqual(errors,[]);console.log('Chain and export OK',width,pixels);await page.close();
    }
  }finally{await browser.close();srv.close()}
})().catch(e=>{console.error(e);process.exit(1)})
