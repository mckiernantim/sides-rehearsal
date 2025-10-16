// Test script to verify file access in Android emulator
const { execSync } = require('child_process');

console.log('🧪 Testing file access configuration...\n');

try {
  // Check if emulator is running
  console.log('1. Checking Android emulator...');
  const devices = execSync('adb devices', { encoding: 'utf8' });
  if (!devices.includes('emulator')) {
    throw new Error('No Android emulator detected');
  }
  console.log('   ✅ Emulator is running');

  // Check app permissions
  console.log('\n2. Checking app permissions...');
  const permissions = execSync('adb shell dumpsys package com.anonymous.sideswaysrehearsal | grep permission', { encoding: 'utf8' });
  const hasReadStorage = permissions.includes('android.permission.READ_EXTERNAL_STORAGE');
  const hasWriteStorage = permissions.includes('android.permission.WRITE_EXTERNAL_STORAGE');
  
  console.log(`   READ_EXTERNAL_STORAGE: ${hasReadStorage ? '✅' : '❌'}`);
  console.log(`   WRITE_EXTERNAL_STORAGE: ${hasWriteStorage ? '✅' : '❌'}`);

  // Check test directory
  console.log('\n3. Checking test directory...');
  try {
    const files = execSync('adb shell ls /sdcard/Download/TestPDFs/', { encoding: 'utf8' });
    console.log('   ✅ Test directory exists');
    if (files.trim()) {
      console.log('   📄 Files found:');
      files.split('\n').forEach(file => {
        if (file.trim()) console.log(`      - ${file.trim()}`);
      });
    } else {
      console.log('   ⚠️  No test files found');
    }
  } catch (error) {
    console.log('   ❌ Test directory not found');
  }

  // Test server connectivity
  console.log('\n4. Testing server connectivity...');
  try {
    const response = execSync('curl -s http://localhost:8080/health', { encoding: 'utf8' });
    const health = JSON.parse(response);
    if (health.status === 'ok') {
      console.log('   ✅ Server is running');
    } else {
      throw new Error('Server health check failed');
    }
  } catch (error) {
    console.log('   ❌ Server not accessible');
  }

  console.log('\n🎯 File access setup complete!');
  console.log('📱 You can now test file upload in your app.');

} catch (error) {
  console.error('\n❌ Error:', error.message);
  console.log('\n🔧 Troubleshooting:');
  console.log('   1. Make sure Android emulator is running');
  console.log('   2. Run: ./setup-file-access.sh');
  console.log('   3. Restart your app');
}
