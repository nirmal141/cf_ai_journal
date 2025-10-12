import { JournalAgent } from './journal-agent';

export { JournalAgent };

interface Env {
  AI: any;
  JOURNAL_AGENT: DurableObjectNamespace;
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    const path = url.pathname;

    // CORS headers
    const corsHeaders = {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
    };

    // Handle CORS preflight
    if (request.method === 'OPTIONS') {
      return new Response(null, { headers: corsHeaders });
    }

    try {
      // Serve static files
      if (path === '/' || path === '/index.html') {
        return new Response(HTML_CONTENT, {
          headers: { 'Content-Type': 'text/html', ...corsHeaders },
        });
      }

      if (path === '/app.js') {
        return new Response(JS_CONTENT, {
          headers: { 'Content-Type': 'application/javascript', ...corsHeaders },
        });
      }

      if (path === '/styles.css') {
        return new Response(CSS_CONTENT, {
          headers: { 'Content-Type': 'text/css', ...corsHeaders },
        });
      }

      // API endpoints - route to Journal Agent
      if (path.startsWith('/api/')) {
        const agentId = env.JOURNAL_AGENT.idFromName('user-journal');
        const agent = env.JOURNAL_AGENT.get(agentId);
        return agent.fetch(request);
      }

      return new Response('Not found', { status: 404, headers: corsHeaders });
    } catch (error) {
      return new Response('Error: ' + (error as Error).message, {
        status: 500,
        headers: corsHeaders,
      });
    }
  },
};

const HTML_CONTENT = `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>AI Journal</title>
    <link rel="stylesheet" href="/styles.css">
</head>
<body>
    <div class="container">
        <header>
            <h1>AI Journal</h1>
            <p>A thoughtful space for your thoughts</p>
        </header>
        
        <div id="statsPanel" class="stats-panel hidden">
            <div class="stats-content" id="statsContent"></div>
        </div>
        
        <div class="chat-container" id="chatContainer">
            <div class="welcome-message">
                <p>Welcome. Share what's on your mind, and I'll help you reflect.</p>
            </div>
        </div>
        
        <div class="input-container">
            <textarea 
                id="messageInput" 
                placeholder="What's on your mind?"
                rows="2"
            ></textarea>
            <button id="sendButton">Send</button>
            <button id="statsButton">Stats</button>
            <button id="clearButton">Clear</button>
        </div>
    </div>
    
    <script src="/app.js"></script>
</body>
</html>`;

const CSS_CONTENT = `* {
    margin: 0;
    padding: 0;
    box-sizing: border-box;
}

body {
    font-family: -apple-system, BlinkMacSystemFont, 'SF Pro Display', 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;
    background: #ffffff;
    min-height: 100vh;
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 20px;
}

.container {
    max-width: 700px;
    width: 100%;
    height: 85vh;
    display: flex;
    flex-direction: column;
    border: 1px solid #e0e0e0;
}

header {
    padding: 32px 24px;
    border-bottom: 1px solid #e0e0e0;
}

header h1 {
    font-size: 24px;
    font-weight: 600;
    color: #000000;
    margin-bottom: 6px;
    letter-spacing: -0.5px;
}

header p {
    font-size: 14px;
    color: #666666;
    font-weight: 400;
}

.stats-panel {
    padding: 20px 24px;
    border-bottom: 1px solid #e0e0e0;
    background: #fafafa;
}

.stats-panel.hidden {
    display: none;
}

.stats-content {
    font-size: 13px;
    line-height: 1.8;
}

.stats-row {
    display: flex;
    justify-content: space-between;
    padding: 6px 0;
    color: #333333;
}

.stats-row .label {
    color: #666666;
}

.stats-row .value {
    font-weight: 500;
    color: #000000;
}

.mood-list {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
    margin-top: 8px;
}

.mood-item {
    font-size: 12px;
    color: #666666;
}

.chat-container {
    flex: 1;
    overflow-y: auto;
    padding: 32px 24px;
    background: #ffffff;
}

.welcome-message {
    text-align: center;
    padding: 60px 24px;
}

.welcome-message p {
    font-size: 15px;
    color: #666666;
    line-height: 1.6;
}

.message {
    margin-bottom: 24px;
}

.message.user {
    text-align: right;
}

.message.ai {
    text-align: left;
}

.message-content {
    display: inline-block;
    max-width: 80%;
    padding: 12px 16px;
    font-size: 15px;
    line-height: 1.6;
    border-radius: 4px;
}

.message.user .message-content {
    background: #000000;
    color: #ffffff;
}

.message.ai .message-content {
    background: #f5f5f5;
    color: #000000;
}

.timestamp {
    display: block;
    font-size: 11px;
    margin-top: 6px;
    color: #999999;
    font-weight: 400;
}

.input-container {
    padding: 24px;
    border-top: 1px solid #e0e0e0;
    background: #ffffff;
    display: flex;
    gap: 12px;
    align-items: flex-end;
}

textarea {
    flex: 1;
    padding: 12px 14px;
    border: 1px solid #d0d0d0;
    font-size: 15px;
    font-family: inherit;
    resize: none;
    line-height: 1.5;
    transition: border-color 0.2s;
}

textarea:focus {
    outline: none;
    border-color: #000000;
}

textarea::placeholder {
    color: #999999;
}

button {
    padding: 12px 20px;
    border: 1px solid #000000;
    background: #000000;
    color: #ffffff;
    font-size: 14px;
    cursor: pointer;
    transition: all 0.2s;
    font-weight: 500;
    letter-spacing: 0.3px;
}

button:hover {
    background: #333333;
    border-color: #333333;
}

button:active {
    background: #000000;
}

button:disabled {
    opacity: 0.4;
    cursor: not-allowed;
}

#clearButton {
    background: #ffffff;
    color: #000000;
    border: 1px solid #d0d0d0;
}

#clearButton:hover {
    background: #f5f5f5;
    border-color: #000000;
}

::-webkit-scrollbar {
    width: 6px;
}

::-webkit-scrollbar-track {
    background: #ffffff;
}

::-webkit-scrollbar-thumb {
    background: #d0d0d0;
}

::-webkit-scrollbar-thumb:hover {
    background: #999999;
}`;

const JS_CONTENT = `const chatContainer = document.getElementById('chatContainer');
const messageInput = document.getElementById('messageInput');
const sendButton = document.getElementById('sendButton');
const statsButton = document.getElementById('statsButton');
const clearButton = document.getElementById('clearButton');
const statsPanel = document.getElementById('statsPanel');
const statsContent = document.getElementById('statsContent');

let isLoading = false;
let statsVisible = false;

async function loadEntries() {
    try {
        const response = await fetch('/api/call/getEntries', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify([])
        });
        const data = await response.json();
        const entries = data.result || [];
        
        if (entries.length > 0) {
            chatContainer.innerHTML = '';
            entries.forEach(entry => {
                addMessage(entry.userMessage, 'user', entry.timestamp);
                addMessage(entry.aiResponse, 'ai', entry.timestamp);
            });
            scrollToBottom();
        }
    } catch (error) {
        console.error('Error loading entries:', error);
    }
}

function addMessage(text, sender, timestamp = null) {
    const messageDiv = document.createElement('div');
    messageDiv.className = \`message \${sender}\`;
    
    const contentDiv = document.createElement('div');
    contentDiv.className = 'message-content';
    contentDiv.textContent = text;
    
    if (timestamp) {
        const timeSpan = document.createElement('span');
        timeSpan.className = 'timestamp';
        timeSpan.textContent = new Date(timestamp).toLocaleString();
        contentDiv.appendChild(timeSpan);
    }
    
    messageDiv.appendChild(contentDiv);
    
    const welcomeMessage = chatContainer.querySelector('.welcome-message');
    if (welcomeMessage) {
        welcomeMessage.remove();
    }
    
    chatContainer.appendChild(messageDiv);
    scrollToBottom();
}

function scrollToBottom() {
    chatContainer.scrollTop = chatContainer.scrollHeight;
}

async function sendMessage() {
    const message = messageInput.value.trim();
    
    if (!message || isLoading) return;
    
    isLoading = true;
    sendButton.disabled = true;
    sendButton.textContent = 'Sending...';
    
    addMessage(message, 'user');
    messageInput.value = '';
    
    try {
        const response = await fetch('/api/call/addJournalEntry', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify([message]),
        });
        
        const data = await response.json();
        const result = data.result;
        
        addMessage(result.response, 'ai', result.entry.timestamp);
        
    } catch (error) {
        console.error('Error:', error);
        addMessage('Sorry, I encountered an error. Please try again.', 'ai');
    } finally {
        isLoading = false;
        sendButton.disabled = false;
        sendButton.textContent = 'Send';
        messageInput.focus();
    }
}

async function toggleStats() {
    statsVisible = !statsVisible;
    
    if (statsVisible) {
        await loadStats();
        statsPanel.classList.remove('hidden');
        statsButton.textContent = 'Hide Stats';
    } else {
        statsPanel.classList.add('hidden');
        statsButton.textContent = 'Stats';
    }
}

async function loadStats() {
    try {
        const response = await fetch('/api/call/getStats', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify([])
        });
        const data = await response.json();
        const stats = data.result;
        
        const moodItems = Object.entries(stats.moodBreakdown)
            .map(([mood, count]) => \`<span class="mood-item">\${mood}: \${count}</span>\`)
            .join('');
        
        statsContent.innerHTML = \`
            <div class="stats-row">
                <span class="label">Total entries</span>
                <span class="value">\${stats.totalEntries}</span>
            </div>
            <div class="stats-row">
                <span class="label">This week</span>
                <span class="value">\${stats.entriesThisWeek}</span>
            </div>
            <div class="stats-row">
                <span class="label">This month</span>
                <span class="value">\${stats.entriesThisMonth}</span>
            </div>
            <div class="stats-row">
                <span class="label">Started</span>
                <span class="value">\${new Date(stats.startDate).toLocaleDateString()}</span>
            </div>
            \${moodItems ? \`
            <div class="stats-row" style="flex-direction: column; align-items: flex-start;">
                <span class="label">Moods</span>
                <div class="mood-list">\${moodItems}</div>
            </div>
            \` : ''}
        \`;
    } catch (error) {
        console.error('Error loading stats:', error);
    }
}

async function clearHistory() {
    if (!confirm('Clear all journal entries?')) {
        return;
    }
    
    try {
        await fetch('/api/call/clearJournal', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify([])
        });
        
        chatContainer.innerHTML = \`
            <div class="welcome-message">
                <p>Welcome. Share what's on your mind, and I'll help you reflect.</p>
            </div>
        \`;
        
        if (statsVisible) {
            await loadStats();
        }
        
    } catch (error) {
        console.error('Error clearing history:', error);
    }
}

sendButton.addEventListener('click', sendMessage);
statsButton.addEventListener('click', toggleStats);
clearButton.addEventListener('click', clearHistory);

messageInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        sendMessage();
    }
});

loadEntries();`;

