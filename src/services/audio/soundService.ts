import { Audio } from 'expo-av';
import AsyncStorage from '@react-native-async-storage/async-storage';

class SoundService {
  private completionSound: Audio.Sound | null = null;
  private backgroundSound: Audio.Sound | null = null;
  private isMuted: boolean = false;

  async initialize() {
    try {
      // Set audio mode for playback
      await Audio.setAudioModeAsync({
        allowsRecordingIOS: false,
        staysActiveInBackground: false,
        playsInSilentModeIOS: true,
        shouldDuckAndroid: true,
        playThroughEarpieceAndroid: false,
      });

      // Generate completion jingle and background tone
      await this.generateCompletionJingle();
      await this.generateBackgroundTone();
    } catch (error) {
      console.error('Failed to initialize sound service:', error);
    }
  }

  private async generateCompletionJingle() {
    try {
      // Create a simple programmatic bell sound
      await this.createFallbackJingle();
    } catch (error) {
      console.error('Failed to create completion jingle:', error);
      // If all fails, we'll just use haptic feedback only
    }
  }

  private async createFallbackJingle() {
    try {
      // Create a simple notification-style sound using Audio API
      // This creates a short beep that should work across platforms
      const { sound } = await Audio.Sound.createAsync(
        { 
          uri: 'data:audio/wav;base64,UklGRnoGAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQoGAACBhYqFbF1fdJivrJBhNjVgodDbq2EcBj+a2/LDciUFLIHO8tiJNwgZaLvt559NEAxQp+PwtmMcBjiR1/LMeSsFJHfH8N2QQAoUXrTp66hVFApGn+D0t2YeCy6B0fDdizgJGmm987t/PQY5gtXt3JFEDBFTruT2u2kfDSKC1e3ci0AEElSz5/OqUBYPUaPg8LJqJAtFpN/yr2YcTCaQ0O/YjC8KU6DY89idSi0NWK/k9qZLEAwBAAEBAAECAgYDAgcCAwUCAQMAIgKHAIcKjgKOA48CEDm6oeQCngQLGPRK1AoAAA'
        },
        { shouldPlay: false }
      );
      
      this.completionSound = sound;
    } catch (error) {
      console.log('Sound generation failed, using haptic feedback only');
      
      // As final fallback, just rely on haptic feedback
      this.completionSound = null;
    }
  }

  private async generateBackgroundTone() {
    try {
      // Create a harmonic, relaxing background tone
      // Generate a peaceful ambient sound with multiple harmonics
      const harmonicBase64 = await this.generateHarmonicAmbience();
      
      const { sound } = await Audio.Sound.createAsync(
        { uri: harmonicBase64 },
        { 
          shouldPlay: false,
          isLooping: true,
          volume: 0.12 // Subtle but present
        }
      );
      
      this.backgroundSound = sound;
      console.log('Harmonic background tone created successfully');
    } catch (error) {
      console.log('Harmonic tone generation failed, using simple fallback');
      
      // Fallback to a simple, quiet sine wave
      try {
        const { sound } = await Audio.Sound.createAsync(
          { 
            uri: 'https://www.soundjay.com/misc/sounds/wind-chimes-1.wav'
          },
          { 
            shouldPlay: false,
            isLooping: true,
            volume: 0.1
          }
        );
        this.backgroundSound = sound;
      } catch (fallbackError) {
        console.log('All background tone generation failed, disabling background audio');
        this.backgroundSound = null;
      }
    }
  }

  private async generateHarmonicAmbience(): Promise<string> {
    // Create a peaceful harmonic background using multiple sine waves
    const sampleRate = 22050;
    const duration = 8; // 8 second loop for smooth repetition
    const numSamples = sampleRate * duration;
    
    // WAV header (44 bytes)
    const headerSize = 44;
    const fileSize = headerSize + numSamples * 2;
    const buffer = new ArrayBuffer(fileSize);
    const view = new DataView(buffer);
    
    // Write WAV header
    const writeString = (offset: number, string: string) => {
      for (let i = 0; i < string.length; i++) {
        view.setUint8(offset + i, string.charCodeAt(i));
      }
    };
    
    writeString(0, 'RIFF');
    view.setUint32(4, fileSize - 8, true);
    writeString(8, 'WAVE');
    writeString(12, 'fmt ');
    view.setUint32(16, 16, true);
    view.setUint16(20, 1, true); // PCM
    view.setUint16(22, 1, true); // Mono
    view.setUint32(24, sampleRate, true);
    view.setUint32(28, sampleRate * 2, true);
    view.setUint16(32, 2, true);
    view.setUint16(34, 16, true);
    writeString(36, 'data');
    view.setUint32(40, numSamples * 2, true);
    
    // Generate harmonious audio data using peaceful frequencies
    // Using frequencies that create pleasant, calming harmonics
    const baseFrequency = 110; // A2 - very low, calming base
    const harmonicFreqs = [
      baseFrequency,        // Fundamental (A2)
      baseFrequency * 1.5,  // Perfect fifth (E3)
      baseFrequency * 2,    // Octave (A3)
      baseFrequency * 2.5,  // Perfect fifth of octave (E4)
      baseFrequency * 3,    // Octave + fifth (A4)
    ];
    
    for (let i = 0; i < numSamples; i++) {
      const time = i / sampleRate;
      let sample = 0;
      
      // Layer multiple harmonious sine waves
      harmonicFreqs.forEach((freq, index) => {
        const amplitude = 1 / (index + 1); // Lower amplitudes for higher harmonics
        const phase = 2 * Math.PI * freq * time;
        
        // Add gentle modulation for organic feel
        const modulation = 1 + 0.1 * Math.sin(2 * Math.PI * 0.1 * time); // Very slow modulation
        
        sample += Math.sin(phase) * amplitude * modulation * 0.15;
      });
      
      // Add very subtle pink noise for texture
      sample += (Math.random() - 0.5) * 0.02;
      
      // Apply gentle fade in/out at loop boundaries for seamless looping
      const fadeLength = sampleRate * 0.5; // 0.5 second fade
      if (i < fadeLength) {
        sample *= Math.sin((Math.PI * i) / (2 * fadeLength));
      } else if (i > numSamples - fadeLength) {
        sample *= Math.sin((Math.PI * (numSamples - i)) / (2 * fadeLength));
      }
      
      // Convert to 16-bit PCM
      const pcmSample = Math.max(-32768, Math.min(32767, sample * 32767));
      view.setInt16(headerSize + i * 2, pcmSample, true);
    }
    
    // Convert to base64
    const bytes = new Uint8Array(buffer);
    let binary = '';
    const chunkSize = 8192;
    
    for (let i = 0; i < bytes.length; i += chunkSize) {
      const chunk = bytes.slice(i, i + chunkSize);
      binary += String.fromCharCode.apply(null, Array.from(chunk));
    }
    
    const base64 = btoa(binary);
    return `data:audio/wav;base64,${base64}`;
  }

  async startBackgroundTone() {
    try {
      if (this.backgroundSound && !this.isMuted) {
        await this.backgroundSound.playAsync();
        console.log('Background tone started');
      }
    } catch (error) {
      console.error('Failed to start background tone:', error);
    }
  }

  async stopBackgroundTone() {
    try {
      if (this.backgroundSound) {
        await this.backgroundSound.pauseAsync();
        console.log('Background tone stopped');
      }
    } catch (error) {
      console.error('Failed to stop background tone:', error);
    }
  }

  toggleMute() {
    this.isMuted = !this.isMuted;
    if (this.isMuted) {
      this.stopBackgroundTone();
    }
    return this.isMuted;
  }

  getMuteStatus() {
    return this.isMuted;
  }

  private bufferToWav(buffer: AudioBuffer): ArrayBuffer {
    const length = buffer.length;
    const arrayBuffer = new ArrayBuffer(44 + length * 2);
    const view = new DataView(arrayBuffer);
    const data = buffer.getChannelData(0);

    // WAV header
    const writeString = (offset: number, string: string) => {
      for (let i = 0; i < string.length; i++) {
        view.setUint8(offset + i, string.charCodeAt(i));
      }
    };

    writeString(0, 'RIFF');
    view.setUint32(4, 36 + length * 2, true);
    writeString(8, 'WAVE');
    writeString(12, 'fmt ');
    view.setUint32(16, 16, true);
    view.setUint16(20, 1, true);
    view.setUint16(22, 1, true);
    view.setUint32(24, buffer.sampleRate, true);
    view.setUint32(28, buffer.sampleRate * 2, true);
    view.setUint16(32, 2, true);
    view.setUint16(34, 16, true);
    writeString(36, 'data');
    view.setUint32(40, length * 2, true);

    // Convert float samples to 16-bit PCM
    let offset = 44;
    for (let i = 0; i < length; i++) {
      const sample = Math.max(-1, Math.min(1, data[i]));
      view.setInt16(offset, sample * 0x7FFF, true);
      offset += 2;
    }

    return arrayBuffer;
  }

  async playCompletionJingle() {
    try {
      console.log('Attempting to play completion jingle...');
      if (this.completionSound) {
        console.log('Sound object exists, playing...');
        await this.completionSound.replayAsync();
        console.log('Sound played successfully!');
      } else {
        console.log('No sound object available, skipping audio');
      }
    } catch (error) {
      console.error('Failed to play completion jingle:', error);
    }
  }

  async cleanup() {
    try {
      if (this.completionSound) {
        await this.completionSound.unloadAsync();
        this.completionSound = null;
      }
      if (this.backgroundSound) {
        await this.backgroundSound.unloadAsync();
        this.backgroundSound = null;
      }
    } catch (error) {
      console.error('Error cleaning up sounds:', error);
    }
  }
}

// Completion tracking service
class CompletionService {
  private static readonly COMPLETION_KEY = 'daily_activity_completions';

  static async getTodaysCompletions(): Promise<string[]> {
    try {
      const today = new Date().toDateString();
      const stored = await AsyncStorage.getItem(this.COMPLETION_KEY);
      
      if (!stored) return [];
      
      const data = JSON.parse(stored);
      
      // Check if data is from today, reset if not
      if (data.date !== today) {
        await this.resetCompletions();
        return [];
      }
      
      return data.completions || [];
    } catch (error) {
      console.error('Failed to get today\'s completions:', error);
      return [];
    }
  }

  static async markActivityCompleted(activityId: string): Promise<void> {
    try {
      const today = new Date().toDateString();
      const currentCompletions = await this.getTodaysCompletions();
      
      if (!currentCompletions.includes(activityId)) {
        currentCompletions.push(activityId);
        
        await AsyncStorage.setItem(this.COMPLETION_KEY, JSON.stringify({
          date: today,
          completions: currentCompletions,
        }));
      }
    } catch (error) {
      console.error('Failed to mark activity completed:', error);
    }
  }

  static async isActivityCompleted(activityId: string): Promise<boolean> {
    const completions = await this.getTodaysCompletions();
    return completions.includes(activityId);
  }

  static async resetCompletions(): Promise<void> {
    try {
      await AsyncStorage.removeItem(this.COMPLETION_KEY);
    } catch (error) {
      console.error('Failed to reset completions:', error);
    }
  }
}

export const soundService = new SoundService();
export { CompletionService };
