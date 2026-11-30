#!/bin/bash
# Builds the unsigned Yum Yum iPhone app on a Mac. Output: YumYum-unsigned.ipa (sign and install it with iLoader / your Apple ID).
set -euo pipefail
cd "$(dirname "$0")"
command -v xcodebuild >/dev/null || { echo "Xcode command-line tools not found."; exit 1; }
echo "Using $(xcodebuild -version | tr '\n' ' ')"
rm -rf build Payload YumYum-unsigned.ipa
xcodebuild -project ios/App/App.xcodeproj -scheme App -configuration Release -sdk iphoneos -destination 'generic/platform=iOS' \
  -archivePath build/YumYum.xcarchive -derivedDataPath build/DerivedData \
  CODE_SIGNING_ALLOWED=NO CODE_SIGNING_REQUIRED=NO CODE_SIGN_IDENTITY="" archive > build-log.txt 2>&1 \
  || { echo "Build failed. Last lines:"; tail -40 build-log.txt; exit 1; }
APP="build/YumYum.xcarchive/Products/Applications/App.app"
[ -d "$APP" ] || { echo "$APP is missing. See build-log.txt"; exit 1; }
mkdir Payload && cp -R "$APP" Payload/ && zip -qry YumYum-unsigned.ipa Payload && rm -rf Payload
echo "Done: $(pwd)/YumYum-unsigned.ipa"
