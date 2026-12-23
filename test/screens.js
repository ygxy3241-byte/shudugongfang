const {chromium}=require('playwright');
(async()=>{
 const browser=await chromium.launch({executablePath:'/usr/bin/chromium',headless:true,args:['--no-sandbox']});
 const srv=await require('./server')(),pg=await browser.newPage({viewport:{width:360,height:650},reducedMotion:'reduce'});
 pg.on('pageerror',e=>console.error(e));
 await pg.goto(srv.url);
 const nums=['320x568','360x640','366x700','375x667','390x720','375x812','390x844','414x896','430x932','480x800','576x1280','600x940','650x800','768x1024','820x1180','912x1368','896x414','844x390','740x360','1024x600','1024x768','1280x720','1366x768','1440x900','1536x864','1920x1080'];
 const sizes=process.argv.slice(2).length?process.argv.slice(2):nums;
 for(const arg of sizes){
   const [width,height]=arg.split('x').map(Number);
   await pg.setViewportSize({width,height});
   let stats=[];
   for(const tool of ['line','note','cell','chain','fill']){
     const info=await pg.evaluate(tool=>{
       const rect=sel=>document.querySelector(sel).getBoundingClientRect();
       const cmd=id=>[...document.querySelectorAll('[data-act="'+id+'"]')].find(e=>e.offsetWidth>0)?.click();
       if(tool==='fill')cmd('fill');
       else {cmd('draw');cmd('tool:'+tool);if(tool==='chain')cmd('suggest')}
       const b=rect('#board'),side=rect('#control');
       const snip=[...document.querySelectorAll('button')].filter(e=>e.offsetWidth&&e.clientWidth+2<e.scrollWidth).map(el=>el.dataset.act);
       return {size:Math.round(b.width),overflowX:document.documentElement.scrollWidth-innerWidth,overflowY:document.documentElement.scrollHeight-innerHeight,extra:Math.round(rect('#lightbox').bottom-innerHeight),snip};
     },tool);
     if(['line','chain'].includes(tool)&&['320x568','375x667','390x844','650x800','768x1024','844x390','1024x600','912x1368','1366x768','1920x1080'].includes(arg))
      await pg.screenshot({path:'scratch/screens/sweep-'+tool+arg+'.png',fullPage:true});
     stats.push(info);
   }
   console.log(arg,'board',stats[0].size,'x',Math.max(...stats.map(x=>x.overflowX)),'y',stats.map(x=>x.overflowY).join(','),'high',Math.max(...stats.map(x=>x.extra)),'clip',[...new Set(stats.flatMap(x=>x.snip))].join(','));
 }
 await browser.close();srv.close();
})().catch(e=>{console.error(e);process.exit(1)})
