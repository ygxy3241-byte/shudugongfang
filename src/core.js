/* Independent 6×6 and 9×9 engine. Bits 0 … 8 stand for the digits 1 … 9. */
const Sudoku = (() => {
  'use strict';
  const sample = '000060300200000800670000000000840000100000020000300000003000570000201000050000000';
  const range = n => Array.from({length:n}, (_,k)=>k);
  const bit = d => 1 << (d-1), digit = m => 32-Math.clz32(m);
  const digits = range(512).map(m=>range(9).map(i=>i+1).filter(d=>m&bit(d)));
  const pop = digits.map(a=>a.length);
  const tables = {};
  function table(n=9) {
    if (tables[n]) return tables[n];
    if (n!==6 && n!==9) throw Error('棋盘尺寸不正确');
    const h=n/3, full=(1<<n)-1, N=n*n, cells=range(N), nums=digits[full];
    const row=cells.map(i=>Math.floor(i/n)), col=cells.map(i=>i%n);
    const box=cells.map(i=>Math.floor(row[i]/h)*h+Math.floor(col[i]/3));
    const units=range(n*3).map(()=>[]), houses=cells.map(i=>[row[i],n+col[i],n*2+box[i]]);
    for (const i of cells) for (const u of houses[i]) units[u].push(i);
    const peers=cells.map(i=>Array.from(new Set(houses[i].flatMap(u=>units[u]))).filter(j=>i!==j));
    const sees=cells.map(i=>cells.map(j=>i!==j&&(row[i]===row[j]||col[i]===col[j]||box[i]===box[j])));
    const coord=i=>String.fromCharCode(65+col[i])+(row[i]+1);
    const label=u=>u<n?'第 '+(u+1)+' 行':u<2*n?String.fromCharCode(65+u-n)+' 列':'第 '+(u-2*n+1)+' 宫';
    return tables[n]={n,h,N,full,cells,nums,row,col,box,units,houses,peers,sees,coord,label};
  }
  function random(seed) {
    let state=2166136261;
    for(const ch of String(seed)) state=Math.imul(16777619,state^ch.charCodeAt(0));
    return ()=>{
      let a=state+=0x6d2b79f5;
      a=Math.imul(a^(a>>>15),a|1); a^=a+Math.imul(a^(a>>>7),a|61);
      return ((a^(a>>>14))>>>0)/4294967296;
    };
  }
  function shuffle(items,rng=Math.random){
    const a=items.slice();
    for(let i=a.length-1;i>0;i--){const j=Math.floor(rng()*(i+1)); [a[i],a[j]]=[a[j],a[i]]}
    return a;
  }
  function array(s){return typeof s==='string'?Array.from(s,x=>x==='.'?0:Number(x)):Array.from(s)}
  function conflicts(grid){
    const t=table(Math.sqrt(grid.length)), bad=new Set();
    for(const i of t.cells) if(grid[i] && (grid[i]>t.n||grid[i]<0||t.peers[i].some(j=>grid[i]===grid[j]))) bad.add(i);
    return bad;
  }
  function candidates(g, excluded=null) {
    const t=table(Math.sqrt(g.length)), used=new Uint16Array(t.n*3);
    for (const i of t.cells) if(g[i]) for(const u of t.houses[i]) used[u]|=bit(+g[i]);
    return t.cells.map(i=>g[i]?0:t.full&~(used[t.row[i]]|used[t.n+t.col[i]]|used[2*t.n+t.box[i]]|(excluded?.[i]||0)));
  }
  // Branch on the tightest cell or house-digit constraint. Counting stops at limit.
  function solve(input, limit=2, rng=null, maxSteps=500000) {
    const g=array(input), t=table(Math.sqrt(g.length)), {n,cells,houses,units,full}=t;
    const used=new Uint16Array(n*3), masks=new Uint16Array(t.N);
    let count=0, solution=null, steps=0, branches=0, aborted=false, left=g.length;
    for(const i of cells) {
      const d=g[i];
      if(!Number.isInteger(d)||d<0||d>n) return {count:0,invalid:true};
      if(!d) continue;
      left--;
      for(const u of houses[i]){
        if(used[u]&bit(d)) return {count:0,invalid:true};
        used[u]|=bit(d);
      }
    }
    function visit(remaining) {
      if(++steps>maxSteps){aborted=true;return}
      if(!remaining){if(!solution)solution=g.slice();count++;return}
      let p=-1, m=0, best=10, focus=-1, houseDigit=0, ties=0;
      for(let i=0;i<g.length;i++) if(!g[i]){
        const [a,b,c]=houses[i], avail=full&~(used[a]|used[b]|used[c]);
        masks[i]=avail;
        const k=pop[avail];
        if(!k)return;
        if(k<best){best=k;p=i;m=avail;ties=1}
        else if(rng&&k===best && rng()<1/++ties){p=i;m=avail}
      }
      if(best>1){
        outer:for(let u=0;u<3*n;u++){
          let free=full&~used[u];
          while(free){
            const b=free&-free;free-=b;
            let k=0,single=-1;
            for(const j of units[u])if(!g[j]&&(masks[j]&b)){single=j;if(++k>=best)break}
            if(!k)return;
            if(k===1){focus=-1;p=single;m=b;best=1;break outer}
            if(k<best){best=k;focus=u;houseDigit=b}
          }
        }
      }
      if(best>1)branches++;
      let choices=focus<0?digits[m]:units[focus].filter(i=>!g[i]&&(masks[i]&houseDigit));
      if(rng&&choices.length>1)choices=shuffle(choices,rng);
      for(const v of choices) {
        const i=focus<0?p:v,d=focus<0?v:digit(houseDigit), b=bit(d), [a1,a2,a3]=houses[i];
        g[i]=d;used[a1]|=b;used[a2]|=b;used[a3]|=b;
        visit(remaining-1);
        g[i]=0;used[a1]^=b;used[a2]^=b;used[a3]^=b;
        if(count>=limit||aborted)return;
      }
    }
    visit(left);
    return {count,solution,steps,branches,aborted};
  }
  function transform(input, seed){
    const g=array(input), t=table(Math.sqrt(g.length)), rng=random(seed), ns=[0,...shuffle(t.nums,rng)];
    const perm=h=>shuffle(range(t.n/h),rng).flatMap(k=>shuffle(range(h),rng).map(r=>k*h+r));
    const rows=perm(t.h), cols=perm(3), flip=t.n===9&&rng()>.5;
    return t.cells.map(i=>ns[g[rows[flip?t.col[i]:t.row[i]]*t.n+cols[flip?t.row[i]:t.col[i]]]]).join('');
  }
  function generate(n,clues,rng){
    const t=table(n), g=solve(Array(t.N).fill(0),1,rng).solution;
    let left=t.N;
    const path=shuffle(t.cells,rng);
    for(const symmetric of [true,false]){
      for(const i of path) {
        if(!g[i]||left<=clues)continue;
        const j=symmetric?t.N-1-i:i, d=g[i], e=g[j];
        if(i!==j && left<clues+2)continue;
        g[i]=g[j]=0;
        const ans=solve(g,2,null,24000);
        if(ans.count!==1||ans.aborted){g[i]=d;g[j]=e}
        else left-=(1+(i!==j&&e?1:0));
      }
      if(left<=clues)break;
    }
    return g;
  }
  function combos(list,k,fn,part=[],start=0) {
    if(!k)return fn(part.slice());
    for(let i=start;i<=list.length-k;i++){
      part.push(list[i]); const out=combos(list,k-1,fn,part,i+1);part.pop();
      if(out)return out;
    }
  }
  return {sample,range,bit,digit,digits,pop,table,random,shuffle,array,conflicts,candidates,solve,transform,generate,combos};
})();
if(typeof module!=='undefined'&&module.exports) module.exports=Sudoku;
