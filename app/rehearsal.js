import { router, useLocalSearchParams } from 'expo-router';
import React, { useEffect, useState } from 'react';
import {
  Alert,
  StyleSheet,
  Text,
  TouchableOpacity,
  View
} from 'react-native';
import StorageService from '../services/StorageService';
import TTSService from '../services/TTSService';

// Process all dialogue lines to find triggers
function processDialogueTriggers(lines, userCharacter) {
  console.log('Processing dialogue triggers for lines:', lines);
  console.log('User character:', userCharacter);
  
  // Debug: Show all line categories
  const categories = [...new Set(lines.map(line => line.category))];
  console.log('All categories found:', categories);
  
  // Show first few lines to see structure
  console.log('First 5 lines:', lines.slice(0, 5));
  debugger
  // Use the already-classified dialogue lines from the server
  const dialogueLines = lines.filter(line => 
    (line.category === 'dialog' || line.category === 'short-dialog') && 
    line.speaker && 
    line.text
  );
  
  console.log('Dialog lines found:', dialogueLines.length);
  console.log('Sample dialog lines:', dialogueLines.slice(0, 3));
  
  const processed = dialogueLines.map((line, index) => {
    const isUserLine = line.speaker === userCharacter;
    const triggerLine = index > 0 ? dialogueLines[index - 1] : null;
    
    const result = {
      ...line,
      isUserLine,
      triggerLine: isUserLine ? null : triggerLine, // Only non-user lines have triggers
      originalIndex: lines.indexOf(line)
    };
    
    console.log(`Line ${index}:`, result);
    return result;
  });
  
  console.log('Final processed lines:', processed);
  return processed;
}

export default function RehearsalScreen() {
  const { scriptId, scene, character } = useLocalSearchParams();
  
  const sceneData = JSON.parse(scene);
  
  // Debug: Log the scene data
  console.log('Scene data:', sceneData);
  console.log('Scene lines:', sceneData.lines);
  console.log('Character:', character);
  
  const [currentLineIndex, setCurrentLineIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [rehearsalComplete, setRehearsalComplete] = useState(false);
  const [showCue, setShowCue] = useState(false);
  const [showWrongCue, setShowWrongCue] = useState(false);
  const [waitingForCue, setWaitingForCue] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [speechRecognitionSupported, setSpeechRecognitionSupported] = useState(false);

  // Process dialogue lines with triggers
  const processedLines = processDialogueTriggers(sceneData.lines, character);
  
  // Debug: Show the JSON structure
  console.log('=== SCENE DATA STRUCTURE ===');
  console.log('Full scene data:', JSON.stringify(sceneData, null, 2));
  console.log('Scene lines count:', sceneData.lines?.length || 0);
  console.log('Processed lines count:', processedLines.length);
  console.log('============================');

  const currentLine = processedLines[currentLineIndex];
  const isUserLine = currentLine?.isUserLine;

  useEffect(() => {
    // Check if speech recognition is supported
    const checkSpeechRecognition = () => {
      const isSupported = 'webkitSpeechRecognition' in window || 'SpeechRecognition' in window;
      setSpeechRecognitionSupported(isSupported);
      console.log('Speech recognition supported:', isSupported);
    };
    
    checkSpeechRecognition();
    
    // Auto-play when scene starts - delay to ensure processedLines is ready
    setTimeout(() => {
      handlePlay();
    }, 100);
    
    return () => {
      // Cleanup: stop TTS and speech recognition when leaving screen
      TTSService.stop();
      TTSService.stopListening();
    };
  }, []);

  const handlePlay = async () => {
    if (currentLineIndex >= processedLines.length) {
      handleComplete();
      return;
    }

    setIsPlaying(true);
    setIsPaused(false);

    // Simple playback: go through all dialogue lines
    await playAllDialogue();
  };

  const playAllDialogue = async () => {
    for (let i = currentLineIndex; i < processedLines.length; i++) {
      if (isPaused) break;
      
      const line = processedLines[i];
      setCurrentLineIndex(i);
      
      // Check if this is the user's line
      if (line.speaker === character) {
        console.log(`User's turn: ${line.speaker} - ${line.text}`);
        setIsPlaying(false);
        setWaitingForCue(true);
        setShowCue(true);
        
        // Start listening for user's speech if supported
        if (speechRecognitionSupported) {
          try {
            setIsListening(true);
            await TTSService.startListening(
              (transcript) => {
                // User spoke, continue to next line
                console.log('User spoke:', transcript);
                setIsListening(false);
                setWaitingForCue(false);
                setShowCue(false);
                setIsPlaying(true);
                // Continue the loop
                return;
              },
              () => {
                console.log('Listening for user speech...');
              }
            );
          } catch (error) {
            console.error('Speech recognition failed:', error);
            setIsListening(false);
            // Fallback: wait for manual continue
            return;
          }
        } else {
          // Fallback: wait for manual continue
          return;
        }
      } else {
        // Not user's line, speak it with TTS
        try {
          console.log(`Speaking: [${line.category}] ${line.speaker || 'NARRATOR'} - ${line.text}`);
          await TTSService.speak(line.text);
        } catch (error) {
          console.error('TTS failed:', error);
          // Wait a bit if TTS fails
          await new Promise(resolve => setTimeout(resolve, 2000));
        }
      }
    }
    
    // Mark as complete
    handleComplete();
  };

  const processCurrentLine = async () => {
    const line = processedLines[currentLineIndex];

    // If it's the user's line, show cue and start listening for speech
    if (line.isUserLine) {
      setIsPlaying(false);
      setWaitingForCue(true);
      setShowCue(true);
      
      // Start listening for user's speech if supported
      if (speechRecognitionSupported) {
        try {
          setIsListening(true);
          await TTSService.startListening(
            (transcript) => {
              // Speech detected, advance to next line
              console.log('User spoke:', transcript);
              setIsListening(false);
              setWaitingForCue(false);
              setShowCue(false);
              advanceToNextLine();
            },
            () => {
              // Speech recognition started
              console.log('Listening for user speech...');
            }
          );
        } catch (error) {
          console.error('Speech recognition failed:', error);
          setIsListening(false);
          // Fallback to manual button press
        }
      }
      return;
    }

    // If it's another character's line, speak the trigger line
    if (line.speaker && line.speaker !== character) {
      setWaitingForCue(false);
      setShowCue(false);
      
      try {
        if (line.triggerLine) {
          console.log(`Speaking trigger: "${line.triggerLine.text}" (triggers ${line.speaker}: "${line.text}")`);
          await TTSService.speak(line.triggerLine.text);
        } else {
          console.log(`No trigger line for ${line.speaker}: ${line.text}`);
        }
        
        // Auto-advance to next line after speaking
        if (!isPaused) {
          advanceToNextLine();
        }
      } catch (error) {
        console.error('TTS failed:', error);
        // Fallback: just advance after a delay
        setTimeout(() => {
          if (!isPaused) {
            advanceToNextLine();
          }
        }, 2000);
      }
    } else {
      // Skip any non-dialogue lines (shouldn't happen with our filter, but just in case)
      console.log('Skipping non-dialogue line:', line.text);
      advanceToNextLine();
    }
  };

  const advanceToNextLine = () => {
    if (currentLineIndex < processedLines.length - 1) {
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

  const handleCueTrigger = () => {
    if (!waitingForCue) return;
    
    const line = processedLines[currentLineIndex];
    const expectedCue = line.cueLine;
    
    if (expectedCue) {
      // Check if the cue matches (for now, just advance - you can add more sophisticated matching later)
      setShowWrongCue(false);
      setWaitingForCue(false);
      setShowCue(false);
      
      // Advance to show the character speaking
      advanceToNextLine();
      setIsPlaying(true);
      setTimeout(() => {
        processCurrentLine();
      }, 100);
    } else {
      // No cue expected, just advance
      setWaitingForCue(false);
      setShowCue(false);
      advanceToNextLine();
      setIsPlaying(true);
      setTimeout(() => {
        processCurrentLine();
      }, 100);
    }
  };

  const handleWrongCue = () => {
    setShowWrongCue(true);
    // Fade out the red background after 2 seconds
    setTimeout(() => {
      setShowWrongCue(false);
    }, 2000);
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

  const testTTS = async () => {
    try {
      console.log('Testing TTS...');
      await TTSService.speak('Hello, this is a test of the text to speech system.', { rate: 0.8 });
      console.log('TTS test completed');
    } catch (error) {
      console.error('TTS test failed:', error);
      Alert.alert('TTS Test Failed', 'Text-to-speech is not working. Check console for details.');
    }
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


  return (
    <View style={styles.container}>
      {/* Scene header */}
      <View style={styles.header}>
        <Text style={styles.sceneHeader}>{sceneData.sceneHeader}</Text>
        <Text style={styles.yourCharacter}>
          You: <Text style={styles.characterHighlight}>{character}</Text>
        </Text>
        
        {/* Debug info */}
        <Text style={styles.debugText}>
          Lines: {sceneData.lines?.length || 0} | Processed: {processedLines.length} | Current: {currentLineIndex}
        </Text>
      </View>

      {/* Current line display */}
      <View style={styles.dialogueDisplay}>
        {currentLine && (
          <View style={styles.dialogueContainer}>
            <Text style={styles.lineCategory}>[{currentLine.category}]</Text>
            <Text style={styles.characterName}>{currentLine.speaker || 'NARRATOR'}</Text>
            <Text style={styles.dialogueText}>{currentLine.text}</Text>
          </View>
        )}
      </View>

      {/* Raw JSON Debug */}
      <View style={styles.jsonDebug}>
        <Text style={styles.jsonTitle}>RAW SCENE JSON:</Text>
        <Text style={styles.jsonText}>{JSON.stringify(sceneData, null, 2)}</Text>
      </View>

      {/* Controls */}
      <View style={styles.controls}>
        <Text style={styles.progressText}>
          {currentLineIndex + 1} / {processedLines.length}
        </Text>

        <View style={styles.buttonRow}>
          {waitingForCue ? (
            // User's turn - show continue button
            <TouchableOpacity
              style={[styles.controlButton, styles.continueButton]}
              onPress={() => {
                setWaitingForCue(false);
                setShowCue(false);
                setIsPlaying(true);
                // Continue from where we left off
                playAllDialogue();
              }}
            >
              <Text style={styles.controlButtonText}>
                {isListening ? '🎤 Listening...' : 'Continue →'}
              </Text>
            </TouchableOpacity>
          ) : (
            // Normal playback controls
            <>
              <TouchableOpacity
                style={styles.controlButton}
                onPress={isPlaying ? handlePause : handlePlay}
              >
                <Text style={styles.controlButtonText}>
                  {isPlaying ? '⏸️ Pause' : '▶️ Play'}
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.controlButton}
                onPress={handleRestart}
              >
                <Text style={styles.controlButtonText}>🔄 Restart</Text>
              </TouchableOpacity>
            </>
          )}
        </View>

        <View style={styles.buttonRow}>
          <TouchableOpacity
            style={[styles.controlButton, styles.restartButton]}
            onPress={handleRestart}
          >
            <Text style={styles.controlButtonText}>↻ Restart</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.controlButton, styles.testButton]}
            onPress={testTTS}
          >
            <Text style={styles.controlButtonText}>🔊 Test TTS</Text>
          </TouchableOpacity>
        </View>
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
  cueDisplay: {
    flex: 1,
    padding: 16,
    justifyContent: 'center',
  },
  wrongCueBackground: {
    backgroundColor: '#ff4444',
  },
  waitingForCueContainer: {
    backgroundColor: '#1a1a1a',
    padding: 30,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#4CAF50',
    alignItems: 'center',
  },
  dash: {
    fontSize: 24,
    color: '#4CAF50',
    marginVertical: 10,
  },
  userLineText: {
    fontSize: 18,
    color: '#4CAF50',
    textAlign: 'center',
    lineHeight: 28,
    marginBottom: 20,
  },
  cueInstruction: {
    fontSize: 14,
    color: '#999',
    fontStyle: 'italic',
  },
  listeningInstruction: {
    fontSize: 14,
    color: '#4CAF50',
    fontStyle: 'italic',
    fontWeight: 'bold',
  },
  triggerLabel: {
    fontSize: 12,
    color: '#2196F3',
    fontWeight: 'bold',
    textTransform: 'uppercase',
    marginBottom: 8,
  },
  triggerText: {
    fontSize: 16,
    color: '#fff',
    lineHeight: 24,
    fontStyle: 'italic',
    marginBottom: 8,
  },
  nextLineLabel: {
    fontSize: 12,
    color: '#999',
    fontStyle: 'italic',
  },
  dialogueDisplay: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  dialogueContainer: {
    alignItems: 'center',
    maxWidth: '90%',
  },
  debugText: {
    fontSize: 12,
    color: '#666',
    marginTop: 8,
  },
  linesList: {
    flex: 1,
    padding: 20,
  },
  listTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#fff',
    marginBottom: 20,
    textAlign: 'center',
  },
  lineItem: {
    flexDirection: 'row',
    marginBottom: 15,
    padding: 15,
    backgroundColor: '#1a1a1a',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#333',
  },
  lineNumber: {
    fontSize: 14,
    color: '#666',
    marginRight: 15,
    minWidth: 30,
  },
  lineContent: {
    flex: 1,
  },
  lineCategory: {
    fontSize: 12,
    color: '#ff6b6b',
    fontWeight: 'bold',
    marginBottom: 3,
  },
  lineCharacter: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#4CAF50',
    marginBottom: 5,
  },
  lineText: {
    fontSize: 16,
    color: '#fff',
    lineHeight: 22,
  },
  noLinesText: {
    fontSize: 18,
    color: '#ff6b6b',
    textAlign: 'center',
    marginTop: 50,
  },
  jsonDebug: {
    flex: 1,
    padding: 20,
    backgroundColor: '#000',
  },
  jsonTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#fff',
    marginBottom: 10,
  },
  jsonText: {
    fontSize: 10,
    color: '#00ff00',
    fontFamily: 'monospace',
    lineHeight: 14,
  },
  continueButton: {
    backgroundColor: '#4CAF50',
  },
  characterSpeakingContainer: {
    backgroundColor: '#1a1a1a',
    padding: 20,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#333',
  },
  speakingCharacter: {
    fontSize: 18,
    color: '#2196F3',
    fontWeight: 'bold',
    marginBottom: 10,
  },
  speakingText: {
    fontSize: 16,
    color: '#fff',
    lineHeight: 24,
  },
  cueContainer: {
    backgroundColor: '#1a1a1a',
    padding: 20,
    borderRadius: 12,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: '#333',
  },
  cueLabel: {
    fontSize: 12,
    color: '#999',
    fontWeight: 'bold',
    marginBottom: 8,
    textTransform: 'uppercase',
  },
  cueCharacter: {
    fontSize: 16,
    color: '#2196F3',
    fontWeight: 'bold',
    marginBottom: 8,
  },
  cueText: {
    fontSize: 16,
    color: '#fff',
    lineHeight: 24,
    fontStyle: 'italic',
  },
  currentLineContainer: {
    backgroundColor: '#1a1a1a',
    padding: 20,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#333',
    minHeight: 100,
    justifyContent: 'center',
  },
  characterName: {
    fontSize: 48,
    fontWeight: 'bold',
    color: '#fff',
    marginBottom: 20,
    textAlign: 'center',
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
  dialogueText: {
    fontSize: 20,
    color: '#fff',
    lineHeight: 28,
    textAlign: 'center',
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
    flex: 1,
    marginHorizontal: 4,
  },
  testButton: {
    backgroundColor: '#FF9800',
    borderColor: '#FF9800',
    flex: 1,
    marginHorizontal: 4,
  },
  cueButton: {
    backgroundColor: '#4CAF50',
    borderColor: '#4CAF50',
    flex: 1,
    marginHorizontal: 4,
  },
  wrongCueButton: {
    backgroundColor: '#ff4444',
    borderColor: '#ff4444',
    flex: 1,
    marginHorizontal: 4,
  },
  controlButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
    textAlign: 'center',
  },
});

