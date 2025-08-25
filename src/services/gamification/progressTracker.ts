import { gamificationService } from './gamificationService';

export class ProgressTracker {
  private static instance: ProgressTracker;

  static getInstance(): ProgressTracker {
    if (!ProgressTracker.instance) {
      ProgressTracker.instance = new ProgressTracker();
    }
    return ProgressTracker.instance;
  }

  // Track when a message is sent
  async trackMessageSent(isVoiceNote: boolean = false): Promise<void> {
    try {
      // Track general message sending
      await gamificationService.updateChallengeProgress('message_send', 1);
      
      // Track voice notes specifically
      if (isVoiceNote) {
        await gamificationService.updateChallengeProgress('voice_note', 1);
      }
    } catch (error) {
      console.error('Failed to track message sent:', error);
    }
  }

  // Track when an activity is completed
  async trackActivityCompleted(): Promise<void> {
    try {
      await gamificationService.updateChallengeProgress('activity_complete', 1);
    } catch (error) {
      console.error('Failed to track activity completed:', error);
    }
  }

  // Track when a page/screen is visited
  async trackPageVisit(pageType: 'history' | 'summary' | 'voice_library' | 'activities'): Promise<void> {
    try {
      let actionType = 'page_visit';
      
      // For specific page visits, we might want to track them separately
      switch (pageType) {
        case 'history':
          // This covers both "check_history" and "browse_messages" challenges
          await gamificationService.updateChallengeProgress('page_visit', 1);
          break;
        case 'summary':
          await gamificationService.updateChallengeProgress('page_visit', 1);
          break;
        case 'voice_library':
          await gamificationService.updateChallengeProgress('page_visit', 1);
          break;
        case 'activities':
          await gamificationService.updateChallengeProgress('page_visit', 1);
          break;
      }
    } catch (error) {
      console.error('Failed to track page visit:', error);
    }
  }

  // Track when settings are updated
  async trackSettingsUpdate(): Promise<void> {
    try {
      await gamificationService.updateChallengeProgress('settings_update', 1);
    } catch (error) {
      console.error('Failed to track settings update:', error);
    }
  }

  // Track voice input usage (separate from voice notes)
  async trackVoiceInput(): Promise<void> {
    try {
      await gamificationService.updateChallengeProgress('voice_note', 1);
    } catch (error) {
      console.error('Failed to track voice input:', error);
    }
  }

  // Helper method to track daily check-in via first message
  async trackDailyCheckIn(): Promise<{ streakIncremented: boolean; newStreak: number }> {
    try {
      const result = await gamificationService.checkIn();
      // Also track this as a message for relevant challenges
      await this.trackMessageSent();
      return result;
    } catch (error) {
      console.error('Failed to track daily check-in:', error);
      return { streakIncremented: false, newStreak: 0 };
    }
  }
}

export const progressTracker = ProgressTracker.getInstance();
