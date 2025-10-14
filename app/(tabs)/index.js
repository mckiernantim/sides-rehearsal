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

  const handleUpload = async () => {
    try {
      setUploading(true);

      // Pick file and classify (sends to backend)
      const classification = await ApiService.pickAndClassifyScript(() => {});

      // Save locally
      const scriptId = await StorageService.saveScript(
        classification.title || 'Untitled Script',
        classification
      );

      // Refresh list
      await loadScripts();

      // Navigate to script detail
      router.push(`/script-detail?scriptId=${scriptId}`);

    } catch (error) {
      Alert.alert('Upload Failed', error.message);
    } finally {
      setUploading(false);
    }
  };

  const handleDeleteScript = async (scriptId) => {
    Alert.alert(
      'Delete Script',
      'This will permanently delete the script from your device.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            await StorageService.deleteScript(scriptId);
            await loadScripts();
          }
        }
      ]
    );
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
          onPress={() => handleDeleteScript(item.id)}
        >
          <Text style={styles.deleteButtonText}>×</Text>
        </TouchableOpacity>
      </View>
      <Text style={styles.scriptSubtitle}>
        {item.classification.totalScenes} scenes • {item.classification.characters.length} characters
      </Text>
      <Text style={styles.scriptDate}>
        Uploaded: {new Date(item.uploadDate).toLocaleDateString()}
      </Text>
    </TouchableOpacity>
  );

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>My Scripts</Text>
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
    </View>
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
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#fff',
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
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  deleteButtonText: {
    color: '#fff',
    fontSize: 16,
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
