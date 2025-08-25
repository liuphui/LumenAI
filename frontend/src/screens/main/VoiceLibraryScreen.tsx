import React, { useState } from 'react';
import { View, StyleSheet, ScrollView, Animated } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Title, Card, Text, useTheme, MD3Theme, ActivityIndicator, IconButton, Divider, ProgressBar } from 'react-native-paper';
import { Recording } from '../../context/AudioContext';
import { MaterialIcons } from '@expo/vector-icons';
import { Audio } from 'expo-av';
import { useAuth } from '../../context/AuthContext';
import { useAudio } from '../../context/AudioContext';
import { aiService } from '../../services/api/aiService';

export default function VoiceLibraryScreen() {
  const theme = useTheme();
  const styles = createStyles(theme);
  const { user } = useAuth();
  const { recordings, setRecordings } = useAudio();
  const [loading, setLoading] = useState(true);
  const [playingId, setPlayingId] = useState<string | null>(null);
  const [progress, setProgress] = useState<{ [key: string]: number }>({});

  useFocusEffect(
    React.useCallback(() => {
      setLoading(true);
      loadRecordings();

      return () => {
        // Cleanup existing sounds and blob URLs
        recordings.forEach(async (rec) => {
          if (rec.sound) {
            await rec.sound.unloadAsync();
          }
          if (rec.blobUrl) {
            URL.revokeObjectURL(rec.blobUrl);
          }
        });
      };
    }, [user?.uid]) // Only recreate callback if user ID changes
  );

  const formatDateGroup = (date: Date): string => {
    const today = new Date();
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);

    const messageDate = new Date(date.getFullYear(), date.getMonth(), date.getDate());
    const todayDate = new Date(today.getFullYear(), today.getMonth(), today.getDate());
    const yesterdayDate = new Date(yesterday.getFullYear(), yesterday.getMonth(), yesterday.getDate());

    if (messageDate.getTime() === todayDate.getTime()) {
      return 'Today';
    } else if (messageDate.getTime() === yesterdayDate.getTime()) {
      return 'Yesterday';
    } else {
      return date.toLocaleDateString('en-US', {
        weekday: 'long',
        month: 'short',
        day: 'numeric',
      });
    }
  };

  const formatTime = (timestamp: string): string => {
    try {
      const date = new Date(timestamp);
      return date.toLocaleTimeString('en-US', {
        hour: 'numeric',
        minute: '2-digit',
        hour12: true,
      });
    } catch (error) {
      return timestamp;
    }
  };

  const groupRecordingsByDate = (recordings: Recording[]): { [key: string]: Recording[] } => {
    return recordings.reduce((groups, recording) => {
      const date = new Date(recording.timestamp);
      const dateKey = formatDateGroup(date);
      if (!groups[dateKey]) {
        groups[dateKey] = [];
      }
      groups[dateKey].push(recording);
      return groups;
    }, {} as { [key: string]: Recording[] });
  };

  const loadRecordings = async () => {
    if (!user?.uid) return;
    
    try {
      const fetchedRecordings = await aiService.getAudioRecordings(user.uid);
      // Convert and sort recordings
      const sorted = fetchedRecordings
        .map(rec => ({
          id: rec.id,
          timestamp: rec.timestamp,
          text: rec.text,
          audioData: rec.audioData,
        }))
        .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
      
      setRecordings(sorted);
    } catch (error) {
      console.error('Error loading recordings:', error);
    } finally {
      setLoading(false);
    }
  };

  const handlePlayPause = async (recording: (typeof recordings)[0]) => {
    try {
      if (playingId === recording.id) {
        // Stop current recording
        if (recording.sound) {
          await recording.sound.stopAsync();
          await recording.sound.unloadAsync();
        }
        if (recording.blobUrl) {
          URL.revokeObjectURL(recording.blobUrl);
        }
        setPlayingId(null);
        const updatedRecordings = recordings.map(rec => 
          rec.id === recording.id ? { ...rec, sound: undefined, blobUrl: undefined } : rec
        );
        setRecordings(updatedRecordings);
      } else {
        // Stop any currently playing recording
        if (playingId) {
          const currentPlaying = recordings.find(rec => rec.id === playingId);
          if (currentPlaying?.sound) {
            await currentPlaying.sound.stopAsync();
            await currentPlaying.sound.unloadAsync();
          }
          if (currentPlaying?.blobUrl) {
            URL.revokeObjectURL(currentPlaying.blobUrl);
          }
          if (currentPlaying) {
            setProgress(prev => ({...prev, [currentPlaying.id]: 0}));
          }
        }

        // Create Blob from base64
        const response = await fetch(`data:audio/m4a;base64,${recording.audioData}`);
        const blob = await response.blob();
        const blobUrl = URL.createObjectURL(blob);

        // Create and play sound
        const { sound } = await Audio.Sound.createAsync(
          { uri: blobUrl },
          { shouldPlay: true, progressUpdateIntervalMillis: 16 }
        );
        
        // Set initial progress state to indeterminate while loading
        setProgress(prev => ({...prev, [recording.id]: -1}));
        
        sound.setOnPlaybackStatusUpdate((status: any) => {
          if (status.didJustFinish) {
            setPlayingId(null);
            setProgress(prev => ({...prev, [recording.id]: 0}));
            const updatedRecordings = recordings.map(rec => {
              if (rec.id === recording.id) {
                if (rec.blobUrl) {
                  URL.revokeObjectURL(rec.blobUrl);
                }
                return { ...rec, sound: undefined, blobUrl: undefined };
              }
              return rec;
            });
            setRecordings(updatedRecordings);
          } else if (status.isPlaying) {
            const newProgress = status.positionMillis / status.durationMillis;
            setProgress(prev => ({...prev, [recording.id]: newProgress}));
          }
        });

        await sound.playAsync();
        setPlayingId(recording.id);
        
        const updatedRecordings = recordings.map(rec => 
          rec.id === recording.id ? { ...rec, sound, blobUrl } : rec
        );
        setRecordings(updatedRecordings);
      }
    } catch (error) {
      console.error('Error playing/pausing recording:', error);
    }
  };

  const renderRecordingCard = (recording: Recording) => (
    <Card key={recording.id} style={styles.recordingCard} mode="outlined">
      <Card.Content style={styles.cardContent}>
        <View style={styles.recordingHeader}>
          <MaterialIcons name="music-note" size={16} color={theme.colors.primary} />
          <Text style={styles.timeText}>{formatTime(recording.timestamp)}</Text>
        </View>
        <Text style={styles.messageText}>{recording.text}</Text>
        <Card style={styles.playControlCard} mode="outlined">
          <View style={styles.playButtonContainer}>
            <IconButton 
              icon={playingId === recording.id ? 'pause' : 'play'}
              size={24}
              onPress={() => handlePlayPause(recording)}
              style={styles.playButton}
            />
            <View style={styles.progressBarContainer}>
              <ProgressBar
                progress={progress[recording.id] === -1 ? undefined : progress[recording.id] || 0}
                style={[styles.progressBar, progress[recording.id] === -1 && styles.progressBarLoading]}
                color={theme.colors.primaryContainer}
              />
            </View>
          </View>
        </Card>
      </Card.Content>
    </Card>
  );

  const renderDateGroup = (dateKey: string, dateRecordings: Recording[]) => (
    <View key={dateKey} style={styles.dateGroup}>
      <View style={styles.dateHeader}>
        <Divider style={styles.dateDivider} />
        <Text style={styles.dateText}>{dateKey}</Text>
        <Divider style={styles.dateDivider} />
      </View>
      {dateRecordings.map(renderRecordingCard)}
    </View>
  );

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={theme.colors.primary} />
      </View>
    );
  }

  if (!loading && recordings.length === 0) {
    return (
      <View style={styles.container}>
        <Card style={styles.card}>
          <Card.Content style={styles.cardContent}>
            <MaterialIcons
              name="library-music"
              size={64}
              color={theme.colors.primary}
              style={styles.icon}
            />
            <Title style={styles.title}>No Recordings Yet</Title>
            <Text style={styles.description}>
              Your voice recordings will appear here once you create them.
            </Text>
          </Card.Content>
        </Card>
      </View>
    );
  }

  const groupedRecordings = groupRecordingsByDate(recordings);

  return (
    <View style={styles.container}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        {Object.entries(groupedRecordings).map(([dateKey, dateRecordings]) =>
          renderDateGroup(dateKey, dateRecordings)
        )}
      </ScrollView>
    </View>
  );
}

const createStyles = (theme: MD3Theme) =>
  StyleSheet.create({
    scrollContent: {
      paddingBottom: 16,
      paddingTop: 8,
    },
    dateGroup: {
      marginBottom: 16,
    },
    dateHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      marginHorizontal: 16,
      marginBottom: 8,
    },
    dateDivider: {
      flex: 1,
      backgroundColor: '#E0E0E0',
    },
    dateText: {
      fontSize: 12,
      fontWeight: '600',
      color: theme.colors.onSurfaceVariant,
      paddingHorizontal: 12,
      textTransform: 'uppercase',
    },
    container: {
      flex: 1,
      backgroundColor: theme.colors.surfaceVariant,
    },
    loadingContainer: {
      flex: 1,
      backgroundColor: theme.colors.surfaceVariant,
      justifyContent: 'center',
      alignItems: 'center',
    },
    card: {
      elevation: 4,
      backgroundColor: theme.colors.surface,
    },
    cardContent: {
      alignItems: 'flex-start',
      padding: 24,
      paddingLeft: 16,
    },
    icon: {
      marginBottom: 16,
      alignSelf: 'flex-start',
      marginLeft: -4,
    },
    title: {
      color: theme.colors.primary,
      marginBottom: 16,
      textAlign: 'left',
    },
    description: {
      textAlign: 'left',
      color: theme.colors.onSurfaceVariant,
      lineHeight: 24,
    },
    listContent: {
      paddingBottom: 16,
    },
    recordingCard: {
      marginHorizontal: 16,
      marginBottom: 8,
      backgroundColor: theme.colors.surface,
      elevation: 2,
      borderLeftWidth: 3,
      borderLeftColor: theme.colors.primary,
    },
    recordingHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      marginBottom: 6,
    },
    timeText: {
      fontSize: 11,
      color: theme.colors.onSurfaceVariant,
      marginLeft: 6,
      fontWeight: '500',
    },
    messageText: {
      fontSize: 15,
      lineHeight: 20,
      color: theme.colors.onSurface,
      marginBottom: 8,
    },
    playControlCard: {
      width: '50%',
      backgroundColor: theme.colors.surface,
      marginTop: 8,
      elevation: 2,
      borderRadius: 8,
      borderColor: `${theme.colors.outline}20`,
    },
    playButtonContainer: {
      flexDirection: 'row',
      justifyContent: 'flex-start',
      alignItems: 'center',
      padding: 4,
    },
    playButton: {
      margin: -8,
      marginTop: -4,
      marginRight: 0,
    },
    progressBarContainer: {
      flex: 1,
      marginLeft: 4,
      marginRight: 8,
      justifyContent: 'center',
    },
    progressBar: {
      height: 6,
      borderRadius: 3,
      overflow: 'hidden',
      backgroundColor: `rgba(0, 0, 0, 0.2)`,
    },
    progressBarLoading: {
      height: 6,
      borderRadius: 3,
      backgroundColor: `rgba(0, 0, 0, 0.2)`,
    },
    transcription: {
      color: theme.colors.onSurfaceVariant,
    },
  });
