import { router, useLocalSearchParams } from 'expo-router';
import React, { useEffect, useState } from 'react';
import {
    FlatList,
    StyleSheet,
    Text,
    TouchableOpacity,
    View
} from 'react-native';
import StorageService from '../services/StorageService';

export default function ScriptDetailScreen() {
  const { scriptId } = useLocalSearchParams();
  const [script, setScript] = useState(null);

  useEffect(() => {
    loadScript();
  }, []);

  const loadScript = async () => {
    const loadedScript = await StorageService.getScript(scriptId);
    setScript(loadedScript);
  };

  const renderSceneCard = ({ item }) => (
    <TouchableOpacity
      style={styles.sceneCard}
      onPress={() => 
        router.push({
          pathname: '/character-selection',
          params: {
            scriptId: scriptId,
            scene: JSON.stringify(item)
          }
        })
      }
    >
      <View style={styles.sceneHeader}>
        <Text style={styles.sceneNumber}>Scene {item.sceneNumber}</Text>
        <Text style={styles.lineCount}>{item.lines.length} lines</Text>
      </View>
      <Text style={styles.sceneHeaderText}>{item.sceneHeader}</Text>
      <Text style={styles.charactersText}>
        Characters: {item.characters.join(', ')}
      </Text>
    </TouchableOpacity>
  );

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
        <Text style={styles.title}>{script.title}</Text>
        <Text style={styles.subtitle}>
          {script.classification.totalScenes} scenes
        </Text>
      </View>

      <FlatList
        data={script.classification.scenes}
        keyExtractor={(item, index) => index.toString()}
        renderItem={renderSceneCard}
        contentContainerStyle={styles.listContent}
      />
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
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#fff',
    marginBottom: 4,
  },
  subtitle: {
    fontSize: 14,
    color: '#999',
  },
  listContent: {
    padding: 16,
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
