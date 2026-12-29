#!/usr/bin/env bash
set -eu
cd "$(dirname "$0")"/..
# Test and release builds must never share a signing key or application data.
if [[ ${TEST_APK:-0} == 1 ]]; then
  SDK=$PWD/scratch/test-sdk
  output=$PWD/Sudoku-Workshop-Test.apk
else
  SDK=$PWD/scratch/sdk
  output=$PWD/Sudoku.apk
fi
T=${BUILD_TOOLS:-${ANDROID_HOME}/build-tools/35.0.0}
J=${ANDROID_JAR:-${ANDROID_HOME}/platforms/android-35/android.jar}
mkdir -p "$SDK/classes" "$SDK/dex" android/assets
manifest="$PWD/android/AndroidManifest.xml"
if [[ ${TEST_APK:-0} == 1 ]]; then
  sed -e 's/package="cn.sudoku.workshop.offline"/package="cn.sudoku.workshop.offline.test"/' \
      -e 's/android:name=".MainActivity"/android:name="cn.sudoku.workshop.offline.MainActivity"/' \
      -e 's/android:authorities="cn.sudoku.workshop.offline.photo"/android:authorities="cn.sudoku.workshop.offline.test.photo"/' \
      -e 's/android:label="数独"/android:label="数独（测试版）"/' \
      -e 's/android:versionName="\([^"]*\)"/android:versionName="\1-test.1"/' "$manifest" > "$SDK/AndroidManifest.xml"
  manifest="$SDK/AndroidManifest.xml"
fi
node build.js
python3 - <<'PY'
from pathlib import Path
s=Path('sudoku-workshop.html').read_text()
s=s.replace("function download(blob,filename){","""function download(blob,filename){
 if(window.AndroidSave){
  const reader=new FileReader();
  reader.onload=()=>AndroidSave.save(filename.split('.').pop(),reader.result.split(',')[1]);
  reader.readAsDataURL(blob);return
 }""").replace("location.protocol.startsWith('http')?", "!window.AndroidSave&&location.protocol.startsWith('http')?")
s=s.replace("${callBtn(offlineCopy,'下载离线 HTML','download','wide')}","").replace('离线文件可直接在浏览器中运行。要一起带走本机成绩和绘图，请另行导出进度。','更换手机或卸载应用之前，请导出当前进度。')
s=s.replace('init();\n\n})();','''window.saveSudoku=()=>storage.save();
window.androidBack=()=>{
 if($('#dialog').open){if(!g.defeated){if(modalBack)modalBack();else closeDialog()}return true}
 if(view||paused||g.screen==='draw'){document.body.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true}));return true}
 storage.save();return false
};
init();
})();''')
assert 'window.androidBack=' in s
Path('android/assets/index.html').write_text(s)
PY
java -m jdk.compiler/com.sun.tools.javac.Main -source 8 -target 8 -classpath "$J" -d "$SDK/classes" android/MainActivity.java
"$T/d8" --lib "$J" --min-api 26 --output "$SDK/dex" "$SDK"/classes/cn/sudoku/workshop/offline/*.class
"$T/aapt2" compile --dir android/res -o "$SDK/res.zip"
"$T/aapt2" link -o "$SDK/app.apk" -I "$J" --manifest "$manifest" -A android/assets "$SDK/res.zip"
zip -qj "$SDK/app.apk" "$SDK/dex/classes.dex"
"$T/zipalign" -f 4 "$SDK/app.apk" "$SDK/aligned.apk"
umask 077
cd "$SDK"
if [[ ! -f workshop.p12 && ( ${TEST_APK:-0} == 1 || -z ${SUDOKU_SIGNING_DIR:-} ) ]]; then
 openssl rand -hex 24 > pass
 keytool -genkeypair -keystore workshop.p12 -storepass:file pass -alias workshop -keyalg RSA -keysize 3072 -validity 15000 -dname 'CN=Sudoku Workshop'
fi
# An explicit release identity must already exist. Never create a different
# key under the same release name if a mounted signing directory is missing.
signing_dir="$SDK"
if [[ ${TEST_APK:-0} != 1 && -n ${SUDOKU_SIGNING_DIR:-} ]]; then
 signing_dir="$SUDOKU_SIGNING_DIR"
fi
[[ -f "$signing_dir/workshop.p12" && -f "$signing_dir/pass" ]] || { echo 'Missing signing files' >&2; exit 1; }
"$T/apksigner" sign --ks "$signing_dir/workshop.p12" --ks-pass file:"$signing_dir/pass" --out "$output" aligned.apk
"$T/apksigner" verify --verbose "$output"
"$T/aapt" dump badging "$output"|head -10
