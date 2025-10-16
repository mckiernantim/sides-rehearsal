#!/bin/bash

# Setup script for file access in Android emulator
echo "🔧 Setting up file access for Android emulator..."

# Check if emulator is running
if ! adb devices | grep -q "emulator.*device"; then
    echo "❌ No Android emulator detected. Please start your emulator first."
    echo "   Run: emulator -avd Medium_Phone_API_36.1"
    exit 1
fi

echo "✅ Android emulator detected"

# Create a test PDF directory on the emulator
echo "📁 Creating test directory on emulator..."
adb shell mkdir -p /sdcard/Download/TestPDFs

# Copy some test PDFs from desktop if they exist
echo "📄 Looking for test PDFs on desktop..."
DESKTOP_PDFS=$(find ~/Desktop -name "*.pdf" -type f 2>/dev/null | head -3)

if [ -n "$DESKTOP_PDFS" ]; then
    echo "📤 Copying PDFs from desktop to emulator..."
    for pdf in $DESKTOP_PDFS; do
        filename=$(basename "$pdf")
        echo "   Copying: $filename"
        adb push "$pdf" "/sdcard/Download/TestPDFs/"
    done
    echo "✅ PDFs copied to emulator"
else
    echo "⚠️  No PDFs found on desktop. You can manually copy PDFs to:"
    echo "   /sdcard/Download/TestPDFs/"
    echo "   Or use: adb push your-file.pdf /sdcard/Download/TestPDFs/"
fi

# Set up file sharing permissions
echo "🔐 Setting up file access permissions..."
adb shell pm grant com.anonymous.sideswaysrehearsal android.permission.READ_EXTERNAL_STORAGE
adb shell pm grant com.anonymous.sideswaysrehearsal android.permission.WRITE_EXTERNAL_STORAGE

# For Android 13+ (API 33+), grant media permissions
adb shell pm grant com.anonymous.sideswaysrehearsal android.permission.READ_MEDIA_IMAGES
adb shell pm grant com.anonymous.sideswaysrehearsal android.permission.READ_MEDIA_VIDEO
adb shell pm grant com.anonymous.sideswaysrehearsal android.permission.READ_MEDIA_VISUAL_USER_SELECTED

echo "✅ Permissions granted"

# List available files
echo "📋 Available files in emulator:"
adb shell ls -la /sdcard/Download/TestPDFs/ 2>/dev/null || echo "   No files found in test directory"

echo ""
echo "🎯 Setup complete! Your app should now be able to access files."
echo "📱 Test by:"
echo "   1. Open your app in the emulator"
echo "   2. Go to the Upload tab"
echo "   3. Tap 'Choose PDF'"
echo "   4. Navigate to Downloads/TestPDFs to find your files"
echo ""
echo "💡 If you need to add more PDFs later, use:"
echo "   adb push your-file.pdf /sdcard/Download/TestPDFs/"
