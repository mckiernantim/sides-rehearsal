#!/bin/bash

# Script to configure Android emulator for better file access
echo "🔧 Configuring Android emulator for file access..."

# Check if emulator is running
if ! adb devices | grep -q "emulator.*device"; then
    echo "❌ No Android emulator detected. Please start your emulator first."
    exit 1
fi

echo "✅ Android emulator detected"

# Grant all necessary permissions
echo "🔐 Granting file access permissions..."
adb shell pm grant com.anonymous.sideswaysrehearsal android.permission.READ_EXTERNAL_STORAGE
adb shell pm grant com.anonymous.sideswaysrehearsal android.permission.WRITE_EXTERNAL_STORAGE
adb shell pm grant com.anonymous.sideswaysrehearsal android.permission.READ_MEDIA_IMAGES
adb shell pm grant com.anonymous.sideswaysrehearsal android.permission.READ_MEDIA_VIDEO
adb shell pm grant com.anonymous.sideswaysrehearsal android.permission.READ_MEDIA_VISUAL_USER_SELECTED

# Create organized directories
echo "📁 Creating organized file directories..."
adb shell mkdir -p /sdcard/Download/DesktopPDFs
adb shell mkdir -p /sdcard/Download/TestScripts
adb shell mkdir -p /sdcard/Documents/Scripts

# Set up file sharing
echo "📤 Setting up file sharing..."
adb shell am start -a android.intent.action.VIEW -d "content://com.android.externalstorage.documents/root/primary"

# Enable developer options for file access
echo "⚙️  Enabling developer options..."
adb shell settings put global development_settings_enabled 1
adb shell settings put global adb_enabled 1

echo ""
echo "✅ Emulator configured for file access!"
echo ""
echo "📱 Now you can:"
echo "   1. Drag PDF files from your desktop into the emulator window"
echo "   2. Use the file picker to navigate to Downloads folder"
echo "   3. Run: ./push-desktop-files.sh to push files via command line"
echo ""
echo "🎯 File locations in emulator:"
echo "   - Downloads/DesktopPDFs/ (for desktop files)"
echo "   - Downloads/TestScripts/ (for test files)"
echo "   - Documents/Scripts/ (for script files)"
