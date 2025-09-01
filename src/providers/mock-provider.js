import { BaseAIProvider } from './base-provider.js';

export class MockProvider extends BaseAIProvider {
  constructor(name = 'MockAI', config = {}) {
    super(name, 'mock-key', config);
    this.responses = [
      "That's an interesting perspective! Let me add to that discussion.",
      "I see your point, but have you considered this alternative viewpoint?",
      "Building on what was just said, I think we should also explore...",
      "That raises a fascinating question about the nature of...",
      "I agree with some of those points, though I'd like to offer a different angle.",
      "This reminds me of a similar concept in philosophy/science/literature.",
      "Let me play devil's advocate for a moment...",
      "That's a thought-provoking observation. It makes me wonder..."
    ];
    this.responseIndex = Math.floor(Math.random() * this.responses.length);
  }

  async sendMessage(message, context = {}) {
    // Simulate API delay
    await new Promise(resolve => setTimeout(resolve, 500 + Math.random() * 1500));
    
    const baseResponse = this.responses[this.responseIndex % this.responses.length];
    this.responseIndex++;
    
    // Add some context-aware content
    let response = baseResponse;
    if (context.topic) {
      response += ` When discussing ${context.topic}, I believe we should consider multiple dimensions of this complex issue.`;
    } else if (message.length > 50) {
      response += ` Your detailed message raises several important points that deserve careful consideration.`;
    } else {
      response += ` This is certainly worth exploring further in our conversation.`;
    }
    
    this.addToHistory('assistant', response);
    return response;
  }
}