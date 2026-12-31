// No runtime or build dependencies outside Node. Keep CommonJS adapters for tests only.
const fs=require('node:fs');
const get=name=>fs.readFileSync('src/'+name,'utf8');
const asBrowser=code=>code
  .replace(/^if\(typeof module!=='undefined'&&module\.exports\).*$/gm,'')
  .replace("...(typeof module!=='undefined'&&module.exports?[require('./core'),require('./chain'),require('./logic')]:[Sudoku,Chains,Logic])","Sudoku,Chains,Logic")
  .replace("...(typeof module!=='undefined'&&module.exports?[require('./core'),require('./logic')]:[Sudoku,Logic])","Sudoku,Logic")
  .replace("typeof module!=='undefined'&&module.exports?require('./advanced'):Advanced","Advanced")
  .replace("typeof module!=='undefined'&&module.exports?require('./patterns'):Patterns","Patterns")
  .replace("typeof module!=='undefined'&&module.exports?require('./core'):Sudoku","Sudoku")
  .replace("...(typeof module!=='undefined'&&module.exports?[require('./core'),require('./chain')]:[Sudoku,Chains])","Sudoku,Chains");
const join=names=>names.map(name=>asBrowser(get(name))).join('\n');
// Append new boards after all original slots, including those reserved for ranks.
const bank=JSON.parse(get('bank.json')),trails=JSON.parse(get('trails.json'));
const originalSizes=bank.map(tier=>tier.length);
const packs=JSON.parse(get('focus.json'));
// Old drill IDs packed a tier and a three-digit index into a single integer.
for(const id in packs)packs[id]=packs[id].map(code=>[Math.floor(code/1000),code%1000]);
const {coeff}=require('./src/logic');
for(const [tier,entries] of Object.entries(JSON.parse(get('extra.json')))){
  const k=Number(tier);
  for(const [p,score,row] of entries){
    const i=bank[k].length;
    bank[k].push([p,score]);
    trails.rows[k].push(row);
    const used=new Set(row.slice(1).map(step=>trails.names[step[0]]));
    for(const id of used)if(coeff[id]>=6.1)(packs[id]??=[]).push([k,i]);
  }
}
const scripts=[
  join(['core.js','chain.js','patterns.js','advanced.js','logic.js','rating.js','coach.js','icons.js']),
  'const {trails,packs,bank,originalSizes}='+JSON.stringify({trails,packs,bank,originalSizes})+',examples='+get('examples.json')+';',
  'for(const [skill,items] of Object.entries('+get('chain-drills.json')+'))(packs[skill]??=[]).push(...items);',
  'const appVersion='+JSON.stringify(fs.readFileSync('android/AndroidManifest.xml','utf8').match(/android:versionName="([^"]+)"/)[1])+
    ',readingData='+get('reading.json')+';',
  join(['game.js','drawing.js','render.js','menus.js','practice.js','study.js','chain-ui.js','tutor.js','reader.js','photo.js','reading.js','borders.js','input.js'])
].join('\n');
const appIcon='data:image/svg+xml;base64,'+Buffer.from(get('logo.svg')).toString('base64');
const html=get('shell.html').replace('<!--STYLE-->',()=>get('style.css')).replace('<!--SCRIPTS-->',()=>scripts).replaceAll('<!--APP_ICON-->',appIcon);
if(/<\/script|require\(|module\.exports/i.test(scripts))throw Error('Unexpected HTML or module import in bundle');
new Function(scripts);
fs.mkdirSync('public',{recursive:true});
fs.writeFileSync('public/index.html',html);
fs.writeFileSync('sudoku-workshop.html',html);
console.log('Offline HTML built · '+(Buffer.byteLength(html)/1024).toFixed(1)+' KiB');
