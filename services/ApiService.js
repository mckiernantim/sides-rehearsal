import AsyncStorage from '@react-native-async-storage/async-storage';
import axios from 'axios';
import * as DocumentPicker from 'expo-document-picker';
import { v4 as uuidv4 } from 'uuid';

const API_BASE_URL = 'https://your-heroku-app.herokuapp.com';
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

      const formData = new FormData();
      formData.append('script', {
        uri: fileUri,
        type: 'application/pdf',
        name: 'script.pdf'
      });

      const response = await axios.post(
        `${API_BASE_URL}/api/v2/classify-ephemeral`,
        formData,
        {
          headers: {
            'Content-Type': 'multipart/form-data',
            'X-App-Version': '1.0.0',
            'X-Device-ID': this.deviceId
          },
          timeout: 60000, // 60 seconds
          onUploadProgress: (progressEvent) => {
            const percentCompleted = Math.round(
              (progressEvent.loaded * 100) / progressEvent.total
            );
            console.log('Upload progress:', percentCompleted + '%');
          }
        }
      );

      return response.data;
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
    } catch (error) {
      throw error;
    }
  }
}

export default new ApiService();
