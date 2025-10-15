import { router, useLocalSearchParams } from 'expo-router';
import React, { useCallback, useEffect, useState } from 'react';
import {
    Alert,
    StyleSheet,
    Text,
    TouchableOpacity,
    View
} from 'react-native';
import StorageService from '../services/StorageService';

export default function ScriptDetailScreen() {
  const { scriptId } = useLocalSearchParams();
  const [script, setScript] = useState(null);

  const loadScript = useCallback(async () => {
    const loadedScript = await StorageService.getScript(scriptId);
    setScript(loadedScript);
  }, [scriptId]);

  useEffect(() => {
    loadScript();
  }, [loadScript]);

  const handleDeleteScript = async () => {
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
            router.replace('/(tabs)'); // Navigate back to home screen
          }
        }
      ]
    );
  };


  if (!script) {
    return (
      <View style={styles.container}>
        <Text style={styles.loadingText}>Loading...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View style={styles.titleContainer}>
          <Text style={styles.title}>{script.title}</Text>
          <TouchableOpacity
            style={styles.deleteButton}
            onPress={handleDeleteScript}
          >
            <Text style={styles.deleteButtonText}>🗑️</Text>
          </TouchableOpacity>
        </View>
        <Text style={styles.subtitle}>
          {script.classification.totalScenes} scenes • {script.classification.characters.length} characters
        </Text>
      </View>

      <View style={styles.instructionHeader}>
        <Text style={styles.instructionTitle}>Ready to Rehearse?</Text>
        <Text style={styles.instructionText}>
          Select your character to see their scenes and start rehearsing
        </Text>
      </View>

      <View style={styles.listContent}>
        <TouchableOpacity
          style={styles.characterSelectionButton}
          onPress={() => 
            router.push({
              pathname: '/character-selection',
              params: {
                scriptId: scriptId,
                script: JSON.stringify(script)
              }
            })
          }
        >
          <Text style={styles.characterSelectionButtonText}>
            Choose Your Character
          </Text>
          <Text style={styles.characterSelectionButtonSubtext}>
            {script.classification.characters.length} characters available
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000',
  },
  header: {
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#333',
  },
  titleContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#fff',
    flex: 1,
  },
  deleteButton: {
    backgroundColor: '#ff4444',
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 12,
  },
  deleteButtonText: {
    fontSize: 16,
  },
  subtitle: {
    fontSize: 14,
    color: '#999',
  },
  instructionHeader: {
    padding: 16,
    backgroundColor: '#1a1a1a',
    borderBottomWidth: 1,
    borderBottomColor: '#333',
  },
  instructionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#fff',
    marginBottom: 4,
  },
  instructionText: {
    fontSize: 14,
    color: '#999',
  },
  listContent: {
    padding: 16,
  },
  characterSelectionButton: {
    backgroundColor: '#2196F3',
    borderRadius: 12,
    padding: 24,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#1976D2',
  },
  characterSelectionButtonText: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#fff',
    marginBottom: 8,
  },
  characterSelectionButtonSubtext: {
    fontSize: 14,
    color: '#E3F2FD',
  },
  sceneCard: {
    backgroundColor: '#1a1a1a',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#333',
  },
  sceneHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  sceneNumber: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#2196F3',
  },
  lineCount: {
    fontSize: 12,
    color: '#666',
  },
  sceneHeaderText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#fff',
    marginBottom: 8,
  },
  charactersText: {
    fontSize: 14,
    color: '#999',
  },
  loadingText: {
    fontSize: 16,
    color: '#999',
    textAlign: 'center',
    marginTop: 50,
  },
});
