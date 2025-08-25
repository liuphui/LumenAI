import React, { createContext, useContext, useState, ReactNode } from 'react';
import { Audio } from 'expo-av';

export interface Recording {
  id: string;
  timestamp: string;
  text: string;
  audioData: string; // base64 string from server
  sound?: Audio.Sound;
  blobUrl?: string;
}

export interface AudioContextType {
  recordings: Recording[];
  setRecordings: (recordings: Recording[]) => void;
  isLoaded: boolean;
  setIsLoaded: (loaded: boolean) => void;
}

const AudioContext = createContext<AudioContextType | undefined>(undefined);

interface AudioProviderProps {
  children: ReactNode;
}

export const AudioProvider: React.FC<AudioProviderProps> = ({ children }) => {
  const [recordings, setRecordings] = useState<Recording[]>([]);
  const [isLoaded, setIsLoaded] = useState(false);

  return (
    <AudioContext.Provider value={{ 
      recordings, 
      setRecordings,
      isLoaded,
      setIsLoaded
    }}>
      {children}
    </AudioContext.Provider>
  );
};

export const useAudio = () => {
  const context = useContext(AudioContext);
  if (!context) {
    throw new Error('useAudio must be used within an AudioProvider');
  }
  return context;
};
