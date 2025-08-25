import AsyncStorage from '@react-native-async-storage/async-storage';

export interface StoredMessage {
  id: number;
  message: string;
  timestamp: string;
}

const STORAGE_KEY = 'app_messages';

export const messageService = {
  // Save a new message to AsyncStorage
  saveMessage: async (message: string): Promise<void> => {
    try {
      // Use ISO string for consistent parsing across platforms
      const timestamp = new Date().toISOString();
      const displayTimestamp = new Date().toLocaleString();
      
      // Get existing messages
      const existingMessages = await messageService.getAllMessages();
      
      // Generate new ID (max existing ID + 1, or 1 if no messages)
      const newId = existingMessages.length > 0 
        ? Math.max(...existingMessages.map(msg => msg.id)) + 1 
        : 1;
      
      // Create new message object
      const newMessage: StoredMessage = {
        id: newId,
        message,
        timestamp
      };
      
      // Add to existing messages array
      const updatedMessages = [...existingMessages, newMessage];
      
      // Save back to AsyncStorage
      await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(updatedMessages));
      
      console.log(`Message saved at: ${displayTimestamp}`);
    } catch (error) {
      console.error('Failed to save message:', error);
      // Don't throw - app should continue working even if storage fails
    }
  },

  // Get all stored messages
  getAllMessages: async (): Promise<StoredMessage[]> => {
    try {
      const storedData = await AsyncStorage.getItem(STORAGE_KEY);
      if (storedData) {
        return JSON.parse(storedData);
      }
      return [];
    } catch (error) {
      console.error('Failed to retrieve messages:', error);
      return [];
    }
  },

  // Clear all messages (optional utility function)
  clearMessages: async (): Promise<void> => {
    try {
      await AsyncStorage.removeItem(STORAGE_KEY);
      console.log('All messages cleared');
    } catch (error) {
      console.error('Failed to clear messages:', error);
    }
  },

  // Get message count (utility function)
  getMessageCount: async (): Promise<number> => {
    try {
      const messages = await messageService.getAllMessages();
      return messages.length;
    } catch (error) {
      console.error('Failed to get message count:', error);
      return 0;
    }
  }
};
