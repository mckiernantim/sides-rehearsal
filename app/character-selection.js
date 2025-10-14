import { router, useLocalSearchParams } from 'expo-router';
import React from 'react';
import {
    ScrollView,
    StyleSheet,
    Text,
    TouchableOpacity,
    View
} from 'react-native';

export default function CharacterSelectionScreen() {
  const { scriptId, scene } = useLocalSearchParams();
  
  const sceneData = JSON.parse(scene);

  const handleCharacterSelect = (character) => {
    router.push({
      pathname: '/rehearsal',
      params: {
        scriptId: scriptId,
        scene: scene,
        character
      }
    });
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Who are you playing?</Text>
        <Text style={styles.subtitle}>{sceneData.sceneHeader}</Text>
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        {sceneData.characters.map((character, index) => (
          <TouchableOpacity
            key={index}
            style={styles.characterCard}
            onPress={() => handleCharacterSelect(character)}
          >
            <Text style={styles.characterName}>{character}</Text>
            <Text style={styles.arrow}>→</Text>
          </TouchableOpacity>
        ))}
      </ScrollView>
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
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 14,
    color: '#999',
  },
  content: {
    padding: 16,
  },
  characterCard: {
    backgroundColor: '#1a1a1a',
    borderRadius: 12,
    padding: 20,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#333',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  characterName: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#fff',
  },
  arrow: {
    fontSize: 24,
    color: '#2196F3',
  },
});
