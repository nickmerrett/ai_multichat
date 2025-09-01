import express from 'express';
import { createServer } from 'http';
import { Server } from 'socket.io';
import cors from 'cors';
import path from 'path';
import { fileURLToPath } from 'url';

// Import providers
import { ClaudeProvider } from './providers/claude-provider.js';
import { ChatGPTProvider } from './providers/chatgpt-provider.js';
import { GeminiProvider } from './providers/gemini-provider.js';
import { MockProvider } from './providers/mock-provider.js';

// Import utilities
import { ConversationManager } from './utils/conversation-manager.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const CONFIG = {
  PORT: process.env.PORT || 3000,
  ANTHROPIC_API_KEY: process.env.ANTHROPIC_API_KEY,
  OPENAI_API_KEY: process.env.OPENAI_API_KEY,
  GOOGLE_API_KEY: process.env.GOOGLE_API_KEY,
};

class MultiChatServer {
  constructor() {
    this.app = express();
    this.server = createServer(this.app);
    this.io = new Server(this.server, {
      cors: {
        origin: "*",
        methods: ["GET", "POST"]
      }
    });
    
    this.providers = [];
    this.conversationManager = new ConversationManager();
    this.activeConversations = new Map(); // Track conversation ID -> selected provider
    
    this.setupProviders();
    this.setupMiddleware();
    this.setupRoutes();
    this.setupSocketHandlers();
  }

  setupProviders() {
    console.log('🚀 Initializing AI providers...');
    
    // Add real providers if API keys are available
    if (CONFIG.ANTHROPIC_API_KEY) {
      try {
        this.providers.push(new ClaudeProvider(CONFIG.ANTHROPIC_API_KEY));
        console.log('✅ Claude provider initialized');
      } catch (error) {
        console.log('❌ Failed to initialize Claude:', error.message);
      }
    }

    if (CONFIG.OPENAI_API_KEY) {
      try {
        this.providers.push(new ChatGPTProvider(CONFIG.OPENAI_API_KEY));
        console.log('✅ ChatGPT provider initialized');
      } catch (error) {
        console.log('❌ Failed to initialize ChatGPT:', error.message);
      }
    }

    if (CONFIG.GOOGLE_API_KEY) {
      try {
        this.providers.push(new GeminiProvider(CONFIG.GOOGLE_API_KEY));
        console.log('✅ Gemini provider initialized');
      } catch (error) {
        console.log('❌ Failed to initialize Gemini:', error.message);
      }
    }

    // Always add mock providers for demo/testing
    this.providers.push(new MockProvider('Alice'));
    this.providers.push(new MockProvider('Bob'));
    console.log('✅ Mock providers (Alice, Bob) initialized');
    
    console.log(`🤖 Total providers available: ${this.providers.length}`);
  }

  setupMiddleware() {
    this.app.use(cors());
    this.app.use(express.json());
    this.app.use(express.static(path.join(__dirname, '../public')));
  }

  setupRoutes() {
    this.app.get('/health', (req, res) => {
      res.json({ 
        status: 'healthy',
        providers: this.providers.length,
        timestamp: new Date().toISOString()
      });
    });

    this.app.get('/', (req, res) => {
      res.sendFile(path.join(__dirname, '../public/index.html'));
    });

    this.app.get('/api/providers', (req, res) => {
      res.json({
        providers: this.providers.map(p => ({
          name: p.name,
          available: true
        }))
      });
    });

    this.app.get('/api/conversations', (req, res) => {
      res.json({
        conversations: this.conversationManager.getAllConversations()
      });
    });

    this.app.post('/api/conversation', (req, res) => {
      const { topic = 'General Chat', selectedProvider } = req.body;
      
      if (!selectedProvider) {
        return res.status(400).json({ error: 'selectedProvider is required' });
      }

      const provider = this.providers.find(p => p.name === selectedProvider);
      if (!provider) {
        return res.status(400).json({ error: 'Invalid provider selected' });
      }

      const participants = ['User', selectedProvider];
      const conversationId = this.conversationManager.createConversation(topic, participants);
      
      // Track which provider is selected for this conversation
      this.activeConversations.set(conversationId, provider);
      
      res.json({ 
        conversationId,
        topic,
        participants,
        selectedProvider
      });
    });
  }

  setupSocketHandlers() {
    this.io.on('connection', (socket) => {
      console.log('👤 User connected:', socket.id);

      socket.on('join-conversation', (conversationId) => {
        socket.join(conversationId);
        const messages = this.conversationManager.getMessages(conversationId);
        socket.emit('conversation-history', { messages });
      });

      socket.on('user-message', async ({ conversationId, message }) => {
        try {
          // Add user message to conversation
          const userMessage = this.conversationManager.addMessage('User', message, conversationId);
          this.io.to(conversationId).emit('new-message', userMessage);

          // Get the selected provider for this conversation
          const selectedProvider = this.activeConversations.get(conversationId);
          if (!selectedProvider) {
            socket.emit('error', { message: 'No AI provider selected for this conversation' });
            return;
          }

          await this.getAIResponse(conversationId, selectedProvider);
          
        } catch (error) {
          socket.emit('error', { message: error.message });
        }
      });

      socket.on('export-conversation', ({ conversationId, format = 'json' }) => {
        const exportData = this.conversationManager.exportConversation(conversationId, format);
        socket.emit('conversation-exported', { data: exportData, format });
      });

      socket.on('disconnect', () => {
        console.log('👤 User disconnected:', socket.id);
      });
    });
  }

  async getAIResponse(conversationId, provider) {
    try {
      this.io.to(conversationId).emit('ai-typing', { provider: provider.name });

      const conversation = this.conversationManager.getConversation(conversationId);
      const messages = this.conversationManager.getMessages(conversationId);
      
      const context = {
        topic: conversation.topic,
        conversationHistory: messages.slice(-10) // Last 10 messages for context
      };

      const response = await provider.sendMessage(
        "Continue the conversation naturally based on the context.", 
        context
      );

      const aiMessage = this.conversationManager.addMessage(
        provider.name, 
        response, 
        conversationId
      );

      this.io.to(conversationId).emit('new-message', aiMessage);

    } catch (error) {
      console.error(`Error from ${provider.name}:`, error);
      this.io.to(conversationId).emit('ai-error', {
        provider: provider.name,
        error: error.message
      });
    }
  }

  start() {
    this.server.listen(CONFIG.PORT, () => {
      console.log(`\n🤖 AI Chat Server`);
      console.log(`🌐 Server running at http://localhost:${CONFIG.PORT}`);
      console.log(`🤖 ${this.providers.length} AI provider(s) available: ${this.providers.map(p => p.name).join(', ')}`);
      
      if (this.providers.filter(p => !p.name.includes('Mock')).length === 0) {
        console.log('\n⚠️  Running with mock providers only');
        console.log('   Set API keys for real AI providers:');
        console.log('   ANTHROPIC_API_KEY=your_key npm start');
        console.log('   OPENAI_API_KEY=your_key npm start');
      }
      
      console.log('\n📖 Open http://localhost:3000 in your browser\n');
    });
  }
}

// Start server
const server = new MultiChatServer();
server.start();

process.on('SIGINT', () => {
  console.log('\n👋 Shutting down server...');
  process.exit(0);
});