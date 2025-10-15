import { router } from 'expo-router';
import React, { useEffect, useState } from 'react';
import {
  Alert,
  FlatList,
  StyleSheet,
  Text,
  TouchableOpacity,
  View
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import ApiService from '../../services/ApiService';
import StorageService from '../../services/StorageService';

export default function HomeScreen() {
  const [scripts, setScripts] = useState([]);
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    loadScripts();
  }, []);

  const loadScripts = async () => {
    const allScripts = await StorageService.getAllScripts();
    setScripts(allScripts);
  };

  const cleanupBadScripts = async () => {
    try {
      const allScripts = await StorageService.getAllScripts();
      const validScripts = allScripts.filter(script => 
        script.classification && 
        script.classification.scenes && 
        script.classification.scenes.length > 0 &&
        script.title !== 'Untitled Script'
      );
      
      if (validScripts.length !== allScripts.length) {
        console.log(`Cleaning up ${allScripts.length - validScripts.length} bad scripts`);
        // Save only valid scripts back to storage
        await StorageService.clearAllData();
        for (const script of validScripts) {
          await StorageService.saveScript(script.title, script.classification);
        }
        await loadScripts();
        if (window.alert) {
          window.alert(`Cleanup Complete\n\nRemoved ${allScripts.length - validScripts.length} invalid scripts.`);
        }
      }
    } catch (error) {
      console.error('Cleanup error:', error);
    }
  };

  const handleUpload = async () => {
    try {
      setUploading(true);

      // Pick file and classify (sends to backend)
      const classification = await ApiService.pickAndClassifyScript(() => {});
      
      console.log('Classification result:', classification);

      // Validate classification result
      if (!classification || !classification.scenes || classification.scenes.length === 0) {
        throw new Error('Failed to process script. Please try a different file.');
      }

      // Use a better default title if none provided
      const scriptTitle = classification.title && classification.title.trim() 
        ? classification.title.trim() 
        : `Script ${new Date().toLocaleDateString()}`;

      // Save locally
      const scriptId = await StorageService.saveScript(
        scriptTitle,
        classification
      );

      // Refresh list
      await loadScripts();

      // Navigate to script detail
      router.push(`/script-detail?scriptId=${scriptId}`);

    } catch (error) {
      console.error('Upload error:', error);
      Alert.alert('Upload Failed', error.message || 'Failed to upload script. Please try again.');
    } finally {
      setUploading(false);
    }
  };

  const handleDeleteScript = async (scriptId) => {
    console.log('Delete button clicked for script:', scriptId);
    
    // Use window.confirm for web or Alert for native
    const confirmed = window.confirm 
      ? window.confirm('Delete Script?\n\nThis will permanently delete the script from your device.')
      : true; // Fallback for native
    
    if (confirmed) {
      console.log('Deleting script:', scriptId);
      try {
        await StorageService.deleteScript(scriptId);
        console.log('Script deleted successfully');
        
        // Force refresh the scripts list
        const updatedScripts = await StorageService.getAllScripts();
        setScripts(updatedScripts);
        console.log('Scripts list updated:', updatedScripts.length, 'scripts remaining');
      } catch (error) {
        console.error('Error deleting script:', error);
        if (window.alert) {
          window.alert('Failed to delete script. Please try again.');
        }
      }
    }
  };

  const renderScriptCard = ({ item }) => (
    <TouchableOpacity
      style={styles.scriptCard}
      onPress={() => router.push(`/script-detail?scriptId=${item.id}`)}
    >
      <View style={styles.scriptHeader}>
        <Text style={styles.scriptTitle}>{item.title}</Text>
        <TouchableOpacity
          style={styles.deleteButton}
          activeOpacity={0.7}
          onPress={(e) => {
            e.stopPropagation();
            debugger
            console.log('DELETE BUTTON PRESSED for script:', item.id);
            handleDeleteScript(item.id);
          }}
        >
          <Text style={styles.deleteButtonText}>×</Text>
        </TouchableOpacity>
      </View>
      <Text style={styles.scriptSubtitle}>
        {item?.classification?.totalScenes || 0} scenes • {item?.classification?.characters?.length || 0} characters
      </Text>
      <Text style={styles.scriptDate}>
        Uploaded: {new Date(item?.uploadDate).toLocaleDateString()}
      </Text>
    </TouchableOpacity>
  );

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>My Scripts</Text>
        <View style={styles.headerButtons}>
          <TouchableOpacity
            style={styles.cleanupButton}
            onPress={cleanupBadScripts}
          >
            <Text style={styles.cleanupButtonText}>🧹</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.uploadButton}
            onPress={handleUpload}
            disabled={uploading}
          >
            <Text style={styles.uploadButtonText}>
              {uploading ? "Processing..." : "+ Upload Script"}
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      {scripts.length === 0 ? (
        <View style={styles.emptyState}>
          <Text style={styles.emptyTitle}>No scripts yet</Text>
          <Text style={styles.emptySubtitle}>
            Upload your first screenplay to get started with rehearsal
          </Text>
        </View>
      ) : (
        <FlatList
          data={scripts}
          keyExtractor={item => item.id}
          renderItem={renderScriptCard}
          contentContainerStyle={styles.listContent}
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#333',
  },
  headerButtons: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#fff',
  },
  cleanupButton: {
    backgroundColor: '#FF9800',
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cleanupButtonText: {
    fontSize: 18,
  },
  uploadButton: {
    backgroundColor: '#2196F3',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
  },
  uploadButtonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: 'bold',
  },
  listContent: {
    padding: 16,
  },
  scriptCard: {
    backgroundColor: '#1a1a1a',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#333',
  },
  scriptHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 8,
  },
  scriptTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#fff',
    flex: 1,
    marginRight: 8,
  },
  deleteButton: {
    backgroundColor: '#ff4444',
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
    zIndex: 10,
  },
  deleteButtonText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: 'bold',
  },
  scriptSubtitle: {
    fontSize: 14,
    color: '#999',
    marginBottom: 4,
  },
  scriptDate: {
    fontSize: 12,
    color: '#666',
  },
  emptyState: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 32,
  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#fff',
    marginBottom: 8,
  },
  emptySubtitle: {
    fontSize: 16,
    color: '#999',
    textAlign: 'center',
    lineHeight: 24,
  },
});
