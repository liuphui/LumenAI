import React, { useEffect, useRef, useState } from 'react';
import {
  View,
  StyleSheet,
  Text,
  TouchableOpacity,
  Animated,
  Easing,
} from 'react-native';
import { useTheme, MD3Theme } from 'react-native-paper';

interface XPData {
  uid: string;
  total_xp: number;
  current_level: number;
  current_level_xp: number;
  xp_needed_for_next_level: number;
  last_updated: string;
}

interface StatusBarProps {
  streak: number;
  level: number;
  streakUpdatedToday: boolean;
  xpData?: XPData;
  navigation?: any;
  loading?: boolean;
}

export default function StatusBar({
  streak,
  level,
  streakUpdatedToday,
  xpData,
  navigation,
  loading = false,
}: StatusBarProps) {
  const theme = useTheme();
  const styles = createStyles(theme);

  // Animation refs
  const slideDownAnim = useRef(new Animated.Value(-100)).current;
  const fadeInAnim = useRef(new Animated.Value(0)).current;
  const streakScaleAnim = useRef(new Animated.Value(0.8)).current;
  const levelScaleAnim = useRef(new Animated.Value(0.8)).current;
  const progressWidthAnim = useRef(new Animated.Value(0)).current;
  const streakPulseAnim = useRef(new Animated.Value(1)).current;
  const levelPulseAnim = useRef(new Animated.Value(1)).current;
  const streakBreathingAnim = useRef(new Animated.Value(1)).current;
  const streakPressAnim = useRef(new Animated.Value(1)).current;
  const levelPressAnim = useRef(new Animated.Value(1)).current;

  // Previous values for change detection
  const [prevStreak, setPrevStreak] = useState(streak);
  const [prevLevel, setPrevLevel] = useState(level);
  const [prevXP, setPrevXP] = useState(xpData?.current_level_xp || 0);

  // Calculate progress percentage
  const totalXPForLevel = xpData
    ? xpData.current_level_xp + xpData.xp_needed_for_next_level
    : 100;
  const progressPercentage =
    xpData && totalXPForLevel > 0
      ? (xpData.current_level_xp / totalXPForLevel) * 100
      : 0;

  // Debug logging
  if (xpData) {
    console.log('StatusBar XP Debug:', {
      current_level_xp: xpData.current_level_xp,
      xp_needed_for_next_level: xpData.xp_needed_for_next_level,
      totalXPForLevel,
      progressPercentage: progressPercentage.toFixed(1) + '%',
    });
  }

  // Entry animations on mount
  useEffect(() => {
    // Initial entry animation sequence
    Animated.sequence([
      Animated.timing(slideDownAnim, {
        toValue: 0,
        duration: 600,
        easing: Easing.out(Easing.back(1.2)),
        useNativeDriver: true,
      }),
      Animated.parallel([
        Animated.timing(fadeInAnim, {
          toValue: 1,
          duration: 400,
          useNativeDriver: true,
        }),
        Animated.stagger(150, [
          Animated.spring(streakScaleAnim, {
            toValue: 1,
            tension: 100,
            friction: 8,
            useNativeDriver: true,
          }),
          Animated.spring(levelScaleAnim, {
            toValue: 1,
            tension: 100,
            friction: 8,
            useNativeDriver: true,
          }),
        ]),
      ]),
    ]).start();

    // Start continuous breathing animation for streak
    const breathingAnimation = Animated.loop(
      Animated.sequence([
        Animated.timing(streakBreathingAnim, {
          toValue: 1.05,
          duration: 2000,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(streakBreathingAnim, {
          toValue: 1,
          duration: 2000,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
      ])
    );
    //breathingAnimation.start();

    return () => {
      breathingAnimation.stop();
    };
  }, []);

  // Animate progress bar when XP changes
  useEffect(() => {
    if (!loading) {
      Animated.timing(progressWidthAnim, {
        toValue: progressPercentage,
        duration: 800,
        easing: Easing.out(Easing.ease),
        useNativeDriver: false,
      }).start();
    }
  }, [progressPercentage, loading]);

  // Value change animations
  useEffect(() => {
    if (streak !== prevStreak && !loading) {
      // Pulse animation for streak change
      Animated.sequence([
        Animated.timing(streakPulseAnim, {
          toValue: 1.3,
          duration: 200,
          easing: Easing.out(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(streakPulseAnim, {
          toValue: 1,
          duration: 300,
          easing: Easing.bounce,
          useNativeDriver: true,
        }),
      ]).start();
      setPrevStreak(streak);
    }
  }, [streak, prevStreak, loading]);

  useEffect(() => {
    const currentLevel = xpData?.current_level || level;
    if (currentLevel !== prevLevel && !loading) {
      // Pulse animation for level change
      Animated.sequence([
        Animated.timing(levelPulseAnim, {
          toValue: 1.3,
          duration: 200,
          easing: Easing.out(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(levelPulseAnim, {
          toValue: 1,
          duration: 300,
          easing: Easing.bounce,
          useNativeDriver: true,
        }),
      ]).start();
      setPrevLevel(currentLevel);
    }
  }, [xpData?.current_level, level, prevLevel, loading]);

  useEffect(() => {
    const currentXP = xpData?.current_level_xp || 0;
    if (currentXP !== prevXP && !loading) {
      setPrevXP(currentXP);
    }
  }, [xpData?.current_level_xp, prevXP, loading]);

  // Touch animations
  const handleStreakPressIn = () => {
    Animated.spring(streakPressAnim, {
      toValue: 0.95,
      tension: 300,
      friction: 10,
      useNativeDriver: true,
    }).start();
  };

  const handleStreakPressOut = () => {
    Animated.spring(streakPressAnim, {
      toValue: 1,
      tension: 300,
      friction: 10,
      useNativeDriver: true,
    }).start();
  };

  const handleLevelPressIn = () => {
    Animated.spring(levelPressAnim, {
      toValue: 0.95,
      tension: 300,
      friction: 10,
      useNativeDriver: true,
    }).start();
  };

  const handleLevelPressOut = () => {
    Animated.spring(levelPressAnim, {
      toValue: 1,
      tension: 300,
      friction: 10,
      useNativeDriver: true,
    }).start();
  };

  // Navigation handlers
  const handleStreakPress = () => {
    if (navigation) {
      navigation.navigate('History');
    }
  };

  const handleXPPress = () => {
    if (navigation) {
      navigation.navigate('DailyLogin');
    }
  };

  return (
    <Animated.View
      style={[
        styles.container,
        {
          transform: [{ translateY: slideDownAnim }],
          opacity: fadeInAnim,
        },
      ]}
    >
      <View style={styles.gapLeft} />

      <TouchableOpacity
        style={styles.leftSection}
        onPress={loading ? undefined : handleStreakPress}
        onPressIn={handleStreakPressIn}
        onPressOut={handleStreakPressOut}
        activeOpacity={0.8}
      >
        <Animated.Text
          style={[
            styles.streakText,
            loading
              ? styles.placeholderText
              : streakUpdatedToday
                ? styles.activeText
                : styles.inactiveText,
            {
              transform: [
                {
                  scale: Animated.multiply(
                    Animated.multiply(streakScaleAnim, streakPulseAnim),
                    Animated.multiply(streakBreathingAnim, streakPressAnim)
                  ),
                },
              ],
            },
          ]}
        >
          🔥 {loading ? '-' : streak}
        </Animated.Text>
      </TouchableOpacity>

      <TouchableOpacity
        style={styles.centerSection}
        onPress={loading ? undefined : handleXPPress}
        onPressIn={handleLevelPressIn}
        onPressOut={handleLevelPressOut}
        activeOpacity={0.8}
      >
        <View style={styles.levelContainer}>
          <Animated.Text
            style={[
              styles.levelText,
              loading ? styles.placeholderText : styles.activeText,
              {
                transform: [
                  {
                    scale: Animated.multiply(
                      Animated.multiply(levelScaleAnim, levelPulseAnim),
                      levelPressAnim
                    ),
                  },
                ],
              },
            ]}
          >
            ⭐ {loading ? '-' : xpData ? xpData.current_level : level}
          </Animated.Text>
        </View>
        <View style={styles.progressContainer}>
          <View style={styles.progressBackground}>
            <Animated.View
              style={[
                styles.progressFill,
                loading ? styles.placeholderProgressFill : {},
                {
                  width: loading
                    ? '0%'
                    : progressWidthAnim.interpolate({
                        inputRange: [0, 100],
                        outputRange: ['0%', '100%'],
                        extrapolate: 'clamp',
                      }),
                },
              ]}
            />
          </View>
          <Text style={[styles.xpText, loading ? styles.placeholderText : {}]}>
            {loading
              ? '- / - XP'
              : xpData
                ? `${xpData.current_level_xp}/${totalXPForLevel} XP`
                : '0/100 XP'}
          </Text>
        </View>
      </TouchableOpacity>

      <View style={styles.gapRight} />
    </Animated.View>
  );
}

const createStyles = (theme: MD3Theme) =>
  StyleSheet.create({
    container: {
      flexDirection: 'row',
      alignItems: 'center',
      paddingVertical: 12,
      borderBottomWidth: 1,
      borderBottomColor: `${theme.colors.outline}20`,
      backgroundColor: theme.colors.primaryContainer,
    },
    gapLeft: {
      flex: 1,
    },
    leftSection: {
      flex: 2,
      alignItems: 'center',
    },
    centerSection: {
      flex: 4,
      alignItems: 'center',
      paddingHorizontal: 8,
    },
    levelContainer: {
      marginBottom: 4,
    },
    progressContainer: {
      width: '100%',
      alignItems: 'center',
    },
    progressBackground: {
      width: '100%',
      height: 8,
      backgroundColor: 'rgba(255, 255, 255, 0.3)',
      borderRadius: 4,
      marginBottom: 4,
      overflow: 'hidden',
    },
    progressFill: {
      height: '100%',
      backgroundColor: '#FFFFFF',
      borderRadius: 4,
      minWidth: 2,
    },
    centerGap: {
      flex: 2,
    },
    rightSection: {
      flex: 2,
      alignItems: 'center',
    },
    gapRight: {
      flex: 1,
    },
    streakText: {
      fontSize: 16,
      fontWeight: '600',
    },
    levelText: {
      fontSize: 16,
      fontWeight: '600',
    },
    xpText: {
      fontSize: 10,
      fontWeight: '500',
      color: theme.colors.onPrimary,
      opacity: 0.9,
    },
    activeText: {
      color: theme.colors.onPrimary,
    },
    inactiveText: {
      color: theme.colors.onPrimary,
      opacity: 1,
    },
    placeholderText: {
      color: theme.colors.onPrimary,
      opacity: 0.5,
    },
    placeholderProgressFill: {
      backgroundColor: 'rgba(255, 255, 255, 0.2)',
    },
    shimmer: {
      position: 'absolute',
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      backgroundColor: 'rgba(255, 255, 255, 0.3)',
      width: 30,
      borderRadius: 4,
    },
  });
