# Development Setup

## Quick Start

```bash
npm start
```

This single command will:
1. ✅ Check prerequisites (nvm, adb, emulator)
2. ✅ Set up Node.js 20 environment
3. ✅ Install server dependencies if needed
4. ✅ Start Android emulator
5. ✅ Start Express server on port 8080
6. ✅ Start Expo development server

## Manual Commands

If you need to run components separately:

```bash
# Start everything (recommended)
npm start

# Start just the server
npm run server:start

# Start just Expo (without emulator)
npm run start:go

# Start with Android emulator only
npm run start:android
```

## Development URLs

- **📱 Expo App**: http://localhost:8081
- **🔧 Express Server**: http://localhost:8080
- **💊 Health Check**: http://localhost:8080/health

## Architecture

```
sides-ways-rehearsal/
├── app/                    # React Native app (Expo Router)
├── server/                 # Express.js backend
│   ├── workers/           # PDF processing workers
│   └── utils/             # Classification utilities
└── services/              # React Native services
```

## Troubleshooting

### Emulator Issues
- Make sure Android Studio is installed
- Check that `adb` is in your PATH
- Verify emulator AVD exists: `emulator -list-avds`

### Server Issues
- Check if port 8080 is available
- Verify server dependencies: `cd server && npm install`
- Test server: `curl http://localhost:8080/health`

### Expo Issues
- Clear cache: `npx expo start --clear`
- Reset project: `npm run reset-project`
- Check Node version: `nvm use 20`

## Stopping Services

Press `Ctrl+C` to stop all services gracefully.
