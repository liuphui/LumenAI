import { summaryService, LocalSummary } from '../database/summaryService';

const baseUrl = 'http://localhost:8000'; //'https://lumenaiserver-252411877629.europe-north1.run.app/';

interface AudioRecording {
  id: string;
  timestamp: string;
  text: string;
  audioData: string; // base64 string
}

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
  mood_summary: MoodDuration[];
  duration_tip: string | null;
}

interface SummaryResponse {
  time_chunks: TimeChunk[];
}

interface Entry {
  id: string;
  text: string;
  timestamp: string;
  created_at: string;
}

export interface XPResponse {
  uid: string;
  total_xp: number;
  current_level: number;
  current_level_xp: number;
  xp_needed_for_next_level: number;
  last_updated: string;
}

export interface StreakResponse {
  uid: string;
  streak_count: number;
  last_entry_date: string;
}

// Helper function to safely access nested arrays
const safeArray = <T>(arr: T[] | undefined | null): T[] => arr || [];

// Helper functions for the service
const groupIntoTimeSlots = (entries: LocalSummary[]): ChunkTimeSlot[] => {
  const slots = new Map<number, MessageWithTip[]>();

  safeArray(entries).forEach((entry) => {
    if (!slots.has(entry.timeStart)) {
      slots.set(entry.timeStart, []);
    }

    const messages = slots.get(entry.timeStart) || [];
    messages.push({
      timestamp: new Date(entry.timeStart * 3600000).toISOString(),
      mood: entry.mood,
      text: entry.text,
      tip: entry.tip,
      collapsed: true,
    });
    slots.set(entry.timeStart, messages);
  });

  const getEmotionTip = (moods: MessageWithTip[]): string | null => {
    const moodCounts = new Map<string, number>();
    const negativeEmotions = ['sad', 'anxious', 'angry', 'frustrated'];

    moods.forEach((msg) => {
      const current = moodCounts.get(msg.mood.toLowerCase()) || 0;
      moodCounts.set(msg.mood.toLowerCase(), current + 1);
    });

    // Check for negative emotions
    for (const emotion of negativeEmotions) {
      if (moodCounts.get(emotion)) {
        switch (emotion) {
          case 'sad':
            return 'Consider reaching out to a friend or doing something you enjoy to lift your spirits';
          case 'anxious':
            return 'Try some deep breathing exercises or mindfulness to help calm your anxiety';
          case 'angry':
            return "Take a moment to cool down and consider what's triggering this feeling";
          case 'frustrated':
            return 'Break down your challenges into smaller, manageable steps';
          default:
            return null;
        }
      }
    }

    // If no negative emotions, provide tip based on most common mood
    let maxMood = '';
    let maxCount = 0;
    moodCounts.forEach((count, mood) => {
      if (count > maxCount) {
        maxCount = count;
        maxMood = mood;
      }
    });

    switch (maxMood) {
      case 'happy':
        return "Great to see you're feeling positive! Keep up whatever is working well for you";
      case 'excited':
        return 'Channel this energy into something productive or creative';
      case 'calm':
        return 'This is a good state for reflection and planning';
      case 'energetic':
        return 'Perfect time for tackling important tasks or exercise';
      case 'tired':
        return 'Consider taking a short break or getting some rest';
      case 'neutral':
        return 'A balanced state is good for clear thinking and decision making';
      default:
        return null;
    }
  };

  return Array.from(slots.entries()).map(([hour, messages]) => ({
    start_time: `${hour.toString().padStart(2, '0')}:00`,
    end_time: `${(hour + 1).toString().padStart(2, '0')}:00`,
    messages: safeArray(messages),
    mood_summary: calculateMoodSummary(messages),
    duration_tip: getEmotionTip(messages),
  }));
};

const calculateMoodSummary = (messages: MessageWithTip[]): MoodDuration[] => {
  const moodDurations = new Map<string, number>();
  const validMessages = safeArray(messages);
  const totalMinutes = validMessages.length * 60; // Assume each message represents an hour

  validMessages.forEach((msg) => {
    const current = moodDurations.get(msg.mood) || 0;
    moodDurations.set(msg.mood, current + 60);
  });

  return Array.from(moodDurations.entries())
    .map(([mood, minutes]) => ({
      mood,
      duration: `${minutes} min`,
      percentage: Math.round((minutes / totalMinutes) * 100),
    }))
    .sort((a, b) => b.percentage - a.percentage);
};

// Service to make real API calls to the AI server
export const aiService = {
  getEntries: async (userId: string): Promise<Entry[]> => {
    try {
      const response = await fetch(`${baseUrl}/entries?uid=${userId}`, {
        headers: {
          'Content-Type': 'application/json',
        },
      });

      if (!response.ok) {
        throw new Error('Failed to fetch entries');
      }

      const data = await response.json();
      return data;
    } catch (error) {
      return [];
    }
  },

  sendData: async (
    userId: string,
    message: string
  ): Promise<{ success: boolean; message: string }> => {
    try {
      const response = await fetch(`${baseUrl}/new_entry`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          uid: userId,
          text: message,
          timestamp: new Date().toISOString(),
        }),
      });

      const data = await response.json();
      return {
        success: response.ok,
        message: data.message,
      };
    } catch (error) {
      return {
        success: false,
        message: 'Failed to send data',
      };
    }
  },

  getMoodSummary: async (userId: string): Promise<SummaryResponse> => {
    try {
      const response = await fetch(`${baseUrl}/summaries?uid=${userId}`, {
        headers: {
          'Content-Type': 'application/json',
        },
      });

      if (!response.ok) {
        throw new Error('Failed to get summaries from server');
      }

      const serverResponse = (await response.json()) as SummaryResponse;

      // Cache today's summaries locally
      if (serverResponse.time_chunks?.length > 0) {
        const localSummaries: LocalSummary[] = safeArray(
          serverResponse.time_chunks
        ).flatMap((chunk) =>
          safeArray(chunk.time_slots).flatMap((slot) =>
            safeArray(slot.messages).map((msg) => ({
              date: new Date().toISOString().split('T')[0],
              mood: msg.mood as
                | 'happy'
                | 'sad'
                | 'neutral'
                | 'excited'
                | 'anxious'
                | 'tired',
              timeStart: new Date(msg.timestamp).getHours(),
              timeEnd: new Date(msg.timestamp).getHours() + 1,
              text: msg.text,
              tip: msg.tip,
              timestamp: new Date().toISOString(),
            }))
          )
        );
        await summaryService.saveTodaysSummaries(userId, localSummaries);
      }

      return serverResponse;
    } catch (error) {
      return { time_chunks: [] };
    }
  },

  getSummariesForDate: async (
    uid: string,
    date: string
  ): Promise<SummaryResponse> => {
    try {
      const localSummaries = await summaryService.getSummariesForDate(
        uid,
        date
      );

      const morning = localSummaries.filter(
        (s) => s.timeStart >= 9 && s.timeStart < 13
      );
      const afternoon = localSummaries.filter(
        (s) => s.timeStart >= 13 && s.timeStart < 18
      );

      const chunks: TimeChunk[] = [
        {
          chunk_start: '09:00',
          chunk_end: '13:00',
          entries_count: morning.length,
          time_slots: groupIntoTimeSlots(morning),
          mood_summary: calculateMoodSummary(
            morning.flatMap((e) => ({
              timestamp: new Date(e.timeStart * 3600000).toISOString(),
              mood: e.mood,
              text: e.text,
              tip: e.tip,
              collapsed: true,
            }))
          ),
          duration_tip: groupIntoTimeSlots(morning)[0]?.duration_tip || null,
        },
        {
          chunk_start: '13:00',
          chunk_end: '18:00',
          entries_count: afternoon.length,
          time_slots: groupIntoTimeSlots(afternoon),
          mood_summary: calculateMoodSummary(
            afternoon.flatMap((e) => ({
              timestamp: new Date(e.timeStart * 3600000).toISOString(),
              mood: e.mood,
              text: e.text,
              tip: e.tip,
              collapsed: true,
            }))
          ),
          duration_tip: groupIntoTimeSlots(afternoon)[0]?.duration_tip || null,
        },
      ].filter((chunk) => chunk.entries_count > 0);

      return { time_chunks: chunks };
    } catch (error) {
      return { time_chunks: [] };
    }
  },

  getAvailableSummaryDates: async (uid: string): Promise<string[]> => {
    try {
      return await summaryService.getAvailableDates(uid);
    } catch (error) {
      return [];
    }
  },

  // Get audio recordings for a user
  getAudioRecordings: async (userId: string): Promise<AudioRecording[]> => {
    try {
      const response = await fetch(`${baseUrl}/audio_recordings/${userId}`, {
        headers: {
          Accept: 'application/json',
        },
      });

      if (!response.ok) {
        throw new Error('Failed to fetch audio recordings');
      }

      const data = await response.json();
      return data.map((recording: any) => ({
        id: recording.id,
        timestamp: recording.timestamp,
        text: recording.text,
        audioData: recording.audio_data, // Keep as base64 string
      }));
    } catch (error) {
      console.error('Error getting audio recordings:', error);
      return [];
    }
  },

  // Send audio data to server
  sendAudioData: async (
    userId: string,
    audioFile: Blob
  ): Promise<{ success: boolean; message: string }> => {
    try {
      const formData = new FormData();
      formData.append('file', audioFile);

      const response = await fetch(
        `${baseUrl}/audio_entry_with_data?uid=${userId}`,
        {
          // uid as query param
          method: 'POST',
          headers: {
            Accept: 'application/json',
          },
          body: formData,
        }
      );

      // Log response details
      console.log('Response status:', response.status);
      if (!response.ok) {
        const errorText = await response.text();
        console.error('Error response:', errorText);
        return {
          success: false,
          message: `Server error: ${errorText}`,
        };
      }

      const data = await response.json();
      return {
        success: response.ok,
        message: data.message,
      };
    } catch (error) {
      console.error('Error sending audio data:', error);
      return {
        success: false,
        message: 'Failed to send audio data',
      };
    }
  },
  // Get user XP level
  getXP: async (userId: string): Promise<XPResponse | null> => {
    try {
      const response = await fetch(`${baseUrl}/user/${userId}/xp`, {
        headers: {
          'Content-Type': 'application/json',
        },
      });

      if (!response.ok) {
        throw new Error('Failed to fetch XP');
      }

      return (await response.json()) as XPResponse;
    } catch (error) {
      return null;
    }
  },

  updateXP: async (userId: string, xpToAdd: number = 1): Promise<boolean> => {
    try {
      const response = await fetch(`${baseUrl}/user/${userId}/xp/add`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          xp: xpToAdd,
        }),
      });

      return response.ok;
    } catch (error) {
      return false;
    }
  },

  // Get inspirational quote for user
  getQuote: async (userId: string): Promise<string | null> => {
    try {
      const response = await fetch(`${baseUrl}/quote/${userId}`, {
        headers: {
          'Content-Type': 'application/json',
        },
      });

      if (!response.ok) {
        throw new Error('Failed to fetch quote');
      }

      const data = await response.json();
      return data.text || null;
    } catch (error) {
      console.error('Error getting quote:', error);
      return null;
    }
  },

  getStreakInfo: async (userId: string): Promise<StreakResponse | null> => {
    try {
      const response = await fetch(`${baseUrl}/streak/${userId}`, {
        headers: {
          'Content-Type': 'application/json',
        },
      });

      if (!response.ok) {
        throw new Error('Failed to fetch streak');
      }

      const data = await response.json();
      return data;
    } catch (error) {
      console.error('Error getting streak:', error);
      return null;
    }
  },
};
