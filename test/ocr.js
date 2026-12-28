const {chromium}=require('playwright');
const assert=require("node:assert/strict");const S=require('../src/core'),bank=require('../src/bank.json');
const path=require('node:path');
(async()=>{
 const server=await require('./server')(),b=await chromium.launch({executablePath:'/usr/bin/chromium',headless:true,args:['--no-sandbox']});
 const page=await b.newPage({viewport:{width:1280,height:940},reducedMotion:'reduce'});
 await page.goto(server.url);
 await page.addScriptTag({content:require("fs").readFileSync("src/core.js","utf8").replace("const Sudoku","window.core")});
 const source=require("fs").readFileSync("src/reader.js","utf8");
 await page.addScriptTag({content:'window.OCR=(()=>{const {table,range}=window.core;const clamp=(v,a,b)=>Math.max(a,Math.min(v,b));const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);'+source.slice(source.indexOf('const Reader='))+'return Reader})()'});
 const original=async(name,expected=S.sample)=>{
   await page.locator('#photoFile').evaluate(el=>el.replaceWith(el.cloneNode(true)));
   await page.locator('#photoFile').setInputFiles('scratch/screens/'+name+'.png');
   const res=await page.evaluate(async n=>{
     const f=document.querySelector('#photoFile').files[0],img=new Image();img.src=URL.createObjectURL(f);await img.decode();
     const c=document.createElement('canvas');c.width=img.width;c.height=img.height;
     const ctx=c.getContext('2d');ctx.drawImage(img,0,0);const gray=OCR.grayscale(ctx.getImageData(0,0,c.width,c.height)),quad=OCR.locate(gray,c.width,c.height,n);
     return {quad,...OCR.read({canvas:c,gray,quad,n})};
   },Math.sqrt(expected.length));
   const txt=res.board.join(''),err=res.board.map((d,i)=>d===+expected[i]?null:i).filter(v=>v!==null);
   console.log(name,err.length,"errors");assert.deepEqual(err,[]);
 };
 for(const name of ['first390','first1440','dark390','arrow576','cell576','note576','chain576','chain1366','fill1366','high390','1440x900','360x740'])await original(name);
 await original('six390',bank[6][0][0]);
 for(const font of ['Arial','system-ui','Georgia','monospace','Noto Sans CJK SC']){
  for(const mode of [0,1,2]){
    const answer=bank[1][148][0],res=await page.evaluate(({answer,font,mode})=>{
      const c=document.createElement('canvas');c.width=940;c.height=1300;
      const ctx=c.getContext('2d'),gr=ctx.createLinearGradient(0,0,1200,1000);gr.addColorStop(0,'#fffbf8');gr.addColorStop(1,'#aba9aa');ctx.fillStyle=mode===2?gr:'white';ctx.fillRect(0,0,c.width,c.height);
      ctx.fillStyle='#222';ctx.font='bold 34px Arial';ctx.fillText('Sudoku  123',70,93);
      ctx.translate(470,620);if(mode===1)ctx.rotate(.11);if(mode===2)ctx.transform(.91,-.045,.08,1,0,0);ctx.translate(-360,-360);
      ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='500 56px '+font;
      for(let i=0;i<81;i++)if(+answer[i])ctx.fillText(answer[i],(i%9+.5)*80,(Math.floor(i/9)+.5)*80);
      for(let i=0;i<=9;i++){
        ctx.lineWidth=i%3===0?4:1.4;ctx.strokeStyle=i%3===0?'#18191a':'#717579';ctx.beginPath();
        ctx.moveTo(i*80,0);ctx.lineTo(i*80,720);ctx.moveTo(0,80*i);ctx.lineTo(720,80*i);ctx.stroke()
      }
      const gray=OCR.grayscale(ctx.getImageData(0,0,c.width,c.height)),quad=OCR.locate(gray,c.width,c.height,9);
      return {quad,...OCR.read({canvas:c,gray,quad,n:9})};
    },{answer,font,mode});
    const e=res.board.map((d,i)=>d===+answer[i]?null:i).filter(v=>v!==null);
    console.log(font,mode,e.length,'errors');assert.deepEqual(e,[]);
  }
 }
 const {fixture,puzzle}=require('./photo-fixture');
 for(const font of [45,41,39,38,37,36,35,34,33,32,31,30,28]){
   const f=await fixture(page,{size:470,font});
   const name='compact-'+font;
   require('node:fs').writeFileSync('scratch/screens/'+name+'.png',f.buffer);
   await original(name,puzzle);
 }
 await b.close();server.close();
})().catch(e=>{console.error(e);process.exit(1)})
