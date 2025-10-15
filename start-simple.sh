#!/bin/bash

# Simple development startup script with nvm
# Starts: Node 20 → Android Emulator → Express Server → Expo App

echo "🎬 Starting Sides Ways Rehearsal Development Environment..."

# Step 0: Setup Node.js environment with nvm
echo ""
echo "🔧 Setting up Node.js environment..."

# Load nvm if it exists
if [ -s "$HOME/.nvm/nvm.sh" ]; then
    source "$HOME/.nvm/nvm.sh"
    echo "   Found nvm, switching to Node.js 20..."
    nvm use 20
    if [ $? -ne 0 ]; then
        echo "⚠️  Failed to use Node.js 20, falling back to system Node.js"
    else
        echo "✅ Using Node.js: $(node --version)"
    fi
else
    echo "⚠️  nvm not found, using system Node.js: $(node --version)"
    echo "⚠️  WARNING: You need Node.js 20+ for this project to work properly"
fi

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

if ! command -v adb >/dev/null 2>&1; then
    echo "❌ adb not found. Please install Android SDK."
    exit 1
fi

if ! command -v emulator >/dev/null 2>&1; then
    echo "❌ Android emulator not found. Please install Android SDK."
    exit 1
fi

if ! command -v node >/dev/null 2>&1; then
    echo "❌ Node.js not found. Please install Node.js."
    exit 1
fi

if ! command -v npm >/dev/null 2>&1; then
    echo "❌ npm not found. Please install npm."
    exit 1
fi

# Check if server directory exists
if [ ! -d "server" ]; then
    echo "❌ Server directory not found!"
    exit 1
fi

echo "✅ Prerequisites check passed"
echo "   Using Node.js: $(node --version)"

# Step 1: Install server dependencies if needed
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

# Step 2: Kill all existing processes
echo ""
echo "🔄 Cleaning up existing processes..."

# NUCLEAR OPTION - Kill everything
echo "   Killing ALL Node.js processes..."
killall node 2>/dev/null || true

echo "   Killing Expo processes..."
pkill -9 -f "expo\|react-native\|metro" 2>/dev/null || true

echo "   Killing Android emulator..."
pkill -9 -f emulator 2>/dev/null || true

echo "   Killing ADB processes..."
pkill -9 -f adb 2>/dev/null || true

echo "   Waiting for cleanup..."
sleep 3

# Final verification
echo "   Verifying ports are free..."
if lsof -ti:8080 >/dev/null 2>&1; then
    echo "     ⚠️  Port 8080 still in use - force killing!"
    lsof -ti:8080 | xargs kill -9 2>/dev/null || true
fi
if lsof -ti:8081 >/dev/null 2>&1; then
    echo "     ⚠️  Port 8081 still in use - force killing!"
    lsof -ti:8081 | xargs kill -9 2>/dev/null || true
fi

# Step 3: Start Android Emulator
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

# Step 4: Start Express Server
echo ""
echo "🔧 Starting Express server on port 8080..."
cd server
if [ -s "$HOME/.nvm/nvm.sh" ]; then
    source "$HOME/.nvm/nvm.sh" && nvm use 20 && npm start &
else
    npm start &
fi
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

# Step 5: Start Expo App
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

# Start Expo with nvm
if [ -s "$HOME/.nvm/nvm.sh" ]; then
    source "$HOME/.nvm/nvm.sh" && nvm use 20 && npx expo start --clear
else
    npx expo start --clear
fi

# This line will only be reached if Expo exits
cleanup
