// A self-contained four-by-four puzzle. Cells are numbered in row-major order.
const Borders=(()=>{
  const ink='var(--digit)',blue='var(--inner-ink)',orange='var(--outer-ink)',edge='var(--wall)',grey='var(--mid)';
  const rect=(x,y,w,h,c,r=0,str='none',sw=1)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" fill="'+c+'" stroke="'+str+'" stroke-width="'+sw+'" rx="'+r+'"/>';
  const line=(x,y,u,v,c,w)=>'<path d="M '+x+' '+y+' L '+u+' '+v+'" fill="none" stroke-linecap="round" stroke-width="'+w+'" stroke="'+c+'"/>';
  const label=(x,y,t,n=16,c=ink,b=500)=>'<text x="'+x+'" y="'+(y+n*.344)+'" font-family="Arial,Liberation Sans,Noto Sans CJK SC,sans-serif" font-size="'+n+'" font-weight="'+b+'" fill="'+c+'" text-anchor="middle">'+t+'</text>';
  const svg=(w,h,cls,desc,body)=>'<svg viewBox="0 0 '+w+' '+h+'" class="'+cls+'" role="'+(cls==='border-grid'?'group':'img')+'" aria-label="'+desc+'" xmlns="http://www.w3.org/2000/svg">'+body+'</svg>';
  function example(double=true,split=false){
   const b=[],lst=split?[9,1,2,4,3,5,7,8,6]:[9,1,6,3,5,7,8,2,4],x=84,d=33,y=35,g=split?4:3;
   const clue=(u,v,c,h)=>{b.push(rect(u-17,35,34,40,h,7),label(u,55,v,20,c,700))};
   if(double)clue(19,16,orange,'var(--outer-bg)');clue(59,10,blue,'var(--inner-bg)');
   b.push(label(58,16,'内',13,blue,650));
   if(double)b.push(label(19,16,'外',13,orange,650));
   for(let k=0;k<9;k++){
    b.push(rect(x+d*k,y,d,40,k<2?'var(--inner-bg)':k<g&&double?'var(--outer-bg)':'var(--paper)',0,'var(--fine)',.95),label(x+d*(k+.5),y+20,lst[k],20,k<2?blue:k<g&&double?orange:grey,650));
   }
   b.push(rect(x,y,d*9,40,'none',1,ink,1.8));
   for(const [k,caption,xx]of [[2,'第一道',130],[g,'第二道',split?241:224]].slice(0,double?2:1)){
    const lx=x+d*k;
    b.push(line(lx,30,lx,78,edge,3.4),line(lx,80,lx,87,edge,1.35),line(lx,87,xx,91,edge,1.35),label(xx,103,caption,13.6,edge,620));
   }
   b.push(label(x+d,16,'9 + 1',14.2,blue,700));
   if(double)b.push(label(x+d*(2+g)/2,16,split?'2 + 4':'6',14.2,orange,700));
   return svg(384,117,'border-line','从左往右读，前两格 9 加 1 为 10。'+(double?'跨过第一道宫界，再加 '+(split?'2 和 4':'6')+' 得 16。':''),b.join(''));
  }
  const digits=[4,1,2,3,1,4,3,2,2,3,1,4,3,2,4,1];
  const regions=[0,0,0,1,2,2,0,1,2,3,1,1,2,3,3,3];
  const cells=Array.from({length:16},(_,i)=>i),pos=i=>'ABCD'[i%4]+(1+Math.floor(i/4));
  const endpoints=cells.flatMap(i=>[...(i%4===3?[]:[[i,i+1]]),...(i>=12?[]:[[i,i+4]])]);
  const code=(a,b)=>Math.min(a,b)+'-'+Math.max(a,b);
  const fullWall=endpoints.filter(([a,b])=>regions[a]!==regions[b]).map(v=>code(...v));
  const wallName=key=>key.split('-').map(i=>pos(+i)).join(' 和 ')+' 之间';
  const colors=['var(--inner-bg)','var(--outer-bg)','var(--mint)','var(--lilac)'];
  // Each step gives only the newly deduced digits and boundaries, plus highlighted regions and clues.
  const tutorial=[
   ['先看第二行的差值','看第二行左侧。内数 5 超过单格上限 4，三格又至少有 1＋2＋3＝6，所以第一段恰有两格。外数 8 必须占三格，因为两格最多是 7，四格合计 10。中间只有 C2，填 8−5＝3。D2 填 10−8＝2。',[6,7],['5-6','6-7'],[],['l2','ll2']],
   ['沿 B 列往下读','上方内数 1，只能是 B1 填 1。第二段的和是 5−1＝4。列里已有 1，剩下两个数最少加到 5，所以 B2 一格填 4。第二行只剩 A2 填 1。',[1,5,4],['1-5','5-9'],[],['tB','ttB']],
   ['第一宫从哪里拐弯','第一行左侧是 7。B1 已是 1，前两格最多加到 5，所以要取前三格，D1 是 3。A1、B1、C1 同宫，还差一格。B1 下方已有宫界，A2 与 B2 又在同一宫，接 A2 就会超过四格，只能接 C2。',[3],['2-3','0-4','6-10'],[0],['l1']],
   ['确定左边两宫','A 列最上面的 4 遇到 A1 下方宫界就停止，所以 A1 填 4，C1 填 2。第三行左侧 2 只能占一格，A3 填 2。A 列还缺 3，A4 填 3，第四行左侧也刚好到 3。A2、B2 还要接两格。B2 的右边和下边都有宫界，只能从 A2 接上 A3、A4，凑满四格。',[0,2,8,12],['8-9','12-13'],[0,2],['tA','l3','l4']],
   ['最后两宫和数字','从 D 列下方看，1 只能是 D4，D3 与 D4 之间有界。D1 只能接 D2，D2 左侧也有宫界，只能往下接 D3。D4 已隔开，第四格必须是 C3。其余四格组成最后一宫。D 列缺 4，D3 填 4。C 列缺 1、4。D3 已经是 4，C3 只能填 1，C4 填 4。再查第三、四行，B3 填 3、B4 填 2。',[15,11,10,14,9,13],['11-15','9-10','10-14'],[0,1,2,3],['bD']]
  ];
  function snapshot(s){
   const walk=tutorial.slice(0,s+1),known=new Set(walk.flatMap(v=>v[2]));
   return {nums:digits.map((d,i)=>known.has(i)?d:0),walls:new Set(walk.flatMap(v=>v[3])),shades:tutorial[s][4],high:tutorial[s][5],fresh:tutorial[s][2]};
  }
  function attr(a){return 'role="button" tabindex="0" aria-label="'+a+'"'}
  function boardSvg({nums,walls,shades=[],high=[],fresh=[],complete=false},mode='show',focus=-1){
   const X=79,Y=74,d=64,r=[],nav=[];
   const x=i=>X+i%4*d,y=i=>Y+Math.floor(i/4)*d;
   const note=(i,j,value,key,out=false)=>{
     const on=high.includes(key),color=out?orange:blue;
     r.push(rect(i-12,j-12,24,24,on?(out?'#a64a0d':'#165fc0'):out?'var(--outer-bg)':'var(--inner-bg)',6),label(i,j,value,20,on?'white':color,700));
   };
   const axis=(i,j,v)=>r.push(label(i,j,v,15,grey,650));
   for(let k=0;k<4;k++){
    axis(X+d*(k+.5),Y-11,'ABCD'[k]);axis(X-12,Y+d*(k+.5),k+1);
    note(X-34,Y+d*(k+.5),[7,5,2,3][k],'l'+(k+1));
   }
   note(X-62,Y+d*1.5,8,'ll2',true);
   note(X+d*.5,Y-36,4,'tA');note(X+d*1.5,Y-36,1,'tB');note(X+d*1.5,Y-62,5,'ttB',true);
   note(X+d*3.5,Y+d*4+22,1,'bD');
   for(const i of cells){
    const col=shades.includes(regions[i])?colors[regions[i]]:focus===i&&mode==='digit'?'var(--soft)':'var(--paper)';
    r.push(rect(x(i),y(i),d,d,col,0,'var(--fine)',1.08));
    if(nums[i])r.push(label(x(i)+32,y(i)+32,nums[i],31,fresh.includes(i)?blue:ink,fresh.includes(i)?700:550));
    if(mode==='digit'){
     if(focus===i)r.push(rect(x(i)+3,y(i)+3,d-6,d-6,'none',6,blue,2));
     nav.push('<g data-mini-cell="'+i+'" '+'aria-pressed="'+(i===focus)+'" '+attr(pos(i)+' '+(nums[i]||'空格'))+'>'+rect(x(i)+1,y(i)+1,62,62,'transparent')+'</g>');
    }
   }
   for(const [a,b] of endpoints){
    const key=code(a,b),vertical=b===a+1,locked=walls.has(key);
    const px=x(a)+(vertical?64:32),py=y(a)+(vertical?32:64);
    if(locked)r.push(line(px-(vertical?0:32),py-(vertical?32:0),px+(vertical?0:32),py+(vertical?32:0),edge,4.7));
    if(mode==='wall'&&(!complete||locked)){
     const handle=locked?'':rect(px-(vertical?4:11),py-(vertical?11:4),vertical?8:22,vertical?22:8,'var(--handle)',4);
     nav.push('<g data-mini-edge="'+key+'" aria-pressed="'+locked+'" '+attr((locked?'取消':'标出')+wallName(key)+'的宫界')+'>'+handle+rect(px-(vertical?19:22),py-(vertical?22:19),vertical?38:44,vertical?44:38,'transparent')+'</g>');
    }
   }
   r.push(rect(X,Y,d*4,d*4,'none',0,ink,3));
   return svg(354,370,'border-grid','四阶数独。左边四行内数依次为 7、5、2、3，第二行外数 8。A 列上方是 4，B 列上方内数 1、外数 5。D 列下方是 1。',r.join('')+nav.join(''));
  }

  const edges=new Set(endpoints.map(p=>code(...p)));
  const initial=()=>({nums:cells.map(()=>0),walls:[],focus:4,mode:'digit'});
  const validFrame=s=>s&&Array.isArray(s.nums)&&s.nums.length===16&&
    s.nums.every(v=>Number.isInteger(v)&&v>=0&&v<=4)&&Array.isArray(s.walls)&&s.walls.length<=edges.size&&
    new Set(s.walls).size===s.walls.length&&s.walls.every(k=>edges.has(k))&&
    Number.isInteger(s.focus)&&s.focus>=0&&s.focus<16&&['digit','wall'].includes(s.mode);
  const valid=s=>validFrame(s)&&['past','future'].every(k=>Array.isArray(s[k])&&s[k].length<=60&&s[k].every(validFrame));
  const frame=s=>({nums:s.nums.slice(),walls:s.walls.slice(),focus:s.focus,mode:s.mode});
  const any=s=>s.nums.some(Boolean)||s.walls.length>0;
  const wallsDone=s=>s.walls.length===fullWall.length&&s.walls.every(k=>fullWall.includes(k));
  const solved=s=>s.nums.every((v,i)=>v===digits[i])&&wallsDone(s);
  const hints=[
    '第二行内数是 5，外数是 8。两个不同的数字最多能加到几？三个不同的数字最少能加到几？',
    'B 列最靠近上边的 1 能占几格？填好它后，剩下的数字中哪两个相加最小？',
    '第一行从左加到 7，要经过 B1。先确定这一段占几格，再看看哪一侧能接第四格。',
    '从 A 列上方看，提示 4 的下方第一格在哪里结束？接着转到第三行的 2。',
    '从 D 列下方的 1 入手。右上角的宫从 D1 出发，还能往哪儿走？'
  ];
  const nextStep=s=>tutorial.findIndex(([,,ns,ws])=>ns.some(i=>s.nums[i]!==digits[i])||ws.some(k=>!s.walls.includes(k)));
  const nextIndex=s=>{const n=nextStep(s);return n<0?0:n};
  const entry=(back,cls='')=>{
    const saved=valid(meta.borderPractice)?meta.borderPractice:initial();
    const subtitle=solved(saved)?'已完成 · 复盘推理':any(saved)?'继续划宫 · 4 × 4':'4 × 4 · 推数字和宫界';
    return tile(()=>open(back),'混沌边界',subtitle,'puzzle','',cls);
  };
  function open(back){
    const saved=meta.borderPractice;
    const state=valid(saved)?{...frame(saved),past:saved.past.map(frame),future:saved.future.map(frame)}:
      {...initial(),past:[],future:[]};
    const persist=()=>{
      meta.borderPractice={...frame(state),past:state.past.slice(),future:state.future.slice()};
      storage.save();
    };
    function rules(layer=1,fromBoard=false){
      const dual=layer>0,split=layer===2;
      const go=()=>play(layer);
      modal('borderRules','混沌边界',()=>`
        <div class="border-intro"><h3>先找宫界，再算每一段</h3>
          <p>这类数独把宫界藏了起来。标准大小的题要找出九个宫，每宫九格，靠上下左右连通。每行、每列、每宫各填一次 1 至 9。</p></div>
        <div class="border-sample">
          ${segments(['单层','双层 · 一格','双层 · 两格'],layer,i=>rules(i,fromBoard))}
          ${example(dual,split)}
          <div class="border-math" aria-live="polite"><b>${dual?'16 − 10 ＝ 6':'9 ＋ 1 ＝ 10'}</b><p>${dual?
            '第二段的和是 6。'+(split?'这一行用两格填 2 和 4，第二道宫界就往右移一格。':'这一行只用一格填 6。换到「双层 · 两格」看看另一种排法。'):
            '从左往右加。9 还不到 10，再加 1 刚好。这两格同宫，第一道宫界就在 1 的右边。'}</p></div>
        </div>
        <div class="border-def"><p><b>内数</b>从边缘第一格加起，遇到第一道宫界就停。</p>
          <p><b>外数</b>也从第一格加起，到第二道宫界为止。两数相减，才是中间一段的和。</p></div>
        <p class="border-task"><strong>动手练习 · 4 × 4</strong>把 16 格分成四个连通的四格宫。每行、每列、每宫都要有 1、2、3、4。没有提示的方向不限制边界和。</p>
        <details class="border-sources"><summary>参考题和视频</summary>
          <p>双层示例规则参考 cyboogie 的《Double-Stuffed Crust 11》。本页练习是另行设计的四阶题。</p>
          <div class="row wrap">${referenceLink('https://sudoku.coach/zh-cn/s/JUCo','九阶原题')}${referenceLink('https://www.bilibili.com/video/BV1RxSLz5Ev3/','双层题视频')}${referenceLink('https://www.bilibili.com/video/BV1LNSjzmEL1/','单层题视频')}</div>
        </details>`,{width:496,back:fromBoard?go:back,keepScroll:true,
          foot:()=>callBtn(()=>guide(0,go),'分步讲解','bulb')+
            callBtn(go,fromBoard?'回到练习':solved(state)?'查看完成盘':any(state)?'继续练习':'开始练习','play','primary')});
    }

    function guide(n,backToBoard,reveal=false){
      const step=tutorial[n],drawn=snapshot(n);
      const board=reveal?drawn:n?snapshot(n-1):{nums:initial().nums,walls:new Set()};
      board.high=drawn.high;
      if(!reveal)board.fresh=[];
      const next=n+1<tutorial.length?()=>guide(n+1,backToBoard):backToBoard;
      modal('borderGuide','混沌边界 · 分步讲解',()=>`
        <div class="spread border-step"><b>第 ${n+1} 步 · ${safe(step[0])}</b>${callSm(backToBoard,'回到练习','back','blue')}</div>
        ${bar(n+1,tutorial.length)}
        ${boardSvg(board)}
        <div class="border-explain"><b>${reveal?'推理过程':'先想一想'}</b>
          <p>${safe(reveal?step[1]:hints[n])}</p></div>
        <p class="sm dim">${reveal?'蓝色数字是这一步推出的结果。':'深色提示对应这一步要看的方向。'}讲解不会改动你的练习。</p>`,
        {back:backToBoard,width:486,foot:()=>
          callBtn(()=>reveal?guide(n,backToBoard):guide(n-1,backToBoard,true),reveal?'再想想':'上一步','left','',disabled(!n&&!reveal))+
          (reveal?callBtn(next,n+1<tutorial.length?'下一步':'回到练习',n+1<tutorial.length?'right':'check','primary'):callBtn(()=>guide(n,backToBoard,true),'看推理','bulb','primary'))});
    }

    function play(layer=1){
      const go=()=>play(layer),how=()=>rules(layer,true);
      const sync=(text='',cls='')=>{
        const paint=wallsDone(state);
        const digitsOn=state.mode==='digit',done=solved(state);
        $('#miniFrame').innerHTML=boardSvg({nums:state.nums,walls:new Set(state.walls),complete:done,shades:paint?[0,1,2,3]:[]},state.mode,state.focus);
        for(const b of $$('#miniModes button')){
          const on=b.dataset.mode===state.mode;
          b.setAttribute('aria-pressed',String(on));b.classList.toggle('active',on);
        }
        $('#miniPad').hidden=!digitsOn;
        $('#miniWallNote').hidden=digitsOn;
        for(const b of $$('#miniPad button')){
          const on=+b.dataset.number===state.nums[state.focus]&&+b.dataset.number!==0;
          b.classList.toggle('active',on);b.setAttribute('aria-pressed',String(on));
        }
        $('#miniUndo').disabled=!state.past.length;
        $('#miniRedo').disabled=!state.future.length;
        $('#miniReset').disabled=!any(state);
        const status=$('#miniStatus');
        status.className='border-status '+(done?'success':cls);
        status.textContent=done?'答对了！四个宫都连通，所有提示也都吻合。':text||(digitsOn?
          '已选 '+pos(state.focus)+'。选格后填 1 至 4，红线是宫界。':'点蓝线划界，点红线取消。已画 '+state.walls.length+' 段。');
        $('#miniCount').textContent='已填 '+state.nums.filter(Boolean).length+' / 16';
      };
      const edit=fn=>{
        state.past.push(frame(state));
        if(state.past.length>60)state.past.shift();
        state.future=[];
        fn();persist();sync();
      };
      const restore=(from,to)=>{
        if(!from.length)return;
        to.push(frame(state));if(to.length>60)to.shift();
        Object.assign(state,from.pop());persist();sync();
      };
      const undo=()=>restore(state.past,state.future),redo=()=>restore(state.future,state.past);
      const setMode=mode=>{state.mode=mode;sync();if(any(state)||state.past.length)persist()};
      const enter=n=>{
        if(state.mode!=='digit'||state.nums[state.focus]===n)return;
        edit(()=>state.nums[state.focus]=n);
      };
      const toggle=key=>{
        if(!edges.has(key)||state.mode!=='wall')return;
        edit(()=>{
          if(state.walls.includes(key))state.walls=state.walls.filter(k=>k!==key);
          else state.walls.push(key);
        });
      };
      const pick=el=>{
        if(el.hasAttribute('data-mini-cell')){
          state.focus=+el.dataset.miniCell;sync();
          if(any(state))persist();
        }else toggle(el.dataset.miniEdge);
      };
      const review=()=>{
        const i=state.nums.findIndex((v,j)=>v&&v!==digits[j]);
        const w=state.walls.find(k=>!fullWall.includes(k));
        if(i>=0){
          state.focus=i;state.mode='digit';
          const other=cells.find(k=>k!==i&&state.nums[k]===state.nums[i]&&(k%4===i%4||Math.floor(k/4)===Math.floor(i/4)));
          sync(other==null?pos(i)+' 的数字与提示不符，请先核对这一行和这一列。':pos(i)+' 和 '+pos(other)+' 重复填了 '+state.nums[i]+'。先核对 '+pos(i)+'。','error');
        }else if(w){
          state.mode='wall';
          sync(wallName(w)+' 不该有宫界。点这段红线可取消。','error');
        }else{
          const empty=state.nums.filter(v=>!v).length,missing=fullWall.length-state.walls.length;
          const left=[empty?'还有 '+empty+' 格未填':'',missing?'还差 '+missing+' 段宫界':''].filter(Boolean);
          sync((any(state)?'已填部分正确。':'从第二行的 5 和 8 开始。')+left.join('，')+'。',any(state)?'success':'');
        }
      };
      const check=()=>{review();$('#miniStatus').scrollIntoView({block:'nearest'})};
      const keyboard=e=>{
        if(e.altKey)return;
        if(e.ctrlKey||e.metaKey){
          if(e.key.toLowerCase()==='z'){e.preventDefault();e.shiftKey?redo():undo()}
          return;
        }
        const el=e.target.closest('[data-mini-cell],[data-mini-edge]');
        if(el&&(e.key==='Enter'||e.key===' ')){
          e.preventDefault();
          const key=el.hasAttribute('data-mini-cell')?'data-mini-cell':'data-mini-edge';
          const selector='['+key+'="'+el.getAttribute(key)+'"]';
          pick(el);$(selector)?.focus({preventScroll:true});return;
        }
        if(state.mode!=='digit')return;
        const dir={ArrowUp:-4,ArrowDown:4,ArrowLeft:-1,ArrowRight:1}[e.key];
        const digit=/^[0-4]$/.test(e.key)||e.key==='Backspace'||e.key==='Delete';
        if(!dir&&!digit)return;
        e.preventDefault();
        if(el?.hasAttribute('data-mini-cell'))state.focus=+el.dataset.miniCell;
        const f=state.focus;
        if(digit)enter(Number(e.key)||0);
        else if(f+dir>=0&&f+dir<16&&!(dir===1&&f%4===3)&&!(dir===-1&&f%4===0)){
          state.focus=f+dir;sync();
        }
        $('[data-mini-cell="'+state.focus+'"]')?.focus({preventScroll:true});
      };
      const activate=()=>{
        $('#miniFrame').onclick=e=>{
          const el=e.target.closest('[data-mini-cell],[data-mini-edge]');
          if(el){
            pick(el);
            $('#miniFrame').focus({preventScroll:true});
          }
        };
        for(const b of $$('#miniPad button'))b.onclick=()=>enter(+b.dataset.number);
        for(const b of $$('#miniModes button'))b.onclick=()=>setMode(b.dataset.mode);
        $('.dialog-body').onkeydown=keyboard;
        sync();
        $('#miniFrame').focus({preventScroll:true});
      };
      modal('borderPlay','混沌边界',()=>`
        <div class="spread border-toolbar"><span id="miniCount"></span>
          <div>${callSm(undo,'撤销','undo','','id="miniUndo"')}${callSm(redo,'重做','redo','','id="miniRedo"')}
          ${callSm(()=>ask('重置混沌边界','仅清除这道四阶练习的填数和宫界。重置后仍可以撤销。','重置',()=>{go();edit(()=>Object.assign(state,initial()))},true,go),'重置','reset','','id="miniReset"')}</div></div>
        <div class="border-paper">
          <div id="miniFrame" tabindex="-1"></div>
          <div class="border-key"><span>内数</span><span>外数</span><span>宫界</span></div>
        </div>
        <div class="segments" id="miniModes" role="group" aria-label="练习方式">
          <button type="button" data-mode="digit">${icon('keypad',17)}填数字</button>
          <button type="button" data-mode="wall">${icon('pen',17)}划宫界</button>
        </div>
        <div id="miniPad" aria-label="填入数字">${[1,2,3,4,0].map(n=>`<button type="button" aria-label="${n?'填入 '+n:'擦除数字'}" data-number="${n}">${n||icon('eraser',22)}</button>`).join('')}</div>
        <p id="miniWallNote" hidden>每宫四格，靠上下左右连通。沿宫的外缘画红线，宫界全部正确时会自动分色。</p>
        <p id="miniStatus" role="status" aria-live="polite"></p>`,{
          width:478,back:()=>rules(layer),head:()=>callSm(how,'规则','help','blue')+ib('close','关闭','close','',21),
          foot:()=>callBtn(()=>guide(nextIndex(state),go),'分步讲解','bulb')+callBtn(check,'检查','check','primary'),
          onopen:activate});
    }
    if(any(state)||state.future.length||state.past.length)play();else rules();
  }
  return {valid,tile:entry};
})();
