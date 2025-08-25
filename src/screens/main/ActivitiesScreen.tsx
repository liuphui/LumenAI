import React, { useEffect, useState, useRef } from 'react';
import {
  View,
  StyleSheet,
  ScrollView,
  RefreshControl,
  Animated,
  Dimensions,
  PanResponder,
  StatusBar,
} from 'react-native';
import {
  Text,
  ActivityIndicator,
  useTheme,
  MD3Theme,
  Card,
  Button,
  IconButton,
} from 'react-native-paper';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { MaterialIcons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { RootStackParamList } from '../../types/navigation';
import { Activity, activityService } from '../../services/data/activityService';
import {
  CompletionService,
  soundService,
} from '../../services/audio/soundService';
import ActivityCard from '../../components/ActivityCard';
import ActivityTimer from '../../components/ActivityTimer';
import { useActivityTimer } from '../../hooks/useActivityTimer';

type NavigationProp = NativeStackNavigationProp<
  RootStackParamList,
  'Activities'
>;

export default function ActivitiesScreen() {
  const theme = useTheme();
  const styles = createStyles(theme);
  const navigation = useNavigation<NavigationProp>();
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [featuredActivity, setFeaturedActivity] = useState<Activity | null>(
    null
  );
  const [regularActivities, setRegularActivities] = useState<Activity[]>([]);
  const [completedActivities, setCompletedActivities] = useState<string[]>([]);

  // Overlay state
  const [selectedActivityId, setSelectedActivityId] = useState<string | null>(
    null
  );
  const [overlayVisible, setOverlayVisible] = useState(false);
  const [selectedActivity, setSelectedActivity] = useState<Activity | null>(
    null
  );
  const [isCompleted, setIsCompleted] = useState(false);

  // Animation values
  const { width: screenWidth } = Dimensions.get('window');
  const translateX = useRef(new Animated.Value(screenWidth)).current;
  const opacity = useRef(new Animated.Value(0)).current;

  const loadActivities = async () => {
    try {
      await activityService.loadActivities();
      const dailyActivities = activityService.getDailyActivities();
      const completions = await CompletionService.getTodaysCompletions();

      setFeaturedActivity(dailyActivities.featured);
      setRegularActivities(dailyActivities.regular);
      setCompletedActivities(completions);
    } catch (error) {
      console.error('Failed to load activities:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleRefresh = async () => {
    setRefreshing(true);
    await loadActivities();
    setRefreshing(false);
  };

  const handleActivityPress = async (activityId: string) => {
    setSelectedActivityId(activityId);

    // Load the selected activity
    const activity = activityService.getActivityById(activityId);
    if (activity) {
      setSelectedActivity(activity);
      const completed = await CompletionService.isActivityCompleted(activityId);
      setIsCompleted(completed);
      setOverlayVisible(true);
      openOverlay();
    }
  };

  const handleOverlayClose = () => {
    closeOverlay();
  };

  const openOverlay = () => {
    Animated.parallel([
      Animated.timing(translateX, {
        toValue: 0,
        duration: 300,
        useNativeDriver: true,
      }),
      Animated.timing(opacity, {
        toValue: 1,
        duration: 300,
        useNativeDriver: true,
      }),
    ]).start();
  };

  const closeOverlay = () => {
    // Stop background tone if playing
    soundService.stopBackgroundTone();

    Animated.parallel([
      Animated.timing(translateX, {
        toValue: screenWidth,
        duration: 300,
        useNativeDriver: true,
      }),
      Animated.timing(opacity, {
        toValue: 0,
        duration: 300,
        useNativeDriver: true,
      }),
    ]).start(() => {
      setOverlayVisible(false);
      setSelectedActivityId(null);
      setSelectedActivity(null);
      // Reset timer to clean state
      timer.reset();
      // Refresh completion status after closing overlay
      CompletionService.getTodaysCompletions().then(setCompletedActivities);
    });
  };

  // Pan responder for swipe gesture
  const panResponder = useRef(
    PanResponder.create({
      onMoveShouldSetPanResponder: (evt, gestureState) => {
        return (
          Math.abs(gestureState.dx) > 20 && Math.abs(gestureState.dy) < 100
        );
      },
      onPanResponderMove: (evt, gestureState) => {
        if (gestureState.dx > 0) {
          translateX.setValue(gestureState.dx);
        }
      },
      onPanResponderRelease: (evt, gestureState) => {
        const shouldClose =
          gestureState.dx > screenWidth * 0.3 || gestureState.vx > 0.5;

        if (shouldClose) {
          closeOverlay();
        } else {
          Animated.spring(translateX, {
            toValue: 0,
            useNativeDriver: true,
          }).start();
        }
      },
    })
  ).current;

  // Timer functionality for the overlay
  async function handleTimerComplete() {
    if (!selectedActivity) return;

    try {
      await soundService.playCompletionJingle();
      await CompletionService.markActivityCompleted(selectedActivity.id);
      setIsCompleted(true);

      setTimeout(() => {
        closeOverlay();
      }, 2000);
    } catch (error) {
      console.error('Error handling timer completion:', error);
    }
  }

  const timer = useActivityTimer({
    duration: selectedActivity?.timer_duration || 300,
    onComplete: handleTimerComplete,
  });

  useEffect(() => {
    if (selectedActivity) {
      timer.reset();
    }
  }, [selectedActivity?.timer_duration]);

  const handleStartActivity = () => {
    timer.start();
    if (!soundService.getMuteStatus()) {
      soundService.startBackgroundTone();
    }
  };

  useEffect(() => {
    loadActivities();
    // Initialize sound service
    soundService.initialize().catch(console.error);
  }, []);

  // Refresh completion status when screen comes into focus
  useEffect(() => {
    const unsubscribe = navigation.addListener('focus', () => {
      // Reload completion status when returning from activity detail
      CompletionService.getTodaysCompletions().then(setCompletedActivities);
    });

    return unsubscribe;
  }, [navigation]);

  // Cleanup sounds when component unmounts
  useEffect(() => {
    return () => {
      soundService.stopBackgroundTone();
      timer.reset();
    };
  }, []);

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={theme.colors.primary} />
        <Text style={styles.loadingText}>Loading today's activities...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <ScrollView
        style={styles.scrollContainer}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            colors={[theme.colors.primary]}
          />
        }
      >
        {/* Featured Activity Section */}
        {featuredActivity && (
          <View style={styles.featuredSection}>
            <Text style={styles.sectionTitle}>Recommended Activity</Text>
            <ActivityCard
              activity={featuredActivity}
              onPress={() => handleActivityPress(featuredActivity.id)}
              isFeatured={true}
              isCompleted={completedActivities.includes(featuredActivity.id)}
            />
          </View>
        )}

        {/* Regular Activities Section */}
        {regularActivities.length > 0 && (
          <View style={styles.regularSection}>
            <Text style={styles.sectionTitle}>More Activities</Text>
            <View style={styles.regularGrid}>
              {regularActivities.map((activity) => (
                <ActivityCard
                  key={activity.id}
                  activity={activity}
                  onPress={() => handleActivityPress(activity.id)}
                  isFeatured={false}
                  isCompleted={completedActivities.includes(activity.id)}
                />
              ))}
            </View>
          </View>
        )}

        {/* Empty State */}
        {!featuredActivity && regularActivities.length === 0 && (
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyTitle}>No Activities Available</Text>
            <Text style={styles.emptyDescription}>
              Pull down to refresh and load today's activities.
            </Text>
          </View>
        )}
      </ScrollView>

      {/* Activity Detail Overlay */}
      {overlayVisible && selectedActivity && (
        <Animated.View
          style={[
            styles.overlay,
            {
              //opacity,
              transform: [{ translateX }],
            },
          ]}
          {...panResponder.panHandlers}
        >
          <View style={styles.overlayContainer}>
            {/* <LinearGradient
              colors={[
                theme.colors.primaryContainer,
                theme.colors.secondaryContainer,
              ]}
              style={styles.backgroundGradient}
            > */}
            <View style={styles.header}>
              <IconButton
                icon="arrow-left"
                size={24}
                iconColor={theme.colors.onSurface}
                onPress={handleOverlayClose}
                style={styles.closeButton}
              />
              <Text style={styles.headerTitle}>Activity</Text>
              <View style={styles.headerSpacer} />
            </View>

            <ScrollView
              style={styles.overlayScrollView}
              contentContainerStyle={[
                styles.overlayScrollContent,
                (timer.status === 'running' || timer.status === 'paused') &&
                  styles.overlayScrollContentWithTimer,
              ]}
              showsVerticalScrollIndicator={false}
            >
              <Card style={styles.overlayHeaderCard}>
                <Card.Content style={styles.overlayHeaderContent}>
                  <View style={styles.overlayIconContainer}>
                    <MaterialIcons
                      name={selectedActivity.icon as any}
                      size={64}
                      color={theme.colors.primary}
                      style={styles.overlayIcon}
                    />
                    {isCompleted && (
                      <View style={styles.overlayCompletionBadge}>
                        <MaterialIcons
                          name="check-circle"
                          size={24}
                          color={theme.colors.primary}
                        />
                      </View>
                    )}
                  </View>
                  <Text style={styles.overlayTitle}>
                    {selectedActivity.name}
                  </Text>
                  <Text style={styles.overlayDuration}>
                    {selectedActivity.duration}
                  </Text>
                  <Text style={styles.overlayCategory}>
                    {selectedActivity.category.charAt(0).toUpperCase() +
                      selectedActivity.category.slice(1)}{' '}
                    • {selectedActivity.difficulty}
                  </Text>
                </Card.Content>
              </Card>

              <Card style={styles.overlayDescriptionCard}>
                <Card.Content>
                  <Text style={styles.overlaySectionTitle}>About</Text>
                  <Text style={styles.overlayDescription}>
                    {selectedActivity.description}
                  </Text>
                </Card.Content>
              </Card>

              <Card style={styles.overlayInstructionsCard}>
                <Card.Content>
                  <Text style={styles.overlaySectionTitle}>Instructions</Text>
                  <Text style={styles.overlayInstructions}>
                    {selectedActivity.instructions}
                  </Text>
                </Card.Content>
              </Card>

              {timer.status !== 'running' && timer.status !== 'paused' && (
                <View style={styles.overlayButtonContainer}>
                  <Button
                    mode="contained"
                    onPress={handleStartActivity}
                    style={styles.overlayStartButton}
                    contentStyle={styles.overlayStartButtonContent}
                    labelStyle={styles.overlayStartButtonLabel}
                    disabled={timer.status === 'completed'}
                  >
                    {isCompleted ? 'Completed Today ✓' : 'Start Activity'}
                  </Button>
                </View>
              )}
            </ScrollView>

            <ActivityTimer
              timeRemaining={timer.timeRemaining}
              formattedTime={timer.formattedTime}
              progress={timer.progress}
              status={timer.status}
              onPause={timer.pause}
              onResume={timer.resume}
              onStop={timer.stop}
              visible={timer.status === 'running' || timer.status === 'paused'}
            />
            {/* </LinearGradient> */}
          </View>
        </Animated.View>
      )}
    </View>
  );
}

const createStyles = (theme: MD3Theme) =>
  StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: theme.colors.surfaceVariant,
    },

    scrollContainer: {
      flex: 1,
      padding: 16,
    },

    loadingContainer: {
      flex: 1,
      justifyContent: 'center',
      alignItems: 'center',
      backgroundColor: theme.colors.surfaceVariant,
    },

    loadingText: {
      marginTop: 16,
      fontSize: 16,
      color: theme.colors.onSurfaceVariant,
    },

    featuredSection: {
      marginBottom: 32,
    },

    regularSection: {
      marginBottom: 16,
    },

    sectionTitle: {
      fontSize: 20,
      fontWeight: 'bold',
      color: theme.colors.onSurface,
      marginBottom: 16,
      textAlign: 'center',
    },

    regularGrid: {
      flexDirection: 'column',
      gap: 12,
    },

    emptyContainer: {
      flex: 1,
      justifyContent: 'center',
      alignItems: 'center',
      paddingVertical: 64,
    },

    emptyTitle: {
      fontSize: 18,
      fontWeight: 'bold',
      color: theme.colors.onSurface,
      marginBottom: 8,
      textAlign: 'center',
    },

    emptyDescription: {
      fontSize: 16,
      color: theme.colors.onSurfaceVariant,
      textAlign: 'center',
      lineHeight: 24,
    },

    // Overlay styles
    overlay: {
      position: 'absolute',
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      zIndex: 1000,
      elevation: 10,
    },

    overlayContainer: {
      flex: 1,
      backgroundColor: theme.colors.background,
    },

    backgroundGradient: {
      flex: 1,
    },

    header: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingTop: (StatusBar.currentHeight || 0) + 8,
      paddingHorizontal: 8,
      paddingBottom: 8,
      backgroundColor: 'rgba(255, 255, 255, 0.1)',
    },

    closeButton: {
      margin: 0,
    },

    headerTitle: {
      fontSize: 18,
      fontWeight: 'bold',
      color: theme.colors.onSurface,
    },

    headerSpacer: {
      width: 40,
    },

    overlayScrollView: {
      flex: 1,
    },

    overlayScrollContent: {
      padding: 16,
      paddingBottom: 32,
    },

    overlayScrollContentWithTimer: {
      paddingBottom: 200,
    },

    overlayHeaderCard: {
      elevation: 4,
      backgroundColor: `${theme.colors.surface}F2`,
      marginBottom: 16,
      borderRadius: 16,
    },

    overlayHeaderContent: {
      alignItems: 'center',
      padding: 24,
    },

    overlayIconContainer: {
      position: 'relative',
      marginBottom: 16,
    },

    overlayIcon: {
      marginBottom: 0,
    },

    overlayCompletionBadge: {
      position: 'absolute',
      top: -8,
      right: -8,
      backgroundColor: theme.colors.surface,
      borderRadius: 12,
      padding: 2,
      elevation: 4,
    },

    overlayTitle: {
      fontSize: 24,
      fontWeight: 'bold',
      color: theme.colors.onSurface,
      textAlign: 'center',
      marginBottom: 8,
    },

    overlayDuration: {
      fontSize: 18,
      color: theme.colors.primary,
      fontWeight: '500',
      marginBottom: 4,
    },

    overlayCategory: {
      fontSize: 14,
      color: theme.colors.onSurfaceVariant,
      textTransform: 'capitalize',
    },

    overlayDescriptionCard: {
      elevation: 4,
      backgroundColor: `${theme.colors.surface}E6`,
      marginBottom: 16,
      borderRadius: 12,
    },

    overlayInstructionsCard: {
      elevation: 4,
      backgroundColor: `${theme.colors.surface}E6`,
      marginBottom: 24,
      borderRadius: 12,
    },

    overlaySectionTitle: {
      fontSize: 18,
      fontWeight: 'bold',
      color: theme.colors.onSurface,
      marginBottom: 12,
    },

    overlayDescription: {
      fontSize: 16,
      color: theme.colors.onSurfaceVariant,
      lineHeight: 24,
    },

    overlayInstructions: {
      fontSize: 16,
      color: theme.colors.onSurface,
      lineHeight: 24,
    },

    overlayButtonContainer: {
      marginBottom: 32,
    },

    overlayStartButton: {
      backgroundColor: theme.colors.primary,
      borderRadius: 12,
      elevation: 4,
    },

    overlayStartButtonContent: {
      paddingVertical: 12,
    },

    overlayStartButtonLabel: {
      fontSize: 18,
      fontWeight: 'bold',
      color: theme.colors.onPrimary,
    },
  });
