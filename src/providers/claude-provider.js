import Anthropic from '@anthropic-ai/sdk';
import { BaseAIProvider } from './base-provider.js';

export class ClaudeProvider extends BaseAIProvider {
  constructor(apiKey, config = {}) {
    super('Claude', apiKey, config);
    this.client = new Anthropic({ apiKey });
  }

  async sendMessage(message, context = {}) {
    const systemPrompt = this.getSystemPrompt(context);
    
    const messages = [];
    
    // Add conversation history
    if (context.conversationHistory) {
      context.conversationHistory.forEach(entry => {
        if (entry.speaker === 'Human' || entry.speaker === 'User') {
          messages.push({
            role: 'user',
            content: entry.content
          });
        } else if (entry.speaker !== this.name) {
          // Other AI responses shown as user context
          messages.push({
            role: 'user',
            content: `${entry.speaker}: ${entry.content}`
          });
        } else {
          // My own previous responses
          messages.push({
            role: 'assistant',
            content: entry.content
          });
        }
      });
    }

    // Add current message
    messages.push({
      role: 'user',
      content: message
    });

    try {
      const response = await this.client.messages.create({
        model: 'claude-3-5-sonnet-20241022',
        max_tokens: this.maxTokens,
        temperature: this.temperature,
        system: systemPrompt,
        messages
      });

      const content = response.content[0].text;
      this.addToHistory('assistant', content);
      return content;
    } catch (error) {
      console.error('Claude API error:', error);
      return `Sorry, I encountered an error: ${error.message}`;
    }
  }
}