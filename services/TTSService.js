import * as Speech from 'expo-speech';
import { Platform } from 'react-native';

class TTSService {
  constructor() {
    this.isSpeaking = false;
    this.isPaused = false;
    this.isListening = false;
    this.recognition = null;
    this.onSpeechEnd = null;
  }

  async speak(text, options = {}) {
    console.log('TTS speak called with text:', text);
    console.log('TTS options:', options);
    
    // Use Platform.OS for reliable environment detection
    const isWeb = Platform.OS === 'web';
    
    if (isWeb) {
      return this.speakWeb(text, options);
    }

    const defaultOptions = {
      language: 'en-US',
      pitch: 1.0,
      rate: 0.9, // Slightly slower for clarity
      ...options
    };

    console.log('TTS final options:', defaultOptions);
    this.isSpeaking = true;

    return new Promise((resolve, reject) => {
      try {
        console.log('TTS starting speech...');
        Speech.speak(text, {
          ...defaultOptions,
          onDone: () => {
            console.log('TTS speech completed');
            this.isSpeaking = false;
            resolve();
          },
          onStopped: () => {
            console.log('TTS speech stopped');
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

  // Web TTS implementation using Web Speech API
  async speakWeb(text, options = {}) {
    console.log('TTS Web speak called with text:', text);
    
    if (!('speechSynthesis' in window)) {
      console.warn('Speech synthesis not supported in this browser');
      return Promise.resolve();
    }

    return new Promise((resolve) => {
      const utterance = new SpeechSynthesisUtterance(text);
      
      // Map options to Web Speech API properties
      utterance.rate = options.rate || 0.9;
      utterance.pitch = options.pitch || 1.0;
      utterance.volume = options.volume || 1.0;
      utterance.lang = options.language || 'en-US';

      utterance.onend = () => {
        console.log('Web TTS speech completed');
        this.isSpeaking = false;
        resolve();
      };

      utterance.onerror = (error) => {
        console.error('Web TTS Error:', error);
        this.isSpeaking = false;
        resolve();
      };

      this.isSpeaking = true;
      speechSynthesis.speak(utterance);
    });
  }

  async stop() {
    const isWeb = Platform.OS === 'web';
    
    if (isWeb) {
      if ('speechSynthesis' in window) {
        speechSynthesis.cancel();
      }
    } else {
      try {
        await Speech.stop();
      } catch (error) {
        console.error('TTS Stop Error:', error);
      }
    }
    this.isSpeaking = false;
    this.isPaused = false;
  }

  async pause() {
    const isWeb = Platform.OS === 'web';
    
    if (isWeb) {
      if ('speechSynthesis' in window) {
        speechSynthesis.pause();
        this.isPaused = true;
      }
    } else {
      try {
        await Speech.pause();
        this.isPaused = true;
      } catch (error) {
        console.error('TTS Pause Error:', error);
      }
    }
  }

  async resume() {
    const isWeb = Platform.OS === 'web';
    
    if (isWeb) {
      if ('speechSynthesis' in window) {
        speechSynthesis.resume();
        this.isPaused = false;
      }
    } else {
      try {
        await Speech.resume();
        this.isPaused = false;
      } catch (error) {
        console.error('TTS Resume Error:', error);
      }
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

  // Speech Recognition Methods
  async startListening(onSpeechEnd, onSpeechStart = null) {
    const isWeb = Platform.OS === 'web';
    
    if (isWeb) {
      return this.startListeningWeb(onSpeechEnd, onSpeechStart);
    } else {
      // For React Native, we'll need to use a different approach
      // For now, return a promise that resolves after a timeout
      console.log('Speech recognition not yet implemented for React Native');
      return Promise.resolve();
    }
  }

  async startListeningWeb(onSpeechEnd, onSpeechStart = null) {
    if (!('webkitSpeechRecognition' in window) && !('SpeechRecognition' in window)) {
      console.warn('Speech recognition not supported in this browser');
      return Promise.resolve();
    }

    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    this.recognition = new SpeechRecognition();
    this.onSpeechEnd = onSpeechEnd;

    this.recognition.continuous = false;
    this.recognition.interimResults = false;
    this.recognition.lang = 'en-US';

    return new Promise((resolve, reject) => {
      this.recognition.onstart = () => {
        console.log('Speech recognition started');
        this.isListening = true;
        onSpeechStart?.();
      };

      this.recognition.onresult = (event) => {
        const transcript = event.results[0][0].transcript;
        console.log('Speech recognized:', transcript);
        this.isListening = false;
        onSpeechEnd?.(transcript);
      };

      this.recognition.onerror = (event) => {
        console.error('Speech recognition error:', event.error);
        this.isListening = false;
        if (event.error === 'no-speech') {
          // No speech detected, just resolve
          resolve();
        } else {
          reject(new Error(event.error));
        }
      };

      this.recognition.onend = () => {
        console.log('Speech recognition ended');
        this.isListening = false;
        resolve();
      };

      this.recognition.start();
    });
  }

  async stopListening() {
    if (this.recognition) {
      this.recognition.stop();
      this.isListening = false;
    }
  }

  getIsListening() {
    return this.isListening;
  }
}

export default new TTSService();
