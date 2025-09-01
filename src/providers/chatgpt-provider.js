import OpenAI from 'openai';
import { BaseAIProvider } from './base-provider.js';

export class ChatGPTProvider extends BaseAIProvider {
  constructor(apiKey, config = {}) {
    super('ChatGPT', apiKey, config);
    this.client = new OpenAI({ apiKey });
  }

  async sendMessage(message, context = {}) {
    const systemPrompt = this.getSystemPrompt(context);
    
    const messages = [
      { role: 'system', content: systemPrompt }
    ];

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
      const response = await this.client.chat.completions.create({
        model: 'gpt-4o-mini',
        messages,
        max_tokens: this.maxTokens,
        temperature: this.temperature
      });

      const content = response.choices[0].message.content;
      this.addToHistory('assistant', content);
      return content;
    } catch (error) {
      console.error('ChatGPT API error:', error);
      return `Sorry, I encountered an error: ${error.message}`;
    }
  }
}