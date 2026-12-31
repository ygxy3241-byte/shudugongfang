// Validate the shipped offline update page, including WebView's fallback
// (a local content: URL may have no WebCrypto). Compare every signed byte.
const {chromium}=require('playwright'),fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const version=fs.readFileSync('android/AndroidManifest.xml','utf8').match(/android:versionName="([^"]+)"/)[1];
const [pageFile='../Sudoku-'+version+'-update.html',targetFile='Sudoku.apk',...inputs]=process.argv.slice(2);
const sources=inputs.length?inputs:['../Sudoku-1.0.6.apk','../Sudoku-1.0.5.apk','../Sudoku-1.0.5-personal.apk','../Sudoku-1.0.4-personal.apk'];
const dir='scratch/qa107',result=fs.readFileSync(targetFile);
fs.mkdirSync(dir,{recursive:true});
(async()=>{
 const browser=await chromium.launch({executablePath:'/usr/bin/chromium',headless:true,args:['--no-sandbox']});
 try{
  for(const w of [390,320,960]){
   const url=(w===320?'http':'https')+'://sudoku.test/update.html',touch=w<900;
   const p=await browser.newPage({offline:true,acceptDownloads:true,isMobile:touch,hasTouch:touch,viewport:{width:w,height:w===320?640:844},colorScheme:w===320?'dark':'light'});
   const errors=[];
   p.setDefaultTimeout(60000);p.on('pageerror',e=>errors.push(e.message));p.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
   await p.route('**/*',r=>{if(r.request().url()===url)return r.fulfill({contentType:'text/html; charset=utf-8',path:pageFile});errors.push(r.request().url());return r.abort()});
   const choose=file=>p.locator('#file').setInputFiles(file);
   const tap=selector=>touch?p.locator(selector).tap():p.locator(selector).click();
   const snap=async label=>{
     assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
     await p.screenshot({path:dir+'/update-'+label+'-'+w+'.png',fullPage:true});
   };
   try{
    await p.goto(url);await snap('start');
    assert.equal(await p.evaluate(()=>!!globalThis.crypto?.subtle),w!==320);
    for(const src of sources){
     await choose(src);await p.waitForSelector('#save:visible,#status[data-state=bad]');
     assert(await p.locator('#save').isVisible(),await p.locator('#status').innerText());
     assert.match(await p.locator('#status').innerText(),/通过校验/);
     const [download]=await Promise.all([p.waitForEvent('download'),tap('#save')]);
     assert.equal(download.suggestedFilename(),'Sudoku-'+version+'.apk');
     assert(result.equals(fs.readFileSync(await download.path())),src);
     if(src===sources[0])await snap('ready');
     await tap('#reset');
     console.log(w,path.basename(src),'reconstructed byte-for-byte',result.length);
    }
    for(const buffer of [Buffer.from('bad'),Buffer.from(fs.readFileSync(sources[0]))]){
      if(buffer.length>500)buffer[450]^=1;
      await choose({name:'Sudoku-1.0.5.apk',mimeType:'application/vnd.android.package-archive',buffer});
      await p.waitForSelector('#status[data-state=bad]');assert(await p.locator('#save').isHidden());
    }
    await choose(targetFile);await p.waitForSelector('#status[data-state=ok]');
    assert.match(await p.locator('#status').innerText(),/已经是/);assert(await p.locator('#save').isHidden());
    assert.deepEqual(errors,[]);console.log('Mismatched, modified and current packages handled safely',w);
   }catch(e){console.error(errors);await snap('failure');throw e}
   finally{await p.close()}
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
