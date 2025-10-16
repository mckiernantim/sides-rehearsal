// Test script to verify TTS functionality
const { execSync } = require('child_process');

console.log('🔊 Testing TTS functionality...\n');

try {
  // Check if emulator is running
  console.log('1. Checking Android emulator...');
  const devices = execSync('adb devices', { encoding: 'utf8' });
  if (!devices.includes('emulator')) {
    throw new Error('No Android emulator detected');
  }
  console.log('   ✅ Emulator is running');

  // Check app permissions
  console.log('\n2. Checking audio permissions...');
  const permissions = execSync('adb shell dumpsys package com.anonymous.sideswaysrehearsal | grep permission', { encoding: 'utf8' });
  const hasRecordAudio = permissions.includes('android.permission.RECORD_AUDIO');
  const hasModifyAudio = permissions.includes('android.permission.MODIFY_AUDIO_SETTINGS');
  
  console.log(`   RECORD_AUDIO: ${hasRecordAudio ? '✅' : '❌'}`);
  console.log(`   MODIFY_AUDIO_SETTINGS: ${hasModifyAudio ? '✅' : '❌'}`);

  // Grant audio permissions if needed
  if (!hasRecordAudio || !hasModifyAudio) {
    console.log('\n3. Granting audio permissions...');
    execSync('adb shell pm grant com.anonymous.sideswaysrehearsal android.permission.RECORD_AUDIO');
    execSync('adb shell pm grant com.anonymous.sideswaysrehearsal android.permission.MODIFY_AUDIO_SETTINGS');
    console.log('   ✅ Audio permissions granted');
  }

  // Check TTS engine
  console.log('\n4. Checking TTS engine...');
  try {
    const ttsEngines = execSync('adb shell pm list packages | grep tts', { encoding: 'utf8' });
    if (ttsEngines.trim()) {
      console.log('   ✅ TTS engines found:');
      ttsEngines.split('\n').forEach(engine => {
        if (engine.trim()) console.log(`      - ${engine.trim()}`);
      });
    } else {
      console.log('   ⚠️  No TTS engines found');
    }
  } catch (error) {
    console.log('   ⚠️  Could not check TTS engines');
  }

  // Test audio output
  console.log('\n5. Testing audio output...');
  try {
    execSync('adb shell "am start -a android.intent.action.VIEW -d \'https://www.youtube.com/watch?v=dQw4w9WgXcQ\'"');
    console.log('   ✅ Opened YouTube test video');
    console.log('   💡 Check if you can hear audio from the emulator');
  } catch (error) {
    console.log('   ⚠️  Could not test audio output');
  }

  console.log('\n🎯 TTS troubleshooting complete!');
  console.log('📱 Next steps:');
  console.log('   1. Restart your app to apply new permissions');
  console.log('   2. Check the console logs for TTS debug messages');
  console.log('   3. Make sure emulator volume is up');
  console.log('   4. Try the rehearsal feature again');

} catch (error) {
  console.error('\n❌ Error:', error.message);
  console.log('\n🔧 Troubleshooting:');
  console.log('   1. Make sure Android emulator is running');
  console.log('   2. Check emulator audio settings');
  console.log('   3. Restart the emulator if needed');
}
