// server.js - Simplified Rehearsal App Backend
require("dotenv").config();
const express = require("express");
const cors = require("cors");
const multer = require("multer");
const { Worker } = require("worker_threads");
const path = require("path");
const fs = require("fs");

const app = express();
const PORT = process.env.PORT || 8080;

// Middleware
app.use(cors());
app.use(express.json());

// Debug middleware to log raw request
app.use((req, res, next) => {
  if (req.path.includes('/api/v2/classify-ephemeral') || req.path.includes('/test-upload')) {
    console.log('=== REQUEST DEBUG ===');
    console.log('Method:', req.method);
    console.log('Path:', req.path);
    console.log('Content-Type:', req.headers['content-type']);
    console.log('Content-Length:', req.headers['content-length']);
    console.log('Headers:', JSON.stringify(req.headers, null, 2));
  }
  next();
});

// Rate limiting storage (in-memory for now)
const rateLimitMap = new Map();

// Multer setup for file uploads
const upload = multer({ 
  dest: 'uploads/',
  limits: {
    fileSize: 10 * 1024 * 1024 // 10MB limit
  },
  fileFilter: (req, file, cb) => {
    console.log('Multer fileFilter - file:', file);
    console.log('Multer fileFilter - mimetype:', file.mimetype);
    console.log('Multer fileFilter - originalname:', file.originalname);
    cb(null, true);
  }
});

// Rate limiting middleware
const rateLimiter = (req, res, next) => {
  const deviceId = req.headers['x-device-id'];
  
  if (!deviceId) {
    return res.status(400).json({ error: 'Device ID required' });
  }

  const now = Date.now();
  const userRequests = rateLimitMap.get(deviceId) || [];
  
  // Filter requests from last 24 hours
  const recentRequests = userRequests.filter(
    timestamp => now - timestamp < 24 * 60 * 60 * 1000
  );

  if (recentRequests.length >= 5) {
    return res.status(429).json({ 
      error: 'Rate limit exceeded',
      message: 'You can process 5 scripts per day'
    });
  }

  // Add current request
  recentRequests.push(now);
  rateLimitMap.set(deviceId, recentRequests);

  next();
};

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'ok', service: 'rehearsal-api' });
});

// Test endpoint for debugging
app.post('/test-upload', upload.single('script'), (req, res) => {
  console.log('Test upload - Headers:', req.headers);
  console.log('Test upload - File:', req.file);
  console.log('Test upload - Body:', req.body);
  
  let fileInfo = null;
  if (req.file) {
    const stats = fs.statSync(req.file.path);
    const buffer = fs.readFileSync(req.file.path);
    const header = buffer.slice(0, 10).toString('hex');
    const headerText = buffer.slice(0, 4).toString();
    
    fileInfo = {
      ...req.file,
      size: stats.size,
      header: headerText,
      headerHex: header,
      isValidPdf: headerText.startsWith('%PDF')
    };
    
    // Clean up test file
    fs.unlinkSync(req.file.path);
  }
  
  res.json({
    message: 'Test upload received',
    headers: req.headers,
    file: fileInfo,
    body: req.body
  });
});

// Main classification endpoint
app.post('/api/v2/classify-ephemeral', 
  rateLimiter,
  upload.single('script'), 
  async (req, res) => {
    const startTime = Date.now();
    let worker = null;
    let responseSent = false;
    let timeout = null;
    
    // Debug logging
    console.log('Request headers:', req.headers);
    console.log('Request file:', req.file);
    console.log('Request body:', req.body);
    
    // Check if file was uploaded
    if (!req.file) {
      return res.status(400).json({ 
        error: 'No file uploaded',
        message: 'Please upload a PDF file'
      });
    }
    
    const filename = req.file.filename;
    const originalname = req.file.originalname;
    const pdfPath = req.file.path;
    
    // Validate file type
    if (!originalname.toLowerCase().endsWith('.pdf')) {
      return res.status(400).json({
        error: 'Invalid file type',
        message: 'Only PDF files are supported'
      });
    }
    
    // Check file size
    const stats = fs.statSync(pdfPath);
    console.log(`Uploaded file: ${originalname}, size: ${stats.size} bytes`);
    
    if (stats.size === 0) {
      return res.status(400).json({
        error: 'Empty file',
        message: 'The uploaded file is empty'
      });
    }

    console.log(`[${new Date().toISOString()}] Processing: ${originalname}`);

    const cleanup = async () => {
      if (timeout) clearTimeout(timeout);
      if (worker) {
        try {
          await worker.terminate();
        } catch (err) {
          console.error('Worker termination error:', err);
        }
      }
      // Delete uploaded file
      try {
        if (fs.existsSync(pdfPath)) {
          fs.unlinkSync(pdfPath);
          console.log(`[${new Date().toISOString()}] Deleted: ${originalname}`);
        }
      } catch (err) {
        console.error('File cleanup error:', err);
      }
    };

    try {
      // Create worker
      worker = new Worker(
        path.join(__dirname, 'workers/rehearsalWorker.js'),
        {
          workerData: { filename, originalname, pdfPath }
        }
      );

      // Set timeout (60 seconds)
      timeout = setTimeout(async () => {
        if (!responseSent) {
          responseSent = true;
          console.error(`[${new Date().toISOString()}] Timeout: ${originalname}`);
          await cleanup();
          res.status(504).json({ error: 'Classification timed out' });
        }
      }, 60000);

      // Handle success
      worker.on('message', async (result) => {
        if (!responseSent) {
          responseSent = true;
          const duration = Date.now() - startTime;
          
          // Check if result contains an error
          if (result.error) {
            console.error(`[${new Date().toISOString()}] Worker error: ${originalname}`, result.message);
            res.status(400).json({ 
              error: 'Invalid file',
              message: result.message 
            });
          } else {
            console.log(`[${new Date().toISOString()}] Complete: ${originalname} (${duration}ms)`);
            res.json(result);
          }
          await cleanup();
        }
      });

      // Handle errors
      worker.on('error', async (error) => {
        if (!responseSent) {
          responseSent = true;
          console.error(`[${new Date().toISOString()}] Error: ${originalname}`, error);
          res.status(500).json({ 
            error: 'Classification failed',
            message: error.message 
          });
          await cleanup();
        }
      });

      // Handle exit
      worker.on('exit', async (code) => {
        if (!responseSent) {
          responseSent = true;
          if (code !== 0) {
            console.error(`[${new Date().toISOString()}] Worker exit ${code}: ${originalname}`);
            res.status(500).json({ error: `Worker stopped with code ${code}` });
          } else {
            console.warn(`[${new Date().toISOString()}] Worker exit no result: ${originalname}`);
            res.status(500).json({ error: 'No result received' });
          }
          await cleanup();
        }
      });

    } catch (err) {
      if (!responseSent) {
        responseSent = true;
        await cleanup();
      }
      console.error('Processing error:', err);
      res.status(500).json({ 
        error: 'An error occurred',
        message: err.message 
      });
    }
  }
);

// Error handling middleware for multer
app.use((error, req, res, next) => {
  console.error('Server error:', error);
  
  if (error instanceof multer.MulterError) {
    if (error.code === 'LIMIT_FILE_SIZE') {
      return res.status(400).json({
        error: 'File too large',
        message: 'File size must be less than 10MB'
      });
    }
    if (error.code === 'LIMIT_UNEXPECTED_FILE') {
      return res.status(400).json({
        error: 'Unexpected file field',
        message: 'Expected field name: script'
      });
    }
  }
  
  if (error.message.includes('Boundary not found')) {
    return res.status(400).json({
      error: 'Invalid request format',
      message: 'Request must be multipart/form-data'
    });
  }

  res.status(500).json({
    error: 'Internal server error',
    message: error.message
  });
});

app.listen(PORT, () => {
  console.log(`🎬 Rehearsal API running on port ${PORT}`);
  console.log(`📍 Classification endpoint: POST /api/v2/classify-ephemeral`);
});

module.exports = app;