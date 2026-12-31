package cn.sudoku.workshop.offline;
import android.app.Activity;
import android.os.Bundle;
import android.os.Build;
import android.content.ActivityNotFoundException;
import android.content.ClipData;
import android.content.ContentProvider;
import android.content.ContentValues;
import android.content.Context;
import android.content.Intent;
import android.database.Cursor;
import android.database.MatrixCursor;
import android.os.ParcelFileDescriptor;
import android.provider.MediaStore;
import android.provider.OpenableColumns;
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
 private static final int SELECT_FILE=1,SAVE_FILE=2,TAKE_PHOTO=3;
 private static final int PHOTO_GRANT=Intent.FLAG_GRANT_WRITE_URI_PERMISSION|Intent.FLAG_GRANT_READ_URI_PERMISSION;
 private Uri capture;
 @Override public void onCreate(Bundle state){
  super.onCreate(state);
  CameraProvider.cleanOldFiles(this);
  getWindow().setStatusBarColor(Color.rgb(36,105,225));
  web=new WebView(this);
  setContentView(web);
  WebSettings settings=web.getSettings();
  settings.setJavaScriptEnabled(true);
  settings.setDomStorageEnabled(true);
  settings.setAllowFileAccess(false);
  settings.setAllowContentAccess(false);
  web.setWebViewClient(new WebViewClient(){
   @Override public boolean shouldOverrideUrlLoading(WebView v,WebResourceRequest r){
    // Leave the offline WebView and its JavaScript bridge isolated from all web pages.
    Uri uri=r.getUrl();
    if(r.isForMainFrame()&&r.hasGesture()&&!r.isRedirect()&&"https".equals(uri.getScheme())){
     String host=uri.getEncodedAuthority();
     if("sudoku.coach".equals(host)||"www.bilibili.com".equals(host)||
        "www.sudokuwiki.org".equals(host)||"hodoku.sourceforge.net".equals(host)||
        ("github.com".equals(host)&&uri.getPath()!=null&&uri.getPath().startsWith("/kyoyama-kazusa/Sudoku/"))){
      try{
       startActivity(new Intent(Intent.ACTION_VIEW,uri).addCategory(Intent.CATEGORY_BROWSABLE));
      }catch(ActivityNotFoundException|SecurityException error){
       Toast.makeText(MainActivity.this,"无法打开资料链接，请检查默认浏览器",Toast.LENGTH_SHORT).show();
      }
     }
    }
    return true;
   }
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
    boolean camera=photo&&params.isCaptureEnabled();
    try{
     if(camera){
      releaseCapture();
      capture=CameraProvider.create(MainActivity.this);
      Intent intent=new Intent(MediaStore.ACTION_IMAGE_CAPTURE)
         .putExtra(MediaStore.EXTRA_OUTPUT,capture).addFlags(PHOTO_GRANT);
      intent.setClipData(ClipData.newRawUri("Sudoku",capture));
      startActivityForResult(intent,TAKE_PHOTO);
     }else if(photo&&Build.VERSION.SDK_INT>=33){
      try{
       startActivityForResult(new Intent(MediaStore.ACTION_PICK_IMAGES).setType("image/*"),SELECT_FILE);
      }catch(ActivityNotFoundException e){openDocument(true);}
     }else openDocument(photo);
    }catch(Exception e){
     if(camera)releaseCapture();
     picker=null;cb.onReceiveValue(null);notice(camera?"无法启动相机，请从相册选图":"无法打开文件选择器");
    }
    return true;
   }
  });
  web.addJavascriptInterface(new Writer(),"AndroidSave");
  web.loadUrl(URL);
 }
 private void notice(String s){Toast.makeText(this,s,Toast.LENGTH_SHORT).show();}
 private void openDocument(boolean photo){
  startActivityForResult(new Intent(Intent.ACTION_OPEN_DOCUMENT)
    .addCategory(Intent.CATEGORY_OPENABLE).setType(photo?"image/*":"*/*"),SELECT_FILE);
 }
 private void releaseCapture(){
  if(capture==null)return;
  revokeUriPermission(capture,PHOTO_GRANT);
  CameraProvider.discard(this,capture);
  capture=null;
 }
 public final class Writer {
  @JavascriptInterface public void releasePhoto(){
   runOnUiThread(()->{if(picker==null)releaseCapture();});
  }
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
     startActivityForResult(new Intent(Intent.ACTION_CREATE_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType(mime).putExtra(Intent.EXTRA_TITLE,"数独."+ext),SAVE_FILE);
    }catch(Exception e){pending=null;notice("无法创建文件");}
   });
  }
 }
 @Override protected void onActivityResult(int code,int result,Intent data){
  super.onActivityResult(code,result,data);
  Uri uri=result==RESULT_OK&&data!=null?data.getData():null;
  if(uri!=null&&!"content".equals(uri.getScheme()))uri=null;
  if(code==TAKE_PHOTO){
   if(capture!=null)revokeUriPermission(capture,PHOTO_GRANT);
   // Use the full-size image at the output URI. Camera intents commonly
   // return null data or a tiny thumbnail even when the capture succeeded.
   uri=result==RESULT_OK&&CameraProvider.ready(this,capture)?capture:null;
   if(uri==null||picker==null){
    releaseCapture();
    if(result==RESULT_OK)notice("未收到清晰的照片，请从相册选图");
   }
  }
  if((code==SELECT_FILE||code==TAKE_PHOTO)&&picker!=null){
   ValueCallback<Uri[]> callback=picker;picker=null;
   callback.onReceiveValue(uri==null?null:new Uri[]{uri});
  }
  if(code==SAVE_FILE){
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
 @Override protected void onDestroy(){if(picker!=null)picker.onReceiveValue(null);releaseCapture();web.destroy();super.onDestroy();}

 // Grant the system camera access to one app-private JPEG, never to a
 // directory or to a user-supplied path. No storage or camera permission.
 public static final class CameraProvider extends ContentProvider {
  private static File folder(Context c){return new File(c.getCacheDir(),"puzzle-capture");}
  static Uri create(Context c)throws IOException{
   File dir=folder(c);
   if(!dir.isDirectory()&&!dir.mkdirs())throw new IOException("cache unavailable");
   File temp=File.createTempFile("grid-",".jpg",dir);
   return new Uri.Builder().scheme("content").authority(c.getPackageName()+".photo")
     .appendPath(temp.getName()).build();
  }
  private static File resolve(Context c,Uri uri){
   if(uri==null||!(c.getPackageName()+".photo").equals(uri.getAuthority())||
      uri.getPathSegments().size()!=1||!uri.getLastPathSegment().matches("grid-[0-9]+[.]jpg"))return null;
   File f=new File(folder(c),uri.getLastPathSegment());
   return f.isFile()?f:null;
  }
  static boolean ready(Context c,Uri u){File f=resolve(c,u);return f!=null&&f.length()>0;}
  static void discard(Context c,Uri u){File f=resolve(c,u);if(f!=null)f.delete();}
  static void cleanOldFiles(Context c){
   File[] files=folder(c).listFiles();if(files==null)return;
   for(File f:files)if(f.isFile()&&f.lastModified()<System.currentTimeMillis()-3600000L)f.delete();
  }
  @Override public boolean onCreate(){return true;}
  @Override public String getType(Uri uri){return resolve(getContext(),uri)==null?null:"image/jpeg";}
  @Override public ParcelFileDescriptor openFile(Uri uri,String mode)throws FileNotFoundException{
   File f=resolve(getContext(),uri);
   if(f==null)throw new FileNotFoundException();
   return ParcelFileDescriptor.open(f,ParcelFileDescriptor.parseMode(mode));
  }
  @Override public Cursor query(Uri uri,String[] columns,String where,String[] args,String sort){
   File f=resolve(getContext(),uri);if(f==null)return null;
   if(columns==null)columns=new String[]{OpenableColumns.DISPLAY_NAME,OpenableColumns.SIZE};
   MatrixCursor result=new MatrixCursor(columns,1);
   MatrixCursor.RowBuilder row=result.newRow();
   for(String col:columns){
    if(OpenableColumns.DISPLAY_NAME.equals(col))row.add(f.getName());
    else if(OpenableColumns.SIZE.equals(col))row.add(f.length());
    else row.add(null);
   }
   return result;
  }
  @Override public Uri insert(Uri u,ContentValues v){throw new UnsupportedOperationException();}
  @Override public int update(Uri u,ContentValues v,String w,String[] a){return 0;}
  @Override public int delete(Uri u,String w,String[] a){return 0;}
 }
}
