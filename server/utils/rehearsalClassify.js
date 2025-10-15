// utils/rehearsalClassify.js
// Simplified classification - only extract what's needed for rehearsal

const { 
    sanitizeText, 
    checkCaps,
    findRepeat 
  } = require('./classifyHelpers');
  
  // Scene header regex
  const SCENE_HEADER_REGEX = /^(INT\.|EXT\.|INT |EXT |I\/E|INT\/EXT)/i;
  
  /**
   * Classify script for rehearsal app
   * Only extracts: scenes, characters, dialogue, and cue lines
   */
  async function classifyForRehearsal(scannedLines, scriptName) {
    console.log(`Classifying ${scannedLines.length} lines for rehearsal`);
  
    // Pre-sanitize all text
    scannedLines.forEach(line => {
      if (line.text) {
        line.text = sanitizeText(line.text);
      }
    });
  
    // Step 1: Find all scene headers
    const scenes = [];
    let currentScene = null;
    let allCharacters = new Map(); // Changed to Map to track character -> scenes
  
    for (let i = 0; i < scannedLines.length; i++) {
      const line = scannedLines[i];
      const prevLine = scannedLines[i - 1];
      const nextLine = scannedLines[i + 1];
  
      // Detect scene headers
      if (isSceneHeader(line, prevLine)) {
        // Save previous scene
        if (currentScene && currentScene.lines.length > 0) {
          scenes.push(finalizeScene(currentScene, scenes.length));
        }
  
        // Start new scene
        currentScene = {
          sceneNumber: extractSceneNumber(line, nextLine),
          sceneHeader: line.text.trim(),
          characters: new Set(),
          lines: []
        };
        continue;
      }
  
      // Only process lines if we're in a scene
      if (!currentScene) continue;
  
      // Detect characters (ALL CAPS, centered position ~200-300)
      if (isCharacterName(line, prevLine, nextLine)) {
        const characterName = cleanCharacterName(line.text);
        currentScene.characters.add(characterName);
        
        // Track which scenes this character appears in
        if (!allCharacters.has(characterName)) {
          allCharacters.set(characterName, {
            name: characterName,
            scenes: new Set()
          });
        }
        allCharacters.get(characterName).scenes.add(scenes.length); // Add current scene index
        
        currentScene.lines.push({
          lineNumber: currentScene.lines.length + 1,
          speaker: characterName,
          text: characterName,
          category: 'character'
        });
        continue;
      }
  
      // Detect dialogue (follows character, indented)
      if (isDialogue(line, prevLine, currentScene)) {
        const lastLine = currentScene.lines[currentScene.lines.length - 1];
        const speaker = lastLine && lastLine.category === 'character' 
          ? lastLine.speaker 
          : null;
  
        currentScene.lines.push({
          lineNumber: currentScene.lines.length + 1,
          speaker: speaker,
          text: line.text.trim(),
          category: 'dialogue'
        });
        continue;
      }
  
      // Detect action/description (everything else with content)
      if (line.text && line.text.trim().length > 0) {
        currentScene.lines.push({
          lineNumber: currentScene.lines.length + 1,
          speaker: null,
          text: line.text.trim(),
          category: 'action'
        });
      }
    }
  
    // Add final scene
    if (currentScene && currentScene.lines.length > 0) {
      scenes.push(finalizeScene(currentScene, scenes.length));
    }
  
    // Extract title (first text before first scene)
    const title = extractTitle(scannedLines, scenes[0]);
  
    console.log(`Found ${scenes.length} scenes, ${allCharacters.size} characters`);

    // Convert character map to array of objects with scene information
    const charactersArray = Array.from(allCharacters.values()).map(char => ({
      name: char.name,
      scenes: Array.from(char.scenes)
    }));

    return {
      title: title || scriptName,
      totalScenes: scenes.length,
      characters: charactersArray,
      scenes: scenes
    };
  }
  
  /**
   * Check if line is a scene header
   */
  function isSceneHeader(line, prevLine) {
    if (!line.text) return false;
  
    const text = line.text.trim();
    
    // Check for INT./EXT. pattern
    if (SCENE_HEADER_REGEX.test(text)) {
      return true;
    }
  
    // Check for OMIT/OMITTED
    if (text.match(/^OMIT/i)) {
      return true;
    }
  
    return false;
  }
  
  /**
   * Extract scene number from line or next line
   */
  function extractSceneNumber(line, nextLine) {
    // Check for scene number in text (e.g., "1" or "12A")
    if (line.sceneNumberText) {
      return line.sceneNumberText;
    }
  
    // Check next line for repeating pattern (e.g., "12a12a")
    if (nextLine && nextLine.text) {
      const repeat = findRepeat(nextLine.text);
      if (repeat) {
        return repeat;
      }
    }
  
    // Default: try to extract number from beginning
    const match = line.text.match(/^(\d+[A-Z]?)/);
    if (match) {
      return match[1];
    }
  
    return null;
  }
  
  /**
   * Check if line is a character name
   */
  function isCharacterName(line, prevLine, nextLine) {
    if (!line.text) return false;
  
    const text = line.text.trim();
    
    // Must be ALL CAPS
    if (!checkCaps(text)) return false;
  
    // Check position (characters are typically centered ~200-300 pixels)
    const isCentered = line.xPos > 180 && line.xPos < 320;
    
    // Previous line should not be character (avoid duplicates)
    const prevNotChar = !prevLine || !prevLine.category || prevLine.category !== 'character';
  
    // Next line should exist (character followed by dialogue/action)
    const hasNextLine = nextLine && nextLine.text && nextLine.text.trim().length > 0;
  
    // Reasonable length for character name (2-30 chars)
    const reasonableLength = text.length > 1 && text.length < 30;
  
    return isCentered && prevNotChar && hasNextLine && reasonableLength;
  }
  
  /**
   * Clean character name (remove parentheticals like (V.O.), (CONT'D))
   */
  function cleanCharacterName(text) {
    return text
      .replace(/\(.*?\)/g, '') // Remove parentheticals
      .replace(/\s+/g, ' ')     // Normalize whitespace
      .trim();
  }
  
  /**
   * Check if line is dialogue
   */
  function isDialogue(line, prevLine, currentScene) {
    if (!line.text || line.text.trim().length === 0) return false;
  
    // Dialogue follows a character line
    if (prevLine && prevLine.category === 'character') {
      return true;
    }
  
    // Dialogue can continue after other dialogue
    if (prevLine && prevLine.category === 'dialogue') {
      // Check if this looks like continued dialogue (similar indentation)
      const isIndented = line.xPos > 100 && line.xPos < 450;
      return isIndented;
    }
  
    return false;
  }
  
  /**
   * Finalize scene - add cue lines for each dialogue
   */
  function finalizeScene(scene, sceneIndex) {
    const finalLines = [];
    
    for (let i = 0; i < scene.lines.length; i++) {
      const line = scene.lines[i];
      
      // Add cue line for dialogue (the preceding line)
      if (line.category === 'dialogue' && i > 0) {
        const prevLine = scene.lines[i - 1];
        line.cue = prevLine.text;
      }
  
      finalLines.push(line);
    }
  
    return {
      sceneNumber: scene.sceneNumber || String(sceneIndex + 1),
      sceneHeader: scene.sceneHeader,
      characters: Array.from(scene.characters),
      lines: finalLines
    };
  }
  
  /**
   * Extract script title from first page
   */
  function extractTitle(scannedLines, firstScene) {
    if (!firstScene) return null;
  
    // Find first scene header index
    const firstSceneIndex = scannedLines.findIndex(line => 
      line.text === firstScene.sceneHeader
    );
  
    if (firstSceneIndex === -1) return null;
  
    // Look for title before first scene (usually ALL CAPS, high on page)
    for (let i = 0; i < firstSceneIndex; i++) {
      const line = scannedLines[i];
      
      if (line.text && 
          line.text.length > 3 && 
          line.text.length < 50 &&
          checkCaps(line.text) &&
          line.yPos < 600) {
        return line.text.trim();
      }
    }
  
    return null;
  }
  
  module.exports = {
    classifyForRehearsal
  };