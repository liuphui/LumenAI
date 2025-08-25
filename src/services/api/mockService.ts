import { messageService } from '../database/messageService';

interface MessageWithTip {
  timestamp: string;
  mood: string;
  text: string;
  tip: string;
  collapsed: boolean;
}

interface MoodDuration {
  mood: string;
  duration: string;
  percentage: number;
}

interface ChunkTimeSlot {
  start_time: string;
  end_time: string;
  messages: MessageWithTip[];
  mood_summary: MoodDuration[];
  duration_tip: string | null;
}

interface TimeChunk {
  chunk_start: string;
  chunk_end: string;
  time_slots: ChunkTimeSlot[];
  entries_count: number;
}

interface SummaryResponse {
  time_chunks: TimeChunk[];
}

// Legacy interface kept for compatibility with database layer
export interface MoodEntry {
  mood: 'happy' | 'sad' | 'neutral' | 'excited' | 'anxious' | 'tired';
  timeStart: number; // hour (0-23)
  timeEnd: number; // hour (0-23)
  text: string;
  tip: string;
}

// Mock service to simulate server API calls
export const mockService = {
  // Simulate sending data to server
  sendData: async (message: string): Promise<{ success: boolean; message: string }> => {
    return new Promise((resolve) => {
      setTimeout(async () => {
        // Save message to local storage instead of just logging
        await messageService.saveMessage(message);
        
        resolve({
          success: true,
          message: 'Data sent successfully'
        });
      }, 500);
    });
  },

  // Simulate getting mood summary data from server
  getMoodSummary: async (): Promise<SummaryResponse> => {
    return new Promise((resolve) => {
      setTimeout(() => {
        // Create some realistic mock data
        const mockMoodEntries: MoodEntry[] = [
          {
            mood: 'excited',
            timeStart: 9,
            timeEnd: 11,
            text: 'Started the day feeling super energetic! Had an amazing team meeting where we brainstormed innovative solutions. The creative energy was through the roof!',
            tip: '🚀 Channel your excitement into focused productivity. Break down your enthusiasm into actionable tasks to maintain this positive momentum.'
          },
          {
            mood: 'neutral',
            timeStart: 11,
            timeEnd: 13,
            text: 'Steady work session reviewing code and updating documentation. Making consistent progress on sprint tasks.',
            tip: '⚖️ Balance is key - maintain this steady pace while taking regular short breaks to stay refreshed and focused.'
          },
          {
            mood: 'anxious',
            timeStart: 13,
            timeEnd: 14,
            text: 'Feeling a bit overwhelmed with the complex debugging issues. The pressure of the production bug fix is mounting.',
            tip: '🧘‍♂️ Take deep breaths and break the problem into smaller, manageable pieces. Remember: one step at a time is still progress.'
          },
          {
            mood: 'tired',
            timeStart: 14,
            timeEnd: 16,
            text: 'Energy levels are low during the afternoon session. Finding it harder to focus on implementing the new features.',
            tip: '☕ Take a short walk, hydrate well, and perhaps grab a healthy snack. A quick stretch can help reinvigorate your mind and body.'
          },
          {
            mood: 'happy',
            timeStart: 16,
            timeEnd: 18,
            text: 'Finished strong! Successfully deployed the feature and got great feedback from QA. All tests passed with flying colors!',
            tip: '🌟 Acknowledge your accomplishments and use this positive energy to plan tomorrow\'s goals. Success breeds success!'
          }
        ];

        // Transform MoodEntry[] into SummaryResponse format
        // Group entries into time chunks (e.g., morning, afternoon)
        const timeChunks: TimeChunk[] = [
          {
            chunk_start: '09:00',
            chunk_end: '13:00',
            entries_count: 2,
            time_slots: [{
              start_time: '09:00',
              end_time: '11:00',
              messages: [{
                timestamp: new Date(9 * 3600000).toISOString(),
                mood: 'excited',
                text: 'Started the day feeling super energetic!',
                tip: '🚀 Channel your excitement into focused productivity.',
                collapsed: true
              }],
              mood_summary: [{
                mood: 'excited',
                duration: '2h',
                percentage: 100
              }],
              duration_tip: 'Maintaining high energy throughout the morning!'
            }]
          },
          {
            chunk_start: '13:00',
            chunk_end: '18:00',
            entries_count: 3,
            time_slots: [{
              start_time: '13:00',
              end_time: '16:00',
              messages: [{
                timestamp: new Date(13 * 3600000).toISOString(),
                mood: 'anxious',
                text: 'Feeling a bit overwhelmed with tasks.',
                tip: '🧘‍♂️ Take deep breaths and break down tasks.',
                collapsed: true
              }],
              mood_summary: [{
                mood: 'anxious',
                duration: '3h',
                percentage: 100
              }],
              duration_tip: 'Consider taking short breaks to manage stress.'
            }]
          }
        ];

        const result: SummaryResponse = {
          time_chunks: timeChunks
        };

        resolve(result);
      }, 1000);
    });
  }
};
