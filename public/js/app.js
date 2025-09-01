class MultiChatApp {
    constructor() {
        this.socket = io();
        this.currentConversation = null;
        this.selectedProvider = null;
        this.providers = [];
        this.autoScroll = true;
        this.showTimestamps = true;
        
        this.initializeElements();
        this.setupEventListeners();
        this.setupSocketListeners();
        this.loadProviders();
    }

    initializeElements() {
        // Main elements
        this.providersListEl = document.getElementById('providers-list');
        this.conversationsListEl = document.getElementById('conversations-list');
        this.chatMessagesEl = document.getElementById('chat-messages');
        this.chatInputAreaEl = document.getElementById('chat-input-area');
        this.messageInputEl = document.getElementById('message-input');
        this.sendBtnEl = document.getElementById('send-btn');
        this.chatTitleEl = document.getElementById('chat-title');
        this.typingIndicatorsEl = document.getElementById('typing-indicators');
        
        // Buttons
        this.newConversationBtnEl = document.getElementById('new-conversation-btn');
        this.exportBtnEl = document.getElementById('export-btn');
        this.clearBtnEl = document.getElementById('clear-btn');
        
        // Modals
        this.newConversationModalEl = document.getElementById('new-conversation-modal');
        this.exportModalEl = document.getElementById('export-modal');
        
        // Settings
        this.autoScrollEl = document.getElementById('auto-scroll');
        this.showTimestampsEl = document.getElementById('show-timestamps');
        
        // AI selector in modal
        this.aiSelectorEl = document.getElementById('ai-selector');
    }

    setupEventListeners() {
        // Send message
        this.sendBtnEl.addEventListener('click', () => this.sendMessage());
        this.messageInputEl.addEventListener('keypress', (e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                this.sendMessage();
            }
        });

        // New conversation
        this.newConversationBtnEl.addEventListener('click', () => this.showNewConversationModal());
        document.getElementById('cancel-conversation').addEventListener('click', () => this.hideNewConversationModal());
        document.getElementById('start-conversation').addEventListener('click', () => this.startNewConversation());
        
        // AI selector
        this.aiSelectorEl.addEventListener('change', () => {
            const startBtn = document.getElementById('start-conversation');
            startBtn.disabled = !this.aiSelectorEl.value;
        });

        // Export
        this.exportBtnEl.addEventListener('click', () => this.showExportModal());
        document.getElementById('cancel-export').addEventListener('click', () => this.hideExportModal());
        document.getElementById('confirm-export').addEventListener('click', () => this.exportConversation());

        // Settings
        this.autoScrollEl.addEventListener('change', (e) => {
            this.autoScroll = e.target.checked;
        });
        this.showTimestampsEl.addEventListener('change', (e) => {
            this.showTimestamps = e.target.checked;
            this.refreshMessages();
        });

        // Close modals on outside click
        [this.newConversationModalEl, this.exportModalEl].forEach(modal => {
            modal.addEventListener('click', (e) => {
                if (e.target === modal) {
                    modal.classList.remove('show');
                }
            });
        });
    }

    setupSocketListeners() {
        this.socket.on('conversation-history', (data) => {
            this.renderMessages(data.messages);
        });

        this.socket.on('new-message', (message) => {
            this.addMessage(message);
        });

        this.socket.on('ai-typing', (data) => {
            this.showTypingIndicator(data.provider);
        });

        this.socket.on('ai-error', (data) => {
            this.hideTypingIndicator(data.provider);
            this.showError(`${data.provider} error: ${data.error}`);
        });

        this.socket.on('conversation-exported', (data) => {
            this.downloadExport(data.data, data.format);
            this.hideExportModal();
        });

        this.socket.on('error', (data) => {
            this.showError(data.message);
        });
    }

    async loadProviders() {
        try {
            const response = await fetch('/api/providers');
            const data = await response.json();
            this.providers = data.providers;
            this.renderProviders();
        } catch (error) {
            console.error('Failed to load providers:', error);
        }
    }

    renderProviders() {
        // Populate sidebar list
        this.providersListEl.innerHTML = '';
        this.providers.forEach(provider => {
            const providerEl = document.createElement('div');
            providerEl.className = 'provider-item';
            providerEl.innerHTML = `
                <span class="provider-name">🤖 ${provider.name}</span>
                <span class="provider-status">${provider.available ? 'Available' : 'Unavailable'}</span>
            `;
            this.providersListEl.appendChild(providerEl);
        });

        // Populate modal selector
        this.aiSelectorEl.innerHTML = '<option value="">Select an AI...</option>';
        this.providers.forEach(provider => {
            if (provider.available) {
                const option = document.createElement('option');
                option.value = provider.name;
                option.textContent = provider.name;
                this.aiSelectorEl.appendChild(option);
            }
        });
    }

    showNewConversationModal() {
        this.newConversationModalEl.classList.add('show');
        document.getElementById('conversation-topic').focus();
    }

    hideNewConversationModal() {
        this.newConversationModalEl.classList.remove('show');
        document.getElementById('conversation-topic').value = '';
        this.aiSelectorEl.value = '';
        document.getElementById('start-conversation').disabled = true;
    }

    async startNewConversation() {
        const topic = document.getElementById('conversation-topic').value.trim() || 'General Chat';
        const selectedProvider = this.aiSelectorEl.value;
        
        if (!selectedProvider) {
            this.showError('Please select an AI assistant');
            return;
        }
        
        try {
            const response = await fetch('/api/conversation', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ topic, selectedProvider })
            });
            
            if (!response.ok) {
                throw new Error('Failed to create conversation');
            }
            
            const data = await response.json();
            this.selectedProvider = selectedProvider;
            this.setActiveConversation(data.conversationId, data.topic, selectedProvider);
            this.hideNewConversationModal();
        } catch (error) {
            console.error('Failed to create conversation:', error);
            this.showError('Failed to create conversation');
        }
    }

    setActiveConversation(conversationId, topic, selectedProvider) {
        this.currentConversation = conversationId;
        this.selectedProvider = selectedProvider;
        this.chatTitleEl.textContent = `${topic} - Chatting with ${selectedProvider}`;
        this.chatInputAreaEl.style.display = 'block';
        this.exportBtnEl.disabled = false;
        this.clearBtnEl.disabled = false;
        
        // Clear messages and join conversation
        this.chatMessagesEl.innerHTML = '';
        this.socket.emit('join-conversation', conversationId);
        
        // Focus input
        this.messageInputEl.focus();
    }

    sendMessage() {
        const message = this.messageInputEl.value.trim();
        if (!message || !this.currentConversation) return;

        this.socket.emit('user-message', {
            conversationId: this.currentConversation,
            message
        });

        this.messageInputEl.value = '';
    }

    addMessage(message) {
        const messageEl = document.createElement('div');
        messageEl.className = `message ${message.speaker === 'User' ? 'user' : 'ai'}`;
        
        const timeString = this.showTimestamps ? 
            new Date(message.timestamp).toLocaleTimeString() : '';
        
        messageEl.innerHTML = `
            <div class="message-header">
                <span class="message-speaker">${message.speaker}</span>
                ${timeString ? `<span class="message-time">${timeString}</span>` : ''}
            </div>
            <div class="message-content">${this.escapeHtml(message.content)}</div>
        `;
        
        this.chatMessagesEl.appendChild(messageEl);
        
        if (this.autoScroll) {
            this.scrollToBottom();
        }

        // Hide typing indicator for this provider
        if (message.speaker !== 'User') {
            this.hideTypingIndicator(message.speaker);
        }
    }

    renderMessages(messages) {
        this.chatMessagesEl.innerHTML = '';
        messages.forEach(message => this.addMessage(message));
    }

    refreshMessages() {
        // Re-render all messages to apply timestamp visibility changes
        const messages = Array.from(this.chatMessagesEl.children).map(el => ({
            speaker: el.querySelector('.message-speaker').textContent,
            content: el.querySelector('.message-content').textContent,
            timestamp: new Date().toISOString() // Simplified for refresh
        }));
        this.renderMessages(messages);
    }

    showTypingIndicator(provider) {
        const existingIndicator = this.typingIndicatorsEl.querySelector(`[data-provider="${provider}"]`);
        if (existingIndicator) return;

        const indicatorEl = document.createElement('div');
        indicatorEl.className = 'typing-indicator';
        indicatorEl.setAttribute('data-provider', provider);
        indicatorEl.textContent = `${provider} is typing...`;
        
        this.typingIndicatorsEl.appendChild(indicatorEl);
        
        if (this.autoScroll) {
            this.scrollToBottom();
        }
    }

    hideTypingIndicator(provider) {
        const indicator = this.typingIndicatorsEl.querySelector(`[data-provider="${provider}"]`);
        if (indicator) {
            indicator.remove();
        }
    }

    showExportModal() {
        if (!this.currentConversation) return;
        this.exportModalEl.classList.add('show');
    }

    hideExportModal() {
        this.exportModalEl.classList.remove('show');
    }

    exportConversation() {
        const format = document.querySelector('input[name="export-format"]:checked').value;
        this.socket.emit('export-conversation', {
            conversationId: this.currentConversation,
            format
        });
    }

    downloadExport(data, format) {
        const blob = new Blob([data], { 
            type: format === 'json' ? 'application/json' : 'text/plain'
        });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `conversation_${Date.now()}.${format}`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    }

    scrollToBottom() {
        this.chatMessagesEl.scrollTop = this.chatMessagesEl.scrollHeight;
    }

    showError(message) {
        // Simple error display - could be enhanced with toast notifications
        const errorEl = document.createElement('div');
        errorEl.className = 'message ai';
        errorEl.innerHTML = `
            <div class="message-header">
                <span class="message-speaker" style="color: var(--error);">System</span>
                <span class="message-time">${new Date().toLocaleTimeString()}</span>
            </div>
            <div class="message-content" style="color: var(--error);">❌ ${this.escapeHtml(message)}</div>
        `;
        this.chatMessagesEl.appendChild(errorEl);
        
        if (this.autoScroll) {
            this.scrollToBottom();
        }
    }

    escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }
}

// Initialize app when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    new MultiChatApp();
});