const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs');
const {fixture}=require('./photo-fixture');
(async()=>{
 const b=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox']});
 const p=await b.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,reducedMotion:'reduce'});
 p.setDefaultTimeout(6000);
 fs.mkdirSync('scratch/layout',{recursive:true});
 const sizes=[[320,568],[360,640],[390,844],[430,930],[540,720],[576,1280],[768,1024],[844,390],[640,360],[1440,900],[1366,650]];
 const errors=[],issues=[];
 p.on('pageerror',e=>errors.push(e.message));
 await p.route('http://localhost:3211/',r=>r.fulfill({path:process.argv[2]||'public/index.html',contentType:'text/html; charset=utf-8'}));
 try{
  await p.goto('http://localhost:3211/');
  await p.locator('[data-act=hub]:visible').first().tap();
  await p.locator('#dialog [aria-label=自定义题目]').tap();
  const sweep=async stage=>{
    for(const [width,height] of sizes){
      await p.setViewportSize({width,height});
      await p.evaluate(async dark=>{
        document.documentElement.dataset.theme=dark?'night':'paper';
        await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
      },width===430);
      const result=await p.evaluate(()=>{
        const dlg=document.querySelector('dialog'),body=dlg.querySelector('.dialog-body');
        const header=dlg.querySelector('h2'),headSpan=document.createRange();headSpan.selectNodeContents(header);
        const title=headSpan.getBoundingClientRect(),crop=document.querySelector('.photo-crop')?.getBoundingClientRect();
        const image=document.querySelector('#photoBoard')?.getBoundingClientRect(),d=dlg.getBoundingClientRect();
        return {x:Math.max(body.scrollWidth-body.clientWidth,dlg.scrollWidth-dlg.clientWidth,Math.round(d.right-innerWidth)),
          overflow:Math.max(0,body.scrollHeight-body.clientHeight),overlap:!!crop&&crop.left<title.right-1,board:image?.width,top:d.top,bottom:d.bottom};
      });
      if(result.x>1||stage!=='editor'&&result.overflow>1||result.overlap||result.top<0||result.bottom>height+1)issues.push({stage,width,height,...result});
      if([320,430,844,640,576,1366].includes(width))await p.screenshot({path:'scratch/layout/'+stage+width+'.png'});
    }
  };
  await sweep('editor');await p.locator('#photoFile').setInputFiles(await fixture(p));
  await p.locator('#photoBoard').waitFor();await sweep('review');
  await p.locator('[data-photo-cell="28"]').tap();await sweep('edit');
  await p.locator('[data-photo-key="9"]').tap();await sweep('conflict');
  console.log('tested',sizes.length*4,'views',JSON.stringify(issues));
  assert.deepEqual(issues,[]);assert.deepEqual(errors,[]);
 }finally{await b.close()}
})().catch(e=>{console.error(e.message);process.exitCode=1})
