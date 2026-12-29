const fills=['#ff1718','#068520','#1568d9','#ffa406','#10b1a4','#f9b7ca','#9839cf','#ff694b','#f50087'];
const colorNames=['红','绿','蓝','橙','青','粉','紫','珊瑚','玫红'];
const strokes=['#f21d26','#07871b','#1769dc','#9735cd','#ff9e04'];
const strokeNames=['红','绿','蓝','紫','橙'];
const colors=[
  ['#276fe6','#cde5ff','#1052af'],['#ed8c17','#ffe4ba','#9e5104'],['#0ba078','#bbf1dd','#076448'],
  ['#8254d9','#e6d8ff','#6330a1'],['#dd455c','#ffd5dd','#ab223d'],['#1787a4','#bdeaf4','#03667b'],
  ['#bd489b','#f8cdeb','#942774'],['#788f20','#e8efac','#53610c'],['#ab6338','#ead4c6','#813d1b']
];
// Smaller candidate tiles need stronger contrast than full-size digits.
// Each row matches a number in the highlight strip: day fill, day ink, night fill.
const candidateColors=[
  ['#9dceff','#093a79','#3e6eb2'],['#ffcd83','#693500','#99651e'],['#81e1bd','#064d37','#1e7d64'],
  ['#cdb5ff','#49247e','#785bb6'],['#ffacbb','#791a32','#b04d64'],['#89dbea','#064759','#257884'],
  ['#f2a8dc','#6c1953','#a04e8c'],['#d6e77b','#374608','#647721'],['#e4b899','#5f3016','#935f40']
];
const lineTypes={free:'自由笔',line:'实线',dash:'虚线',arrow:'实线箭头',dashed:'虚线箭头',circle:'椭圆',square:'矩形'};
const strokeWidths=[.025,.043,.067];
const xy=(i,d,tab=t)=>({x:tab.col[i]+(d?(d-1)%3/3+1/6:.5),y:tab.row[i]+(d?(Math.floor((d-1)/3)+.5)/tab.h:.5),i,d});
const dist=(p,q)=>Math.hypot(p.x-q.x,p.y-q.y);
const num=v=>Math.round(v*1000)/1000;
const pt=p=>num(p.x)+' '+num(p.y);
const unitDot=(p,r,c,w,fill='none')=>`<circle cx="${num(p.x)}" cy="${num(p.y)}" r="${r}" fill="${fill}" stroke="${c}" stroke-width="${w}"/>`;
function pos(e,rect){
  const n=t.n, x=clamp((e.clientX-rect.left)*n/rect.width,.001,n-.001),y=clamp((e.clientY-rect.top)*n/rect.height,.001,n-.001);
  const i=Math.floor(x)+Math.floor(y)*n;
  return {x,y,i,d:1+Math.floor((x%1)*3)+3*Math.floor((y%1)*t.h)};
}
function closest(p,m,preferred=0){
  if(!m[p.i])return xy(p.i,0);
  if(preferred&&m[p.i]&bit(preferred))return xy(p.i,preferred);
  let hit,near=Infinity;
  for(const d of digits[m[p.i]]){
    const q=xy(p.i,d),r=dist(q,p);if(r<near){hit=q;near=r}
  }
  return hit;
}
function outline(box,stroke,extra=''){
  return `<rect x="${box.x}" y="${box.y}" width="${box.w}" height="${box.h}" rx=".05" fill="none" stroke="${stroke}" stroke-width=".035" ${extra}/>`;
}
function regionOutline(a,color,dashed=false,tab=t){
  const left=Math.min(...a.map(i=>tab.col[i])),top=Math.min(...a.map(i=>tab.row[i]));
  const right=Math.max(...a.map(i=>tab.col[i]))+1,bottom=Math.max(...a.map(i=>tab.row[i]))+1;
  const attr=dashed?'stroke-dasharray=".08 .04"':'';
  if((right-left)*(bottom-top)===a.length)
    return outline({x:left+.045,y:top+.045,w:right-left-.09,h:bottom-top-.09},color,attr);
  // Only border cells in the group, leaving unrelated positions outside.
  const chosen=new Set(a),segments=[];
  for(const i of a){
    const c=tab.col[i],r=tab.row[i];
    const l=c>0&&chosen.has(i-1),u=r>0&&chosen.has(i-tab.n);
    const rightSide=c<tab.n-1&&chosen.has(i+1),below=r<tab.n-1&&chosen.has(i+tab.n);
    const x0=c+(l?0:.05),y0=r+(u?0:.05),x1=c+(rightSide?1:.95),y1=r+(below?1:.95);
    if(!u)segments.push('M'+x0+' '+y0+'H'+x1);
    if(!below)segments.push('M'+x0+' '+y1+'H'+x1);
    if(!l)segments.push('M'+x0+' '+y0+'V'+y1);
    if(!rightSide)segments.push('M'+x1+' '+y0+'V'+y1);
  }
  return '<path d="'+segments.join(' ')+'" stroke="'+color+'" stroke-width=".032" fill="none" '+attr+'/>';
}
function arrowHead(end,dx,dy,width,color,length){
  const u={x:end.x-length*dx,y:end.y-length*dy},r=width;
  return `<path fill="${color}" d="M${pt(end)} L${pt({x:u.x+r*dy,y:u.y-r*dx})} L${pt({x:u.x-r*dy,y:u.y+r*dx})} Z"/>`;
}
function overlaps(items) {
  const offsets=items.map(()=>0);
  for(let j=0;j<items.length;j++){
    const x=items[j];if(!['line','dash','arrow','dashed'].includes(x.type))continue;
    const {a,b}=x,len=dist(a,b);if(len<.05)continue;
    const dx=(b.x-a.x)/len,dy=(b.y-a.y)/len;
    let hits=0;
    for(let k=0;k<j;k++){
      const y=items[k];if(!['line','dash','arrow','dashed'].includes(y.type))continue;
      const deviation=p=>Math.abs((p.x-a.x)*dy-(p.y-a.y)*dx),dot=p=>(p.x-a.x)*dx+(p.y-a.y)*dy;
      if(deviation(y.a)>.055||deviation(y.b)>.055)continue;
      if(Math.min(len,Math.max(dot(y.a),dot(y.b)))-Math.max(0,Math.min(dot(y.a),dot(y.b)))<.1)continue;
      hits++;
    }
    if(hits)offsets[j]=(hits%2?1:-1)*Math.ceil(hits/2)*.22*(dx<-.001||Math.abs(dx)<.001&&dy<0?-1:1);
  }
  return offsets;
}
function shapeSVG(s,bend=0){
  const {a,b,type,color:c,width:w}=s;
  const attrs=`stroke="${c}" fill="none" stroke-linejoin="round" stroke-linecap="round" stroke-width="${w}"`;
  const len=dist(a,b),ep=s.snap&&a.d,tail=s.snap&&b.d;
  if(type==='free'){
    if(s.points.length===1)return unitDot(a,w,c,0,c);
    return `<polyline points="${s.points.map(pt).join(' ')}" ${attrs}/>`;
  }
  if(type==='circle'||type==='square'){
    const dx=Math.abs(a.x-b.x),dy=Math.abs(a.y-b.y);
    if(len<.09)return type==='circle'?unitDot(a,a.d?.167:.42,c,w):`<rect x="${a.x-(a.d?.17:.44)}" y="${a.y-(a.d?.17:.44)}" width="${a.d?.34:.88}" height="${a.d?.34:.88}" rx=".03" ${attrs}/>`;
    const pad=s.snap?.159:0,rx=Math.max(.05,dx/2+pad),ry=Math.max(.05,dy/2+pad);
    const cx=(a.x+b.x)/2,cy=(a.y+b.y)/2;
    return type==='circle'?`<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" ${attrs}/>`:
      `<rect x="${cx-rx}" y="${cy-ry}" width="${rx*2}" height="${ry*2}" rx=".03" ${attrs}/>`;
  }
  if(len<.04)return unitDot(a,.157,c,w);
  const arrow=type==='arrow'||type==='dashed',dash=type==='dash'||type==='dashed';
  const x=(b.x-a.x)/len,y=(b.y-a.y)/len;
  const startPad=s.chain?.144:ep?.15:0,endPad=s.chain?.144:tail?.168:0;
  const shift=clamp(bend,-len*.42,len*.42);
  const mid={x:(a.x+b.x)/2-y*shift,y:(a.y+b.y)/2+x*shift};
  const ux=(mid.x-a.x)/dist(a,mid),uy=(mid.y-a.y)/dist(a,mid);
  const vx=(b.x-mid.x)/dist(mid,b),vy=(b.y-mid.y)/dist(mid,b);
  const headLen=Math.min(.105+w*1.55,len*.3,Math.max(.03,len-startPad-endPad-.02));
  const start={x:a.x+ux*startPad,y:a.y+uy*startPad},end={x:b.x-vx*endPad,y:b.y-vy*endPad};
  const stop=arrow?{x:end.x-vx*headLen*.78,y:end.y-vy*headLen*.78}:end;
  const path=`M${pt(start)} ${shift?'Q'+pt(mid):'L'} ${pt(stop)}`;
  let svg=(!s.chain&&ep?unitDot(a,.155,c,Math.min(w,.035)):'');
  if(len-startPad-endPad>.018||shift){
    svg+=`<path d="${path}" ${attrs} ${dash?'stroke-dasharray=".10 .085"':''}/>`;
    if(arrow)svg+=arrowHead(end,vx,vy,headLen*.42,c,headLen);
  }
  return svg;
}
function chainSVG(path,tab=t) {
  const items=[];let svg='';
  const nearestEnds=(u,v)=>{
    let best=Infinity,a,b;
    for(const i of u.a)for(const j of v.a){
      const x=xy(i,u.d,tab),y=xy(j,v.d,tab),len=dist(x,y);
      if(len<best){a=x;b=y;best=len}
    }
    return [a,b];
  };
  for(let i=0;i<path.length;i++){
    const p=path[i],q=path[i-1];
    if(p.a.length>1)svg+=regionOutline(p.a,'#299276',true,tab);
    if(p.region)svg+=regionOutline(p.region,'#8155c2',true,tab);
    if(!i)continue;
    const [a,b]=nearestEnds(q,p);
    items.push({a,b,type:p.strong?'line':'dash',color:p.strong?'#217ae1':'#dc8524',chain:true,width:.029,sg:false,eg:false});
  }
  const offsets=overlaps(items);
  return svg+items.map((s,i)=>shapeSVG(s,offsets[i])).join('');
}
const colorInk=['#7753c9','#12845d'];
function linksSVG(lines,tab=t){
  const items=lines.map(([a,b,strong])=>({a:xy(...a,tab),b:xy(...b,tab),chain:true,
    type:strong?'line':'dash',color:strong?'#217ae1':'#dc8524',width:.03}));
  const offsets=overlaps(items);
  return items.map((s,j)=>shapeSVG(s,offsets[j])).join('');
}
function gridRules(tab=t){
  let markup='';
  for(let i=0;i<=tab.n;i++){
    const edge=i===0||i===tab.n;
    const stroke=(big)=>`stroke="var(${big?'--grid':'--fine'})" stroke-width="${edge?.093:big?.045:.0135}"`;
    markup+=`<path d="M${i} 0V${tab.n}" ${stroke(i%3===0)}/><path d="M0 ${i}H${tab.n}" ${stroke(i%tab.h===0)}/>`;
  }
  return markup;
}
function visibleChain(){
  if(view)return reviewStep()?.path||[];
  return g.chain.length>1||(g.screen==='draw'&&g.tool==='chain')?g.chain:[];
}
function drawLayer(){
  const path=visibleChain(),step=reviewStep();
  let svg='';
  if(!view){
    const offsets=overlaps(g.strokes);
    svg=g.strokes.map((s,i)=>shapeSVG(s,offsets[i])).join('');
  }
  if(path.length)svg+=chainSVG(path);
  if(step?.lines)svg+=linksSVG(step.lines);
  if(step?.connection)svg+=chainSVG(step.connection);
  if(step?.regions&&!path.length)svg+=step.regions.map((a,j)=>regionOutline(a,['#069779','#8756c8','#da8b21','#2c71d4'][j],true,t)).join('');
  if(step?.unit!=null)svg+=regionOutline(t.units[step.unit],'var(--blue)');
  if(Array.isArray(step?.conflict))for(const i of step.conflict)svg+=regionOutline([i],'var(--bad)');
  $('#marks').innerHTML=svg;
}
function showLens(e,p,m){
  const lens=$('#lens');
  if(!prefs.magnifier||e.pointerType==='mouse'||!p?.d){lens.hidden=true;return}
  lens.innerHTML=t.nums.map(d=>`<span class="${p.d===d?'active':''}">${m[p.i]&bit(d)?d:''}</span>`).join('');
  lens.style.left=clamp(e.clientX,43,window.innerWidth-43)+'px';
  lens.style.top=(e.clientY<112?e.clientY+145:e.clientY-16)+'px';
  lens.hidden=false;
}
function paint(i,m,tracker){
  const notes=g.tool==='note',key=notes?i*9+g.cd-1:i,target=notes?g.paints:g.fills;
  if(notes&&!(m[i]&bit(g.cd)))return false;
  if(tracker.seen.has(i))return true;
  tracker.seen.add(i);
  if(tracker.first){
    logChange();tracker.first=false;tracker.remove=target[key]===g.color;
  }
  if(tracker.remove)delete target[key];else target[key]=g.color;
  renderCells();return true;
}
function startStroke(e){
  if(!g||blocked()||view||e.button!==0||!e.isPrimary||drag||e.target.closest('button'))return;
  $('#toast').classList.remove('visible');
  const board=$('#board'),rect=board.getBoundingClientRect(),p=pos(e,rect);
  const m=legal().map((mask,i)=>mask&visibleCandidates[i]);
  const tool=g.screen==='fill'?'fill':g.tool;
  e.preventDefault();board.setPointerCapture(e.pointerId);
  drag={id:e.pointerId,rect,start:p,last:p,m,tool,first:true,seen:new Set()};
  if(tool==='line'){
    const snap=g.snap&&g.shape!=='free',a=snap?closest(p,m):p;
    const s=drag.s={type:g.shape,a,b:a,width:strokeWidths[g.width],color:strokes[g.penColor],snap};
    if(g.shape==='free')s.points=[a];
    if(snap)showLens(e,a,m);
    $('#liveInk').innerHTML=shapeSVG(s);
  }else if(tool==='note'||tool==='cell')paint(p.i,m,drag);
  else if(tool==='chain'){
    const near=chooseChainCandidate(p,m,!g.chain.length);if(near)showLens(e,near,m);
  }
}
function moveStroke(e){
  if(!drag||e.pointerId!==drag.id)return;
  const {rect,m,s,tool}=drag,p=pos(e,rect);drag.last=p;
  if(tool==='line'){
    s.b=s.snap?closest(p,m):p;
    if(s.type==='free'&&dist(p,s.points.at(-1))>.012)s.points.push(p);
    if(s.snap)showLens(e,s.b,m);
    $('#liveInk').innerHTML=shapeSVG(s,overlaps(g.strokes.concat(s)).at(-1));
  }else if(tool==='note'||tool==='cell')paint(p.i,m,drag);
  else if(tool==='chain')showLens(e,chooseChainCandidate(p,m,!g.chain.length),m);
}
function endStroke(e,cancel=false){
  if(!drag||drag.id!==e.pointerId)return;
  if(!cancel)moveStroke(e);
  const {tool,s,last:p,start,m,first}=drag;
  drag=null;$('#liveInk').innerHTML='';$('#lens').hidden=true;
  const board=$('#board');if(board.hasPointerCapture(e.pointerId))board.releasePointerCapture(e.pointerId);
  if(cancel){if(!first)backStep();return}
  if(tool==='fill'){
    if(p.i===start.i||dist(p,start)<.3)tapFill(p.i);
    return;
  }
  if(tool==='chain'){tapChain(p,m);return}
  if(tool==='line'){
    if(dist(s.a,s.b)<.04&&!['free','circle','square'].includes(s.type)){
      if(!s.snap||!s.a.d)return;
      s.type='circle';
    }
    if(s.type==='free'&&s.points.length>2){
      const stride=Math.ceil(s.points.length/480);
      s.points=s.points.filter((_,i)=>i%stride===0||i===s.points.length-1);
    }
    if(s.points)s.points=s.points.map(p=>({x:num(p.x),y:num(p.y),d:p.d,i:p.i}));
    logChange();g.strokes.push(s);
  }else if(first&&tool==='note'){message(t.coord(p.i)+' 没有候选 '+g.cd);return}
  refresh();
}
function clearDrawing(){
  if(blocked())return;
  if(!g.chain.length&&!g.strokes.length&&!Object.keys(g.fills).length&&!Object.keys(g.paints).length){message('盘面上还没有标记');return}
  logChange();g.fills={};g.paints={};g.chain=[];g.strokes=[];refresh();message('已清除绘图，可撤销');
}
function invalidateChain(){
  const m=legal();
  if(g.chain.length){
    // Preserve exactly the prefix still justified by the updated candidates.
    const graph=C.graph(m,{groups:true,als:g.chain.some(v=>v.via==='ALS')||g.opts.als});
    for(let k=0;k<g.chain.length;k++){
      const node=g.chain[k];
      const ok=C.valid(node,m)&&(k===0||graph.next(g.chain[k-1],C.truth(k-1,g.opts.startTrue)).some(q=>C.equal(q,node)));
      if(!ok){g.chain.splice(k);break}
    }
  }
  for(const k of Object.keys(g.paints))if(!(m[Math.floor(k/9)]&bit(1+k%9)))delete g.paints[k];
}
function chainMove(v){
  logChange();g.chain.push(v);g.cd=v.d;refresh();
}
function chooseChainCandidate(p,m,opening){
  if(!m[p.i])return null;
  if(g.chain.length){
    if(g.chain.some(v=>v.a.includes(p.i)&&v.d===p.d))return xy(p.i,p.d);
    const choices=chainOptions.filter(v=>v.a.includes(p.i));
    if(choices.length){
      const exact=choices.find(v=>v.d===p.d);
      const selected=choices.find(v=>v.d===g.cd);
      const d=exact?.d||selected?.d||choices[0].d;
      return xy(p.i,d);
    }
  }
  return closest(p,m,opening?g.cd:0);
}
function tapChain(p,visible){
  const first=g.chain.length===0,m=legal();
  if(!failSafe(m))return;
  const hit=chooseChainCandidate(p,visible,first);
  if(!hit)return message('请点空格内的候选数');
  const i=hit.i,d=hit.d;
  if(first){
    const root=C.node(i,d);
    const grouped=(g.opts.groups||g.opts.als)?[...C.graph(m,g.opts).extra.values()].filter(v=>v.d===d&&v.a.includes(i)):[];
    if(grouped.length)selectChainNode([root,...grouped]);else chainMove(root);
    return;
  }
  const next=chainOptions.filter(v=>v.d===d&&v.a.includes(i));
  if(next.length>1)return selectChainNode(next);
  if(next.length===1)return chainMove(next[0]);
  const index=g.chain.findLastIndex(v=>v.a.includes(i)&&(v.d===p.d||v.d===d));
  if(index>=0){logChange();g.chain.splice(index===g.chain.length-1?index:index+1);refresh();return}
  message('请选择绿色候选，或点链上已有的节点回退');
}
function suggestChain(ring=false){
  const m=legal();if(!failSafe(m))return;
  const mode=g.opts.als?'als':g.opts.groups?'group':g.opts.filter==='same'?'x':'mixed';
  const first=g.chain.length?g.chain[0]:null;
  const options={...g.opts,prefix:g.chain,digit:g.cd};
  if(first&&C.equal(first,g.chain.at(-1))&&g.chain.length>1){message('链已闭合，请查看结论或重新选点');return}
  const hit=ring?C.findRing(m,options,Math.max(16,g.chain.length+8)):C.find(m,mode,Math.max(13,g.chain.length+8),first,options);
  if(!hit&&ring)return message('暂未找到有删数的连续环，可回退或更改限制');
  if(!hit){message(first?'沿当前路径未找到可删数的短链，可回退或更改限制':'当前设置下未找到可删数的短链');return}
  logChange();g.chain=hit.path;g.cd=g.chain.at(-1).d;refresh();
}
