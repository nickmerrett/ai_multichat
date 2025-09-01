import { GoogleGenerativeAI } from '@google/generative-ai';
import { BaseAIProvider } from './base-provider.js';

export class GeminiProvider extends BaseAIProvider {
  constructor(apiKey, config = {}) {
    super('Gemini', apiKey, config);
    this.genAI = new GoogleGenerativeAI(apiKey);
    this.model = this.genAI.getGenerativeModel({ model: 'gemini-1.5-flash' });
  }

  async sendMessage(message, context = {}) {
    const systemPrompt = this.getSystemPrompt(context);
    
    let conversationContext = systemPrompt + '\n\nConversation history:\n';
    
    // Add conversation history
    if (context.conversationHistory) {
      context.conversationHistory.forEach(entry => {
        if (entry.speaker === 'Human' || entry.speaker === 'User') {
          conversationContext += `User: ${entry.content}\n`;
        } else {
          conversationContext += `${entry.speaker}: ${entry.content}\n`;
        }
      });
    }
    
    conversationContext += `\nCurrent message: ${message}\n\nRespond as ${this.name}:`;

    try {
      const result = await this.model.generateContent({
        contents: [{ role: 'user', parts: [{ text: conversationContext }] }],
        generationConfig: {
          maxOutputTokens: this.maxTokens,
          temperature: this.temperature
        }
      });

      const content = result.response.text();
      this.addToHistory('assistant', content);
      return content;
    } catch (error) {
      console.error('Gemini API error:', error);
      return `Sorry, I encountered an error: ${error.message}`;
    }
  }
}