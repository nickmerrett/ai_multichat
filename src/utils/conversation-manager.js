import { v4 as uuidv4 } from 'uuid';

export class ConversationManager {
  constructor() {
    this.conversations = new Map();
    this.activeConversation = null;
  }

  createConversation(topic = 'General Chat', participants = []) {
    const id = uuidv4();
    const conversation = {
      id,
      topic,
      participants,
      messages: [],
      createdAt: new Date().toISOString(),
      status: 'active'
    };
    
    this.conversations.set(id, conversation);
    this.activeConversation = id;
    return id;
  }

  getConversation(id) {
    return this.conversations.get(id);
  }

  getCurrentConversation() {
    if (!this.activeConversation) return null;
    return this.conversations.get(this.activeConversation);
  }

  addMessage(speaker, content, conversationId = null) {
    const id = conversationId || this.activeConversation;
    if (!id) return false;

    const conversation = this.conversations.get(id);
    if (!conversation) return false;

    const message = {
      id: uuidv4(),
      speaker,
      content,
      timestamp: new Date().toISOString()
    };

    conversation.messages.push(message);
    return message;
  }

  getMessages(conversationId = null) {
    const id = conversationId || this.activeConversation;
    if (!id) return [];

    const conversation = this.conversations.get(id);
    return conversation ? conversation.messages : [];
  }

  setActiveConversation(id) {
    if (this.conversations.has(id)) {
      this.activeConversation = id;
      return true;
    }
    return false;
  }

  getAllConversations() {
    return Array.from(this.conversations.values()).map(conv => ({
      id: conv.id,
      topic: conv.topic,
      participants: conv.participants,
      messageCount: conv.messages.length,
      createdAt: conv.createdAt,
      status: conv.status,
      lastMessage: conv.messages[conv.messages.length - 1]
    }));
  }

  deleteConversation(id) {
    if (this.conversations.delete(id)) {
      if (this.activeConversation === id) {
        this.activeConversation = null;
      }
      return true;
    }
    return false;
  }

  exportConversation(conversationId = null, format = 'json') {
    const id = conversationId || this.activeConversation;
    if (!id) return null;

    const conversation = this.conversations.get(id);
    if (!conversation) return null;

    if (format === 'json') {
      return JSON.stringify(conversation, null, 2);
    } else if (format === 'text') {
      let output = `Conversation: ${conversation.topic}\n`;
      output += `Created: ${conversation.createdAt}\n`;
      output += `Participants: ${conversation.participants.join(', ')}\n\n`;
      
      conversation.messages.forEach(msg => {
        output += `[${new Date(msg.timestamp).toLocaleTimeString()}] ${msg.speaker}: ${msg.content}\n\n`;
      });
      
      return output;
    }

    return null;
  }
}