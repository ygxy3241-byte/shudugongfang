/* Build a self-contained patch for an already signed APK. The target APK's
 * signature is part of the literal stream. No signing key is used here.
 * Usage: node android/make-update.js NEW.apk UPDATE.html OLD.apk [OLD2.apk ...]
 * Optional build dependencies: pako@1.0.11, hash.js@1.1.7. */
'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const crypto=require('node:crypto'),{createRequire}=require('node:module');
const pako=require('pako');
const read=f=>fs.readFileSync(f,'utf8');
const digest=b=>crypto.createHash('sha256').update(b).digest('hex');
const pack=b=>Buffer.from(pako.deflateRaw(b,{level:9}));
// Find the raw compressed entry even in a v2/v3 APK with a signing block.
function parse(file){
  const apk=fs.readFileSync(file),end=apk.lastIndexOf(Buffer.from('504b0506','hex'));
  assert(end>=0&&end+22+apk.readUInt16LE(end+20)===apk.length,'Invalid ZIP end');
  let pos=apk.readUInt32LE(end+16);
  for(let k=0;k<apk.readUInt16LE(end+10);k++){
    assert.equal(apk.readUInt32LE(pos),0x02014b50);
    const n=apk.readUInt16LE(pos+28),name=apk.toString('utf8',pos+46,pos+46+n);
    if(name==='assets/index.html'){
      const local=apk.readUInt32LE(pos+42),size=apk.readUInt32LE(pos+20);
      assert.equal(apk.readUInt32LE(local),0x04034b50);
      assert.equal(apk.readUInt16LE(pos+10),8,'Game asset must be DEFLATE-compressed');
      const off=local+30+apk.readUInt16LE(local+26)+apk.readUInt16LE(local+28);
      const raw=apk.subarray(off,off+size),html=Buffer.from(pako.inflateRaw(raw));
      assert.equal(html.length,apk.readUInt32LE(pos+24));
      return {apk,html,raw,off,size,hash:digest(apk)};
    }
    pos+=46+n+apk.readUInt16LE(pos+30)+apk.readUInt16LE(pos+32);
  }
  throw Error('No assets/index.html in '+file);
}
// Build one literal stream shared by all the compatible source versions.
// Index the shortest base so long sections added by newer releases can be skipped.
function diff(old,target){
  const ref=old.reduce((a,b)=>a.length<=b.length?a:b),index=new Map(),token=24;
  for(let i=0;i<=ref.length-token;i+=16)index.set(ref.toString('latin1',i,i+token),i);
  const chunks=[],ops=[];
  let source=0,literalStart=0;
  for(let i=0;i<=target.length-token;){
    const start=index.get(target.toString('latin1',i,i+token));
    if(start==null){i++;continue}
    const needle=target.subarray(i,i+token);
    const offsets=old.map(base=>base===ref?start:base.indexOf(needle));
    if(offsets.includes(-1)){i++;continue}
    let span=token,back=0;
    for(const [k,base] of old.entries()){
      const off=offsets[k],cap=k?span:Math.min(target.length-i,base.length-off);
      let j=token;
      while(j+1024<=cap&&target.subarray(i+j,i+j+1024).equals(base.subarray(off+j,off+j+1024)))j+=1024;
      while(j<cap&&target[i+j]===base[off+j])j++;
      span=j;
    }
    while(i-back>literalStart&&old.every((b,k)=>offsets[k]>back&&b[offsets[k]-1-back]===target[i-1-back]))back++;
    if(i-back>literalStart){
      const chunk=target.subarray(literalStart,i-back);
      ops.push([chunk.length]);chunks.push(chunk);
    }
    source+=span+back;
    ops.push([span+back,...offsets.map(o=>o-back)]);
    literalStart=i+=span;
  }
  if(literalStart<target.length){
    const chunk=target.subarray(literalStart);chunks.push(chunk);ops.push([chunk.length]);
  }
  const bytes=Buffer.concat(chunks);
  assert.equal(source+bytes.length,target.length);
  for(const [k,base]of old.entries()){
    let offset=0;
    const rebuilt=Buffer.concat(ops.map(([n,...positions])=>{
      if(positions.length)return base.subarray(positions[k],positions[k]+n);
      offset+=n;return bytes.subarray(offset-n,offset);
    }));
    assert.deepEqual(rebuilt,target);
  }
  console.log('Uncompressed game data',target.length,'reused',source,'inserted',bytes.length,'operations',ops.length);
  return {ops,bytes};
}
// Keep a small SHA-256 fallback for Android content: URLs without Web Crypto.
// Bundle only the browser modules and their original licenses, without eval.
function libraries(){
  const at=lib=>path.dirname(require.resolve(lib+'/package.json'));
  const pa=at('pako'),ha=at('hash.js'),local=createRequire(require.resolve('hash.js'));
  const libRoot=lib=>path.dirname(local.resolve(lib+'/package.json'));
  const modules=[
    ['minimalistic-assert',local.resolve('minimalistic-assert')],
    ['inherits',local.resolve('inherits/inherits_browser')],
    ['utils',path.join(ha,'lib/hash/utils.js')],
    ['common',path.join(ha,'lib/hash/common.js')],
    ['shaCommon',path.join(ha,'lib/hash/sha/common.js')],
    ['sha256',path.join(ha,'lib/hash/sha/256.js')]
  ];
  const bundled=modules.map(([name,src])=>{
    const js=read(src).replaceAll("'../utils'","'utils'").replaceAll("'./utils'","'utils'")
      .replaceAll("'../common'","'common'").replaceAll("'./common'","'shaCommon'");
    return 'add('+JSON.stringify(name)+',function(require,module,exports){\n'+js+'\n});';
  }).join('\n');
  const notices=[
    'pako '+require('pako/package.json').version,read(path.join(pa,'LICENSE')),
    read(path.join(pa,'lib/zlib/deflate.js')).split('var utils')[0],
    'hash.js '+require('hash.js/package.json').version,read(path.join(ha,'README.md')).split('#### LICENSE').at(-1),
    'minimalistic-assert',read(path.join(libRoot('minimalistic-assert'),'LICENSE')),
    'inherits',read(path.join(libRoot('inherits'),'LICENSE'))
  ].join('\n');
  assert(!notices.includes('*/'));
  const payload='/*\n'+notices+'\n*/\n'+read(path.join(pa,'dist/pako.min.js'))+
    '\nconst sha256Offline=(()=>{const libs={};function add(id,fn){const m={exports:{}};fn(key=>libs[key],m,m.exports);libs[id]=m.exports}\n'+
    bundled+'\nreturn libs.sha256;})();';
  assert(!/<\/script/i.test(payload));
  return payload;
}
function main([file,output,...inputs]){
  assert(inputs.length&&output.endsWith('.html'),'Specify new.apk update.html old.apk [old2.apk ...]');
  const full=parse(file),sources=inputs.map(parse),bases=[];
  // The browser must be able to reproduce the signed bytes exactly.
  assert.deepEqual(pack(full.html),full.raw,'Unexpected deflate variant');
  const usable=sources.map(({apk,html,hash,off,size},i)=>{
    let v=bases.findIndex(b=>b.equals(html));
    if(v===-1){v=bases.length;bases.push(html)}
    const version=path.basename(inputs[i]).match(/\d+\.\d+\.\d+(?:-personal)?/)?.[0];
    assert(version,'Include the source version in each filename');
    return {name:version.replace('-personal',' 个人版'),hash,off,size,v,length:apk.length};
  });
  const {ops,bytes}=diff(bases,full.html);
  const version=read(path.join(__dirname,'AndroidManifest.xml')).match(/android:versionName="([0-9.]+)"/)[1];
  const encode=b=>pack(b).toString('base64');
  const delta={version,hash:full.hash,sources:usable,total:full.apk.length,plain:full.html.length,
    off:full.off,compressed:full.size,
    ops:encode(Buffer.from(JSON.stringify(ops))),
    data:encode(Buffer.concat([full.apk.subarray(0,full.off),bytes,full.apk.subarray(full.off+full.size)]))};
  const page=read(path.join(__dirname,'update-template.html'))
    .replace('/* LIBRARIES */',()=>libraries())
    .replace('/* DELTA */',()=>JSON.stringify(delta))
    .replaceAll('@@VERSION@@',version).replaceAll('@@SIZE@@',Math.ceil(full.apk.length/1024))
    .replace('@@INPUTS@@',()=>usable.map(s=>s.name).join('、'));
  assert(Buffer.byteLength(page)<full.apk.length,'No size benefit over the full installer');
  fs.writeFileSync(output,page);
  console.log('Built',output,Buffer.byteLength(page),'bytes,',(100-100*Buffer.byteLength(page)/full.apk.length).toFixed(1)+'% smaller than full APK');
  console.log('Sources:',usable.map(s=>s.name).join(', '),'Target',version,full.hash);
}
if(require.main===module)main(process.argv.slice(2));
module.exports={parse,diff};
