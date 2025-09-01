# AI Chat 🤖💬

Simple and elegant chat tool for one-on-one conversations with your chosen AI assistant. Built with modern web technologies and clean architecture.

## Features ✨

- **AI Selection**: Choose from Claude, ChatGPT, Gemini, or mock providers for each conversation
- **Web & CLI Interfaces**: Choose between modern web UI or command-line interface
- **1-on-1 Conversations**: Clean, focused chat experience with your selected AI
- **Real-time Communication**: WebSocket-based instant messaging
- **Conversation Management**: Create, export, and manage multiple chat sessions
- **Provider Switching**: Change AI assistant during conversations
- **Responsive Design**: Works on desktop and mobile devices
- **Mock Providers**: Test functionality without API keys

## Quick Start 🚀

### 1. Install Dependencies
```bash
npm install
```

### 2. Set API Keys (Optional)
```bash
export ANTHROPIC_API_KEY="your_anthropic_key"
export OPENAI_API_KEY="your_openai_key"
export GOOGLE_API_KEY="your_google_key"
```

### 3. Run the Application

**Web Interface (Recommended):**
```bash
npm start
```
Then open http://localhost:3000

**CLI Interface:**
```bash
npm run cli
```

## Usage Guide 📖

### Web Interface

1. **Start Conversation**: Click "New Chat" and select an AI assistant
2. **Choose AI**: Pick from available providers (Claude, ChatGPT, Gemini, etc.)
3. **Chat Naturally**: Type messages and chat 1-on-1 with your selected AI
4. **Export Chats**: Use the Export button to save conversations

### CLI Interface

**Commands:**
- `/new [topic]` - Start new conversation (prompts for AI selection)
- `/switch` - Change AI assistant in current conversation
- `/providers` - Show available AI providers
- `/export [json|text]` - Export current conversation
- `/list` - Show all conversations
- `/help` - Show help
- `/quit` - Exit

**Chat:**
- Select an AI when starting a conversation
- Type naturally to chat with your chosen assistant
- Use `/switch` to change AIs mid-conversation

## API Keys 🔑

The tool works with mock providers by default, but supports these real AI services:

### Anthropic Claude
```bash
export ANTHROPIC_API_KEY="sk-ant-..."
```
Get your key at: https://console.anthropic.com

### OpenAI ChatGPT
```bash
export OPENAI_API_KEY="sk-..."
```
Get your key at: https://platform.openai.com

### Google Gemini
```bash
export GOOGLE_API_KEY="AIza..."
```
Get your key at: https://ai.google.dev

## Architecture 🏗️

```
src/
├── providers/           # AI provider implementations
│   ├── base-provider.js    # Abstract base class
│   ├── claude-provider.js  # Anthropic Claude integration
│   ├── chatgpt-provider.js # OpenAI ChatGPT integration
│   ├── gemini-provider.js  # Google Gemini integration
│   └── mock-provider.js    # Testing/demo providers
├── utils/
│   └── conversation-manager.js  # Chat session management
├── server.js           # Web server with Socket.IO
└── cli.js             # Command-line interface

public/
├── index.html         # Web application UI
├── css/style.css     # Styling
└── js/app.js         # Frontend JavaScript
```

## Key Features 🧬

- **BaseAIProvider Pattern**: Clean abstraction for all AI integrations
- **Provider Ecosystem**: Support for multiple AI services with unified interface
- **Real-time Communication**: WebSocket-based instant messaging
- **AI Selection**: Choose your preferred assistant for each conversation
- **Conversation Management**: Persistent chat history and export capabilities
- **Error Handling**: Graceful degradation when providers fail
- **Responsive Design**: Mobile-friendly interface

## Extending the Tool 🔧

### Adding New AI Providers

1. Create a new provider class extending `BaseAIProvider`:

```javascript
import { BaseAIProvider } from './base-provider.js';

export class NewAIProvider extends BaseAIProvider {
  constructor(apiKey, config = {}) {
    super('NewAI', apiKey, config);
    // Initialize API client
  }

  async sendMessage(message, context = {}) {
    // Implement API call
    const response = await this.apiClient.chat(message);
    this.addToHistory('assistant', response);
    return response;
  }
}
```

2. Add to server initialization in `src/server.js`

3. Update the UI to display the new provider

### Configuration

Providers support these configuration options:
- `maxTokens` - Response length limit (default: 500)
- `temperature` - Response randomness (default: 0.7)
- `systemPrompt` - Custom system prompt

## Development 👩‍💻

**Watch Mode:**
```bash
npm run dev  # Server with auto-reload
```

**Project Structure:**
- Modern ES modules (import/export)
- Socket.IO for real-time communication
- Vanilla JavaScript frontend (no framework dependencies)
- Express.js backend
- CSS custom properties for theming

## Troubleshooting 🔍

**Common Issues:**

1. **No AI responses**: Check that API keys are set and a provider is selected
2. **Connection errors**: Ensure server is running on http://localhost:3000
3. **Provider errors**: Check API key validity and rate limits

**Mock Mode**: If no API keys are provided, the tool runs with mock providers that simulate AI responses for testing.

## License 📄

MIT License - feel free to modify and distribute.

---

Built with ❤️ for clean, focused AI conversations.