const http=require('node:http'),fs=require('node:fs');
module.exports=async function server(){
  const srv=http.createServer((req,res)=>{res.setHeader('Content-Type','text/html;charset=utf-8');res.end(fs.readFileSync('public/index.html'))});
  await new Promise(r=>srv.listen(0,'127.0.0.1',r));
  return {url:'http://127.0.0.1:'+srv.address().port+'/',close:()=>srv.close()};
};
