// workers/rehearsalClassifyWorker.js
const { parentPort, workerData } = require('worker_threads');
const fs = require('fs');
const { classifyForRehearsal } = require('../utils/rehearsalClassify');
const { scanPdfStreaming } = require('../utils/scan');
const pdfLib = require('pdf-lib');

async function processScript() {
  const { filename, originalname, pdfPath } = workerData;
  
  let dataBuffer = null;
  let flattenedPdfBuffer = null;
  let scanResults = null;
  let doc = null;

  try {
    console.log(`Worker processing: ${originalname}`);

    // Step 1: Read PDF and validate
    dataBuffer = fs.readFileSync(pdfPath);
    console.log(`File size: ${dataBuffer.length} bytes`);
    
    // Check if file is empty
    if (dataBuffer.length === 0) {
      throw new Error('Uploaded file is empty');
    }
    
    // Check PDF header
    const header = dataBuffer.slice(0, 4).toString();
    console.log(`File header: ${header} (${dataBuffer.slice(0, 10).toString('hex')})`);
    
    if (!header.startsWith('%PDF')) {
      throw new Error(`Invalid PDF file. Expected PDF header, got: ${header}`);
    }
    
    // Step 2: Flatten PDF (removes form fields, makes scanning reliable)
    console.log('Loading PDF document...');
    doc = await pdfLib.PDFDocument.load(dataBuffer);
    doc.getForm().flatten();
    flattenedPdfBuffer = await doc.save();

    // Clear original buffer
    dataBuffer = null;
    if (doc.destroy) doc.destroy();
    doc = null;

    // Step 3: Scan PDF (extract text and positions)
    console.log(`Scanning: ${originalname}`);
    scanResults = await scanPdfStreaming(flattenedPdfBuffer);

    // Clear flattened buffer
    flattenedPdfBuffer = null;

    if (!scanResults || scanResults.length === 0) {
      throw new Error('No content extracted from PDF');
    }

    // Step 4: Classify for rehearsal (simplified classification)
    console.log(`Classifying: ${originalname}`);
    const classification = await classifyForRehearsal(scanResults, originalname);

    // Clear scan results
    scanResults = null;

    // Send result back to main thread
    parentPort.postMessage(classification);

  } catch (error) {
    console.error(`Worker error for ${originalname}:`, error);
    
    // Cleanup memory
    dataBuffer = null;
    flattenedPdfBuffer = null;
    scanResults = null;
    if (doc && doc.destroy) doc.destroy();
    doc = null;

    parentPort.postMessage({
      error: true,
      message: error.message || 'Classification failed'
    });
  }
}

// Run the worker
processScript();