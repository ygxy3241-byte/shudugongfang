// Test data transcribed from a photographed in-progress puzzle. Recreate a
// colored board with both large digits and small pencil notes for regression.
const puzzle='791000360862039000345000090073600020059372000280090037030510000918004003520903010';
async function fixture(page,options={}){
 const data=await page.evaluate(({puzzle,options})=>{
  const n=Math.sqrt(puzzle.length),side=n*80;
  const {size=720,slant=false,wrong=false,ink='dark',blank=false,unclear=false,frame=true}=options;
  const c=document.createElement('canvas'),cx=c.getContext('2d');
  c.width=frame?size+68:size+4;c.height=frame?Math.round(size*1.54):size+4;
  cx.fillStyle='#f6f8fc';cx.fillRect(0,0,c.width,c.height);
  if(frame){cx.fillStyle='#354564';cx.font='500 23px sans-serif';cx.fillText('Sudoku',38,48)}
  cx.translate(c.width/2,c.height/2);
  if(slant)cx.transform(.913,-.058,.074,.952,0,0);
  cx.scale(size/side,size/side);cx.translate(-side/2,-side/2);
  const colors=['#d8f3ef','#e7edfe','#fff1da','#f4e8fc','#ecf4db','#e8e6fc','#def5f8','#fde7e8','#fffbd4'];
  const notes={27:'14',36:'146',42:'1468',43:'48',44:'1468',47:'46',54:'46',56:'467',74:'467'};
  const blue=[1,2,13,14,18,19,28,29,38,45,46,64,71,72,73,75,77];
  if(blank)return c.toDataURL();
  for(let i=0;i<n*n;i++){
    const col=i%n,row=Math.floor(i/n),x=col*80,y=row*80;
    cx.fillStyle=colors[Math.floor(row/(n/3))*3+Math.floor(col/3)];cx.fillRect(x,y,80,80);
    if(i===42){cx.strokeStyle='#e3b252';cx.lineWidth=3;cx.strokeRect(x+2,y+2,76,76)}
    const digit=wrong&&i===0?'9':puzzle[i];if(n===6&&digit==='0')continue;
    if(digit==='0'&&!notes[i])continue;
    cx.fillStyle=blue.includes(i)?'#30599c':'#202938';
    if(ink==='pale'&&i===0)cx.fillStyle='#92a49f';
    cx.save();cx.translate(x+40,y+40);cx.scale(.82,1);
    cx.font=notes[i]?'600 17px Arial':'600 '+(options.font||45)+'px Arial';
    cx.textAlign='center';cx.textBaseline='middle';cx.fillText(notes[i]||digit,0,3);cx.restore();
    if(unclear&&i===0){cx.fillStyle='#202938';cx.fillRect(x+32,y+25,15,30)}
  }
  for(let j=0;j<=n;j++){
    const major=j%3===0;
    cx.strokeStyle=major?'#677593':'#ffffff';cx.lineWidth=major?2.4:1.8;
    cx.beginPath();cx.moveTo(80*j,0);cx.lineTo(80*j,side);cx.moveTo(0,80*j);cx.lineTo(side,80*j);cx.stroke();
  }
  return c.toDataURL();
 },{puzzle:options.puzzle||puzzle,options});
 return {name:'notes.png',mimeType:'image/png',buffer:Buffer.from(data.split(',')[1],'base64')};
}
module.exports={puzzle,fixture};
