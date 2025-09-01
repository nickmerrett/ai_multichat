import readline from 'readline';
import chalk from 'chalk';
import { ClaudeProvider } from './providers/claude-provider.js';
import { ChatGPTProvider } from './providers/chatgpt-provider.js';
import { GeminiProvider } from './providers/gemini-provider.js';
import { MockProvider } from './providers/mock-provider.js';
import { ConversationManager } from './utils/conversation-manager.js';

const CONFIG = {
  ANTHROPIC_API_KEY: process.env.ANTHROPIC_API_KEY,
  OPENAI_API_KEY: process.env.OPENAI_API_KEY,
  GOOGLE_API_KEY: process.env.GOOGLE_API_KEY,
};

class AIChatCLI {
  constructor() {
    this.rl = readline.createInterface({
      input: process.stdin,
      output: process.stdout
    });
    
    this.providers = [];
    this.selectedProvider = null;
    this.conversationManager = new ConversationManager();
    this.currentConversation = null;
    
    this.setupProviders();
    this.showWelcome();
  }

  setupProviders() {
    console.log(chalk.blue.bold('🚀 Initializing AI providers...'));
    
    // Add real providers if API keys are available
    if (CONFIG.ANTHROPIC_API_KEY) {
      try {
        this.providers.push(new ClaudeProvider(CONFIG.ANTHROPIC_API_KEY));
        console.log(chalk.green('✅ Claude provider initialized'));
      } catch (error) {
        console.log(chalk.red('❌ Failed to initialize Claude:', error.message));
      }
    }

    if (CONFIG.OPENAI_API_KEY) {
      try {
        this.providers.push(new ChatGPTProvider(CONFIG.OPENAI_API_KEY));
        console.log(chalk.green('✅ ChatGPT provider initialized'));
      } catch (error) {
        console.log(chalk.red('❌ Failed to initialize ChatGPT:', error.message));
      }
    }

    if (CONFIG.GOOGLE_API_KEY) {
      try {
        this.providers.push(new GeminiProvider(CONFIG.GOOGLE_API_KEY));
        console.log(chalk.green('✅ Gemini provider initialized'));
      } catch (error) {
        console.log(chalk.red('❌ Failed to initialize Gemini:', error.message));
      }
    }

    // Always add mock providers for demo/testing
    if (this.providers.length === 0) {
      this.providers.push(new MockProvider('Alice'));
      this.providers.push(new MockProvider('Bob'));
      console.log(chalk.yellow('⚠️  No real API keys found - using mock providers'));
      console.log(chalk.green('✅ Mock providers (Alice, Bob) initialized'));
    }

    console.log(chalk.green(`\n🤖 ${this.providers.length} provider(s) available: ${this.providers.map(p => p.name).join(', ')}\n`));
  }

  showWelcome() {
    console.log(chalk.blue.bold('\n🤖 AI Chat CLI'));
    console.log(chalk.gray('Chat with your chosen AI assistant\n'));
    
    console.log(chalk.yellow('📋 Available Commands:'));
    console.log(chalk.gray('  /new [topic]     - Start new conversation (will prompt for AI selection)'));
    console.log(chalk.gray('  /list           - List all conversations'));
    console.log(chalk.gray('  /switch         - Switch AI in current conversation'));
    console.log(chalk.gray('  /providers      - Show available providers'));
    console.log(chalk.gray('  /export [format] - Export current conversation (json/text)'));
    console.log(chalk.gray('  /clear          - Clear current conversation'));
    console.log(chalk.gray('  /help           - Show this help'));
    console.log(chalk.gray('  /quit           - Exit the program'));
    console.log(chalk.gray('\n🎯 Tips:'));
    console.log(chalk.gray('  - Select an AI when starting a conversation'));
    console.log(chalk.gray('  - Type naturally to chat with your selected AI'));
    
    this.showMainMenu();
  }

  showMainMenu() {
    if (this.currentConversation && this.selectedProvider) {
      const conversation = this.conversationManager.getConversation(this.currentConversation);
      console.log(chalk.cyan(`\n💬 Current: ${conversation.topic} (with ${this.selectedProvider.name})`));
      this.askForMessage();
    } else {
      console.log(chalk.cyan('\n💬 No active conversation. Use /new to start one.'));
      this.askForCommand();
    }
  }

  askForMessage() {
    this.rl.question(chalk.white('You: '), (input) => {
      this.handleInput(input);
    });
  }

  askForCommand() {
    this.rl.question(chalk.cyan('Command: '), (input) => {
      this.handleInput(input);
    });
  }

  async handleInput(input) {
    const trimmed = input.trim();
    
    if (trimmed.startsWith('/')) {
      await this.handleCommand(trimmed);
    } else if (trimmed.length > 0 && this.currentConversation) {
      await this.handleMessage(trimmed);
    } else {
      console.log(chalk.yellow('ℹ️  Type a message or use /help for commands'));
      this.showMainMenu();
    }
  }

  async handleCommand(command) {
    const [cmd, ...args] = command.split(' ');
    const arg = args.join(' ');

    switch (cmd) {
      case '/new':
        await this.startNewConversation(arg || 'General Chat');
        break;
      
      case '/list':
        this.listConversations();
        break;
      
      case '/providers':
        this.showProviders();
        break;
      
      case '/switch':
        await this.switchProvider();
        break;
      
      case '/export':
        await this.exportConversation(arg || 'json');
        break;
      
      case '/clear':
        this.clearConversation();
        break;
      
      case '/help':
        this.showWelcome();
        return;
      
      case '/quit':
        this.quit();
        return;
      
      default:
        console.log(chalk.red(`❌ Unknown command: ${cmd}`));
        console.log(chalk.gray('Use /help to see available commands'));
    }

    this.showMainMenu();
  }

  async startNewConversation(topic) {
    // Select AI provider
    console.log(chalk.blue('\n🤖 Available AI Providers:'));
    this.providers.forEach((provider, index) => {
      console.log(`  ${index + 1}. ${provider.name}`);
    });

    const selection = await this.askQuestion(chalk.cyan('Select AI (number): '));
    const index = parseInt(selection) - 1;
    
    if (index < 0 || index >= this.providers.length) {
      console.log(chalk.red('❌ Invalid selection'));
      return;
    }

    this.selectedProvider = this.providers[index];
    const participants = ['User', this.selectedProvider.name];
    this.currentConversation = this.conversationManager.createConversation(topic, participants);
    
    console.log(chalk.green(`✨ Started new conversation: "${topic}"`));
    console.log(chalk.gray(`Chatting with: ${this.selectedProvider.name}\n`));
  }

  listConversations() {
    const conversations = this.conversationManager.getAllConversations();
    
    if (conversations.length === 0) {
      console.log(chalk.yellow('📝 No conversations yet'));
      return;
    }

    console.log(chalk.blue('\n📋 Conversations:'));
    conversations.forEach((conv, index) => {
      const marker = conv.id === this.currentConversation ? '▶' : ' ';
      const time = new Date(conv.createdAt).toLocaleString();
      console.log(chalk.white(`${marker} ${index + 1}. ${conv.topic} (${conv.messageCount} messages, ${time})`));
    });
  }

  showProviders() {
    console.log(chalk.blue('\n🤖 Available AI Providers:'));
    this.providers.forEach((provider, index) => {
      const status = provider === this.selectedProvider ? 
        chalk.green('✓ Currently Selected') : chalk.gray('Available');
      console.log(`  ${index + 1}. ${provider.name} - ${status}`);
    });
  }

  async switchProvider() {
    if (!this.currentConversation) {
      console.log(chalk.yellow('⚠️  No active conversation to switch provider'));
      return;
    }

    console.log(chalk.blue('\n🤖 Available AI Providers:'));
    this.providers.forEach((provider, index) => {
      const current = provider === this.selectedProvider ? ' (current)' : '';
      console.log(`  ${index + 1}. ${provider.name}${current}`);
    });

    const selection = await this.askQuestion(chalk.cyan('Select new AI (number): '));
    const index = parseInt(selection) - 1;
    
    if (index < 0 || index >= this.providers.length) {
      console.log(chalk.red('❌ Invalid selection'));
      return;
    }

    const oldProvider = this.selectedProvider?.name || 'none';
    this.selectedProvider = this.providers[index];
    console.log(chalk.green(`🔄 Switched from ${oldProvider} to ${this.selectedProvider.name}`));
  }

  async exportConversation(format) {
    if (!this.currentConversation) {
      console.log(chalk.yellow('⚠️  No active conversation to export'));
      return;
    }

    const exportData = this.conversationManager.exportConversation(this.currentConversation, format);
    if (exportData) {
      const filename = `conversation_${Date.now()}.${format}`;
      console.log(chalk.green(`💾 Exported conversation (${format.toUpperCase()}):`));
      console.log(chalk.gray(`Filename: ${filename}`));
      if (format === 'text') {
        console.log(chalk.dim(exportData.substring(0, 200) + '...'));
      }
    } else {
      console.log(chalk.red('❌ Failed to export conversation'));
    }
  }

  clearConversation() {
    if (!this.currentConversation) {
      console.log(chalk.yellow('⚠️  No active conversation to clear'));
      return;
    }

    this.conversationManager.deleteConversation(this.currentConversation);
    this.currentConversation = null;
    console.log(chalk.green('🗑️  Conversation cleared'));
  }

  async handleMessage(message) {
    if (!this.selectedProvider) {
      console.log(chalk.red('❌ No AI provider selected'));
      this.showMainMenu();
      return;
    }

    // Add user message
    this.conversationManager.addMessage('User', message, this.currentConversation);
    
    // Get AI response from selected provider
    const messages = this.conversationManager.getMessages(this.currentConversation);
    const context = {
      topic: this.conversationManager.getConversation(this.currentConversation).topic,
      conversationHistory: messages.slice(-10) // Last 10 messages
    };

    await this.getAIResponse(this.selectedProvider, context);

    console.log(''); // Empty line before next prompt
    this.showMainMenu();
  }

  async getAIResponse(provider, context) {
    try {
      console.log(chalk.yellow(`${provider.name} is thinking...`));
      
      const response = await provider.sendMessage(
        "Continue the conversation naturally based on the context.", 
        context
      );

      this.conversationManager.addMessage(provider.name, response, this.currentConversation);
      
      console.log(chalk.green.bold(`${provider.name}: `) + response + '\n');
      
    } catch (error) {
      console.error(chalk.red(`❌ Error from ${provider.name}: ${error.message}\n`));
    }
  }

  askQuestion(question) {
    return new Promise((resolve) => {
      this.rl.question(question, resolve);
    });
  }

  quit() {
    console.log(chalk.blue('\n👋 Thanks for using AI Chat CLI!'));
    this.rl.close();
    process.exit(0);
  }
}

// Handle graceful shutdown
process.on('SIGINT', () => {
  console.log(chalk.yellow('\n\n👋 Goodbye!'));
  process.exit(0);
});

// Start CLI
const cli = new AIChatCLI();