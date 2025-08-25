import AsyncStorage from '@react-native-async-storage/async-storage';
import { Challenge, getRandomChallenges, getChallengeById } from '../../data/challengeVault';

export interface DailyChallenge extends Challenge {
  current: number;
  completed: boolean;
}

export interface GamificationData {
  currentStreak: number;
  lastLoginDate: string;
  todayCheckedIn: boolean;
  challenges: DailyChallenge[];
  lastChallengeRefresh: string;
}

const STORAGE_KEY = 'gamification_data';

export class GamificationService {
  private static instance: GamificationService;
  private data: GamificationData | null = null;

  static getInstance(): GamificationService {
    if (!GamificationService.instance) {
      GamificationService.instance = new GamificationService();
    }
    return GamificationService.instance;
  }

  async initialize(): Promise<GamificationData> {
    try {
      const stored = await AsyncStorage.getItem(STORAGE_KEY);
      if (stored) {
        this.data = JSON.parse(stored);
        await this.checkDailyReset();
      } else {
        this.data = this.createInitialData();
        await this.saveData();
      }
      return this.data!;
    } catch (error) {
      console.error('Failed to initialize gamification data:', error);
      this.data = this.createInitialData();
      return this.data!;
    }
  }

  private createInitialData(): GamificationData {
    const today = new Date().toDateString();
    return {
      currentStreak: 0,
      lastLoginDate: '',
      todayCheckedIn: false,
      challenges: this.generateDailyChallenges(),
      lastChallengeRefresh: today
    };
  }

  private generateDailyChallenges(): DailyChallenge[] {
    const challenges = getRandomChallenges(3);
    return challenges.map(challenge => ({
      ...challenge,
      current: 0,
      completed: false
    }));
  }

  private async checkDailyReset(): Promise<void> {
    if (!this.data) return;

    const today = new Date().toDateString();
    const lastRefresh = this.data.lastChallengeRefresh;

    // Check if we need to reset challenges for a new day
    if (lastRefresh !== today) {
      this.data.challenges = this.generateDailyChallenges();
      this.data.lastChallengeRefresh = today;
      this.data.todayCheckedIn = false;

      // Check streak continuation
      const yesterday = new Date();
      yesterday.setDate(yesterday.getDate() - 1);
      const yesterdayString = yesterday.toDateString();

      if (this.data.lastLoginDate !== yesterdayString && this.data.lastLoginDate !== today) {
        // Streak broken - reset to 0
        this.data.currentStreak = 0;
      }

      await this.saveData();
    }
  }

  async checkIn(): Promise<{ streakIncremented: boolean; newStreak: number }> {
    if (!this.data) {
      await this.initialize();
    }

    const today = new Date().toDateString();
    let streakIncremented = false;

    if (!this.data!.todayCheckedIn) {
      // First check-in of the day
      this.data!.todayCheckedIn = true;

      if (this.data!.lastLoginDate === '') {
        // First time ever
        this.data!.currentStreak = 1;
        streakIncremented = true;
      } else {
        const yesterday = new Date();
        yesterday.setDate(yesterday.getDate() - 1);
        const yesterdayString = yesterday.toDateString();

        if (this.data!.lastLoginDate === yesterdayString) {
          // Consecutive day
          this.data!.currentStreak += 1;
          streakIncremented = true;
        } else if (this.data!.lastLoginDate === today) {
          // Already checked in today (shouldn't happen with todayCheckedIn flag)
          streakIncremented = false;
        } else {
          // Streak broken, start new
          this.data!.currentStreak = 1;
          streakIncremented = true;
        }
      }

      this.data!.lastLoginDate = today;
      await this.saveData();
    }

    return {
      streakIncremented,
      newStreak: this.data!.currentStreak
    };
  }

  async updateChallengeProgress(actionType: string, amount: number = 1): Promise<DailyChallenge[]> {
    if (!this.data) {
      await this.initialize();
    }

    const today = new Date();
    let progressUpdated = false;

    // Handle time-based challenges
    if (actionType === 'message_send') {
      const hour = today.getHours();
      
      // Check for early bird challenge (before 10 AM)
      if (hour < 10) {
        const earlyBirdChallenge = this.data!.challenges.find(c => c.actionType === 'time_based' && c.timeRequirement === 'morning');
        if (earlyBirdChallenge && !earlyBirdChallenge.completed) {
          earlyBirdChallenge.current = Math.min(earlyBirdChallenge.current + amount, earlyBirdChallenge.target);
          earlyBirdChallenge.completed = earlyBirdChallenge.current >= earlyBirdChallenge.target;
          progressUpdated = true;
        }
      }

      // Check for evening reflection challenge (after 6 PM)
      if (hour >= 18) {
        const eveningChallenge = this.data!.challenges.find(c => c.actionType === 'time_based' && c.timeRequirement === 'evening');
        if (eveningChallenge && !eveningChallenge.completed) {
          eveningChallenge.current = Math.min(eveningChallenge.current + amount, eveningChallenge.target);
          eveningChallenge.completed = eveningChallenge.current >= eveningChallenge.target;
          progressUpdated = true;
        }
      }
    }

    // Update regular challenges
    for (const challenge of this.data!.challenges) {
      if (challenge.actionType === actionType && !challenge.completed && challenge.actionType !== 'time_based') {
        challenge.current = Math.min(challenge.current + amount, challenge.target);
        challenge.completed = challenge.current >= challenge.target;
        progressUpdated = true;
      }
    }

    if (progressUpdated) {
      await this.saveData();
    }

    return this.data!.challenges;
  }

  async getData(): Promise<GamificationData> {
    if (!this.data) {
      await this.initialize();
    }
    return this.data!;
  }

  async resetData(): Promise<void> {
    await AsyncStorage.removeItem(STORAGE_KEY);
    this.data = null;
  }

  private async saveData(): Promise<void> {
    if (this.data) {
      try {
        await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(this.data));
      } catch (error) {
        console.error('Failed to save gamification data:', error);
      }
    }
  }

  // Helper method to get challenge completion stats
  getCompletionStats(): { completed: number; total: number; percentage: number } {
    if (!this.data) {
      return { completed: 0, total: 0, percentage: 0 };
    }

    const completed = this.data.challenges.filter(c => c.completed).length;
    const total = this.data.challenges.length;
    const percentage = total > 0 ? Math.round((completed / total) * 100) : 0;

    return { completed, total, percentage };
  }
}

export const gamificationService = GamificationService.getInstance();
