package cn.sudoku.workshop.offline;
import android.app.Activity;
import android.os.Bundle;
import android.content.Intent;
import android.graphics.Color;
import android.net.Uri;
import android.webkit.*;
import android.widget.Toast;
import java.io.*;
import java.util.Collections;

public class MainActivity extends Activity {
 private static final String URL="https://appassets.androidplatform.net/index.html";
 private WebView web;
 private ValueCallback<Uri[]> picker;
 private byte[] pending;
 @Override public void onCreate(Bundle state){
  super.onCreate(state);
  getWindow().setStatusBarColor(Color.rgb(36,105,225));
  web=new WebView(this);
  setContentView(web);
  WebSettings settings=web.getSettings();
  settings.setJavaScriptEnabled(true);
  settings.setDomStorageEnabled(true);
  settings.setAllowFileAccess(false);
  settings.setAllowContentAccess(false);
  web.setWebViewClient(new WebViewClient(){
   @Override public boolean shouldOverrideUrlLoading(WebView v,WebResourceRequest r){return true;}
   @Override public WebResourceResponse shouldInterceptRequest(WebView v,WebResourceRequest r){
    if(URL.equals(r.getUrl().toString())&&r.isForMainFrame()){
     try{return new WebResourceResponse("text/html","UTF-8",200,"OK",Collections.singletonMap("Cache-Control","no-store"),getAssets().open("index.html"));}catch(IOException ignored){}
    }
    return new WebResourceResponse("text/plain","UTF-8",new ByteArrayInputStream(new byte[0]));
   }
  });
  web.setWebChromeClient(new WebChromeClient(){
   @Override public boolean onShowFileChooser(WebView v,ValueCallback<Uri[]> cb,FileChooserParams params){
    if(picker!=null)picker.onReceiveValue(null);
    picker=cb;
    boolean photo=false;
    for(String type:params.getAcceptTypes())if(type.startsWith("image/"))photo=true;
    try{startActivityForResult(new Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType(photo?"image/*":"*/*"),1);}
    catch(Exception e){picker=null;cb.onReceiveValue(null);notice("无法打开文件选择器");}
    return true;
   }
  });
  web.addJavascriptInterface(new Writer(),"AndroidSave");
  web.loadUrl(URL);
 }
 private void notice(String s){Toast.makeText(this,s,Toast.LENGTH_SHORT).show();}
 public final class Writer {
  @JavascriptInterface public void save(String ext,String encoded){
   if(encoded==null||encoded.length()>18000000)return;
   final String mime;
   if("png".equals(ext))mime="image/png";
   else if("json".equals(ext))mime="application/json";
   else if("html".equals(ext))mime="text/html";
   else return;
   runOnUiThread(()->{
    if(pending!=null||isFinishing())return;
    try{
     pending=android.util.Base64.decode(encoded,0);
     startActivityForResult(new Intent(Intent.ACTION_CREATE_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType(mime).putExtra(Intent.EXTRA_TITLE,"数独工坊."+ext),2);
    }catch(Exception e){pending=null;notice("无法创建文件");}
   });
  }
 }
 @Override protected void onActivityResult(int code,int result,Intent data){
  super.onActivityResult(code,result,data);
  Uri uri=result==RESULT_OK&&data!=null?data.getData():null;
  if(uri!=null&&!"content".equals(uri.getScheme()))uri=null;
  if(code==1&&picker!=null){picker.onReceiveValue(uri==null?null:new Uri[]{uri});picker=null;}
  if(code==2){
   byte[] bytes=pending;pending=null;
   if(uri!=null&&bytes!=null){
    try(OutputStream out=getContentResolver().openOutputStream(uri,"wt")){out.write(bytes);out.flush();}
    catch(Exception e){notice("保存失败");return;}
    notice("已保存");
   }
  }
 }
 @Override public void onBackPressed(){
  web.evaluateJavascript("window.androidBack && window.androidBack()",value->{if(!"true".equals(value))moveTaskToBack(true);});
 }
 @Override protected void onPause(){web.evaluateJavascript("window.saveSudoku && window.saveSudoku()",null);web.onPause();super.onPause();}
 @Override protected void onResume(){super.onResume();web.onResume();}
 @Override protected void onDestroy(){if(picker!=null)picker.onReceiveValue(null);web.destroy();super.onDestroy();}
}
