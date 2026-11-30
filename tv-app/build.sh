#!/usr/bin/env bash
# Builds lock-it-tv.apk with the plain Android SDK tools (no Gradle).
# usage: ANDROID_SDK=/path/to/sdk KEYSTORE=lockit.jks KEYPASS=... ./build.sh
set -euo pipefail
cd "$(dirname "$0")"
BT="$ANDROID_SDK/build-tools/34.0.0" JAR="$ANDROID_SDK/platforms/android-34/android.jar" OUT=build VER=${VERSION:-1}
rm -rf $OUT && mkdir -p $OUT/gen $OUT/classes
"$BT/aapt2" compile --dir res -o $OUT/res.zip
"$BT/aapt2" link -I "$JAR" --manifest AndroidManifest.xml --min-sdk-version 21 --target-sdk-version 34 \
  --version-code "$VER" --version-name "1.$VER" --java $OUT/gen -o $OUT/base.apk $OUT/res.zip
javac -source 8 -target 8 -bootclasspath "$JAR" -nowarn -Xlint:-options -d $OUT/classes $(find src $OUT/gen -name '*.java')
"$BT/d8" --min-api 21 --lib "$JAR" --output $OUT $(find $OUT/classes -name '*.class')
(cd $OUT && cp base.apk unsigned.apk && zip -q unsigned.apk classes.dex)
"$BT/zipalign" -f -p 4 $OUT/unsigned.apk $OUT/aligned.apk
"$BT/apksigner" sign --ks "$KEYSTORE" --ks-pass env:KEYPASS --out lock-it-tv.apk $OUT/aligned.apk
"$BT/apksigner" verify lock-it-tv.apk && ls -l lock-it-tv.apk
