# Requester

A fast, modern API client built with Tauri 2.0, React, and TypeScript. A lightweight alternative to Postman with AI-powered features.

## Features

### HTTP Client
- **Full HTTP Support** - GET, POST, PUT, DELETE, PATCH, HEAD, OPTIONS methods
- **Request Builder** - Headers, query params, body (JSON, text, form-data)
- **Response Viewer** - Syntax-highlighted JSON, headers, timing info
- **Collections** - Organize requests into collections
- **Environment Variables** - Define and use variables across requests
- **Import/Export** - Postman collection format support

### WebSocket Client
- **Real-time Communication** - Connect to WebSocket servers
- **Message Log** - Visual sent/received message history with timestamps
- **Easy Controls** - Connect, disconnect, send messages

### Pre-request Scripts
- **JavaScript Execution** - Run scripts before each request
- **Postman-compatible API**:
  - `pm.environment.get/set()` - Manage environment variables
  - `pm.globals.get/set()` - Manage global variables
  - `pm.setRequestHeader()` - Modify headers dynamically
  - `pm.setRequestBody()` - Modify request body
- **Utility Functions**: `utils.uuid()`, `utils.timestamp()`, `utils.base64Encode/Decode()`

### AI Features
- **Smart Request Generation** - Describe your request in plain English
- **Auto-detection** - Automatically detects HTTP method, URL, headers, and body
- **Examples**:
  - "Get all users from api.example.com"
  - "Create a new user with name and email"
  - "Delete post with authorization"

### Code Generation
- Generate code snippets in multiple languages:
  - cURL
  - JavaScript (fetch)
  - Python (requests)
  - Go (net/http)
  - Rust (reqwest)

### Other Features
- **Dark/Light Theme** - Toggle with `Ctrl+,`
- **Keyboard Shortcuts** - `Ctrl+Enter` to send, `Ctrl+N` for new request
- **Request History** - Track all sent requests
- **Fast & Lightweight** - Native performance with Tauri

## Tech Stack

- **Frontend**: React 19, TypeScript, Vite
- **Backend**: Tauri 2.0, Rust
- **UI**: Tailwind CSS, Radix UI
- **State**: Zustand with localStorage persistence

## Installation

### Prerequisites
- Node.js 18+
- Rust 1.70+
- For Windows: Microsoft Visual Studio C++ Build Tools

### Development

```bash
# Clone the repository
git clone https://github.com/yourusername/requester.git
cd requester

# Install dependencies
npm install

# Run in development mode
npm run tauri:dev
```

### Build

```bash
# Build for production
npm run tauri:build
```

The built application will be in `src-tauri/target/release/`.

## Keyboard Shortcuts

| Shortcut | Action |
|----------|--------|
| `Ctrl+Enter` | Send request |
| `Ctrl+,` | Toggle theme |
| `Ctrl+N` | New request |
| `Ctrl+Shift+N` | New collection |

## Project Structure

```
requester/
├── src/                    # React frontend
│   ├── components/         # UI components
│   │   ├── ai/            # AI request generator
│   │   ├── history/       # Request history
│   │   ├── request/       # Request builder
│   │   ├── response/      # Response viewer
│   │   ├── sidebar/       # Navigation sidebar
│   │   ├── ui/            # Base UI components
│   │   └── websocket/     # WebSocket client
│   ├── hooks/             # Custom React hooks
│   ├── store/             # Zustand store
│   ├── types/             # TypeScript types
│   └── utils/             # Utility functions
├── src-tauri/             # Rust backend
│   └── src/
│       └── lib.rs         # Tauri commands
└── package.json
```

## Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

## License

MIT License
