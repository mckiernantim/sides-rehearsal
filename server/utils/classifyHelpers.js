// classifyHelpers.js
// Helper functions for script classification

/**
 * Sanitize text by removing extra whitespace and normalizing
 */
function sanitizeText(text) {
  if (!text) return '';
  
  return text
    .replace(/\s+/g, ' ')  // Replace multiple spaces with single space
    .replace(/\n/g, ' ')   // Replace newlines with spaces
    .replace(/\r/g, ' ')   // Replace carriage returns with spaces
    .trim();               // Remove leading/trailing whitespace
}

/**
 * Check if text is ALL CAPS (for character names, scene headers, etc.)
 */
function checkCaps(text) {
  if (!text) return false;
  
  // Remove spaces and punctuation for the check
  const cleanText = text.replace(/[^a-zA-Z]/g, '');
  
  // Must have at least 2 letters and be all uppercase
  return cleanText.length >= 2 && cleanText === cleanText.toUpperCase();
}

/**
 * Find repeating patterns in text (e.g., "12a12a" -> "12a")
 */
function findRepeat(text) {
  if (!text || text.length < 4) return null;
  
  // Try different pattern lengths
  for (let patternLength = 1; patternLength <= text.length / 2; patternLength++) {
    const pattern = text.substring(0, patternLength);
    const repeated = pattern.repeat(Math.floor(text.length / patternLength));
    
    // Check if the repeated pattern matches the text
    if (repeated === text.substring(0, repeated.length)) {
      return pattern;
    }
  }
  
  return null;
}

module.exports = {
  sanitizeText,
  checkCaps,
  findRepeat
};
