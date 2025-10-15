import AsyncStorage from '@react-native-async-storage/async-storage';
import { v4 as uuidv4 } from 'uuid';

const SCRIPTS_KEY = 'rehearsal_scripts';

class StorageService {
  // Get all scripts
  async getAllScripts() {
    try {
      const data = await AsyncStorage.getItem(SCRIPTS_KEY);
      return data ? JSON.parse(data) : [];
    } catch (error) {
      console.error('Failed to load scripts:', error);
      return [];
    }
  }

  // Save new script
  async saveScript(title, classification) {
    try {
      const scripts = await this.getAllScripts();
      
      const newScript = {
        id: uuidv4(),
        title: title || 'Untitled Script',
        uploadDate: new Date().toISOString(),
        classification,
        rehearsalSessions: []
      };
      
      scripts.push(newScript);
      await AsyncStorage.setItem(SCRIPTS_KEY, JSON.stringify(scripts));
      
      return newScript.id;
    } catch (error) {
      console.error('Failed to save script:', error);
      throw error;
    }
  }

  // Get single script
  async getScript(scriptId) {
    const scripts = await this.getAllScripts();
    return scripts.find(s => s.id === scriptId) || null;
  }

  // Delete script
  async deleteScript(scriptId) {
    console.log('StorageService: Deleting script with ID:', scriptId);
    const scripts = await this.getAllScripts();
    console.log('StorageService: Current scripts count:', scripts.length);
    const filtered = scripts.filter(s => s.id !== scriptId);
    console.log('StorageService: Scripts after filtering:', filtered.length);
    await AsyncStorage.setItem(SCRIPTS_KEY, JSON.stringify(filtered));
    console.log('StorageService: Script deleted successfully');
  }

  // Save rehearsal session
  async saveRehearsalSession(scriptId, sessionData) {
    const scripts = await this.getAllScripts();
    const script = scripts.find(s => s.id === scriptId);
    
    if (script) {
      script.rehearsalSessions.push({
        id: uuidv4(),
        date: new Date().toISOString(),
        ...sessionData
      });
      script.lastRehearsed = new Date().toISOString();
      await AsyncStorage.setItem(SCRIPTS_KEY, JSON.stringify(scripts));
    }
  }

  // Clear all data (for testing)
  async clearAllData() {
    await AsyncStorage.removeItem(SCRIPTS_KEY);
  }
}

export default new StorageService();
