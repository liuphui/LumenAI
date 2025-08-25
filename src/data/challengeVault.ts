export interface Challenge {
  id: string;
  title: string;
  description: string;
  target: number;
  actionType: 'message_send' | 'voice_note' | 'activity_complete' | 'page_visit' | 'time_based' | 'settings_update';
  icon: string;
  timeRequirement?: 'morning' | 'evening'; // For time-based challenges
}

export const challengeVault: Challenge[] = [
  // Communication Challenges
  {
    id: 'send_3_messages',
    title: 'Send 3 messages today',
    description: 'Use the input screen to send 3 messages',
    target: 3,
    actionType: 'message_send',
    icon: '💬'
  },
  {
    id: 'leave_2_voice_notes',
    title: 'Leave 2 voice notes',
    description: 'Record and send 2 voice messages',
    target: 2,
    actionType: 'voice_note',
    icon: '🎤'
  },
  {
    id: 'share_positive_message',
    title: 'Share a positive message',
    description: 'Send one uplifting or encouraging message',
    target: 1,
    actionType: 'message_send',
    icon: '✨'
  },
  {
    id: 'send_5_updates',
    title: 'Send 5 quick updates',
    description: 'Share 5 brief messages throughout the day',
    target: 5,
    actionType: 'message_send',
    icon: '📝'
  },

  // Activity & Engagement
  {
    id: 'complete_2_activities',
    title: 'Complete 2 activities',
    description: 'Finish 2 activities from the activity page',
    target: 2,
    actionType: 'activity_complete',
    icon: '🎯'
  },
  {
    id: 'try_3_activities',
    title: 'Try 3 different activities',
    description: 'Start 3 unique activities today',
    target: 3,
    actionType: 'activity_complete',
    icon: '🔄'
  },

  // Analytics & Reflection
  {
    id: 'check_history',
    title: 'Check your history today',
    description: 'Visit the history and analytics page',
    target: 1,
    actionType: 'page_visit',
    icon: '📊'
  },
  {
    id: 'review_summary',
    title: 'Review your weekly summary',
    description: 'Access and read your summary report',
    target: 1,
    actionType: 'page_visit',
    icon: '📈'
  },
  {
    id: 'browse_messages',
    title: 'Browse 3 past messages',
    description: 'Look through your message history',
    target: 3,
    actionType: 'page_visit',
    icon: '🔍'
  },

  // Exploration & Features
  {
    id: 'explore_voice_library',
    title: 'Explore voice library',
    description: 'Visit the voice library section',
    target: 1,
    actionType: 'page_visit',
    icon: '🎵'
  },
  {
    id: 'update_settings',
    title: 'Update a setting',
    description: 'Access and modify your app settings',
    target: 1,
    actionType: 'settings_update',
    icon: '⚙️'
  },
  {
    id: 'use_voice_input',
    title: 'Use voice input 3 times',
    description: 'Try the voice recording feature 3 times',
    target: 3,
    actionType: 'voice_note',
    icon: '🗣️'
  },

  // Daily Specials
  {
    id: 'early_bird_checkin',
    title: 'Early bird check-in',
    description: 'Send your first message before 10 AM',
    target: 1,
    actionType: 'time_based',
    icon: '🌅',
    timeRequirement: 'morning'
  },
  {
    id: 'evening_reflection',
    title: 'Evening reflection',
    description: 'Send a message after 6 PM',
    target: 1,
    actionType: 'time_based',
    icon: '🌙',
    timeRequirement: 'evening'
  },
  {
    id: 'explore_activities',
    title: 'Explore activities page',
    description: 'Visit and browse the activities section',
    target: 1,
    actionType: 'page_visit',
    icon: '🏃'
  }
];

export function getRandomChallenges(count: number = 3): Challenge[] {
  const shuffled = [...challengeVault].sort(() => 0.5 - Math.random());
  return shuffled.slice(0, count);
}

export function getChallengeById(id: string): Challenge | undefined {
  return challengeVault.find(challenge => challenge.id === id);
}
