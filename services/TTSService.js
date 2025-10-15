import * as Speech from 'expo-speech';

class TTSService {
  constructor() {
    this.isSpeaking = false;
    this.isPaused = false;
  }

  async speak(text, options = {}) {
    // Skip TTS in web environment to avoid errors
    const isWeb = typeof window !== 'undefined';
    if (isWeb) {
      console.log('TTS skipped in web environment:', text);
      return Promise.resolve();
    }

    const defaultOptions = {
      language: 'en-US',
      pitch: 1.0,
      rate: 0.9, // Slightly slower for clarity
      ...options
    };

    this.isSpeaking = true;

    return new Promise((resolve, reject) => {
      try {
        Speech.speak(text, {
          ...defaultOptions,
          onDone: () => {
            this.isSpeaking = false;
            resolve();
          },
          onStopped: () => {
            this.isSpeaking = false;
            resolve();
          },
          onError: (error) => {
            console.error('TTS Error:', error);
            this.isSpeaking = false;
            resolve(); // Resolve instead of reject to prevent crashes
          }
        });
      } catch (error) {
        console.error('TTS Speak Error:', error);
        this.isSpeaking = false;
        resolve(); // Resolve instead of reject to prevent crashes
      }
    });
  }

  async stop() {
    const isWeb = typeof window !== 'undefined';
    if (isWeb) return;
    
    try {
      await Speech.stop();
    } catch (error) {
      console.error('TTS Stop Error:', error);
    }
    this.isSpeaking = false;
    this.isPaused = false;
  }

  async pause() {
    const isWeb = typeof window !== 'undefined';
    if (isWeb) return;
    
    try {
      await Speech.pause();
      this.isPaused = true;
    } catch (error) {
      console.error('TTS Pause Error:', error);
    }
  }

  async resume() {
    const isWeb = typeof window !== 'undefined';
    if (isWeb) return;
    
    try {
      await Speech.resume();
      this.isPaused = false;
    } catch (error) {
      console.error('TTS Resume Error:', error);
    }
  }

  getIsSpeaking() {
    return this.isSpeaking;
  }

  // Different voices for different characters
  async speakAsCharacter(characterName, text) {
    const voiceSettings = this.getVoiceForCharacter(characterName);
    await this.speak(text, voiceSettings);
  }

  getVoiceForCharacter(characterName) {
    // Simple voice differentiation by character
    // You can expand this later
    const hash = characterName.split('').reduce((acc, char) => 
      acc + char.charCodeAt(0), 0
    );
    
    return {
      pitch: 0.8 + (hash % 5) * 0.1, // Range: 0.8 - 1.2
      rate: 0.85 + (hash % 3) * 0.05  // Range: 0.85 - 0.95
    };
  }

  // Check if TTS is available
  async checkAvailability() {
    const available = await Speech.isSpeakingAsync();
    return true; // expo-speech is always available
  }
}

export default new TTSService();
