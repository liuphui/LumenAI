import React, { useState } from 'react';
import { View, StyleSheet, Animated } from 'react-native';
import {
  Text,
  IconButton,
  Surface,
  ProgressBar,
  useTheme,
  MD3Theme,
} from 'react-native-paper';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Circle } from 'react-native-svg';
import { TimerStatus } from '../hooks/useActivityTimer';
import { soundService } from '../services/audio/soundService';

interface ActivityTimerProps {
  timeRemaining: number;
  formattedTime: string;
  progress: number;
  status: TimerStatus;
  onPause: () => void;
  onResume: () => void;
  onStop: () => void;
  visible: boolean;
}

export default function ActivityTimer({
  timeRemaining,
  formattedTime,
  progress,
  status,
  onPause,
  onResume,
  onStop,
  visible,
}: ActivityTimerProps) {
  const theme = useTheme();
  const styles = createStyles(theme);
  const [isMuted, setIsMuted] = useState(soundService.getMuteStatus());

  if (!visible) return null;

  // Circular progress calculations
  const radius = 48; // Increased by 3px as requested
  const strokeWidth = 8; // Thick progress ring
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference * (1 - progress);

  const handleMuteToggle = () => {
    const newMuteStatus = soundService.toggleMute();
    setIsMuted(newMuteStatus);

    if (!newMuteStatus && status === 'running') {
      // If unmuted and timer is running, start background tone
      soundService.startBackgroundTone();
    } else if (newMuteStatus) {
      // If muted, stop background tone
      soundService.stopBackgroundTone();
    }
  };

  const handlePause = () => {
    soundService.stopBackgroundTone();
    onPause();
  };

  const handleResume = () => {
    if (!isMuted) {
      soundService.startBackgroundTone();
    }
    onResume();
  };

  const handleStop = () => {
    soundService.stopBackgroundTone();
    onStop();
  };

  return (
    <Animated.View style={[styles.container, { opacity: visible ? 1 : 0 }]}>
      {/* <LinearGradient
        colors={[
          `${theme.colors.primaryContainer}F2`,
          `${theme.colors.secondaryContainer}F2`,
        ]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.gradient}
      > */}
      <View style={styles.wrapper}>
        <Surface style={styles.timerSurface} elevation={2}>
          <View style={styles.timerContent}>
            {/* Circular Progress and Time Display */}
            <View style={styles.progressContainer}>
              <Svg width={120} height={120} style={styles.svgProgress}>
                {/* Background circle */}
                <Circle
                  cx="60"
                  cy="60"
                  r={radius}
                  stroke="rgba(0, 0, 0, 0.1)"
                  strokeWidth={strokeWidth}
                  fill="none"
                />
                {/* Progress circle */}
                <Circle
                  cx="60"
                  cy="60"
                  r={radius}
                  stroke="#4CAF50"
                  strokeWidth={strokeWidth}
                  fill="none"
                  strokeDasharray={circumference}
                  strokeDashoffset={strokeDashoffset}
                  strokeLinecap="round"
                  transform={`rotate(-90 60 60)`} // Start from 12 o'clock
                />
              </Svg>

              {/* Time Display - Centered over the circle */}
              <View style={styles.timeDisplay}>
                <Text style={styles.timeText}>{formattedTime}</Text>
                <Text style={styles.statusText}>
                  {status === 'running'
                    ? 'Active'
                    : status === 'paused'
                      ? 'Paused'
                      : 'Ready'}
                </Text>
              </View>
            </View>

            {/* Control Buttons */}
            <View style={styles.controls}>
              {/* Mute/Unmute Button */}
              <Surface style={styles.buttonSurface} elevation={1}>
                <IconButton
                  icon={isMuted ? 'volume-off' : 'volume-high'}
                  size={24}
                  iconColor={isMuted ? '#999' : '#2E7D32'}
                  onPress={handleMuteToggle}
                  style={styles.controlButton}
                />
              </Surface>

              {/* Play/Pause Button */}
              {status === 'running' ? (
                <Surface style={styles.buttonSurface} elevation={1}>
                  <IconButton
                    icon="pause"
                    size={32}
                    iconColor={theme.colors.primary}
                    onPress={handlePause}
                    style={styles.controlButton}
                  />
                </Surface>
              ) : status === 'paused' ? (
                <Surface style={styles.buttonSurface} elevation={1}>
                  <IconButton
                    icon="play"
                    size={32}
                    iconColor={theme.colors.primary}
                    onPress={handleResume}
                    style={styles.controlButton}
                  />
                </Surface>
              ) : null}

              {/* Stop Button */}
              <Surface style={styles.buttonSurface} elevation={1}>
                <IconButton
                  icon="stop"
                  size={28}
                  iconColor={theme.colors.error}
                  onPress={handleStop}
                  style={styles.controlButton}
                />
              </Surface>
            </View>
          </View>
        </Surface>
        {/* </LinearGradient> */}
      </View>
    </Animated.View>
  );
}

const createStyles = (theme: MD3Theme) =>
  StyleSheet.create({
    container: {
      position: 'absolute',
      bottom: 0,
      left: 0,
      right: 0,
      zIndex: 1000,
    },

    gradient: {
      padding: 16,
      paddingBottom: 32,
    },

    wrapper: {
      padding: 16,
      paddingBottom: 32,
    },

    timerSurface: {
      borderRadius: 20,
      backgroundColor: `${theme.colors.surface}`,
      padding: 20,
    },

    timerContent: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
    },

    progressContainer: {
      position: 'relative',
      width: 120,
      height: 120,
      justifyContent: 'center',
      alignItems: 'center',
    },

    svgProgress: {
      position: 'absolute',
    },

    timeDisplay: {
      alignItems: 'center',
      justifyContent: 'center',
      zIndex: 1,
    },

    timeText: {
      fontSize: 18,
      fontWeight: 'bold',
      color: theme.colors.onSurface,
      textAlign: 'center',
    },

    statusText: {
      fontSize: 12,
      color: theme.colors.onSurfaceVariant,
      textAlign: 'center',
      marginTop: 2,
    },

    controls: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
    },

    buttonSurface: {
      borderRadius: '100%',
      backgroundColor: theme.colors.surface,
      overflow: 'hidden',
    },
    controlButton: {
      margin: 0,
    },
  });
