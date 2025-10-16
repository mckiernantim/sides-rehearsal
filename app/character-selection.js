import { router, useLocalSearchParams } from 'expo-router';
import React, { useState } from 'react';
import {
    ScrollView,
    StyleSheet,
    Text,
    TouchableOpacity,
    View
} from 'react-native';

export default function CharacterSelectionScreen() {
  const { scriptId, script } = useLocalSearchParams();
  const [selectedCharacter, setSelectedCharacter] = useState(null);
  
  const scriptData = JSON.parse(script);
  const allCharacters = scriptData.classification?.characters || scriptData.characters || [];

  console.log('Script data:', scriptData);
  console.log('Script classification:', scriptData.classification);
  console.log('All characters:', allCharacters);
  console.log('Characters length:', allCharacters.length);
  console.log('Character structure:', allCharacters[0]);

  const handleCharacterSelect = (character) => {
    setSelectedCharacter(character);
  };

  const handleSceneSelect = (scene) => {
    router.push({
      pathname: '/rehearsal',
      params: {
        scriptId: scriptId,
        scene: JSON.stringify(scene),
        character: selectedCharacter
      }
    });
  };

  const getScenesForCharacter = (character) => {
    // Find the character object to get their scene indices
    const characterObj = allCharacters.find(char => char.name === character);
    console.log('Character object for', character, ':', characterObj);
    
    if (!characterObj) {
      console.log('No character object found for:', character);
      return [];
    }
    
    // Filter scenes by the scene indices this character appears in
    const scenes = scriptData.classification?.scenes || scriptData.scenes || [];
    console.log('Available scenes:', scenes.length);
    console.log('Character scene indices:', characterObj.scenes);
    
    const characterScenes = scenes.filter((scene, index) => 
      characterObj.scenes.includes(index)
    );
    
    console.log('Filtered scenes for character:', characterScenes.length);
    return characterScenes;
  };

  if (selectedCharacter) {
    const characterScenes = getScenesForCharacter(selectedCharacter);
    
    return (
      <View style={styles.container}>
        <View style={styles.header}>
          <TouchableOpacity 
            style={styles.backButton}
            onPress={() => setSelectedCharacter(null)}
          >
            <Text style={styles.backButtonText}>← Back</Text>
          </TouchableOpacity>
          <Text style={styles.title}>Scenes for {selectedCharacter}</Text>
          <Text style={styles.subtitle}>
            {characterScenes.length} scene{characterScenes.length !== 1 ? 's' : ''} found
          </Text>
        </View>

        <ScrollView contentContainerStyle={styles.content}>
          {characterScenes.length > 0 ? (
            characterScenes.map((scene, index) => (
              <TouchableOpacity
                key={index}
                style={styles.sceneCard}
                onPress={() => handleSceneSelect(scene)}
              >
                <View style={styles.sceneHeader}>
                  <Text style={styles.sceneNumber}>Scene {scene.sceneNumber}</Text>
                  <Text style={styles.lineCount}>{scene.lines.length} lines</Text>
                </View>
                <Text style={styles.sceneHeaderText}>{scene.sceneHeader}</Text>
                <Text style={styles.sceneDescription}>
                  {scene.lines.filter(line => line.speaker === selectedCharacter).length} of your lines
                </Text>
              </TouchableOpacity>
            ))
          ) : (
            <View style={styles.emptyState}>
              <Text style={styles.emptyStateText}>
                No scenes found for {selectedCharacter}
              </Text>
            </View>
          )}
        </ScrollView>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Who are you playing?</Text>
        <Text style={styles.subtitle}>Select your character to see their scenes</Text>
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        {allCharacters.length > 0 ? (
          allCharacters.map((character, index) => {
            const sceneCount = getScenesForCharacter(character.name).length;
            return (
              <TouchableOpacity
                key={index}
                style={styles.characterCard}
                onPress={() => handleCharacterSelect(character.name)}
              >
                <View style={styles.characterInfo}>
                  <Text style={styles.characterName}>{character.name}</Text>
                  <Text style={styles.sceneCount}>
                    {sceneCount} scene{sceneCount !== 1 ? 's' : ''}
                  </Text>
                </View>
                <Text style={styles.arrow}>→</Text>
              </TouchableOpacity>
            );
          })
        ) : (
          <View style={styles.emptyState}>
            <Text style={styles.emptyStateText}>
              No characters found in this script
            </Text>
            <Text style={styles.emptyStateSubtext}>
              Check the console for debugging info
            </Text>
            <Text style={styles.debugText}>
              Script keys: {Object.keys(scriptData).join(', ')}
            </Text>
            <Text style={styles.debugText}>
              Classification keys: {scriptData.classification ? Object.keys(scriptData.classification).join(', ') : 'No classification'}
            </Text>
          </View>
        )}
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
  backButton: {
    marginBottom: 8,
  },
  backButtonText: {
    fontSize: 16,
    color: '#2196F3',
    fontWeight: '600',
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
  characterInfo: {
    flex: 1,
  },
  characterName: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#fff',
    marginBottom: 4,
  },
  sceneCount: {
    fontSize: 14,
    color: '#999',
  },
  arrow: {
    fontSize: 24,
    color: '#2196F3',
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
    fontSize: 16,
    fontWeight: 'bold',
    color: '#2196F3',
  },
  lineCount: {
    fontSize: 12,
    color: '#999',
  },
  sceneHeaderText: {
    fontSize: 14,
    color: '#fff',
    marginBottom: 8,
  },
  sceneDescription: {
    fontSize: 12,
    color: '#999',
  },
  emptyState: {
    padding: 40,
    alignItems: 'center',
  },
  emptyStateText: {
    fontSize: 16,
    color: '#999',
    textAlign: 'center',
    marginBottom: 8,
  },
  emptyStateSubtext: {
    fontSize: 14,
    color: '#666',
    textAlign: 'center',
  },
  debugText: {
    fontSize: 12,
    color: '#444',
    textAlign: 'center',
    marginTop: 8,
    fontFamily: 'monospace',
  },
});
