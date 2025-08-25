import AsyncStorage from '@react-native-async-storage/async-storage';

export interface LocalSummary {
  date: string; // YYYY-MM-DD format
  mood: 'happy' | 'sad' | 'neutral' | 'excited' | 'anxious' | 'tired';
  timeStart: number;
  timeEnd: number;
  text: string;
  tip: string;
  timestamp: string; // When this summary was generated
}

export interface SummaryHistory {
  [date: string]: LocalSummary[]; // Multiple summaries per day possible
}

const SUMMARY_STORAGE_KEY = 'app_summaries';

export const summaryService = {
  // Get today's date in YYYY-MM-DD format
  getTodayDate: (): string => {
    const today = new Date();
    return today.toISOString().split('T')[0];
  },

  // Format date to YYYY-MM-DD
  formatDate: (date: Date): string => {
    return date.toISOString().split('T')[0];
  },

  // Get all stored summaries
  getAllSummaries: async (uid: string): Promise<SummaryHistory> => {
    try {
      const storedData = await AsyncStorage.getItem(SUMMARY_STORAGE_KEY + uid);
      if (storedData) {
        return JSON.parse(storedData);
      }
      return {};
    } catch (error) {
      console.error('Failed to retrieve summaries:', error);
      return {};
    }
  },

  // Save summaries for a specific date (overwrites existing summaries for that date)
  saveSummariesForDate: async (
    uid: string,
    date: string,
    summaries: LocalSummary[]
  ): Promise<void> => {
    try {
      const allSummaries = await summaryService.getAllSummaries(uid);
      allSummaries[date] = summaries;

      await AsyncStorage.setItem(
        SUMMARY_STORAGE_KEY + uid,
        JSON.stringify(allSummaries)
      );
      console.log(`Summaries saved for date: ${date}`);
    } catch (error) {
      console.error('Failed to save summaries:', error);
    }
  },

  // Save current day's summaries (overwrites today's existing summaries)
  saveTodaysSummaries: async (
    uid: string,
    summaries: LocalSummary[]
  ): Promise<void> => {
    const today = summaryService.getTodayDate();
    await summaryService.saveSummariesForDate(uid, today, summaries);
  },

  // Get summaries for a specific date
  getSummariesForDate: async (
    uid: string,
    date: string
  ): Promise<LocalSummary[]> => {
    try {
      const allSummaries = await summaryService.getAllSummaries(uid);
      return allSummaries[date] || [];
    } catch (error) {
      console.error('Failed to get summaries for date:', error);
      return [];
    }
  },

  // Get today's summaries
  getTodaysSummaries: async (uid: string): Promise<LocalSummary[]> => {
    const today = summaryService.getTodayDate();
    return summaryService.getSummariesForDate(uid, today);
  },

  // Get summaries for the last N days (including today)
  getRecentSummaries: async (
    uid: string,
    days: number = 7
  ): Promise<SummaryHistory> => {
    try {
      const allSummaries = await summaryService.getAllSummaries(uid);
      const recentSummaries: SummaryHistory = {};

      const today = new Date();
      for (let i = 0; i < days; i++) {
        const date = new Date(today);
        date.setDate(today.getDate() - i);
        const dateStr = summaryService.formatDate(date);

        if (allSummaries[dateStr]) {
          recentSummaries[dateStr] = allSummaries[dateStr];
        }
      }

      return recentSummaries;
    } catch (error) {
      console.error('Failed to get recent summaries:', error);
      return {};
    }
  },

  // Get all available summary dates (sorted newest first)
  getAvailableDates: async (uid: string): Promise<string[]> => {
    try {
      const allSummaries = await summaryService.getAllSummaries(uid);
      const dates = Object.keys(allSummaries);
      return dates.sort((a, b) => b.localeCompare(a)); // Newest first
    } catch (error) {
      console.error('Failed to get available dates:', error);
      return [];
    }
  },

  // Check if summaries exist for a specific date
  hasSummariesForDate: async (uid: string, date: string): Promise<boolean> => {
    try {
      const summaries = await summaryService.getSummariesForDate(uid, date);
      return summaries.length > 0;
    } catch (error) {
      console.error('Failed to check summaries for date:', error);
      return false;
    }
  },

  // Clear all summaries (utility function for debugging)
  clearAllSummaries: async (uid: string): Promise<void> => {
    try {
      await AsyncStorage.removeItem(SUMMARY_STORAGE_KEY + uid);
      console.log('All summaries cleared');
    } catch (error) {
      console.error('Failed to clear summaries:', error);
    }
  },

  // Get summary count for a specific date
  getSummaryCountForDate: async (
    uid: string,
    date: string
  ): Promise<number> => {
    try {
      const summaries = await summaryService.getSummariesForDate(uid, date);
      return summaries.length;
    } catch (error) {
      console.error('Failed to get summary count for date:', error);
      return 0;
    }
  },

  // Convert server summary format to local summary format
  convertServerSummaryToLocal: (
    serverSummary: any,
    date?: string
  ): LocalSummary => {
    const summaryDate = date || summaryService.getTodayDate();

    return {
      date: summaryDate,
      mood: serverSummary.mood as
        | 'happy'
        | 'sad'
        | 'neutral'
        | 'excited'
        | 'anxious'
        | 'tired',
      timeStart: new Date(serverSummary['date-start']).getHours(),
      timeEnd: new Date(serverSummary['date-end']).getHours(),
      text: serverSummary.text,
      tip: serverSummary.tip,
      timestamp: new Date().toISOString(),
    };
  },
};
