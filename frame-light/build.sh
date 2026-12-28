#!/bin/sh
# Builds frame-light.apk on Linux. Needs: apt install aapt apksigner zipalign dalvik-exchange libandroid-23-java, and a JDK.
# KEY is the signing key, which is kept out of this repo. Updates must use the same one.
set -e; cd "$(dirname "$0")"; KEY=${KEY:?Set KEY to the keystore file}; JAR=${JAR:-/usr/lib/android-sdk/platforms/android-23/android.jar}; O=$(mktemp -d)
javac -nowarn -source 8 -target 8 -bootclasspath "$JAR" -d "$O/c" src/com/sammy/framelight/*.java
dalvik-exchange --dex --min-sdk-version=23 --output="$O/classes.dex" "$O/c"
aapt package -f -M AndroidManifest.xml -I "$JAR" -F "$O/a.apk"
(cd "$O" && aapt add a.apk classes.dex >/dev/null)
zipalign -f 4 "$O/a.apk" "$O/b.apk"
apksigner sign --ks "$KEY" --ks-pass pass:framelight --out frame-light.apk "$O/b.apk"
rm -rf "$O"; apksigner verify --min-sdk-version 23 frame-light.apk && ls -l frame-light.apk
