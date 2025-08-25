import { useState, useEffect, useRef, useCallback } from 'react';
import * as Haptics from 'expo-haptics';

export type TimerStatus = 'ready' | 'running' | 'paused' | 'completed';

interface UseActivityTimerProps {
  duration: number; // Duration in seconds
  onComplete?: () => void;
}

interface UseActivityTimerReturn {
  timeRemaining: number;
  status: TimerStatus;
  progress: number; // 0 to 1
  formattedTime: string;
  start: () => void;
  pause: () => void;
  resume: () => void;
  stop: () => void;
  reset: () => void;
}

export const useActivityTimer = ({
  duration,
  onComplete,
}: UseActivityTimerProps): UseActivityTimerReturn => {
  const [timeRemaining, setTimeRemaining] = useState(duration);
  const [status, setStatus] = useState<TimerStatus>('ready');
  const intervalRef = useRef<NodeJS.Timeout | null>(null);

  // Update timeRemaining when duration changes
  useEffect(() => {
    if (status === 'ready') {
      setTimeRemaining(duration);
    }
  }, [duration, status]);

  const clearTimerInterval = useCallback(() => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
  }, []);

  const start = useCallback(() => {
    if (status === 'ready') {
      setStatus('running');
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
  }, [status]);

  const pause = useCallback(() => {
    if (status === 'running') {
      setStatus('paused');
      clearTimerInterval();
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
  }, [status, clearTimerInterval]);

  const resume = useCallback(() => {
    if (status === 'paused') {
      setStatus('running');
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
  }, [status]);

  const stop = useCallback(() => {
    setStatus('ready');
    setTimeRemaining(duration);
    clearTimerInterval();
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
  }, [duration, clearTimerInterval]);

  const reset = useCallback(() => {
    setStatus('ready');
    setTimeRemaining(duration);
    clearTimerInterval();
  }, [duration, clearTimerInterval]);

  // Timer countdown effect
  useEffect(() => {
    if (status === 'running') {
      intervalRef.current = setInterval(() => {
        setTimeRemaining((prev) => {
          if (prev <= 1) {
            // Timer completed
            setStatus('completed');
            clearTimerInterval();
            
            // Completion haptic feedback
            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
            
            // Call completion callback
            if (onComplete) {
              onComplete();
            }
            
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    } else {
      clearTimerInterval();
    }

    return clearTimerInterval;
  }, [status, clearTimerInterval, onComplete]);

  // Calculate progress (0 to 1)
  const progress = (duration - timeRemaining) / duration;

  // Format time as MM:SS
  const formatTime = (seconds: number): string => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const formattedTime = formatTime(timeRemaining);

  // Cleanup on unmount
  useEffect(() => {
    return clearTimerInterval;
  }, [clearTimerInterval]);

  return {
    timeRemaining,
    status,
    progress,
    formattedTime,
    start,
    pause,
    resume,
    stop,
    reset,
  };
};
