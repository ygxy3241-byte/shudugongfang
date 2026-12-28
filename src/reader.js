/* Import and verification, including an on-device printed-digit reader. */
let editor=null;
function parsePuzzle(text){
  if(!text)return '';
  let s=text.trim().replace(/[０-９]/g,d=>String.fromCharCode(d.charCodeAt(0)-65248)).replace(/[.．。_＊*·]/g,'0');
  const url=s.match(/[#?&]p=([0-9]{81}|[0-6]{36})/);if(url)s=url[1];
  if(/[^0-9,，\s|╔╝╗╚╟╢═╤╧╠╬╣┼┤─├│┌└┘┐+\-:：/]/.test(s))return null;
  s=s.replace(/[^0-9]/g,'');
  return s;
}
function openEditor(initial='',back=null){
  const str=parsePuzzle(initial)||'';
  const n=str.length===36?6:9;
  editor={n,board:str?S.array(str):Array(n*n).fill(0),cursor:0,read:null,back,uncertain:new Set(),stack:[]};
  showEditor();
}
function showEditor(){
  const ed=editor,n=ed.n;
  modal('editor','自定义题目',()=>`
    <div class="spread edit-import">
      ${ed.read?callSm(()=>reviewImported(ed),'对照原图','eye','blue'):
      '<span class="editor-tabs">'+segments(['九宫格','六宫格'],n===9?0:1,k=>{
         if((k===0?9:6)===n)return;
         const clear=()=>openEditor('0'.repeat(k?36:81),ed.back);
         if(ed.board.some(Boolean))ask('切换棋盘','切换后会清空当前录入的数字。','切换',clear,false,showEditor);else clear();
       })+'</span>'}
      <div class="photo-actions">
        ${callSm(()=>$('#cameraFile').click(),'拍照','camera','blue')}
        ${callSm(()=>$('#photoFile').click(),'相册','image','blue')}
      </div>
    </div>
    <div id="editGrid" class="edit-grid" style="--size:${n}" aria-label="录入题面"></div>
    <div class="editor-keys">${table(n).nums.map(d=>callBtn(()=>editDigit(d),d,'','')).join('')+act(modalAction(()=>editDigit(0)),'擦除当前格',icon('eraser',19),'btn')}</div>
    <div class="spread">
      <span id="editStatus" role="status" class="sm"></span>
      <div class="row">${ib(modalAction(editUndo),'撤销输入','undo','',18)+ib(modalAction(editClear),'清空录入','trash','',18)}</div>
    </div>
    <textarea id="pasteField" rows="2" spellcheck="false" autocomplete="off" placeholder="在此粘贴 81 位或 36 位题面，空格用 0 或 . 表示" aria-label="粘贴题面"></textarea>
    <div class="spread"><span id="codeStatus" class="xs dim">也支持多行题面和题目链接</span>${callSm(pastePuzzle,'读入题面','copy','blue')}</div>`,
    {width:468,back:ed.back?()=>{editor=null;ed.back()}:null,onopen:()=>{
      if(ed.paste){$('#pasteField').value=ed.paste;$('#codeStatus').textContent=ed.pasteStatus}
      $('#editGrid').onclick=e=>{
        const el=e.target.closest('[data-input]');if(!el)return;
        ed.cursor=+el.dataset.input;editorRender();
      };
      $('#pasteField').oninput=e=>{
        const code=parsePuzzle(e.target.value),status=$('#codeStatus');
        status.textContent=code===null?'题面包含无法识别的字符':code?'已输入 '+code.length+' 位':'也支持多行题面和题目链接';
        ed.pending=!!e.target.value.trim();
        if(code?.length===81||code?.length===36&&n===6)pastePuzzle(false);
      };
      editorRender();
    },foot:()=>callBtn(()=>validateEditor(false),'检查题面','check')+callBtn(()=>validateEditor(true),'开始解题','play','primary')});
}
function editSnapshot(){
  editor.stack.push({board:editor.board.slice(),cursor:editor.cursor,uncertain:[...editor.uncertain],read:editor.read});
  if(editor.stack.length>100)editor.stack.shift();
}
function syncEditor(){
  const field=$('#pasteField');
  if(field?.value){field.value=editor.board.join('');$('#codeStatus').textContent='已同步录入盘面'}
  editor.pending=false;
}
function editUndo(){
  const prev=editor.stack.pop();if(!prev){message('没有可撤销的录入');return}
  editor.board=prev.board;editor.cursor=prev.cursor;editor.uncertain=new Set(prev.uncertain);
  const changed=editor.read!==prev.read;editor.read=prev.read;
  if(changed){editor.paste='';showEditor()}else{syncEditor();editorRender()}
}
function editClear(){
  editSnapshot();editor.board.fill(0);editor.uncertain.clear();editor.cursor=0;editor.pending=false;editor.paste='';
  if(editor.read){editor.read=null;showEditor()}
  $('#pasteField').value='';$('#codeStatus').textContent='已清空';editorRender();
}
function editDigit(d,move=true){
  const e=editor;if(d>e.n)return;
  editSnapshot();e.board[e.cursor]=d;e.uncertain.delete(e.cursor);
  if(move&&e.cursor<e.board.length-1)e.cursor++;syncEditor();editorRender();
}
function editorKey(e){
  if(modalName==='photoCheck')return photoKey(e);
  if(modalName!=='editor'||e.target.closest('textarea,input,select')||e.altKey)return;
  if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='z'){e.preventDefault();editUndo();return}
  if(e.ctrlKey||e.metaKey)return;
  if(/^[0-9.]$/.test(e.key)){e.preventDefault();editDigit(+e.key||0);return}
  if(e.key==='Delete'||e.key==='Backspace'){
    e.preventDefault();if(e.key==='Backspace'&&editor.cursor>0&&!editor.board[editor.cursor])editor.cursor--;
    editDigit(0,false);return;
  }
  const delta={ArrowLeft:-1,ArrowRight:1,ArrowDown:editor.n,ArrowUp:-editor.n}[e.key];
  if(delta){e.preventDefault();editor.cursor=clamp(editor.cursor+delta,0,editor.board.length-1);editorRender()}
}
function editorRender(){
  const e=editor,tab=table(e.n),bad=S.conflicts(e.board),count=e.board.filter(Boolean).length;
  $('#editGrid').innerHTML=e.board.map((d,i)=>`<button type="button" data-input="${i}" class="edit-cell${i===e.cursor?' selected':''}${bad.has(i)?' conflict':''}${e.uncertain.has(i)?' unsure':''}" aria-label="${tab.coord(i)} ${d||'空格'}">${d||''}</button>`).join('')+
   `<svg viewBox="0 0 ${tab.n} ${tab.n}" aria-hidden="true">${gridRules(tab)}</svg>`;
  const status=$('#editStatus');status.className='sm '+(bad.size?'bad':'dim');
  status.textContent=bad.size?'发现 '+bad.size+' 个重复格':'已知 '+count+' 数　当前 '+tab.coord(e.cursor)+(e.uncertain.size?'　待核对 '+e.uncertain.size:'');
}
function pastePuzzle(explicit=true){
  const text=$('#pasteField').value,s=parsePuzzle(text);
  if(!s||s.length!==81&&s.length!==36){if(explicit)message('请输入 81 位或 36 位题面');return}
  if(s.length===36&&/[789]/.test(s)){message('六宫格只允许 0 至 6');return}
  if(s.length!==editor.board.length){openEditor(s,editor.back);return}
  if(s!==editor.board.join('')){
    editSnapshot();editor.board=S.array(s);
    if(editor.read){editor.read=null;editor.paste=text;showEditor()}
  }
  editor.uncertain.clear();
  editor.cursor=0;editor.pending=false;editorRender();$('#codeStatus').textContent='已读入 '+s.length+' 位题面';
}
function validateEditor(play){
  const {board,n}=editor,status=$('#editStatus');
  function error(s){status.className='bad sm';status.textContent=s}
  const field=$('#pasteField').value,parsed=parsePuzzle(field);
  if(field.trim()&&editor.pending){
    if(!parsed||![36,81].includes(parsed.length)){error('请读入完整的 81 位或 36 位题面');return}
    pastePuzzle();return;
  }
  if(S.conflicts(board).size)return error('行、列或宫中有重复数字');
  if(!board.includes(0))return error('完整题面没有空格');
  if(!board.some(Boolean))return error('请先录入已知数');
  const info=S.solve(board);
  if(info.aborted)return error('验证超时，请再核对题面');
  if(!info.count)return error('题面无解，请核对数字');
  if(info.count>1)return error('有多个解，请补充已知数');
  status.className='sm good';status.textContent='验证通过，题目有唯一解';
  if(!play)return;
  const p=board.join(''),id='custom-'+p.replace(/^0+/,'').slice(0,28)+'-'+Math.floor(S.random(p)()*1e9);
  const r=Rating.evaluate(p,info.solution);
  start({p,id,mode:'custom',label:'自定义',level:r.level,score:r.score,grade:ratingVersion},true);
}
document.addEventListener('paste',e=>{
  if(modalName!=='editor')return;
  const image=Array.from(e.clipboardData?.files||[]).find(f=>f.type.startsWith('image/'));
  if(image){e.preventDefault();loadPhoto(image);return}
  if(e.target.closest('textarea,input'))return;
  const text=e.clipboardData?.getData('text/plain');if(!text)return;
  e.preventDefault();$('#pasteField').value=text;editor.pending=true;pastePuzzle();
});
for(const input of [$('#photoFile'),$('#cameraFile')]){
  input.addEventListener('change',async e=>{
    const file=input.files[0];input.value='';
    if(!file)return;
    try{await loadPhoto(file)}
    finally{if(input.id==='cameraFile')window.AndroidSave?.releasePhoto?.()}
  });
}
// Work with a copy of the corners. Cancelling a crop must not change the draft.
function cropDialog(input,back=showEditor){
  const source={...input,quad:input.quad.map(p=>({...p}))};
  const {canvas,quad,n}=source;
  modal('crop','定位棋盘',()=>`<p class="sm dim">拖动蓝点对齐棋盘四角，让蓝线与格线重合。</p>
    <div class="crop-frame"><canvas id="cropImage" aria-label="拖动蓝色圆点调整定位"></canvas></div>
    <div class="spread"><span class="tag">${n} × ${n}</span>
      ${callSm(()=>cropDialog(rotatePhoto(source),back),'旋转','rotate','blue')}
      ${callSm(()=>{source.quad=Reader.locate(source.gray,canvas.width,canvas.height,n);cropDialog(source,back)},'自动定位','snap','blue')}</div>`,
    {width:536,back,fixed:true,foot:()=>callBtn(back,'取消')+callBtn(()=>{
      try{showRecognition(source)}
      catch{message('请把四个蓝点按顺序对齐棋盘四角')}
    },'识别数字','camera','primary'),onopen:()=>{
      const out=$('#cropImage'),ctx=out.getContext('2d');
      const margin=Math.max(24,Math.ceil(Math.max(canvas.width,canvas.height)*.045));out.width=canvas.width+margin*2;out.height=canvas.height+margin*2;
      function paint(){
        const scale=out.width/(out.clientWidth||350);ctx.clearRect(0,0,out.width,out.height);
        ctx.save();ctx.translate(margin,margin);ctx.drawImage(canvas,0,0);
        ctx.fillStyle='#18345772';ctx.beginPath();ctx.rect(0,0,canvas.width,canvas.height);
        for(const [j,p] of quad.entries())if(!j)ctx.moveTo(p.x,p.y);else ctx.lineTo(p.x,p.y);
        ctx.closePath();ctx.fill('evenodd');
        ctx.lineWidth=scale*1.5;ctx.strokeStyle='#2273ed';
        const project=Reader.project(quad);
        for(let k=0;k<=n;k++){
          for(const dir of [0,1]){
            const a=dir?project(0,k/n):project(k/n,0),b=dir?project(1,k/n):project(k/n,1);
            ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.globalAlpha=k===n||k===0?1:.34;ctx.stroke();
          }
        }
        ctx.globalAlpha=1;
        for(const p of quad){ctx.beginPath();ctx.arc(p.x,p.y,8*scale,0,2*Math.PI);ctx.fillStyle='#2273ed';ctx.fill();ctx.strokeStyle='#fff';ctx.stroke()}
        ctx.restore();
      }
      function position(e){
        const r=out.getBoundingClientRect();
        return {x:clamp((e.clientX-r.left)*out.width/r.width-margin,0,canvas.width-1),y:clamp((e.clientY-r.top)*out.height/r.height-margin,0,canvas.height-1)};
      }
      let active=null;
      out.onpointerdown=e=>{const p=position(e);active=quad.slice().sort((a,b)=>dist(a,p)-dist(b,p))[0];out.setPointerCapture(e.pointerId)};
      out.onpointermove=e=>{if(active){Object.assign(active,position(e));paint()}};
      out.onpointerup=out.onpointercancel=()=>active=null;
      paint();
      const observer=new ResizeObserver(()=>{if(out.isConnected)paint();else observer.disconnect()});
      observer.observe(out);
    }});
}

const Reader=(()=>{
  // Local thresholding keeps thin grid lines visible in uneven light.
  function grayscale(image){
    const {width:w,height:h,data}=image,a=new Uint8Array(w*h);
    let dark=0;
    for(let i=0;i<a.length;i++){
      const k=i*4;a[i]=(data[k]*77+data[k+1]*150+data[k+2]*29)>>8;
      if(a[i]<114)dark++;
    }
    if(dark>a.length*.57)for(let i=0;i<a.length;i++)a[i]=255-a[i];
    return a;
  }
  function binary(a,w,h,r=12,delta=20){
    const st=w+1, I=new Int32Array(st*(h+1)),out=new Uint8Array(w*h);
    for(let y=0;y<h;y++){
      let sum=0;for(let x=0;x<w;x++){sum+=a[y*w+x];I[(y+1)*st+x+1]=sum+I[y*st+x+1]}
    }
    for(let y=0;y<h;y++)for(let x=0;x<w;x++){
      const l=Math.max(x-r,0),u=Math.max(y-r,0),b=Math.min(y+r+1,h),e=Math.min(x+r+1,w);
      const sum=I[b*st+e]+I[u*st+l]-I[b*st+l]-I[u*st+e];
      out[y*w+x]=a[y*w+x]+delta<sum/((e-l)*(b-u))?1:0;
    }
    return out;
  }
  function components(img,w,h,min=12,needPoints=false){
    const out=[],buf=new Int32Array(w*h),a=img.slice();
    for(let start=0;start<a.length;start++){
      if(!a[start])continue;
      let len=1,x0=w,y0=h,x1=0,y1=0;
      buf[0]=start;a[start]=0;
      const corners=Array(4).fill(null),scores=Array(4).fill(-Infinity);
      for(let head=0;head<len;head++){
        const i=buf[head],x=i%w,y=(i/w)|0;
        if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y;
        const vals=[-x-y,x-y,x+y,-x+y];
        for(let k=0;k<4;k++)if(vals[k]>scores[k]){scores[k]=vals[k];corners[k]={x,y}}
        for(let yy=Math.max(0,y-1);yy<=Math.min(y+1,h-1);yy++)for(let xx=Math.max(0,x-1);xx<=Math.min(x+1,w-1);xx++){
          const j=yy*w+xx;if(a[j]){a[j]=0;buf[len++]=j}
        }
      }
      if(len>=min)out.push({len,x0,y0,x1,y1,w:x1-x0+1,h:y1-y0+1,corners,points:needPoints?buf.slice(0,len):null});
    }
    return out;
  }
  function project([a,b,c,d]){
    const ux=b.x-c.x,uy=b.y-c.y,vx=d.x-c.x,vy=d.y-c.y;
    const dx=a.x-b.x+c.x-d.x,dy=a.y-b.y+c.y-d.y,den=ux*vy-vx*uy;
    if(Math.abs(den)<1)return ()=>({x:a.x,y:a.y});
    const g=(dx*vy-vx*dy)/den,h=(ux*dy-dx*uy)/den;
    return (x,y)=>{
      const z=g*x+h*y+1;
      return {x:((b.x-a.x+g*b.x)*x+(d.x-a.x+h*d.x)*y+a.x)/z,
              y:((b.y-a.y+g*b.y)*x+(d.y-a.y+h*d.y)*y+a.y)/z};
    };
  }
  function locate(gray,w,h,n=9,diagnostics=null){
    const bin=binary(gray,w,h,clamp(Math.round(Math.min(w,h)/32),8,24),16);
    const comps=components(bin,w,h,Math.floor(Math.min(w,h)*.7)).filter(c=>c.w>Math.min(w,h)*.23&&c.h>Math.min(w,h)*.23&&c.w/c.h<1.8&&c.w/c.h>.55);
    let best=null,score=-1;
    const check=quad=>{
      const side=dist(quad[0],quad[1]),map=project(quad),r=clamp(Math.round(side/260),1,7);
      if(side<Math.min(w,h)*.22||quad.some((v,k)=>dist(v,quad[(k+1)%4])<side*.54))return;
      let hit=0;
      for(let j=0;j<=n;j++)for(let k=1;k<=42;k++)for(let axis=0;axis<2;axis++){
        const q=axis?map(j/n,k/43):map(k/43,j/n);
        let ok=false;
        for(let offset=-r;offset<=r;offset++){
          const x=Math.round(q.x)+(axis?offset:0),y=Math.round(q.y)+(axis?0:offset);
          if(bin[y*w+x]){ok=true;break}
        }
        if(ok)hit+=(j===0||j===n||j%3===0)?2:1;
      }
      const value=hit*(.55+.45*side/Math.min(w,h));
      if(value>score){
        best=quad;score=value;
        if(diagnostics)diagnostics.coverage=hit/((n+1+n/3+1)*42*2);
      }
    };
    for(const c of comps){check(c.corners);check([{x:c.x0,y:c.y0},{x:c.x1,y:c.y0},{x:c.x1,y:c.y1},{x:c.x0,y:c.y1}])}
    // Also look for equally spaced lines when individual strokes were disconnected.
    const cols=new Uint32Array(w),rows=new Uint32Array(h);
    for(let i=0;i<bin.length;i++)if(bin[i]){cols[i%w]++;rows[(i/w)|0]++}
    function peaks(a){
      const list=range(a.length).sort((i,j)=>a[j]-a[i]),chosen=[];
      for(const v of list){
        if(a[v]<Math.min(w,h)*.19||chosen.length>=32)break;
        if(chosen.every(i=>Math.abs(i-v)>Math.max(3,Math.min(w,h)/130)))chosen.push(v);
      }
      const pairs=[];
      for(const i of chosen)for(const j of chosen)if(j-i>Math.min(w,h)*.27){
        let score=0;
        for(let k=0;k<=n;k++){
          const mid=Math.round(i+(j-i)*k/n),d=Math.ceil((j-i)*.008);
          let peak=0;
          for(let l=Math.max(0,mid-d);l<=Math.min(a.length-1,mid+d);l++)peak=Math.max(peak,a[l]);
          score+=peak;
        }
        pairs.push({i,j,score});
      }
      return pairs.sort((a,b)=>b.score-a.score).slice(0,5);
    }
    const r=peaks(rows),c=peaks(cols);
    for(const x of c)for(const y of r)if(Math.abs((x.j-x.i)/(y.j-y.i)-1)<.12)check([{x:x.i,y:y.i},{x:x.j,y:y.i},{x:x.j,y:y.j},{x:x.i,y:y.j}]);
    if(best)return best;
    const side=Math.min(w,h)*.9,x=(w-side)/2,y=(h-side)/2;
    return [{x,y},{x:x+side,y},{x:x+side,y:y+side},{x,y:y+side}];
  }
  const W=18,H=26;
  function normalize(val,w,h,bbox){
    const {x0,y0,x1,y1}=bbox,width=x1-x0+1,height=y1-y0+1;
    const a=new Float32Array(W*H);let length=0;
    for(let y=0;y<H;y++)for(let x=0;x<W;x++){
      let s=0;
      for(let v=0;v<3;v++)for(let u=0;u<3;u++){
        const px=x0+Math.min(width-1,Math.floor((x+(u+.5)/3)*width/W));
        const py=y0+Math.min(height-1,Math.floor((y+(v+.5)/3)*height/H));
        s+=val[py*w+px];
      }
      a[y*W+x]=s/9;length+=s*s/81;
    }
    return {a,aspect:width/height,len:Math.sqrt(length)};
  }
  let templates=null;
  function prepare(){
    if(templates)return;
    templates=[];const c=document.createElement('canvas'),w=c.width=80,h=c.height=92;
    const ctx=c.getContext('2d',{willReadFrequently:true});
    const styles=['Arial','system-ui','sans-serif','Georgia','monospace','serif','Arial Narrow','Noto Sans CJK SC','Trebuchet MS','Roboto','Verdana'];
    // Small print has different stroke proportions after rasterization.
    for(const size of [72,25])for(const font of size===72?styles:['Arial','system-ui','Georgia'])for(const weight of [400,600])for(let d=1;d<=9;d++){
      ctx.fillStyle='#fff';ctx.fillRect(0,0,w,h);ctx.fillStyle='black';
      ctx.font=weight+' '+size+'px '+font;ctx.textAlign='center';ctx.fillText(d,w/2,72);
      const gray=grayscale(ctx.getImageData(0,0,w,h)),mask=gray.map(v=>v<155?1:0);
      const comp=components(mask,w,h,15).sort((a,b)=>b.len-a.len)[0];if(!comp)continue;
      templates.push({...normalize(mask,w,h,comp),d});
    }
  }
  function recognize(gray,w,n){
    const ink=binary(gray,w,w,Math.floor(w*.23),24),chunks=components(ink,w,w,23,true);
    const plausible=chunks.filter(c=>{
      const compact=c.h<=w*.338;
      return c.h>w*.235&&c.h<w*.88&&c.w<=w*.74&&
        Math.abs((c.x0+c.x1)/2-w/2)<w*(compact ? .11 : .185)&&
        Math.abs((c.y0+c.y1)/2-w/2)<w*(compact ? .11 : .17);
    });
    if(!plausible.length)return [0,1,0];
    const c=plausible.sort((a,b)=>b.len-a.len)[0],only=new Uint8Array(w*w);
    for(const i of c.points)only[i]=1;
    const q=normalize(only,w,w,c),scores=new Float32Array(n+1);
    for(const f of templates)if(f.d<=n){
      let dot=0;for(let i=0;i<q.a.length;i++)dot+=f.a[i]*q.a[i];
      const cosine=dot/(f.len*q.len)-.19*Math.abs(f.aspect-q.aspect);
      scores[f.d]=Math.max(scores[f.d],cosine);
    }
    const order=range(n).map(v=>v+1).sort((a,b)=>scores[b]-scores[a]);
    const best=order[0],score=scores[best],gap=score-scores[order[1]];
    // Clustered pencil marks connected by a drawn link can mimic a full digit.
    // Several other near-third-size fragments betray the 3×3 note layout.
    const nearbyMarks=chunks.filter(v=>v!==c&&v.w>w*.12&&v.h>w*.12&&v.w<w*.39&&v.h<w*.39).length;
    if((nearbyMarks>=2&&score<.75)||(nearbyMarks&&c.h<=w*.338))return [0,.95,0];
    return [score<.60?0:best,score<.77||gap<.042?Math.min(score,.5):score,c.h];
  }
  function digitCutoff(readings,side,n){
    // A lone centered pencil mark (often 5) is not a clue. Only lower the
    // normal minimum if several distinct digits repeat at a consistent scale.
    // Prefer the largest supported group so a smaller note layer stays out.
    const normal=side*.338;
    const clear=readings.filter(([d,conf])=>d&&conf>=.75);
    if(!readings.some(([d,,h])=>d&&h<=normal))return normal;
    const heights=Array.from(new Set(clear.map(r=>r[2]))).sort((a,b)=>b-a);
    for(const h of heights){
      const cluster=clear.filter(r=>Math.abs(r[2]-h)<=2);
      if(cluster.length>=n-1&&new Set(cluster.map(r=>r[0])).size>=Math.min(5,n-2)){
        return Math.min(normal,h-3.5);
      }
    }
    return normal;
  }
  function validRegion(quad,n){
    // Keep one clockwise quadrilateral. A folded corner makes the homography singular.
    return quad.every((a,j)=>{
      const b=quad[(j+1)%4],c=quad[(j+2)%4];
      return dist(a,b)>=n*9&&
        (b.x-a.x)*(c.y-b.y)-(b.y-a.y)*(c.x-b.x)>.12*dist(a,b)*dist(b,c);
    });
  }
  // Use the same projection as the reader but sample the unmodified color image.
  // Bilinear filtering preserves fine pencil marks and keeps the preview sharp.
  function preview({canvas,quad,n}){
    if(!validRegion(quad,n))throw Error('region');
    const w=canvas.width,h=canvas.height,map=project(quad);
    const longest=Math.max(...quad.map((a,j)=>dist(a,quad[(j+1)%4])));
    const size=n*clamp(Math.round(longest/n),56,120);
    const image=document.createElement('canvas');
    image.width=image.height=size;
    const ctx=image.getContext('2d'),output=ctx.createImageData(size,size),pixels=output.data;
    const raw=canvas.getContext('2d').getImageData(0,0,w,h).data;
    for(let y=0,k=0;y<size;y++)for(let x=0;x<size;x++){
      const p=map((x+.5)/size,(y+.5)/size);
      const u=clamp(p.x,0,w-1.000001),v=clamp(p.y,0,h-1.000001);
      const i=Math.floor(u),j=Math.floor(v),fx=u-i,fy=v-j,top=4*(j*w+i),bot=top+w*4;
      for(let ch=0;ch<3;ch++){
        const a=raw[top+ch]*(1-fx)+raw[top+4+ch]*fx;
        const b=raw[bot+ch]*(1-fx)+raw[bot+4+ch]*fx;
        pixels[k++]=a*(1-fy)+b*fy;
      }
      pixels[k++]=255;
    }
    ctx.putImageData(output,0,0);
    return image;
  }
  function read(source){
    const {canvas:{width:w,height:h},gray,quad,n}=source,tab=table(n),side=64,proj=project(quad);
    if(!validRegion(quad,n))throw Error('region');
    prepare();
    const readings=tab.cells.map(i=>{
      const pic=new Uint8Array(side*side);
      for(let y=0;y<side;y++)for(let x=0;x<side;x++){
        if(x<4||x>=side-4||y<4||y>=side-4){pic[y*side+x]=255;continue}
        const q=proj((tab.col[i]+(x+.5)/side)/n,(tab.row[i]+(y+.5)/side)/n);
        const u=clamp(q.x,0,w-1.000001),v=clamp(q.y,0,h-1.000001);
        const a=Math.floor(u),b=Math.floor(v),fx=u-a,fy=v-b,top=b*w+a;
        pic[y*side+x]=(gray[top]*(1-fx)+gray[top+1]*fx)*(1-fy)
          +(gray[top+w]*(1-fx)+gray[top+w+1]*fx)*fy;
      }
      return recognize(pic,side,n);
    });
    const minimum=digitCutoff(readings,side,n),uncertain=[];
    const board=readings.map(([d,confidence,h],i)=>{
      if(h<=minimum)return 0;
      if(confidence<.75)uncertain.push(i);
      return d;
    });
    return {board,uncertain};
  }
  return {read,grayscale,locate,project,preview};
})();
