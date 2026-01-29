# WhatsChat Backend - WhatsApp Clone Architecture

This backend follows the WhatsApp Clone architecture with organized structure, logging, validation, and error handling.

## Project Structure

```
server/
├── config/
│   └── database.js          # MongoDB connection
├── middleware/
│   ├── auth.js              # JWT authentication & token generation
│   ├── errorHandler.js      # Error handling middleware
│   └── validation.js        # Input validation middleware
├── models/
│   ├── User.js              # User model
│   ├── Message.js           # Message model
│   ├── Friendship.js        # Friendship model
│   ├── Status.js            # Status model
│   └── OTP.js               # OTP model
├── routes/
│   ├── auth.js              # Authentication routes (OTP verification)
│   ├── user.js              # User routes (profile, search)
│   ├── message.js           # Message routes
│   ├── friends.js           # Friend request routes
│   └── status.js            # Status upload/view routes
├── utils/
│   ├── logger.js            # Winston logging setup
│   └── helpers.js           # Helper functions
├── logs/                    # Log files (auto-generated)
├── uploads/                 # Uploaded files (auto-generated)
├── index.js                 # Main server file
└── package.json
```

## Features

✅ **Authentication**: Phone-based OTP verification (WhatsApp-style)
✅ **Real-time messaging**: Socket.IO for instant messaging
✅ **MongoDB**: Scalable NoSQL database for billions of users
✅ **Winston Logging**: Comprehensive logging system
✅ **Input Validation**: Validator library for data validation
✅ **Error Handling**: Centralized error handling middleware
✅ **Advanced Search**: Search users by email, username, phone, or name
✅ **Refresh Tokens**: JWT access & refresh token support
✅ **Video Calls**: WebRTC signaling via Socket.IO
✅ **Status Updates**: 24-hour disappearing statuses
✅ **Typing Indicators**: Real-time typing status
✅ **Online Status**: User online/offline tracking

## API Routes

### Authentication (`/api/v1/auth`)
- `POST /verify/request` - Request OTP code
- `POST /verify/confirm` - Verify OTP and login
- `POST /refresh` - Refresh access token

### Users (`/api/v1/user`)
- `GET /` - Get all users (with search query)
- `GET /profile` - Get current user profile
- `PUT /profile` - Update user profile

### Messages (`/api/v1/message`)
- `GET /:conversationId` - Get messages for conversation
- `POST /` - Send a message

### Friends (`/api/v1/friends`)
- `GET /` - Get friends list
- `POST /request` - Send friend request
- `POST /accept` - Accept friend request

### Status (`/api/v1/status`)
- `GET /` - Get all friends' statuses
- `GET /:userId` - Get user's statuses
- `POST /upload` - Upload status (image/video)

## Environment Variables

Create a `.env` file with:

```env
# Server Configuration
PORT=5001
NODE_ENV=development

# Database
DATABASE_URL=mongodb://localhost:27017/whatschat

# JWT Tokens
ACCESS_TOKEN_SECRET=your-access-token-secret
REFRESH_TOKEN_SECRET=your-refresh-token-secret

# Client Configuration
CLIENT_ENDPOINT=http://localhost:3000

# Default Values
DEFAULT_PICTURE=https://via.placeholder.com/150
DEFAULT_STATUS=Hey there! I am using WhatsChat
DEFAULT_GROUP_PICTURE=https://via.placeholder.com/150

# Logging
LOG_LEVEL=info
```

## Installation

```bash
# Install dependencies
yarn install
# or
npm install

# Start development server (with nodemon)
yarn dev

# Start production server
yarn start
```

## Logging

Logs are stored in `logs/` directory:
- `combined.log` - All logs
- `error.log` - Error logs only

Console logging is enabled in development mode.

## Response Format

All API responses follow this format:

**Success:**
```json
{
  "success": true,
  "message": "Operation successful",
  "data": { ... }
}
```

**Error:**
```json
{
  "success": false,
  "error": "Error message",
  "errors": [ ... ] // For validation errors
}
```

## Tech Stack

- **Node.js** - Runtime environment
- **Express.js** - Web framework
- **MongoDB** - Database
- **Mongoose** - ODM
- **Socket.IO** - Real-time communication
- **JWT** - Authentication
- **Winston** - Logging
- **Validator** - Input validation
- **Multer** - File uploads
- **Nodemon** - Development auto-reload

## Troubleshooting

### Port 5001 already in use (`EADDRINUSE`)

Another process (often a previous server instance) is using port 5001. Free it:

**PowerShell:**
```powershell
Get-NetTCPConnection -LocalPort 5001 -ErrorAction SilentlyContinue | ForEach-Object { Stop-Process -Id $_.OwningProcess -Force }
```

**Command Prompt:** Find the PID with `netstat -ano | findstr :5001`, then run `taskkill /F /PID <pid>`.

Then run `npm run dev` again.

## Notes

- Phone verification uses OTP (6-digit code)
- In development, OTP codes are logged to console
- In production, integrate with SMS service (Twilio, AWS SNS, etc.)
- MongoDB TTL indexes automatically clean expired messages and statuses
- All routes are versioned (`/api/v1/...`)
