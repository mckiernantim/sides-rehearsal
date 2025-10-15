# Sides Ways Rehearsal Server

Express.js server to handle script uploads and classification for the Sides Ways Rehearsal app.

## Setup

1. Install dependencies:
```bash
npm install
```

2. Start the server:
```bash
npm start
```

For development with auto-restart:
```bash
npm run dev
```

## API Endpoints

### POST /api/v2/classify-ephemeral
Upload and classify a PDF script.

**Request:**
- Content-Type: multipart/form-data
- Body: `script` (PDF file)
- Headers:
  - `X-App-Version`: App version
  - `X-Device-ID`: Device identifier

**Response:**
```json
{
  "title": "Script Title",
  "totalScenes": 3,
  "characters": ["JOHN", "SARAH", "MIKE"],
  "scenes": [
    {
      "sceneNumber": 1,
      "sceneHeader": "INT. COFFEE SHOP - DAY",
      "characters": ["JOHN", "SARAH"],
      "lines": [
        { "category": "character", "speaker": "JOHN", "text": "JOHN" },
        { "category": "dialogue", "speaker": "JOHN", "text": "Hi there!" }
      ]
    }
  ]
}
```

### GET /health
Health check endpoint.

## File Structure

- `server.js` - Main server file
- `uploads/` - Directory for uploaded files (auto-created)
- `package.json` - Dependencies and scripts

## TODO

- [ ] Implement PDF parsing logic
- [ ] Add script classification algorithm
- [ ] Add database for storing script metadata
- [ ] Add authentication
- [ ] Add rate limiting
- [ ] Add file cleanup after processing
