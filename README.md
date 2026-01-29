# WhatsChat 💬

A modern real-time chat application with WhatsApp-like messaging and Snapchat-like disappearing messages.

## Features

- 🔐 **User Authentication** - Secure registration and login
- 💬 **Real-time Messaging** - Instant message delivery using Socket.io
- 💨 **Disappearing Messages** - Snapchat-style messages that auto-delete (5s, 10s, 30s, 1m)
- 👥 **Friend Management** - Send friend requests, accept requests, manage contacts
- 🔒 **End-to-End Encryption** - All messages encrypted with AES-256 encryption
- 📹 **Video Calls** - Peer-to-peer video communication using WebRTC
- 📸 **Status/Stories** - Upload and view status updates that expire after 24 hours
- 🎨 **Modern UI** - Beautiful gradient design with smooth animations
- ⚡ **Typing Indicators** - See when others are typing
- 📱 **Responsive Design** - Works on desktop and mobile

## Tech Stack

### Backend
- Node.js with Express
- Socket.io for real-time communication
- JWT for authentication
- bcryptjs for password hashing
- crypto-js for encryption
- multer for file uploads (status images/videos)

### Frontend
- React with TypeScript
- Socket.io-client for real-time updates
- React Router for navigation
- WebRTC for video calls
- crypto-js for end-to-end encryption
- Modern CSS with gradients and animations

## Installation

1. **Install all dependencies:**
   ```bash
   npm run install-all
   ```

   Or install separately:
   ```bash
   npm install
   cd server && npm install
   cd ../client && npm install
   ```

2. **Start the development servers:**
   ```bash
   npm run dev
   ```

   This will start:
   - Backend server on `http://localhost:5000`
   - Frontend app on `http://localhost:3000`

   Or start them separately:
   ```bash
   # Terminal 1 - Backend
   npm run server

   # Terminal 2 - Frontend
   npm run client
   ```

## Usage

1. Open `http://localhost:3000` in your browser
2. Register a new account or login
3. Start chatting with other users!
4. Toggle "Disappearing" mode to send messages that auto-delete

## Project Structure

```
WhatsChat/
├── server/           # Backend server
│   ├── index.js     # Express server and Socket.io setup
│   └── package.json
├── client/          # React frontend
│   ├── src/
│   │   ├── components/  # React components
│   │   ├── contexts/    # React contexts (Auth, Socket)
│   │   ├── services/    # API service
│   │   └── App.tsx
│   └── package.json
└── package.json     # Root package.json
```

## Features in Detail

### Friend Management
- Search for users by username or display name
- Send friend requests to other users
- Accept or reject incoming friend requests
- View your friends list with online/offline status
- Only friends can see each other's statuses

### End-to-End Encryption
- All messages are encrypted using AES-256 encryption
- Each user has a unique encryption key
- Messages are encrypted before sending and decrypted after receiving
- Toggle encryption on/off in chat settings
- Your messages are secure and private

### Video Calls
- Start video calls with friends directly from chat
- Peer-to-peer WebRTC communication
- Real-time video and audio
- Accept, reject, or end calls
- Works in modern browsers with camera/microphone access

### Status/Stories
- Upload images or videos as status updates
- Statuses automatically expire after 24 hours
- View statuses from all your friends
- See who has viewed your status
- Similar to WhatsApp/Snapchat stories

### Disappearing Messages
- Toggle disappearing mode in the chat window
- Choose expiration time: 5 seconds, 10 seconds, 30 seconds, or 1 minute
- Messages automatically delete after the set time
- Countdown timer shows remaining time

### Real-time Updates
- Messages appear instantly for all users in the conversation
- Typing indicators show when someone is typing
- Online/offline status updates
- Friend request notifications

## Development Notes

- The backend uses in-memory storage (users and messages). For production, replace with a database (MongoDB, PostgreSQL, etc.)
- JWT secret should be changed in production
- CORS is configured for localhost:3000 - update for production deployment

## License

MIT
