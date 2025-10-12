import { Agent, callable } from './agent-base';

export interface JournalEntry {
  id: number;
  timestamp: string;
  userMessage: string;
  aiResponse: string;
  mood?: string;
  tags?: string[];
}

export interface JournalState {
  entries: JournalEntry[];
  userName?: string;
  journalStartDate: string;
  totalEntries: number;
  lastEntryDate?: string;
}

export class JournalAgent extends Agent<Env, JournalState> {
  // initialize the agent when it first starts
  async onStart() {
    // set default state if this is a new journal
    if (!this.currentState.journalStartDate) {
      await this.setState({
        entries: [],
        journalStartDate: new Date().toISOString(),
        totalEntries: 0,
      });
    }
  }

  // main method to process journal entries with ai
  // @callable()
  async addJournalEntry(userMessage: string): Promise<{ response: string; entry: JournalEntry }> {
    // get recent entries for context
    const recentEntries = this.currentState.entries.slice(-5);

    // build conversation history for the ai
    const messages: any[] = [
      {
        role: 'system',
        content: `You are a thoughtful AI journal assistant. Help users reflect on their day, thoughts, and feelings. 
        Be empathetic, supportive, and encouraging. Ask thoughtful follow-up questions when appropriate. 
        Keep responses concise but meaningful (2-3 sentences). Show you remember previous conversations.`,
      },
    ];

    // add recent conversation history
    recentEntries.forEach((entry) => {
      messages.push(
        { role: 'user', content: entry.userMessage },
        { role: 'assistant', content: entry.aiResponse }
      );
    });

    // add current message
    messages.push({ role: 'user', content: userMessage });

    // call workers ai
    const aiResponse = await this.env.AI.run('@cf/meta/llama-3.3-70b-instruct-fp8-fast', {
      messages,
      max_tokens: 512,
      temperature: 0.7,
    });

    const aiResponseText = aiResponse.response || 'I understand. Tell me more about that.';

    // analyze mood using ai
    const moodAnalysis = await this.analyzeMood(userMessage);

    // create new entry
    const newEntry: JournalEntry = {
      id: Date.now(),
      timestamp: new Date().toISOString(),
      userMessage,
      aiResponse: aiResponseText,
      mood: moodAnalysis.mood,
      tags: moodAnalysis.tags,
    };

    // update state with new entry
    const updatedEntries = [...this.currentState.entries, newEntry];
    await this.setState({
      ...this.currentState,
      entries: updatedEntries,
      totalEntries: updatedEntries.length,
      lastEntryDate: newEntry.timestamp,
    });

    // store in sql for advanced querying
    await this.storeEntryInSQL(newEntry);

    return { response: aiResponseText, entry: newEntry };
  }

  // get all journal entries
  // @callable()
  async getEntries(): Promise<JournalEntry[]> {
    return this.currentState.entries || [];
  }

  // search entries by keyword or mood
  // @callable()
  async searchEntries(query: string): Promise<JournalEntry[]> {
    const lowerQuery = query.toLowerCase();
    const entries = this.currentState.entries || [];
    return entries.filter(
      (entry: JournalEntry) =>
        entry.userMessage.toLowerCase().includes(lowerQuery) ||
        entry.aiResponse.toLowerCase().includes(lowerQuery) ||
        entry.mood?.toLowerCase().includes(lowerQuery) ||
        entry.tags?.some((tag: string) => tag.toLowerCase().includes(lowerQuery))
    );
  }

  // get entries from a specific date range
  // @callable()
  async getEntriesByDateRange(startDate: string, endDate: string): Promise<JournalEntry[]> {
    const start = new Date(startDate).getTime();
    const end = new Date(endDate).getTime();
    const entries = this.currentState.entries || [];

    return entries.filter((entry: JournalEntry) => {
      const entryTime = new Date(entry.timestamp).getTime();
      return entryTime >= start && entryTime <= end;
    });
  }

  // get journal statistics
  // @callable()
  async getStats(): Promise<{
    totalEntries: number;
    startDate: string;
    lastEntry?: string;
    moodBreakdown: Record<string, number>;
    entriesThisWeek: number;
    entriesThisMonth: number;
  }> {
    const now = new Date();
    const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    const monthAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
    const entries = this.currentState.entries || [];

    const entriesThisWeek = entries.filter(
      (e: JournalEntry) => new Date(e.timestamp) >= weekAgo
    ).length;
    const entriesThisMonth = entries.filter(
      (e: JournalEntry) => new Date(e.timestamp) >= monthAgo
    ).length;

    const moodBreakdown: Record<string, number> = {};
    entries.forEach((entry: JournalEntry) => {
      if (entry.mood) {
        moodBreakdown[entry.mood] = (moodBreakdown[entry.mood] || 0) + 1;
      }
    });

    return {
      totalEntries: this.currentState.totalEntries || 0,
      startDate: this.currentState.journalStartDate || new Date().toISOString(),
      lastEntry: this.currentState.lastEntryDate,
      moodBreakdown,
      entriesThisWeek,
      entriesThisMonth,
    };
  }

  // clear all journal entries
  // @callable()
  async clearJournal(): Promise<{ success: boolean }> {
    await this.setState({
      entries: [],
      journalStartDate: new Date().toISOString(),
      totalEntries: 0,
      userName: this.currentState.userName,
    });

    // clear sql database
    await this.sql.exec('DELETE FROM entries');

    return { success: true };
  }

  // set user name
  // @callable()
  async setUserName(name: string): Promise<{ success: boolean }> {
    await this.setState({
      ...this.currentState,
      userName: name,
    });
    return { success: true };
  }

  // helper: analyze mood from text
  private async analyzeMood(text: string): Promise<{ mood: string; tags: string[] }> {
    try {
      const response = await this.env.AI.run('@cf/meta/llama-3.3-70b-instruct-fp8-fast', {
        messages: [
          {
            role: 'system',
            content: `Analyze the mood and key themes in this journal entry. 
            Respond ONLY with a JSON object in this exact format: {"mood": "one of: happy, sad, anxious, excited, calm, frustrated, content, reflective", "tags": ["tag1", "tag2", "tag3"]}
            Keep tags to 3-5 words maximum, single words preferred.`,
          },
          { role: 'user', content: text },
        ],
        max_tokens: 100,
      });

      const parsed = JSON.parse(response.response);
      return {
        mood: parsed.mood || 'neutral',
        tags: parsed.tags || [],
      };
    } catch (error) {
      return { mood: 'neutral', tags: [] };
    }
  }

  // helper: store entry in sql for advanced queries
  private async storeEntryInSQL(entry: JournalEntry) {
    await this.sql.exec(`
      CREATE TABLE IF NOT EXISTS entries (
        id INTEGER PRIMARY KEY,
        timestamp TEXT,
        userMessage TEXT,
        aiResponse TEXT,
        mood TEXT,
        tags TEXT
      )
    `);

    await this.sql.exec(
      `INSERT INTO entries (id, timestamp, userMessage, aiResponse, mood, tags) 
       VALUES (?, ?, ?, ?, ?, ?)`,
      entry.id,
      entry.timestamp,
      entry.userMessage,
      entry.aiResponse,
      entry.mood || '',
      JSON.stringify(entry.tags || [])
    );
  }

}

interface Env {
  AI: any;
  JOURNAL_AGENT: DurableObjectNamespace;
}

