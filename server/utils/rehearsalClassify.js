// rehearsalClassify.js
// Simplified classification for rehearsal - focuses on scenes, characters, and dialog only

const logger = require("./logs/logger");

// Simple helper functions
const isAllCaps = (text) => {
  if (!text || text.length === 0) return false;
  const lettersOnly = text.replace(/[^a-zA-Z]/g, '');
  return lettersOnly.length >= 2 && lettersOnly === lettersOnly.toUpperCase();
};

const removeParen = (text) => {
  return text.replace(/\(.*?\)/g, '').trim();
};

// Sanitize character names - remove special characters and revision markers
const sanitizeCharacterName = (name) => {
  if (!name) return name;
  
  return name
    .replace(/\*/g, '')        // Remove asterisks (revision markers)
    .replace(/\(.*?\)/g, '')   // Remove parentheticals like (CONT'D)
    .replace(/[^\w\s-]/g, '')  // Remove other special chars except word chars, spaces, hyphens
    .trim()
    .toUpperCase();            // Normalize to uppercase
};

// Scene header detection
const isSceneHeader = (line) => {
  const sceneHeaderPattern = /^(INT\.|EXT\.|INT\/EXT\.|I\/E\.?|INT |EXT )/i;
  return sceneHeaderPattern.test(line.text?.trim());
};

// Character name detection
const isCharacterName = (line, prevLine) => {
  if (!line.text) return false;
  
  const text = removeParen(line.text);
  
  // Must be all caps
  if (!isAllCaps(text)) return false;
  
  // Must be short (character names are typically < 30 chars)
  if (text.length > 30 || text.length === 0) return false;
  
  // Can't be a scene header
  if (isSceneHeader(line)) return false;
  
  // Can't follow another character name (unless it's a new speaker)
  // This prevents action lines in caps from being marked as characters
  if (prevLine?.category === 'character') return false;
  
  // Common false positives to exclude
  const excludePatterns = /^(CONTINUED|FADE IN|FADE OUT|CUT TO|THE END|TITLE|CREDITS)/i;
  if (excludePatterns.test(text)) return false;
  
  return true;
};

// Dialog detection - using proven logic from classifyHelpers
const DIALOG_LENGTH = 40;

const checkPunctuation = (text) => {
  const cleaned = text.trim().replace(/\s/g, '');
  if (cleaned.length < 2) return false;
  
  const lastChar = cleaned[cleaned.length - 1];
  return /[!.?\-")]/.test(lastChar);
};

const isDialog = (line, prevLine, hasCharacter) => {
  if (!line.text || line.text.length === 0) return false;
  if (!prevLine || !hasCharacter) return false;
  
  const text = line.text;
  
  // Dialog is shorter text that doesn't end with punctuation
  // and doesn't follow description
  if (
    text.length < DIALOG_LENGTH &&
    text.length > 0 &&
    prevLine.category !== "description" &&
    prevLine.category !== "first-description" &&
    prevLine.category !== "short-dialog" &&
    !checkPunctuation(text)
  ) {
    return true;
  }
  
  return false;
};

const isShortDialog = (line, prevLine) => {
  if (!line.text || line.text.length === 0) return false;
  if (!prevLine) return false;
  
  const text = line.text;
  
  // Short dialog ends with punctuation and follows character/dialog/parenthetical
  if (
    text.length < DIALOG_LENGTH &&
    checkPunctuation(text) &&
    (prevLine.category === "dialog" ||
     prevLine.category === "character" ||
     prevLine.category === "parenthetical")
  ) {
    return true;
  }
  
  return false;
};

// Parenthetical detection
const isParenthetical = (line) => {
  if (!line.text) return false;
  const trimmed = line.text.trim();
  return trimmed.startsWith('(') && trimmed.endsWith(')');
};

/**
 * Simplified classification for rehearsal
 * Focus: Extract scenes with their characters and dialog lines
 */
async function classifyForRehearsal(scannedLines, scriptName) {
  try {
    logger.info(`Classifying for rehearsal: ${scriptName}`);
    
    if (!scannedLines || scannedLines.length === 0) {
      throw new Error('No lines to classify');
    }

    // Add index to each line
    scannedLines.forEach((line, index) => {
      line.index = index;
    });

    // Step 1: Find all scene headers
    const scenes = [];
    let currentScene = null;
    let currentCharacter = null;

    for (let i = 0; i < scannedLines.length; i++) {
      const line = scannedLines[i];
      const prevLine = i > 0 ? scannedLines[i - 1] : null;
      const nextLine = i < scannedLines.length - 1 ? scannedLines[i + 1] : null;

      // Check for scene header
      if (isSceneHeader(line)) {
        // Save previous scene if exists
        if (currentScene) {
          scenes.push(currentScene);
        }

        // Start new scene
        currentScene = {
          sceneNumber: scenes.length + 1,
          sceneHeader: line.text.trim(),
          lines: [],
          characters: new Set(),
          index: line.index
        };
        currentCharacter = null;
        continue;
      }

      // Skip if we haven't found a scene yet
      if (!currentScene) continue;

      // Check for character name
      if (isCharacterName(line, prevLine)) {
        const rawName = removeParen(line.text.trim());
        const characterName = sanitizeCharacterName(rawName);
        currentCharacter = characterName;
        currentScene.characters.add(characterName);
        
        // Set category on the line object itself
        line.category = 'character';
        
        // Add character line (use sanitized name for speaker)
        currentScene.lines.push({
          category: 'character',
          speaker: characterName,
          text: line.text.trim(), // Keep original text for display
          index: line.index
        });
        continue;
      }

      // Check for parenthetical
      if (isParenthetical(line) && currentCharacter) {
        line.category = 'parenthetical';
        
        currentScene.lines.push({
          category: 'parenthetical',
          speaker: currentCharacter,
          text: line.text.trim(),
          index: line.index
        });
        continue;
      }

      // Check for short dialog (ends with punctuation)
      if (isShortDialog(line, prevLine) && currentCharacter) {
        line.category = 'short-dialog';
        
        currentScene.lines.push({
          category: 'short-dialog',
          speaker: currentCharacter,
          text: line.text.trim(),
          index: line.index
        });
        continue;
      }

      // Check for dialog
      if (isDialog(line, prevLine, currentCharacter) && currentCharacter) {
        line.category = 'dialog';
        
        currentScene.lines.push({
          category: 'dialog',
          speaker: currentCharacter,
          text: line.text.trim(),
          index: line.index
        });
        continue;
      }

      // Everything else is description/action
      if (currentScene && line.text?.trim()) {
        line.category = 'description';
        
        currentScene.lines.push({
          category: 'description',
          speaker: null,
          text: line.text.trim(),
          index: line.index
        });
        currentCharacter = null; // Reset character after description
      }
    }

    // Add the last scene
    if (currentScene) {
      scenes.push(currentScene);
    }

    // Step 2: Filter to ONLY character and dialog lines
    scenes.forEach(scene => {
      scene.lines = scene.lines.filter(line => 
        line.category === 'character' || 
        line.category === 'dialog' || 
        line.category === 'short-dialog'
      );
    });
    
    // Step 2.5: Concatenate consecutive dialog lines from same speaker
    scenes.forEach(scene => {
      const concatenatedLines = [];
      
      for (let i = 0; i < scene.lines.length; i++) {
        const line = scene.lines[i];
        const prevLine = concatenatedLines[concatenatedLines.length - 1];
        
        const isDialogLine = line.category === 'dialog' || line.category === 'short-dialog';
        const prevIsDialog = prevLine && (prevLine.category === 'dialog' || prevLine.category === 'short-dialog');
        
        // If this is dialog and previous was dialog from same speaker, concatenate
        if (isDialogLine && 
            prevIsDialog &&
            prevLine.speaker === line.speaker) {
          prevLine.text += '\n' + line.text;
        } else {
          // Otherwise add as new line
          concatenatedLines.push({...line});
        }
      }
      
      scene.lines = concatenatedLines;
    });
    
    // Step 3: Convert Sets to Arrays and extract unique characters
    const allCharacters = new Set();
    
    scenes.forEach(scene => {
      scene.characters = Array.from(scene.characters);
      scene.characters.forEach(char => allCharacters.add(char));
    });

    // Step 4: Map characters to their scenes
    const characters = Array.from(allCharacters).map(charName => {
      const characterScenes = scenes
        .map((scene, index) => ({scene, index}))
        .filter(({scene}) => scene.characters.includes(charName))
        .map(({index}) => index);

      return {
        name: charName,
        scenes: characterScenes
      };
    });

    // Step 5: Build response
    const result = {
      title: scriptName,
      totalScenes: scenes.length,
      characters: characters,
      scenes: scenes
    };

    logger.info(`Classified ${scenes.length} scenes with ${characters.length} characters`);
    
    // Log sample for debugging
    if (scenes.length > 0) {
      logger.info(`Sample scene 1: ${scenes[0].sceneHeader}`);
      logger.info(`  Characters: ${scenes[0].characters.join(', ')}`);
      logger.info(`  Lines: ${scenes[0].lines.length}`);
      logger.info(`  Sample lines:`, scenes[0].lines.slice(0, 5));
    }
debugger
    return result;

  } catch (error) {
    logger.error('Classification error:', error);
    throw error;
  }
}

module.exports = { classifyForRehearsal };
