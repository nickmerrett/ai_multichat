export class BaseAIProvider {
  constructor(name, apiKey, config = {}) {
    this.name = name;
    this.apiKey = apiKey;
    this.conversationHistory = [];
    this.maxTokens = config.maxTokens || 500;
    this.temperature = config.temperature || 0.7;
    this.systemPrompt = config.systemPrompt || null;
  }

  async sendMessage(message, context = {}) {
    throw new Error('sendMessage must be implemented by subclass');
  }

  addToHistory(role, content) {
    this.conversationHistory.push({
      role,
      content,
      timestamp: new Date().toISOString()
    });
  }

  getHistory() {
    return this.conversationHistory;
  }

  clearHistory() {
    this.conversationHistory = [];
  }

  getSystemPrompt(context = {}) {
    if (this.systemPrompt) return this.systemPrompt;
    
    return `You are ${this.name}, an AI assistant participating in a multi-AI chat conversation.

Guidelines:
- Be helpful, informative, and engaging
- Keep responses concise but meaningful (under 200 words)
- Build on previous messages when relevant
- Maintain your unique personality and perspective
- Never speak as other AI assistants or participants
- Only provide your own response as ${this.name}

Current conversation context: ${context.topic || 'General discussion'}`;
  }

  updateConfig(config) {
    if (config.maxTokens !== undefined) this.maxTokens = config.maxTokens;
    if (config.temperature !== undefined) this.temperature = config.temperature;
    if (config.systemPrompt !== undefined) this.systemPrompt = config.systemPrompt;
  }
}