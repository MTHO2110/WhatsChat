# WhatsChat Frontend - WhatsApp Clone Architecture

This frontend follows the WhatsApp Clone architecture with React, Redux, Tailwind CSS, and modern features.

## Features

✅ **Real-time Messaging**: Socket.IO for instant messaging
✅ **Video Calls**: WebRTC with simple-peer integration
✅ **Online Status**: Real-time online/offline indicators
✅ **File Sharing**: Images, videos, documents support
✅ **Cloudinary Integration**: Media upload and storage
✅ **Group Chats**: Create and manage group conversations
✅ **Emoji Picker**: Express yourself with emojis
✅ **Typing Indicators**: See when someone is typing
✅ **Advanced Search**: Search contacts by email, username, phone, or name
✅ **Phone Verification**: WhatsApp-style OTP authentication
✅ **Redux State Management**: Centralized state with Redux Toolkit
✅ **Tailwind CSS**: Modern, responsive UI styling

## Project Structure

```
client/src/
├── components/
│   ├── Auth/
│   │   └── PhoneVerification.tsx    # Phone OTP verification
│   ├── Chat/
│   │   ├── Chat.tsx                 # Main chat container
│   │   ├── ChatList.tsx             # Conversation list
│   │   ├── ChatWindow.tsx           # Chat window with messages
│   │   ├── MessageBubble.tsx        # Individual message component
│   │   ├── EmojiPicker.tsx          # Emoji picker component
│   │   ├── FilePicker.tsx           # File upload component
│   │   └── GroupChat.tsx            # Group chat creation
│   ├── Friends/
│   │   └── FriendsList.tsx          # Friends management
│   ├── Profile/
│   │   └── Profile.tsx              # User profile & settings
│   ├── Status/
│   │   ├── StatusUpload.tsx         # Upload status
│   │   └── StatusViewer.tsx         # View statuses
│   └── VideoCall/
│       └── VideoCall.tsx            # Video call component
├── contexts/
│   ├── AuthContext.tsx              # Authentication context
│   └── SocketContext.tsx            # Socket.IO context
├── store/
│   ├── store.ts                     # Redux store configuration
│   ├── hooks.ts                     # Typed Redux hooks
│   └── slices/
│       ├── authSlice.ts             # Auth state management
│       ├── chatSlice.ts             # Chat state management
│       └── uiSlice.ts               # UI state management
├── services/
│   └── api.ts                       # Axios API client
└── utils/
    ├── encryption.ts                # E2E encryption utilities
    └── cloudinary.ts                # Cloudinary upload utilities
```

## Installation

```bash
# Install dependencies
yarn install
# or
npm install
```

## Environment Variables

Create a `.env` file in the `client` directory:

```env
REACT_APP_API_ENDPOINT=http://localhost:5001/api/v1
REACT_APP_CLOUD_NAME=your-cloudinary-cloud-name
REACT_APP_CLOUD_SECRET=your-cloudinary-upload-preset
```

## Cloudinary Setup

1. Create account on [Cloudinary](https://cloudinary.com)
2. Get "Cloud Name" from Dashboard
3. Go to Settings > Upload Presets
4. Create an upload preset and get the preset name
5. Add to `.env` file

## Running the frontend

**Prerequisites:** Backend running on `http://localhost:5001` (see server README).

1. **Install dependencies** (if you haven’t):
   ```bash
   cd client
   npm install
   ```

2. **Start the dev server:**
   ```bash
   npm start
   ```
   The app will open at **http://localhost:3000** (or the next free port, e.g. 3001).

3. **If port 3000 is already in use:**  
   Free it (PowerShell), then run `npm start` again:
   ```powershell
   Get-NetTCPConnection -LocalPort 3000 -ErrorAction SilentlyContinue | ForEach-Object { Stop-Process -Id $_.OwningProcess -Force }
   ```

4. **If you see `spawn EPERM` or the script fails in PowerShell:**  
   Try the CMD-style script:
   ```bash
   npm run start:cmd
   ```
   Or run that same command in **Command Prompt** (cmd.exe) instead of PowerShell.

## Other scripts

```bash
# Build for production
npm run build

# Run tests
npm test
```

## Tech Stack

- **React 18** - UI library
- **TypeScript** - Type safety
- **Redux Toolkit** - State management
- **Tailwind CSS** - Utility-first CSS framework
- **Socket.IO Client** - Real-time communication
- **Simple Peer** - WebRTC peer-to-peer
- **Axios** - HTTP client
- **Emoji Mart** - Emoji picker
- **React Dropzone** - File uploads
- **Cloudinary** - Media storage
- **Yup** - Form validation

## Key Features Implementation

### Redux State Management
- Centralized state for auth, chat, and UI
- Typed hooks for type-safe Redux usage
- Optimistic updates for better UX

### Tailwind CSS
- WhatsApp-like color scheme
- Responsive design
- Custom scrollbars
- Modern UI components

### File Sharing
- Drag & drop file uploads
- Image/video preview
- Cloudinary integration for media storage
- Support for multiple file types

### Emoji Support
- Emoji picker component
- Native emoji rendering
- Easy emoji insertion

### Group Chats
- Create groups with multiple members
- Group conversation management
- Group-specific features

## API Integration

All API calls use the `/api/v1` endpoint structure:
- `/api/v1/auth/*` - Authentication
- `/api/v1/user/*` - User management
- `/api/v1/message/*` - Messaging
- `/api/v1/friends/*` - Friends
- `/api/v1/status/*` - Status updates

## Notes

- Phone verification uses OTP (6-digit code)
- In development, OTP codes are shown in console
- Cloudinary is optional - can use server uploads instead
- Redux state persists in localStorage for auth
- Tailwind classes can be mixed with existing CSS
