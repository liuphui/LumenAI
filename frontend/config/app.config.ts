export const APP_CONFIG = {
  name: 'LumenAI',
  version: '1.0.0',
  description: 'Professional React Native app with Material Design',
  
  // Database configuration
  database: {
    name: 'lumenai.db',
    version: 1,
  },
  
  // Authentication configuration
  auth: {
    enableBiometric: true,
    sessionTimeout: 30 * 60 * 1000, // 30 minutes
  },
  
  // Notification configuration
  notifications: {
    enableLocalNotifications: true,
    enablePushNotifications: true,
  },
  
  // Speech configuration
  speech: {
    language: 'en-US',
    enableContinuousRecognition: false,
  },
  
  // Background tasks configuration
  backgroundTasks: {
    enableDataSync: true,
    syncInterval: 15 * 60 * 1000, // 15 minutes
  },
  
  // API configuration
  api: {
    baseUrl: process.env.EXPO_PUBLIC_API_URL || 'https://api.lumenai.com',
    timeout: 10000,
  },
  
  // Theme configuration
  theme: {
    enableDarkMode: true,
    defaultTheme: 'light' as 'light' | 'dark' | 'auto',
  },
};
