#!/bin/sh
set -e
cd "$(dirname "$0")/.."

DESTINATION=${1:-export}
BUILD_FOLDER=ios/App/build
ARCHIVE=$BUILD_FOLDER/DabaDaba.xcarchive
EXPORT_FOLDER=$BUILD_FOLDER/$DESTINATION
OWN_OPTIONS=ios/App/exportOptions.plist
USED_OPTIONS=$BUILD_FOLDER/${DESTINATION}Options.plist

if [ ! -f "$OWN_OPTIONS" ]; then
  echo "Make $OWN_OPTIONS first. The README shows what to put in it."
  exit 1
fi

npm run ios
mkdir -p "$BUILD_FOLDER"
rm -rf "$ARCHIVE" "$EXPORT_FOLDER"
sed "s#<string>export</string>#<string>$DESTINATION</string>#" "$OWN_OPTIONS" > "$USED_OPTIONS"
xcodebuild archive \
  -project ios/App/App.xcodeproj \
  -scheme App \
  -configuration Release \
  -destination 'generic/platform=iOS' \
  -archivePath "$ARCHIVE" \
  CODE_SIGNING_ALLOWED=NO
xcodebuild -exportArchive \
  -archivePath "$ARCHIVE" \
  -exportOptionsPlist "$USED_OPTIONS" \
  -exportPath "$EXPORT_FOLDER" \
  -allowProvisioningUpdates

if [ "$DESTINATION" = upload ]; then
  echo "The build is on its way to App Store Connect."
else
  echo "The app file is $EXPORT_FOLDER/App.ipa"
fi
