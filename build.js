// No runtime or build dependencies outside Node. Keep CommonJS adapters for tests only.
const fs=require('node:fs');
const get=name=>fs.readFileSync('src/'+name,'utf8');
const asBrowser=code=>code
  .replace(/^if\(typeof module!=='undefined'&&module\.exports\).*$/gm,'')
  .replace("...(typeof module!=='undefined'&&module.exports?[require('./core'),require('./chain'),require('./logic')]:[Sudoku,Chains,Logic])","Sudoku,Chains,Logic")
  .replace("...(typeof module!=='undefined'&&module.exports?[require('./core'),require('./logic')]:[Sudoku,Logic])","Sudoku,Logic")
  .replace("typeof module!=='undefined'&&module.exports?require('./advanced'):Advanced","Advanced")
  .replace("typeof module!=='undefined'&&module.exports?require('./core'):Sudoku","Sudoku")
  .replace("...(typeof module!=='undefined'&&module.exports?[require('./core'),require('./chain')]:[Sudoku,Chains])","Sudoku,Chains");
const join=names=>names.map(name=>asBrowser(get(name))).join('\n');
const scripts=[
  join(['core.js','chain.js','advanced.js','logic.js','rating.js','coach.js','icons.js']),
  'const trails='+get('trails.json')+',packs='+get('focus.json')+',bank='+get('bank.json')+',examples='+get('examples.json')+';',
  join(['game.js','drawing.js','render.js','menus.js','practice.js','study.js','tutor.js','reader.js','input.js'])
].join('\n');
const appIcon='data:image/svg+xml;base64,'+Buffer.from(get('logo.svg')).toString('base64');
const html=get('shell.html').replace('<!--STYLE-->',()=>get('style.css')).replace('<!--SCRIPTS-->',()=>scripts).replaceAll('<!--APP_ICON-->',appIcon);
if(/<\/script|require\(|module\.exports/i.test(scripts))throw Error('Unexpected HTML or module import in bundle');
new Function(scripts);
fs.mkdirSync('public',{recursive:true});
fs.writeFileSync('public/index.html',html);
fs.writeFileSync('sudoku-workshop.html',html);
console.log('Offline HTML built · '+(Buffer.byteLength(html)/1024).toFixed(1)+' KiB');
