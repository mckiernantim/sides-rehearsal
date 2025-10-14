import { router, useLocalSearchParams } from 'expo-router';
import React, { useEffect, useState } from 'react';
import {
    Alert,
    ScrollView,
    StyleSheet,
    Text,
    TouchableOpacity,
    View
} from 'react-native';
import StorageService from '../services/StorageService';
import TTSService from '../services/TTSService';

export default function RehearsalScreen() {
  const { scriptId, scene, character } = useLocalSearchParams();
  
  const sceneData = JSON.parse(scene);
  
  const [currentLineIndex, setCurrentLineIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [rehearsalComplete, setRehearsalComplete] = useState(false);

  // Filter lines for rehearsal (dialogue and action only)
  const rehearsalLines = sceneData.lines.filter(line => 
    line.category === 'dialogue' || 
    line.category === 'action' ||
    line.category === 'character'
  );

  const currentLine = rehearsalLines[currentLineIndex];
  const isUserLine = currentLine?.speaker === character;

  useEffect(() => {
    // Auto-play when scene starts
    handlePlay();
    
    return () => {
      // Cleanup: stop TTS when leaving screen
      TTSService.stop();
    };
  }, []);

  const handlePlay = async () => {
    if (currentLineIndex >= rehearsalLines.length) {
      handleComplete();
      return;
    }

    setIsPlaying(true);
    setIsPaused(false);

    await processCurrentLine();
  };

  const processCurrentLine = async () => {
    const line = rehearsalLines[currentLineIndex];

    // If it's the user's line, wait for them to advance
    if (line.speaker === character) {
      setIsPlaying(false);
      return;
    }

    // If it's another character's line, speak it with TTS
    if (line.speaker && line.speaker !== character) {
      try {
        await TTSService.speakAsCharacter(line.speaker, line.text);
        
        // Auto-advance to next line after speaking
        if (!isPaused) {
          advanceToNextLine();
        }
      } catch (error) {
        console.error('TTS failed:', error);
        setIsPlaying(false);
      }
    } else if (line.category === 'action') {
      // For action lines, speak briefly then auto-advance
      await TTSService.speak(`Action: ${line.text}`, { rate: 1.1 });
      if (!isPaused) {
        advanceToNextLine();
      }
    }
  };

  const advanceToNextLine = () => {
    if (currentLineIndex < rehearsalLines.length - 1) {
      setCurrentLineIndex(currentLineIndex + 1);
    } else {
      handleComplete();
    }
  };

  const handleContinue = () => {
    // User clicked "Continue" after their line
    advanceToNextLine();
    setIsPlaying(true);
    
    // Continue processing
    setTimeout(() => {
      processCurrentLine();
    }, 100);
  };

  const handlePause = async () => {
    await TTSService.stop();
    setIsPlaying(false);
    setIsPaused(true);
  };

  const handleSkipLine = () => {
    TTSService.stop();
    advanceToNextLine();
    if (isPlaying) {
      setTimeout(() => processCurrentLine(), 100);
    }
  };

  const handleRestart = () => {
    TTSService.stop();
    setCurrentLineIndex(0);
    setIsPlaying(false);
    setIsPaused(false);
    setRehearsalComplete(false);
  };

  const handleComplete = async () => {
    setRehearsalComplete(true);
    setIsPlaying(false);

    // Save rehearsal session
    await StorageService.saveRehearsalSession(scriptId, {
      sceneId: sceneData.sceneNumber,
      character: character,
      completed: true,
      duration: 0 // TODO: Track actual duration
    });

    Alert.alert(
      'Scene Complete!',
      'Great work! Ready to go again?',
      [
        { text: 'Back to Scenes', onPress: () => router.back() },
        { text: 'Rehearse Again', onPress: handleRestart }
      ]
    );
  };

  const getLineStyle = (line) => {
    if (line.speaker === character) {
      return styles.userLine;
    }
    return styles.otherLine;
  };

  const getLineBackgroundColor = (index) => {
    if (index === currentLineIndex) {
      return '#2196F3';
    }
    if (index < currentLineIndex) {
      return '#1a1a1a';
    }
    return '#0a0a0a';
  };

  return (
    <View style={styles.container}>
      {/* Scene header */}
      <View style={styles.header}>
        <Text style={styles.sceneHeader}>{sceneData.sceneHeader}</Text>
        <Text style={styles.yourCharacter}>
          You: <Text style={styles.characterHighlight}>{character}</Text>
        </Text>
      </View>

      {/* Lines display */}
      <ScrollView 
        style={styles.linesContainer}
        contentContainerStyle={styles.linesContent}
        ref={ref => {
          // Auto-scroll to current line
          if (ref && currentLine) {
            ref.scrollTo({ 
              y: currentLineIndex * 100, 
              animated: true 
            });
          }
        }}
      >
        {rehearsalLines.map((line, index) => (
          <View
            key={index}
            style={[
              styles.lineContainer,
              { backgroundColor: getLineBackgroundColor(index) }
            ]}
          >
            {line.category === 'character' || line.speaker ? (
              <>
                <Text style={[
                  styles.characterName,
                  line.speaker === character && styles.userCharacterName
                ]}>
                  {line.speaker || line.text}
                </Text>
                {index === currentLineIndex && line.speaker === character && (
                  <Text style={styles.yourTurnIndicator}>YOUR LINE</Text>
                )}
              </>
            ) : line.category === 'action' ? (
              <Text style={styles.actionText}>{line.text}</Text>
            ) : (
              <Text style={[
                styles.dialogueText,
                getLineStyle(line),
                index === currentLineIndex && styles.currentLineText
              ]}>
                {line.text}
              </Text>
            )}
          </View>
        ))}
      </ScrollView>

      {/* Controls */}
      <View style={styles.controls}>
        <Text style={styles.progressText}>
          {currentLineIndex + 1} / {rehearsalLines.length}
        </Text>

        <View style={styles.buttonRow}>
          {isUserLine ? (
            // User's turn - show Continue button
            <TouchableOpacity
              style={[styles.controlButton, styles.continueButton]}
              onPress={handleContinue}
            >
              <Text style={styles.controlButtonText}>Continue →</Text>
            </TouchableOpacity>
          ) : (
            // AI is speaking - show pause/play
            <>
              <TouchableOpacity
                style={styles.controlButton}
                onPress={isPlaying ? handlePause : handlePlay}
              >
                <Text style={styles.controlButtonText}>
                  {isPlaying ? '⏸ Pause' : '▶ Play'}
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.controlButton}
                onPress={handleSkipLine}
              >
                <Text style={styles.controlButtonText}>Skip →</Text>
              </TouchableOpacity>
            </>
          )}
        </View>

        <TouchableOpacity
          style={[styles.controlButton, styles.restartButton]}
          onPress={handleRestart}
        >
          <Text style={styles.controlButtonText}>↻ Restart</Text>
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
  sceneHeader: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#fff',
    marginBottom: 8,
  },
  yourCharacter: {
    fontSize: 14,
    color: '#999',
  },
  characterHighlight: {
    color: '#4CAF50',
    fontWeight: 'bold',
  },
  linesContainer: {
    flex: 1,
  },
  linesContent: {
    padding: 16,
  },
  lineContainer: {
    padding: 16,
    marginBottom: 8,
    borderRadius: 8,
    minHeight: 60,
  },
  characterName: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#fff',
    marginBottom: 4,
  },
  userCharacterName: {
    color: '#4CAF50',
  },
  yourTurnIndicator: {
    fontSize: 12,
    color: '#4CAF50',
    fontWeight: 'bold',
    marginTop: 4,
  },
  actionText: {
    fontSize: 14,
    color: '#999',
    fontStyle: 'italic',
  },
  dialogueText: {
    fontSize: 16,
    color: '#fff',
    lineHeight: 24,
  },
  currentLineText: {
    fontWeight: 'bold',
  },
  userLine: {
    color: '#4CAF50',
  },
  otherLine: {
    color: '#fff',
  },
  controls: {
    padding: 16,
    borderTopWidth: 1,
    borderTopColor: '#333',
  },
  progressText: {
    fontSize: 14,
    color: '#999',
    textAlign: 'center',
    marginBottom: 12,
  },
  buttonRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  controlButton: {
    flex: 1,
    backgroundColor: '#1a1a1a',
    padding: 16,
    borderRadius: 8,
    marginHorizontal: 4,
    borderWidth: 1,
    borderColor: '#333',
  },
  continueButton: {
    backgroundColor: '#4CAF50',
    borderColor: '#4CAF50',
  },
  restartButton: {
    backgroundColor: '#333',
    borderColor: '#555',
    marginTop: 8,
  },
  controlButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
    textAlign: 'center',
  },
});
