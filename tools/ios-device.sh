#!/bin/sh
set -e
cd "$(dirname "$0")/.."

BUILD_FOLDER=ios/App/build
OWN_OPTIONS=ios/App/exportOptions.plist
DEVICE_LIST=$BUILD_FOLDER/devices.json
APP=$BUILD_FOLDER/device/Build/Products/Debug-iphoneos/App.app
APP_IDENTIFIER=com.dabadaba.app

if [ ! -f "$OWN_OPTIONS" ]; then
  echo "Make $OWN_OPTIONS first. The README shows what to put in it."
  exit 1
fi

mkdir -p "$BUILD_FOLDER"
TEAM=$(/usr/libexec/PlistBuddy -c 'Print :teamID' "$OWN_OPTIONS")
xcrun devicectl list devices --json-output "$DEVICE_LIST" > /dev/null
PHONE=$(python3 -c '
import json, sys
devices = json.load(open(sys.argv[1]))["result"]["devices"]
paired = [
    device["hardwareProperties"]["udid"]
    for device in devices
    if device.get("connectionProperties", {}).get("pairingState") == "paired"
    and device.get("hardwareProperties", {}).get("udid", "").count("-") == 1
]
print(paired[0] if paired else "")
' "$DEVICE_LIST")

if [ -z "$PHONE" ]; then
  echo "No iPhone or iPad is connected and trusted."
  exit 1
fi

npm run ios
xcodebuild \
  -project ios/App/App.xcodeproj \
  -scheme App \
  -configuration Debug \
  -destination "id=$PHONE" \
  -derivedDataPath "$BUILD_FOLDER/device" \
  DEVELOPMENT_TEAM="$TEAM" \
  -allowProvisioningUpdates \
  -allowProvisioningDeviceRegistration \
  build
xcrun devicectl device install app --device "$PHONE" "$APP"
xcrun devicectl device process launch --device "$PHONE" "$APP_IDENTIFIER"
echo "The game is open on the device."
