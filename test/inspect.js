const {chromium}=require('playwright');
const path=require('node:path');
(async ()=>{
 const server=await require('./server')(); const b=await chromium.launch({executablePath:'/usr/bin/chromium',headless:true,args:['--no-sandbox']});
 const sizes=process.argv.slice(2).length?process.argv.slice(2):['1440x900','390x844','576x1280','1280x720','360x740','1024x768'];
 for(const size of sizes){
  const [width,height]=size.split('x').map(Number);
  const page=await b.newPage({viewport:{width,height},deviceScaleFactor:1,hasTouch:width<=860});
  page.on('pageerror',e=>{console.error(e);process.exitCode=1});
  await page.goto(server.url);
  await page.evaluate(()=>document.fonts.ready);
  console.log(size,await page.evaluate(()=>[document.body.scrollWidth,document.body.scrollHeight,...['#board','#control','#tools','#lightbox','#actions'].map(s=>{const {x,y,width,height}=document.querySelector(s).getBoundingClientRect();return [x,y,width,height].map(Math.round)})]));
  await page.screenshot({path:'scratch/screens/'+size+'.png',fullPage:true});
  await page.close();
 }
 await b.close();server.close();
})().catch(e=>{console.error(e);process.exit(1)});
