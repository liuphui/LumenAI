import { Audio } from 'expo-av';
import React, { useEffect, useState, useRef } from 'react';
import * as FileSystem from 'expo-file-system';
import { useTheme, MD3Theme } from 'react-native-paper';
import {
  View,
  StyleSheet,
  Alert,
  TouchableOpacity,
  Keyboard,
  Pressable,
  ActivityIndicator,
  Animated,
} from 'react-native';
import {
  TextInput,
  Text,
  IconButton,
  Button,
  Portal,
  Dialog,
  Snackbar,
} from 'react-native-paper';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { aiService, XPResponse } from '../../services/api/aiService';
import { RootStackParamList } from '../../types/navigation';
import { useAuth } from '../../context/AuthContext';
import { progressTracker } from '../../services/gamification/progressTracker';
import { gamificationService } from '../../services/gamification/gamificationService';
import StatusBar from '../../components/StatusBar';
import ChatInterface from '../../components/ChatInterface';
import EmojiCard from '../../components/EmojiCard';
import RecordingControls from '../../components/RecordingControls';

type NavigationProp = NativeStackNavigationProp<RootStackParamList, 'Input'>;

export default function InputScreen() {
  const theme = useTheme();
  const styles = createStyles(theme);
  const { user } = useAuth();
  const [entry, setEntry] = useState('');
  const [isPressing, setIsPressing] = useState(false);
  const [loading, setLoading] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [recordingComplete, setRecordingComplete] = useState(false);
  const [recording, setRecording] = useState<Audio.Recording | null>(null);
  const scaleAnim = useRef(new Animated.Value(1)).current;
  const [sound, setSound] = useState<Audio.Sound | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isFullscreenInput, setIsFullscreenInput] = useState(false);
  const [xpData, setXpData] = useState<XPResponse | null>(null);
  const [snackbarVisible, setSnackbarVisible] = useState(false);
  const [snackbarMessage, setSnackbarMessage] = useState('');
  const [gamificationData, setGamificationData] = useState<any>(null);
  const [timeOfDayText, setTimeOfDayText] = useState('now?');
  const fadeAnim = useRef(new Animated.Value(1)).current;
  const slideAnim = useRef(new Animated.Value(0)).current;
  const titleFadeAnim = useRef(new Animated.Value(0)).current;
  const titleScaleAnim = useRef(new Animated.Value(0.8)).current;
  const inputSlideAnim = useRef(new Animated.Value(200)).current;

  const navigation = useNavigation<NavigationProp>();

  // Determine time of day greeting
  useEffect(() => {
    const hour = new Date().getHours();
    if (hour >= 6 && hour < 12) {
      setTimeOfDayText('this morning?');
    } else if (hour >= 12 && hour < 18) {
      setTimeOfDayText('this afternoon?');
    } else if (hour >= 18 && hour < 22) {
      setTimeOfDayText('this evening?');
    } else {
      setTimeOfDayText('tonight?');
    }
  }, []);

  // Fetch XP and gamification data every time the screen is focused
  useFocusEffect(
    React.useCallback(() => {
      const fetchData = async () => {
        if (user?.uid) {
          try {
            console.log('Fetching XP data for user:', user.uid);
            const xp = await aiService.getXP(user.uid);
            console.log('XP data received:', xp);

            if (xp) {
              setXpData(xp);
            } else {
              console.log('No XP data received, setting fallback');
              // Set fallback data if server is down
              setXpData({
                uid: user.uid,
                total_xp: 0,
                current_level: 1,
                current_level_xp: 0,
                xp_needed_for_next_level: 100,
                last_updated: new Date().toISOString(),
              });
            }
          } catch (error) {
            console.error('Error fetching XP:', error);
            // Set fallback data if there's an error
            setXpData({
              uid: user.uid,
              total_xp: 0,
              current_level: 1,
              current_level_xp: 0,
              xp_needed_for_next_level: 100,
              last_updated: new Date().toISOString(),
            });
          }

          // Fetch gamification data
          try {
            console.log('Fetching gamification data...');
            const gamData = await gamificationService.getData();
            const streakInfo = await aiService.getStreakInfo(user.uid);
            if (!streakInfo) {
              throw new Error('Error getting streak');
            }
            gamData.lastLoginDate = streakInfo.last_entry_date;
            gamData.currentStreak = streakInfo.streak_count;
            console.log('Gamification data received:', gamData);
            setGamificationData(gamData);
          } catch (error) {
            console.error('Error fetching gamification data:', error);
            // Set fallback data
            setGamificationData({
              currentStreak: 0,
              todayCheckedIn: false,
              challenges: [],
              lastLoginDate: '',
              lastChallengeRefresh: new Date().toDateString(),
            });
          }
        }
      };

      fetchData();
    }, [user?.uid])
  );

  // Helper function to handle XP updates after successful message sends
  const handlePostMessageXP = async () => {
    if (!user?.uid) return;

    try {
      console.log('Attempting to update XP for user:', user.uid);
      const xpUpdated = await aiService.updateXP(user.uid);
      console.log('XP update result:', xpUpdated);

      if (xpUpdated) {
        // Silently refresh XP display
        console.log('XP update successful, refreshing display...');
        const newXpData = await aiService.getXP(user.uid);
        console.log('New XP data:', newXpData);

        if (newXpData) {
          setXpData(newXpData);
        } else {
          // Fallback: just increment the current XP locally
          console.log('Failed to fetch new XP data, incrementing locally');
          setXpData((prev) =>
            prev
              ? {
                  ...prev,
                  current_level_xp: prev.current_level_xp + 1,
                  total_xp: prev.total_xp + 1,
                  xp_needed_for_next_level: Math.max(
                    0,
                    prev.xp_needed_for_next_level - 1
                  ),
                }
              : prev
          );
        }
      } else {
        console.log('XP update failed');
        // Still try to increment locally as fallback
        setXpData((prev) =>
          prev
            ? {
                ...prev,
                current_level_xp: prev.current_level_xp + 1,
                total_xp: prev.total_xp + 1,
                xp_needed_for_next_level: Math.max(
                  0,
                  prev.xp_needed_for_next_level - 1
                ),
              }
            : prev
        );
      }
    } catch (error) {
      console.error('Error in handlePostMessageXP:', error);
      // Still try to increment locally as fallback
      setXpData((prev) =>
        prev
          ? {
              ...prev,
              current_level_xp: prev.current_level_xp + 1,
              total_xp: prev.total_xp + 1,
              xp_needed_for_next_level: Math.max(
                0,
                prev.xp_needed_for_next_level - 1
              ),
            }
          : prev
      );
    }
  };

  const handleSendEntry = async () => {
    if (loading) return;

    Keyboard.dismiss();

    if (!entry.trim()) {
      Alert.alert('Error', 'Please enter an entry');
      return;
    }

    if (entry.length > 1000) {
      Alert.alert(
        'Error',
        'Message is too long. Maximum length is 1000 characters.'
      );
      return;
    }

    setLoading(true);
    try {
      const result = await aiService.sendData(user!.uid, entry);
      setSnackbarMessage(result.message);
      setSnackbarVisible(true);
      setEntry('');

      // Track message sending for gamification
      await progressTracker.trackMessageSent(false);

      // Award XP for successful message send
      if (result.success) {
        handlePostMessageXP();
      }

      // Navigate to challenges screen with swipe animation
      setTimeout(() => {
        navigation.navigate('DailyLogin', { fromMessage: true } as never);
      }, 1000); // Wait a moment after showing success snackbar
    } catch (error) {
      Alert.alert('Error', 'Failed to send entry');
    } finally {
      setLoading(false);
    }
  };

  const handleSendEmoji = async (emoji: string) => {
    if (loading) return;

    if (!user?.uid) {
      Alert.alert('Error', 'No authenticated user found');
      return;
    }

    setLoading(true);
    try {
      const result = await aiService.sendData(user.uid, emoji);
      setSnackbarMessage(result.message);
      setSnackbarVisible(true);

      // Track emoji message sending for gamification
      await progressTracker.trackMessageSent(false);

      // Award XP for successful emoji send
      if (result.success) {
        handlePostMessageXP();
      }

      // Navigate to challenges screen with swipe animation
      setTimeout(() => {
        navigation.navigate('DailyLogin', { fromMessage: true } as never);
      }, 1000); // Wait a moment after showing success snackbar
    } catch (error) {
      Alert.alert('Error', 'Failed to send entry');
    } finally {
      setLoading(false);
    }
  };

  const startRecording = async () => {
    try {
      await Audio.requestPermissionsAsync();
      await Audio.setAudioModeAsync({
        allowsRecordingIOS: true,
        playsInSilentModeIOS: true,
      });

      const { recording } = await Audio.Recording.createAsync(
        Audio.RecordingOptionsPresets.HIGH_QUALITY
      );

      const analyserInterval = setInterval(async () => {
        if (!recording) return;

        try {
          const status = await recording.getStatusAsync();
          if (status.isRecording) {
            const minDb = -60;
            const maxDb = -10;
            const currentDb = status.metering || minDb;

            const normalizedLevel = (currentDb - minDb) / (maxDb - minDb);
            const targetScale =
              1 + Math.min(0.5, Math.max(0, normalizedLevel) * 0.5);

            scaleAnim.stopAnimation();
            scaleAnim.setValue(targetScale);
          }
        } catch (error) {
          console.warn('Error monitoring audio level:', error);
        }
      }, 30);

      (recording as any).levelInterval = analyserInterval;
      setRecording(recording);
      setIsRecording(true);
    } catch (err: any) {
      const errorMessage = err?.message || 'An unknown error occurred';
      Alert.alert('Failed to start recording', errorMessage);
    }
  };

  const stopRecording = async () => {
    if (!recording) return;

    try {
      if ((recording as any).levelInterval) {
        clearInterval((recording as any).levelInterval);
      }
      await recording.stopAndUnloadAsync();
      setIsRecording(false);

      // Animate transition to recording controls
      Animated.parallel([
        Animated.timing(fadeAnim, {
          toValue: 0,
          duration: 250,
          useNativeDriver: true,
        }),
        Animated.timing(slideAnim, {
          toValue: 50,
          duration: 250,
          useNativeDriver: true,
        }),
      ]).start(() => {
        setRecordingComplete(true);
        Animated.parallel([
          Animated.timing(fadeAnim, {
            toValue: 1,
            duration: 300,
            useNativeDriver: true,
          }),
          Animated.timing(slideAnim, {
            toValue: 0,
            duration: 300,
            useNativeDriver: true,
          }),
        ]).start();
      });

      scaleAnim.setValue(1);
    } catch (err: any) {
      const errorMessage = err?.message || 'An unknown error occurred';
      Alert.alert('Failed to stop recording', errorMessage);
    }
  };

  // const handleMicPressIn = () => {
  //   startRecording();
  // };

  // const handleMicPressOut = () => {
  //   stopRecording();
  // };

  const cleanupSound = async () => {
    if (sound) {
      try {
        await sound.stopAsync();
        await sound.unloadAsync();
        setSound(null);
        setIsPlaying(false);
      } catch (error) {
        console.warn('Error cleaning up sound:', error);
      }
    }
  };

  const togglePlayback = async () => {
    if (!recording) return;

    try {
      if (isPlaying && sound) {
        await sound.pauseAsync();
        setIsPlaying(false);
      } else if (sound) {
        await sound.playAsync();
        setIsPlaying(true);
      } else {
        const { sound: newSound } = await recording.createNewLoadedSoundAsync();
        setSound(newSound);

        newSound.setOnPlaybackStatusUpdate(async (status: any) => {
          if (status.didJustFinish) {
            setIsPlaying(false);
            await newSound.setPositionAsync(0);
          }
        });

        await newSound.playAsync();
        setIsPlaying(true);
      }
    } catch (err: any) {
      const errorMessage = err?.message || 'An unknown error occurred';
      Alert.alert('Failed to play/pause recording', errorMessage);
    }
  };

  const cleanupResources = async () => {
    try {
      await cleanupSound();
      if (recording) {
        if ((recording as any).levelInterval) {
          clearInterval((recording as any).levelInterval);
        }
        scaleAnim.stopAnimation();
      }

      // Animate transition back to action buttons
      if (recordingComplete) {
        Animated.parallel([
          Animated.timing(fadeAnim, {
            toValue: 0,
            duration: 250,
            useNativeDriver: true,
          }),
          Animated.timing(slideAnim, {
            toValue: -50,
            duration: 250,
            useNativeDriver: true,
          }),
        ]).start(() => {
          setRecordingComplete(false);
          setRecording(null);
          Animated.parallel([
            Animated.timing(fadeAnim, {
              toValue: 1,
              duration: 300,
              useNativeDriver: true,
            }),
            Animated.timing(slideAnim, {
              toValue: 0,
              duration: 300,
              useNativeDriver: true,
            }),
          ]).start();
        });
      } else {
        setRecording(null);
        setRecordingComplete(false);
      }

      scaleAnim.setValue(1);
    } catch (err: any) {
      const errorMessage = err?.message || 'An unknown error occurred';
      console.warn('Failed to cleanup resources:', errorMessage);
    }
  };

  const cancelRecording = async () => {
    await cleanupResources();
  };

  const saveRecording = async () => {
    if (!recording || !user) return;

    try {
      const uri = recording.getURI();
      if (!uri) {
        throw new Error('Recording URI is null');
      }

      // Get the audio file as a blob
      const response = await fetch(uri);
      const blob = await response.blob();

      // Send to server
      const result = await aiService.sendAudioData(user.uid, blob);

      setSnackbarMessage('Recording sent successfully!');
      setSnackbarVisible(true);

      // Track voice note sending for gamification
      await progressTracker.trackMessageSent(true);

      // Award XP for successful voice recording
      handlePostMessageXP();

      // Navigate to challenges screen with swipe animation
      setTimeout(() => {
        navigation.navigate('DailyLogin', { fromMessage: true } as never);
      }, 1000); // Wait a moment after showing success snackbar

      await cleanupResources();
    } catch (err: any) {
      const errorMessage = err?.message || 'An unknown error occurred';
      Alert.alert('Failed to process recording', errorMessage);
    }
  };

  useEffect(() => {
    // Animate title appearance when component mounts
    Animated.parallel([
      Animated.timing(titleFadeAnim, {
        toValue: 1,
        duration: 800,
        useNativeDriver: true,
      }),
      Animated.timing(titleScaleAnim, {
        toValue: 1,
        duration: 800,
        useNativeDriver: true,
      }),
    ]).start();

    // Animate input box slide up from bottom with a slight delay
    setTimeout(() => {
      Animated.timing(inputSlideAnim, {
        toValue: 0,
        duration: 300,
        useNativeDriver: true,
      }).start();
    }, 100);

    return () => {
      cleanupSound();
      if (recording && (recording as any).levelInterval) {
        clearInterval((recording as any).levelInterval);
      }
    };
  }, [recording, titleFadeAnim, titleScaleAnim, inputSlideAnim]);

  const handleSummaryPress = () => {
    navigation.navigate('Summary');
  };

  return (
    <>
      {/* Status Bar - only show when not in fullscreen mode */}
      {!isFullscreenInput && (
        <StatusBar
          streak={gamificationData?.currentStreak || 0}
          level={xpData?.current_level || 1}
          streakUpdatedToday={gamificationData?.todayCheckedIn || false}
          xpData={xpData || undefined}
          navigation={navigation}
          loading={!gamificationData || !xpData}
        />
      )}

      {loading && (
        <View style={styles.loadingOverlay}>
          <ActivityIndicator
            size="large"
            color={theme.colors.primary}
            style={{ transform: [{ scale: 1.5 }] }}
          />
        </View>
      )}

      <Pressable
        style={styles.container}
        onPress={(e) => {
          if (e.target === e.currentTarget) {
            Keyboard.dismiss();
          }
        }}
      >
        {isFullscreenInput && (
          <TextInput
            value={entry}
            style={styles.fullScreenTextInput}
            onChangeText={setEntry}
            mode="flat"
            multiline
            placeholder="Type your feelings here..."
            error={entry.length > 1000}
            right={
              <TextInput.Icon
                icon="arrow-collapse"
                onPress={() => setIsFullscreenInput(false)}
              />
            }
          />
        )}
        {/* <View
          style={styles.backgroundFaceContainer}
          onTouchStart={() => setIsPressing(true)}
          onTouchEnd={() => setIsPressing(false)}
        >
          <Text style={styles.backgroundFace}>
            {isPressing ? '(ง •̀_•́)ง' : '(¬_¬)'}
          </Text>
        </View> */}
        <View style={styles.contentContainer}>
          <ChatInterface />
        </View>

        {/* Title - centered in the middle of the screen */}
        <View style={styles.titleContainer}>
          <Animated.Text
            style={[
              styles.title,
              {
                opacity: titleFadeAnim,
                transform: [{ scale: titleScaleAnim }],
              },
            ]}
          >
            How are you feeling{'\n'}
            {timeOfDayText}
          </Animated.Text>
        </View>

        {/* Action Buttons Row */}
        {!recordingComplete && (
          <Animated.View
            style={[
              styles.actionButtonsContainer,
              {
                opacity: fadeAnim,
                transform: [{ translateY: slideAnim }],
              },
            ]}
          >
            <TouchableOpacity
              onPress={handleSummaryPress}
              style={styles.customButton}
            >
              <IconButton
                icon="chart-line"
                size={24}
                iconColor={theme.colors.primary}
                style={{ margin: 0 }}
              />
              <Text style={styles.customButtonText}>Track{'\n'}Mood</Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => {
                isRecording ? stopRecording() : startRecording();
              }}
              style={[
                styles.customButton,
                isRecording && { backgroundColor: theme.colors.error },
              ]}
            >
              <IconButton
                icon={isRecording ? 'stop' : 'microphone'}
                size={24}
                iconColor={
                  isRecording ? theme.colors.onError : theme.colors.primary
                }
                style={{ margin: 0 }}
              />
              <Text
                style={[
                  styles.customButtonText,
                  isRecording && { color: theme.colors.onError },
                ]}
              >
                {isRecording ? 'Stop\nRecording' : 'Speak     Your Mind'}
              </Text>
            </TouchableOpacity>
          </Animated.View>
        )}

        {/* Recording Controls - centered in their own row */}
        {recordingComplete && (
          <Animated.View
            style={[
              styles.recordingControlsContainer,
              {
                opacity: fadeAnim,
                transform: [{ translateY: slideAnim }],
              },
            ]}
          >
            <RecordingControls
              isPlaying={isPlaying}
              onCancel={cancelRecording}
              onTogglePlayback={togglePlayback}
              onSave={saveRecording}
            />
          </Animated.View>
        )}

        {/* Emoji Card with integrated Text Input */}
        <Animated.View
          style={{
            transform: [{ translateY: inputSlideAnim }],
          }}
        >
          <EmojiCard
            onEmojiPress={handleSendEmoji}
            disabled={loading}
            entry={entry}
            onChangeText={setEntry}
            onSendEntry={handleSendEntry}
            loading={loading}
          />
        </Animated.View>
      </Pressable>

      <Snackbar
        visible={snackbarVisible}
        onDismiss={() => setSnackbarVisible(false)}
        duration={3000}
        style={styles.snackbar}
      >
        {snackbarMessage}
      </Snackbar>
    </>
  );
}

const createStyles = (theme: MD3Theme) =>
  StyleSheet.create({
    xpContainer: {
      alignItems: 'center',
      marginBottom: 24,
    },
    xpDisplay: {
      textAlign: 'center',
      marginBottom: 4,
      fontWeight: 'bold',
      color: theme.colors.primary,
      fontSize: 18,
    },
    xpSubDisplay: {
      textAlign: 'center',
      color: theme.colors.onSurfaceVariant,
      fontSize: 14,
    },
    charCount: {
      textAlign: 'right',
      fontSize: 12,
      marginTop: 4,
      marginBottom: 20,
      color: theme.colors.onSurfaceVariant,
    },
    charCountError: {
      color: theme.colors.error,
      fontWeight: 'bold',
    },
    backgroundFace: {
      fontSize: 100,
      color: theme.colors.tertiary,
      alignSelf: 'center',
      opacity: 1,
    },
    backgroundFaceContainer: {
      marginBottom: 30,
    },
    loadingOverlay: {
      position: 'absolute',
      left: 0,
      right: 0,
      top: 0,
      bottom: 0,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: 'rgba(77, 187, 142, 0.1)',
      zIndex: 1000,
    },
    container: {
      flex: 1,
      padding: 20,
      backgroundColor: theme.colors.background,
      justifyContent: 'flex-start',
    },
    titleContainer: {
      position: 'absolute',
      bottom: 380,
      left: 0,
      right: 0,
      zIndex: 10,
    },
    title: {
      textAlign: 'center',
      fontSize: 32,
      fontWeight: '900',
      color: '#4abb8e',
      letterSpacing: 0.5,
      fontFamily: 'System',
    },
    fullScreenTextInput: {
      fontSize: 16,
      borderRadius: 10,
      position: 'absolute',
      backgroundColor: theme.colors.background,
      left: 0,
      right: 0,
      top: 0,
      bottom: 0,
      zIndex: 1000,
    },
    textInput: {
      marginBottom: 24,
      minHeight: 120,
      fontSize: 16,
      borderRadius: 10,
      backgroundColor: 'white',
    },
    micContainer: {
      alignItems: 'center',
      marginBottom: 0,
      marginTop: 0,
    },
    micWrapper: {
      alignItems: 'center',
      justifyContent: 'center',
      width: 80,
      height: 80,
    },
    micButton: {
      backgroundColor: 'white',
      borderRadius: 50,
      width: 80,
      height: 80,
      justifyContent: 'center',
      alignItems: 'center',
      elevation: 2,
      shadowColor: theme.colors.outline,
      shadowOffset: {
        width: 0,
        height: 2,
      },
      shadowOpacity: 0.15,
      shadowRadius: 3.84,
    },
    micButtonActive: {
      backgroundColor: theme.colors.error,
    },
    snackbar: {
      bottom: 20,
      backgroundColor: theme.colors.inverseSurface,
    },
    contentContainer: {
      flex: 1,
    },
    actionButtonsContainer: {
      flexDirection: 'row',
      justifyContent: 'center',
      alignItems: 'flex-start',
      paddingVertical: 16,
      gap: 30,
    },
    recordingControlsContainer: {
      justifyContent: 'center',
      alignItems: 'center',
      paddingVertical: 16,
    },
    textButton: {
      backgroundColor: theme.colors.primary,
      borderRadius: 10,
      elevation: 2,
      shadowColor: theme.colors.outline,
      shadowOffset: {
        width: 0,
        height: 2,
      },
      shadowOpacity: 0.15,
      shadowRadius: 3.84,
    },
    textButtonContent: {
      paddingHorizontal: 24,
      paddingVertical: 12,
      minHeight: 50,
    },
    textButtonLabel: {
      fontSize: 16,
      fontWeight: '600',
      color: theme.colors.onPrimary,
    },
    smallButton: {
      borderRadius: 8,
      marginHorizontal: 4,
      elevation: 2,
      shadowColor: theme.colors.outline,
      shadowOffset: {
        width: 0,
        height: 2,
      },
      shadowOpacity: 0.15,
      shadowRadius: 3.84,
    },
    smallButtonContent: {
      paddingHorizontal: 16,
      paddingVertical: 8,
      minHeight: 40,
    },
    smallButtonLabel: {
      fontSize: 14,
      fontWeight: '500',
    },
    buttonWithLabel: {
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'flex-start',
    },
    labelContainer: {
      alignItems: 'flex-start',
      alignSelf: 'flex-start',
      marginTop: 8,
    },
    buttonLabel: {
      fontSize: 14,
      fontWeight: '500',
      color: theme.colors.onBackground,
      textAlign: 'left',
      lineHeight: 16,
      marginTop: 4,
    },
    summaryButton: {
      backgroundColor: theme.colors.primary,
      borderRadius: 10,
      width: 80,
      height: 80,
      flexDirection: 'row',
      justifyContent: 'center',
      alignItems: 'center',
      elevation: 2,
      shadowColor: theme.colors.outline,
      shadowOffset: {
        width: 0,
        height: 2,
      },
      shadowOpacity: 0.15,
      shadowRadius: 3.84,
    },
    summaryIcon: {
      margin: 0,
    },
    summaryButtonText: {
      color: theme.colors.onPrimary,
      fontSize: 12,
      fontWeight: 'bold',
    },
    squareMicButton: {
      backgroundColor: 'white',
      borderRadius: 40,
      width: 80,
      height: 80,
      justifyContent: 'center',
      alignItems: 'center',
      elevation: 6,
      shadowColor: '#000000',
      shadowOffset: {
        width: 0,
        height: 3,
      },
      shadowOpacity: 0.3,
      shadowRadius: 6,
    },
    customButton: {
      backgroundColor: 'transparent',
      borderWidth: 2,
      borderColor: theme.colors.primary,
      borderRadius: 10,
      elevation: 2,
      shadowColor: theme.colors.outline,
      shadowOffset: {
        width: 0,
        height: 2,
      },
      shadowOpacity: 0.15,
      shadowRadius: 3.84,
      paddingHorizontal: 16,
      paddingVertical: 12,
      width: 160,
      height: 60,
      alignItems: 'center',
      justifyContent: 'center',
      flexDirection: 'row',
    },
    customButtonText: {
      fontSize: 14,
      fontWeight: '600',
      color: theme.colors.primary,
      textAlign: 'left',
      marginLeft: 8,
      lineHeight: 16,
    },
  });
