#!/bin/bash

# Script to push PDF files from desktop to Android emulator
echo "📤 Pushing PDF files from desktop to Android emulator..."

# Check if emulator is running
if ! adb devices | grep -q "emulator.*device"; then
    echo "❌ No Android emulator detected. Please start your emulator first."
    exit 1
fi

# Create target directory
echo "📁 Creating target directory..."
adb shell mkdir -p /sdcard/Download/DesktopPDFs

# Find PDF files on desktop
echo "🔍 Looking for PDF files on desktop..."
DESKTOP_PDFS=$(find ~/Desktop -name "*.pdf" -type f 2>/dev/null)

if [ -z "$DESKTOP_PDFS" ]; then
    echo "❌ No PDF files found on desktop"
    echo "💡 Place some PDF files on your desktop and run this script again"
    exit 1
fi

# Push each PDF file
echo "📤 Pushing PDF files..."
count=0
for pdf in $DESKTOP_PDFS; do
    filename=$(basename "$pdf")
    echo "   Pushing: $filename"
    if adb push "$pdf" "/sdcard/Download/DesktopPDFs/$filename"; then
        echo "   ✅ Success: $filename"
        ((count++))
    else
        echo "   ❌ Failed: $filename"
    fi
done

echo ""
echo "✅ Pushed $count PDF files to emulator"
echo "📱 In your app, navigate to: Downloads > DesktopPDFs"
echo ""
echo "💡 To push individual files later:"
echo "   adb push /path/to/your/file.pdf /sdcard/Download/DesktopPDFs/"
