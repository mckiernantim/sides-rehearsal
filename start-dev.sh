docu#!/bin/bash

# Complete development environment startup script
# Starts: Android Emulator → Express Server → Expo App

echo "🎬 Starting Sides Ways Rehearsal Development Environment..."

# Function to check if a command exists
command_exists() {
    command -v "$1" >/dev/null 2>&1
}

# Function to cleanup on exit
cleanup() {
    echo ""
    echo "🛑 Shutting down development environment..."
    
    # Kill server if running
    if [ ! -z "$SERVER_PID" ]; then
        echo "   Stopping Express server..."
        kill $SERVER_PID 2>/dev/null
    fi
    
    # Kill emulator if running
    if [ ! -z "$EMULATOR_PID" ]; then
        echo "   Stopping Android emulator..."
        kill $EMULATOR_PID 2>/dev/null
    fi
    
    echo "✅ Cleanup complete"
    exit 0
}

# Set up cleanup trap
trap cleanup INT TERM

# Check prerequisites
echo "🔍 Checking prerequisites..."

# Check if nvm is available
if [ -f ~/.nvm/nvm.sh ]; then
    echo "✅ nvm found, will use Node.js 20"
    USE_NVM=true
else
    echo "⚠️  nvm not found, using system Node.js"
    USE_NVM=false
fi

if ! command_exists adb; then
    echo "❌ adb not found. Please install Android SDK."
    exit 1
fi

if ! command_exists emulator; then
    echo "❌ Android emulator not found. Please install Android SDK."
    exit 1
fi

# Check if server directory exists
if [ ! -d "server" ]; then
    echo "❌ Server directory not found!"
    exit 1
fi

echo "✅ Prerequisites check passed"

# Step 1: Setup Node.js environment
echo ""
echo "🔧 Setting up Node.js environment..."
if [ "$USE_NVM" = true ]; then
    source ~/.nvm/nvm.sh && nvm use 20
    if [ $? -ne 0 ]; then
        echo "⚠️  Failed to use Node.js 20, falling back to system Node.js"
        USE_NVM=false
    fi
fi

if [ "$USE_NVM" = false ]; then
    echo "   Using system Node.js: $(node --version)"
fi

# Step 2: Install server dependencies if needed
echo ""
echo "📦 Checking server dependencies..."
if [ ! -d "server/node_modules" ]; then
    echo "   Installing server dependencies..."
    cd server
    npm install
    if [ $? -ne 0 ]; then
        echo "❌ Failed to install server dependencies"
        exit 1
    fi
    cd ..
    echo "✅ Server dependencies installed"
else
    echo "✅ Server dependencies already installed"
fi

# Step 3: Kill any existing emulators
echo ""
echo "🔄 Cleaning up existing processes..."
pkill -f emulator 2>/dev/null || true
sleep 2

# Step 4: Start Android Emulator
echo ""
echo "📱 Starting Android emulator..."
emulator -avd Medium_Phone_API_36.1 &
EMULATOR_PID=$!

# Wait for emulator to boot
echo "   Waiting for emulator to boot (this may take 30-60 seconds)..."
timeout=60
counter=0
while [ $counter -lt $timeout ]; do
    if adb devices | grep -q "emulator.*device"; then
        echo "✅ Android emulator is ready!"
        break
    fi
    sleep 2
    counter=$((counter + 2))
    echo -n "."
done

if [ $counter -ge $timeout ]; then
    echo ""
    echo "⚠️  Emulator took too long to start, but continuing..."
fi

# Step 5: Start Express Server
echo ""
echo "🔧 Starting Express server on port 8080..."
cd server
npm start &
SERVER_PID=$!
cd ..

# Wait for server to start
echo "   Waiting for server to start..."
sleep 3

# Test server connection
for i in {1..10}; do
    if curl -s http://localhost:8080/health >/dev/null 2>&1; then
        echo "✅ Express server is running!"
        break
    fi
    sleep 1
    echo -n "."
done

# Step 6: Setup file access
echo ""
echo "📁 Setting up file access for Android emulator..."
if [ -f "./setup-file-access.sh" ]; then
    ./setup-file-access.sh
else
    echo "   ⚠️  File access setup script not found"
fi

# Step 7: Start Expo App
echo ""
echo "📱 Starting Expo development server..."
echo "   The app will open in your browser and on the emulator"
echo ""
echo "🎯 Development URLs:"
echo "   📱 Expo: http://localhost:8081"
echo "   🔧 Server: http://localhost:8080"
echo "   💊 Health: http://localhost:8080/health"
echo ""
echo "Press Ctrl+C to stop all services"
echo ""

# Start Expo with proper Node version
if [ "$USE_NVM" = true ]; then
    source ~/.nvm/nvm.sh && nvm use 20 && npx expo start --clear
else
    npx expo start --clear
fi

# This line will only be reached if Expo exits
cleanup
