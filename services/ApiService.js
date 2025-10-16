import AsyncStorage from '@react-native-async-storage/async-storage';
import * as DocumentPicker from 'expo-document-picker';
import { Platform } from 'react-native';
import { v4 as uuidv4 } from 'uuid';

const API_BASE_URL = 'http://localhost:8080';
const DEVICE_ID_KEY = 'device_id';

class ApiService {
  constructor() {
    this.deviceId = null;
    this.initPromise = null;
  }

  async initDeviceId() {
    if (this.initPromise) {
      return this.initPromise;
    }

    this.initPromise = this._initDeviceId();
    return this.initPromise;
  }

  async _initDeviceId() {
    try {
      let id = await AsyncStorage.getItem(DEVICE_ID_KEY);
      if (!id) {
        id = uuidv4();
        await AsyncStorage.setItem(DEVICE_ID_KEY, id);
      }
      this.deviceId = id;
    } catch (error) {
      console.error('Failed to initialize device ID:', error);
      // Fallback to a random ID if AsyncStorage fails
      this.deviceId = uuidv4();
    }
  }

  async classifyScript(fileUri) {
    try {
      // Ensure device ID is initialized
      if (!this.deviceId) {
        await this.initDeviceId();
      }

      console.log('File selected:', fileUri);
      
      // This method is now only used for React Native
      // For web, use pickAndClassifyScript directly
      const formData = new FormData();
      const fileObject = {
        uri: fileUri,
        type: 'application/pdf',
        name: 'script.pdf'
      };
      formData.append('script', fileObject);

      console.log('Sending request to:', `${API_BASE_URL}/api/v2/classify-ephemeral`);
      console.log('Environment: native');
      console.log('FormData entries:');
      for (let [key, value] of formData.entries()) {
        console.log(key, value);
      }

      const response = await fetch(`${API_BASE_URL}/api/v2/classify-ephemeral`, {
        method: 'POST',
        headers: {
          'X-App-Version': '1.0.0',
          'X-Device-ID': this.deviceId
        },
        body: formData
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      return await response.json();
    } catch (error) {
      if (error.response?.status === 429) {
        throw new Error('Rate limit exceeded. Please try again later.');
      }
      if (error.code === 'ECONNABORTED') {
        throw new Error('Classification timed out. Please try a smaller script.');
      }
      throw new Error(error.response?.data?.error || 'Classification failed');
    }
  }

  async pickAndClassifyScript(onProgress) {
    try {
      // Check if we're running in web environment
      // Use Platform.OS for reliable detection
      const isWeb = Platform.OS === 'web';
      
      if (isWeb) {
        // For web environment, handle file picking and uploading in one step
        return new Promise((resolve, reject) => {
          const input = document.createElement('input');
          input.type = 'file';
          input.accept = '.pdf,application/pdf';
          
          input.onchange = async (e) => {
            const file = e.target.files[0];
            if (!file) {
              reject(new Error('No file selected'));
              return;
            }
            
            console.log('Selected file:', file.name, file.type, file.size);
            
            onProgress?.('Uploading script...');
            
            // Ensure device ID is initialized
            if (!this.deviceId) {
              await this.initDeviceId();
            }
            
            const formData = new FormData();
            formData.append('script', file);
            
            try {
              const response = await fetch(`${API_BASE_URL}/api/v2/classify-ephemeral`, {
                method: 'POST',
                headers: {
                  'X-App-Version': '1.0.0',
                  'X-Device-ID': this.deviceId
                },
                body: formData
              });
              
              if (!response.ok) {
                throw new Error(`HTTP error! status: ${response.status}`);
              }
              
              resolve(await response.json());
            } catch (error) {
              reject(error);
            }
          };
          
          input.click();
        });
      } else {
        // For React Native, use the original flow
        // Step 1: Pick file
        const result = await DocumentPicker.getDocumentAsync({
          type: 'application/pdf',
          copyToCacheDirectory: true
        });

        if (result.type === 'cancel') {
          throw new Error('File selection cancelled');
        }

        onProgress?.('Uploading script...');

        // Step 2: Classify
        const classification = await this.classifyScript(result.uri);

        return classification;
      }
    } catch (error) {
      throw error;
    }
  }
}

export default new ApiService();
