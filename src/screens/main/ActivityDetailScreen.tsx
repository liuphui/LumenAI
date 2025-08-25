import React, { useEffect, useState } from 'react';
import { View, StyleSheet, ScrollView } from 'react-native';
import { Text, Card, Button, useTheme, MD3Theme } from 'react-native-paper';
import { MaterialIcons } from '@expo/vector-icons';
import { useRoute, RouteProp, useNavigation } from '@react-navigation/native';
import { LinearGradient } from 'expo-linear-gradient';
import { RootStackParamList } from '../../types/navigation';
import { Activity, activityService } from '../../services/data/activityService';
import { useActivityTimer } from '../../hooks/useActivityTimer';
import {
  soundService,
  CompletionService,
} from '../../services/audio/soundService';
import ActivityTimer from '../../components/ActivityTimer';

type ActivityDetailRouteProp = RouteProp<RootStackParamList, 'ActivityDetail'>;

export default function ActivityDetailScreen() {
  const theme = useTheme();
  const styles = createStyles(theme);
  const route = useRoute<ActivityDetailRouteProp>();
  const navigation = useNavigation();
  const { activityId } = route.params;
  const [activity, setActivity] = useState<Activity | null>(null);
  const [isCompleted, setIsCompleted] = useState(false);

  async function handleTimerComplete() {
    if (!activity) return;

    try {
      // Play completion jingle and mark as completed
      await soundService.playCompletionJingle();
      await CompletionService.markActivityCompleted(activity.id);
      setIsCompleted(true);

      // Navigate back to activities after a short delay
      setTimeout(() => {
        navigation.goBack();
      }, 2000);
    } catch (error) {
      console.error('Error handling timer completion:', error);
    }
  }

  // Initialize timer only after activity is loaded
  const timer = useActivityTimer({
    duration: activity?.timer_duration || 300,
    onComplete: handleTimerComplete,
  });

  useEffect(() => {
    const loadActivity = async () => {
      await activityService.loadActivities();
      const foundActivity = activityService.getActivityById(activityId);
      if (foundActivity) {
        setActivity(foundActivity);

        // Check if already completed today
        const completed =
          await CompletionService.isActivityCompleted(activityId);
        setIsCompleted(completed);
      }
    };

    // Initialize sound service
    soundService.initialize();
    loadActivity();

    return () => {
      // Cleanup on unmount
      timer.reset();
    };
  }, [activityId]);

  // Reset timer when activity changes (to use new duration)
  useEffect(() => {
    if (activity) {
      timer.reset();
    }
  }, [activity?.timer_duration]);

  // Pause timer when leaving screen
  useEffect(() => {
    const unsubscribe = navigation.addListener('blur', () => {
      if (timer.status === 'running') {
        timer.pause();
      }
    });

    return unsubscribe;
  }, [navigation, timer]);

  if (!activity) {
    return (
      <LinearGradient
        colors={[
          theme.colors.primaryContainer,
          theme.colors.secondaryContainer,
        ]}
        style={styles.container}
      >
        <Card style={styles.card}>
          <Card.Content style={styles.cardContent}>
            <Text style={styles.errorText}>Activity not found</Text>
          </Card.Content>
        </Card>
      </LinearGradient>
    );
  }

  const handleStartActivity = () => {
    timer.start();
    // Start background tone if not muted
    if (!soundService.getMuteStatus()) {
      soundService.startBackgroundTone();
    }
  };

  const isTimerActive = timer.status === 'running' || timer.status === 'paused';

  return (
    <View style={styles.container}>
      <LinearGradient
        colors={[
          theme.colors.primaryContainer,
          theme.colors.secondaryContainer,
        ]}
        style={styles.backgroundGradient}
      >
        <ScrollView
          style={styles.scrollView}
          contentContainerStyle={[
            styles.scrollContent,
            isTimerActive && styles.scrollContentWithTimer,
          ]}
        >
          {/* Header Card */}
          <Card style={styles.headerCard}>
            <Card.Content style={styles.headerContent}>
              <View style={styles.iconContainer}>
                <MaterialIcons
                  name={activity.icon as any}
                  size={64}
                  color={theme.colors.primary}
                  style={styles.icon}
                />
                {isCompleted && (
                  <View style={styles.completionBadge}>
                    <MaterialIcons
                      name="check-circle"
                      size={24}
                      color={theme.colors.primary}
                    />
                  </View>
                )}
              </View>
              <Text style={styles.title}>{activity.name}</Text>
              <Text style={styles.duration}>{activity.duration}</Text>
              <Text style={styles.category}>
                {activity.category.charAt(0).toUpperCase() +
                  activity.category.slice(1)}{' '}
                • {activity.difficulty}
              </Text>
            </Card.Content>
          </Card>

          {/* Description Card */}
          <Card style={styles.descriptionCard}>
            <Card.Content>
              <Text style={styles.sectionTitle}>About</Text>
              <Text style={styles.description}>{activity.description}</Text>
            </Card.Content>
          </Card>

          {/* Instructions Card */}
          <Card style={styles.instructionsCard}>
            <Card.Content>
              <Text style={styles.sectionTitle}>Instructions</Text>
              <Text style={styles.instructions}>{activity.instructions}</Text>
            </Card.Content>
          </Card>

          {/* Start Button - Only show if timer not active */}
          {!isTimerActive && (
            <View style={styles.buttonContainer}>
              <Button
                mode="contained"
                onPress={handleStartActivity}
                style={styles.startButton}
                contentStyle={styles.startButtonContent}
                labelStyle={styles.startButtonLabel}
                disabled={timer.status === 'completed'}
              >
                {isCompleted ? 'Completed Today ✓' : 'Start Activity'}
              </Button>
            </View>
          )}
        </ScrollView>

        {/* Timer Component - Fixed at bottom */}
        <ActivityTimer
          timeRemaining={timer.timeRemaining}
          formattedTime={timer.formattedTime}
          progress={timer.progress}
          status={timer.status}
          onPause={timer.pause}
          onResume={timer.resume}
          onStop={timer.stop}
          visible={isTimerActive}
        />
      </LinearGradient>
    </View>
  );
}

const createStyles = (theme: MD3Theme) =>
  StyleSheet.create({
    container: {
      flex: 1,
    },

    backgroundGradient: {
      flex: 1,
    },

    scrollView: {
      flex: 1,
    },

    scrollContent: {
      padding: 16,
      paddingBottom: 32,
    },

    scrollContentWithTimer: {
      paddingBottom: 200, // Extra space for timer
    },

    card: {
      elevation: 4,
      backgroundColor: `${theme.colors.surface}E6`,
      marginBottom: 16,
      borderRadius: 12,
    },

    cardContent: {
      alignItems: 'center',
      padding: 32,
    },

    headerCard: {
      elevation: 4,
      backgroundColor: `${theme.colors.surface}F2`,
      marginBottom: 16,
      borderRadius: 16,
    },

    headerContent: {
      alignItems: 'center',
      padding: 24,
    },

    iconContainer: {
      position: 'relative',
      marginBottom: 16,
    },

    icon: {
      marginBottom: 0,
    },

    completionBadge: {
      position: 'absolute',
      top: -8,
      right: -8,
      backgroundColor: theme.colors.surface,
      borderRadius: 12,
      padding: 2,
      elevation: 4,
    },

    title: {
      fontSize: 24,
      fontWeight: 'bold',
      color: theme.colors.onSurface,
      textAlign: 'center',
      marginBottom: 8,
    },

    duration: {
      fontSize: 18,
      color: theme.colors.primary,
      fontWeight: '500',
      marginBottom: 4,
    },

    category: {
      fontSize: 14,
      color: theme.colors.onSurfaceVariant,
      textTransform: 'capitalize',
    },

    descriptionCard: {
      elevation: 4,
      backgroundColor: `${theme.colors.surface}E6`,
      marginBottom: 16,
      borderRadius: 12,
    },

    instructionsCard: {
      elevation: 4,
      backgroundColor: `${theme.colors.surface}E6`,
      marginBottom: 24,
      borderRadius: 12,
    },

    sectionTitle: {
      fontSize: 18,
      fontWeight: 'bold',
      color: theme.colors.onSurface,
      marginBottom: 12,
    },

    description: {
      fontSize: 16,
      color: theme.colors.onSurfaceVariant,
      lineHeight: 24,
    },

    instructions: {
      fontSize: 16,
      color: theme.colors.onSurface,
      lineHeight: 24,
    },

    buttonContainer: {
      marginBottom: 32,
    },

    startButton: {
      backgroundColor: theme.colors.primary,
      borderRadius: 12,
      elevation: 4,
    },

    startButtonContent: {
      paddingVertical: 12,
    },

    startButtonLabel: {
      fontSize: 18,
      fontWeight: 'bold',
      color: theme.colors.onPrimary,
    },

    errorText: {
      fontSize: 16,
      color: theme.colors.onSurfaceVariant,
      textAlign: 'center',
    },
  });
