// scan.js
// PDF text extraction with position information

const pdfParse = require('pdf-parse');

/**
 * Scan PDF and extract text with position information
 * Returns array of objects with text, xPos, yPos properties
 */
async function scanPdfStreaming(pdfBuffer) {
  try {
    console.log('Starting PDF scan...');
    
    // Parse PDF to get text content
    const pdfData = await pdfParse(pdfBuffer);
    
    if (!pdfData || !pdfData.text) {
      console.log('No text content found in PDF');
      return [];
    }
    
    console.log(`Extracted ${pdfData.text.length} characters from PDF`);
    
    // Split text into lines and create mock position data
    // Note: pdf-parse doesn't provide exact positioning, so we'll simulate it
    const lines = pdfData.text.split('\n');
    const scannedLines = [];
    
    let yPos = 800; // Start from top of page (assuming 8.5x11 at 96 DPI)
    
    for (let i = 0; i < lines.length; i++) {
      const lineText = lines[i].trim();
      
      if (lineText.length > 0) {
        // Estimate x position based on text content and indentation
        let xPos = 100; // Default left margin
        
        // Detect indentation patterns
        if (lineText.startsWith('    ') || lineText.startsWith('\t')) {
          xPos = 150; // Indented dialogue
        } else if (lineText.match(/^(INT\.|EXT\.|INT |EXT |I\/E|INT\/EXT)/i)) {
          xPos = 100; // Scene headers
        } else if (lineText === lineText.toUpperCase() && lineText.length < 50) {
          xPos = 250; // Character names (centered)
        } else if (lineText.length > 50) {
          xPos = 120; // Action/description
        }
        
        scannedLines.push({
          text: lineText,
          xPos: xPos,
          yPos: yPos
        });
      }
      
      // Decrease y position for next line (assuming ~12pt line height)
      yPos -= 16;
      
      // Reset y position for new page (rough estimate)
      if (yPos < 50) {
        yPos = 800;
      }
    }
    
    console.log(`Created ${scannedLines.length} scanned lines`);
    return scannedLines;
    
  } catch (error) {
    console.error('PDF scan error:', error);
    throw new Error(`Failed to scan PDF: ${error.message}`);
  }
}

module.exports = {
  scanPdfStreaming
};
