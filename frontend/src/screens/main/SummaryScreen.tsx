import React, { useState, useCallback } from 'react';
import {
  View, StyleSheet, ScrollView, Animated,
  TouchableWithoutFeedback, Easing,
} from 'react-native';
import {
  Card, Title, Text, ActivityIndicator, useTheme,
} from 'react-native-paper';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import { aiService } from '../../services/api/aiService';
import { useAuth } from '../../context/AuthContext';

// Interfaces from API
interface Message {
  timestamp: string;
  mood: string;
  text: string;
  tip: string;
  collapsed: boolean;
}

interface MoodDuration {
  mood: string;
  duration: string;
  percentage: number;
}

interface TimeSlot {
  start_time: string;
  end_time: string;
  messages: Message[];
  total_entries: number;
  mood_summary: MoodDuration[];
  duration_tip: string | null;
}

interface TimeChunk {
  chunk_start: string;
  chunk_end: string;
  time_slots: TimeSlot[];
  entries_count: number;
  mood_summary: MoodDuration[];
  duration_tip: string | null;
}

interface ChunkSectionProps {
  chunk: TimeChunk;
  isExpanded: boolean;
  onToggle: () => void;
}

interface SummaryResponse {
  time_chunks: TimeChunk[];
}

const getMoodEmoji = (mood: string): string => {
  switch (mood.toLowerCase()) {
    case 'happy': return '😊';
    case 'sad': return '😢';
    case 'neutral': return '😐';
    case 'excited': return '🤗';
    case 'anxious': return '😰';
    case 'tired': return '😴';
    case 'angry': return '😠';
    case 'calm': return '😌';
    case 'frustrated': return '😤';
    case 'energetic': return '⚡';
    default: return '🤔';
  }
};

const getMoodColor = (mood: string): string => {
  switch (mood.toLowerCase()) {
    case 'happy': return '#2ECC71';     // Emerald Green
    case 'sad': return '#3498DB';       // Bright Blue
    case 'neutral': return '#95A5A6';    // Cool Gray
    case 'excited': return '#F1C40F';    // Bright Yellow
    case 'anxious': return '#E67E22';    // Carrot Orange
    case 'tired': return '#9B59B6';      // Amethyst Purple
    case 'angry': return '#E74C3C';      // Bright Red
    case 'calm': return '#1ABC9C';       // Turquoise
    case 'frustrated': return '#FF4081';  // Pink Rose
    case 'energetic': return '#FFA000';   // Vivid Amber
    default: return '#607D8B';           // Blue Gray
  }
};

const MoodSummaryTimeline: React.FC<{ moodSummary: MoodDuration[] }> = ({ moodSummary = [] }) => {
  const validMoodSummary = Array.isArray(moodSummary) ? moodSummary : [];

  return (
    <View style={styles.moodTimeline}>
      {validMoodSummary.map((mood, index) => (
        <View
          key={`${mood.mood}-${index}`}
          style={[
            styles.moodDurationBar,
            {
              width: `${mood.percentage || 0}%`,
              backgroundColor: getMoodColor(mood.mood),
            }
          ]}
        >
          {(mood.percentage > 15 && mood.duration) && (
            <Text style={styles.moodDurationText}>
              {mood.duration}
            </Text>
          )}
        </View>
      ))}
    </View>
  );
};

const MoodLegend: React.FC<{ moods: MoodDuration[] }> = ({ moods }) => (
  <View style={styles.moodLegend}>
    {moods.map((mood, index) => (
      <View key={index} style={styles.moodLegendItem}>
        <Text style={styles.moodEmoji}>{getMoodEmoji(mood.mood)}</Text>
        <View style={[styles.moodColorSwatch, { backgroundColor: getMoodColor(mood.mood) }]} />
        <Text style={styles.moodDurationLegend}>
          {`${mood.mood}: ${mood.duration}`}
        </Text>
      </View>
    ))}
  </View>
);

const DurationTip: React.FC<{ tip: string }> = ({ tip }) => {
  // Split content into sections
  const sections = tip.split('\n\n');
  const summaryPoints = sections[0]?.split('\n').slice(1) || [];
  const tips = sections[1]?.split('\n').slice(1) || [];
  
  return (
    <View style={styles.durationTip}>
      <View style={styles.durationTipContent}>
        <View style={styles.durationTipHeader}>
          <Text style={styles.durationTipIcon}>⏱️</Text>
          <Text style={styles.durationTipLabel}>Pattern Analysis</Text>
        </View>
        <View style={styles.durationTipSection}>
          <Text style={styles.durationTipSectionTitle}>Overall Mood Summary:</Text>
          {summaryPoints.map((point, index) => (
            <View key={index} style={styles.durationTipPoint}>
              <Text style={styles.durationTipBullet}>•</Text>
              <Text style={styles.durationTipText}>{point.trim()}</Text>
            </View>
          ))}
        </View>
        {tips.length > 0 && (
          <View style={styles.durationTipSection}>
            <Text style={styles.durationTipSectionTitle}>Tips:</Text>
            {tips.map((tip, index) => (
              <View key={index} style={styles.durationTipPoint}>
                <Text style={styles.durationTipBullet}>•</Text>
                <Text style={styles.durationTipText}>{tip.trim()}</Text>
              </View>
            ))}
          </View>
        )}
      </View>
    </View>
  );
};

const MessageList: React.FC<{ messages: Message[] }> = ({ messages }) => (
  <View style={styles.messageList}>
    {messages.map((message, index) => (
      <Card key={index} style={styles.messageCard}>
        <Card.Content>
          <View style={styles.messageHeader}>
            <View style={styles.timeContainer}>
              <Text style={styles.messageEmoji}>{getMoodEmoji(message.mood)}</Text>
              <Text style={styles.messageTime}>
                {new Date(message.timestamp).toLocaleTimeString('en-US', {
                  hour: '2-digit',
                  minute: '2-digit'
                })}
              </Text>
            </View>
            <View style={styles.moodContainer}>
              <Text style={styles.messageMood}>{message.mood}</Text>
            </View>
          </View>
          <Text style={styles.messageText}>{message.text}</Text>
          <Text style={styles.messageTip}>{message.tip}</Text>
        </Card.Content>
      </Card>
    ))}
  </View>
);

// Timeline Components

const ChunkSection = ({ chunk, isExpanded, onToggle }: ChunkSectionProps) => {
  const rotateAnim = useState(new Animated.Value(0))[0];

  React.useEffect(() => {
    Animated.timing(rotateAnim, {
      toValue: isExpanded ? 1 : 0,
      duration: 200,
      easing: Easing.inOut(Easing.cubic),
      useNativeDriver: true,
    }).start();
  }, [isExpanded]);

  const rotation = rotateAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '180deg'],
  });

  return (
    <View style={styles.chunkContainer}>
      <TouchableWithoutFeedback onPress={onToggle}>
        <View style={styles.chunkHeader}>
          <Text style={styles.timeRangeText}>{`${chunk.chunk_start} - ${chunk.chunk_end}`}</Text>
          <View style={styles.chunkHeaderRight}>
            <Text style={styles.entriesCount}>{`${chunk.entries_count} entries`}</Text>
            <Animated.View style={[styles.chevronIcon, { transform: [{ rotate: rotation }] }]}>
              <Ionicons name="chevron-down" size={20} color="#666" />
            </Animated.View>
          </View>
        </View>
      </TouchableWithoutFeedback>

      {isExpanded && (
        <View style={styles.chunkContent}>
          {(chunk as TimeChunk).mood_summary && (
            <>
              <MoodSummaryTimeline moodSummary={(chunk as TimeChunk).mood_summary} />
              {(chunk as TimeChunk).duration_tip && (
                <DurationTip tip={(chunk as TimeChunk).duration_tip!} />
              )}
              <MoodLegend moods={(chunk as TimeChunk).mood_summary} />
            </>
          )}
          {chunk.time_slots.map((slot, index) => (
            <TimeSlotSection key={index} slot={slot} />
          ))}
        </View>
      )}
    </View>
  );
};

const TimeSlotSection: React.FC<{ slot: TimeSlot }> = ({ slot }) => {
  const [isExpanded, setIsExpanded] = useState(false);
  const [animation] = useState(new Animated.Value(0));
  const [contentHeight, setContentHeight] = useState(0);

  const toggleExpanded = useCallback(() => {
    const toValue = isExpanded ? 0 : 1;
    setIsExpanded(!isExpanded);

    Animated.timing(animation, {
      toValue,
      duration: 250,
      useNativeDriver: false,
      easing: Easing.inOut(Easing.cubic),
    }).start();
  }, [isExpanded]);

  const animatedHeight = animation.interpolate({
    inputRange: [0, 1],
    outputRange: [0, contentHeight],
  });

  return (
    <View style={styles.timeSlotContainer}>
      <TouchableWithoutFeedback onPress={toggleExpanded}>
        <View style={styles.timeSlotHeader}>
          <Text style={styles.timeSlotTitle}>{`${slot.start_time} - ${slot.end_time}`}</Text>
          <Animated.View
            style={[
              styles.chevronIcon,
              {
                transform: [
                  {
                    rotate: animation.interpolate({
                      inputRange: [0, 1],
                      outputRange: ['0deg', '180deg'],
                    }),
                  },
                ],
              },
            ]}
          >
            <Ionicons name="chevron-down" size={20} color="#666" />
          </Animated.View>
        </View>
      </TouchableWithoutFeedback>

      <Animated.View
        style={[
          styles.timeSlotContent,
          {
            height: animatedHeight,
            opacity: animation,
            overflow: 'hidden',
          },
        ]}
      >
        <View onLayout={(event) => setContentHeight(event.nativeEvent.layout.height)}>
          <MessageList messages={slot.messages} />
        </View>
      </Animated.View>
    </View>
  );
};

export default function SummaryScreen() {
  const theme = useTheme();
  const { user } = useAuth();
  const [moodData, setMoodData] = useState<SummaryResponse>({ time_chunks: [] });
  const [loading, setLoading] = useState(true);
  const [isOfflineMode, setIsOfflineMode] = useState(false);
  const [expandedChunk, setExpandedChunk] = useState<string | null>(null);

  const loadSummary = useCallback(async () => {
    if (!user?.uid) {
      setLoading(false);
      return;
    }

    setLoading(true);
    try {
      const response = await aiService.getMoodSummary(user.uid);
      if (!response?.time_chunks) {
        throw new Error('Invalid response format');
      }

      setMoodData({
        time_chunks: response.time_chunks.map(chunk => ({
          chunk_start: chunk.chunk_start,
          chunk_end: chunk.chunk_end,
          time_slots: chunk.time_slots.map(slot => ({
            start_time: slot.start_time,
            end_time: slot.end_time,
            messages: slot.messages || [],
            total_entries: slot.messages?.length || 0,
            mood_summary: slot.mood_summary || [],
            duration_tip: slot.duration_tip || null
          })),
          entries_count: chunk.entries_count,
          mood_summary: chunk.mood_summary || [],
          duration_tip: chunk.duration_tip || null
        }))
      });
      setIsOfflineMode(false);
    } catch (error) {
      setMoodData({ time_chunks: [] });
      setIsOfflineMode(true);
    } finally {
      setLoading(false);
    }
  }, [user?.uid]);

  useFocusEffect(useCallback(() => {
    loadSummary();
  }, [loadSummary]));

  if (loading) {
    return (
      <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
        <ActivityIndicator size="large" color="#6200ea" />
        <Text style={styles.loadingText}>Loading summary...</Text>
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
      <View style={styles.header}>
        <Title style={styles.title}>Summary Report</Title>
        <Text style={styles.subtitle}>
          {isOfflineMode ? 'Offline - Showing cached data' : 'Latest mood analysis and insights'}
        </Text>
      </View>

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {moodData.time_chunks.map((chunk) => (
          <ChunkSection
            key={chunk.chunk_start}
            chunk={chunk}
            isExpanded={expandedChunk === chunk.chunk_start}
            onToggle={() => setExpandedChunk(
              expandedChunk === chunk.chunk_start ? null : chunk.chunk_start
            )}
          />
        ))}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  moodLegend: {
    marginTop: 8,
    marginBottom: 16,
    backgroundColor: '#ffffff',
    borderRadius: 8,
    padding: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 2,
  },
  moodLegendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: 4,
  },
  moodEmoji: {
    fontSize: 16,
    marginRight: 8,
  },
  moodColorSwatch: {
    width: 16,
    height: 16,
    borderRadius: 4,
    marginRight: 8,
  },
  moodDurationLegend: {
    fontSize: 14,
    color: '#4A5568',
    textTransform: 'capitalize',
  },
  container: {
    flex: 1,
    padding: 16,
  },
  header: {
    alignItems: 'center',
    marginBottom: 24,
    marginTop: 20,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#2D2D2D',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 16,
    color: '#666',
  },
  content: {
    flex: 1,
  },
  loadingText: {
    marginTop: 16,
    fontSize: 16,
    color: '#666',
    textAlign: 'center',
  },
  chunkContainer: {
    marginBottom: 24,
    backgroundColor: '#fff',
    borderRadius: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
  },
  chunkHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  chunkHeaderRight: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  timeRangeText: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#2D3748',
  },
  entriesCount: {
    fontSize: 14,
    color: '#718096',
    marginRight: 8,
  },
  chunkContent: {
    padding: 8,
    paddingVertical: 12,
  },
  timeSlotContainer: {
    marginBottom: 16,
    backgroundColor: '#fff',
    borderRadius: 8,
    overflow: 'hidden',
  },
  timeSlotHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 12,
    backgroundColor: '#f8fafc',
  },
  timeSlotTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#2D3748',
  },
  chevronIcon: {
    width: 24,
    height: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  timeSlotContent: {
    backgroundColor: '#fff',
    paddingHorizontal: 12,
  },
  moodTimeline: {
    height: 40,
    flexDirection: 'row',
    backgroundColor: '#e9ecef',
    borderRadius: 4,
    overflow: 'hidden',
    marginVertical: 8,
  },
  moodDurationBar: {
    height: '100%',
    justifyContent: 'center',
    paddingHorizontal: 6,
  },
  moodDurationText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '500',
  },
  durationTip: {
    backgroundColor: '#fff3cd',
    borderRadius: 12,
    marginVertical: 16,
    marginHorizontal: 8,
  },
  durationTipContent: {
    padding: 20,
  },
  durationTipHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(133, 100, 4, 0.2)',
    marginBottom: 16,
  },
  durationTipIcon: {
    fontSize: 20,
    marginRight: 12,
  },
  durationTipLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: '#856404',
  },
  durationTipSection: {
    marginBottom: 16,
  },
  durationTipSectionTitle: {
    fontSize: 15,
    fontWeight: '600',
    color: '#856404',
    marginBottom: 12,
  },
  durationTipPoint: {
    flexDirection: 'row',
    paddingLeft: 4,
    marginBottom: 8,
  },
  durationTipBullet: {
    fontSize: 15,
    color: '#856404',
    marginRight: 8,
    lineHeight: 24,
  },
  durationTipText: {
    flex: 1,
    fontSize: 15,
    color: '#856404',
    lineHeight: 24,
  },
  messageList: {
    marginTop: 8,
  },
  messageCard: {
    marginBottom: 8,
    elevation: 1,
  },
  messageHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  timeContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  messageTime: {
    fontSize: 12,
    color: '#666',
  },
  moodContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  messageEmoji: {
    fontSize: 14,
  },
  messageMood: {
    fontSize: 12,
    color: '#666',
    fontStyle: 'italic',
    textTransform: 'capitalize',
  },
  messageText: {
    fontSize: 14,
    marginBottom: 8,
  },
  messageTip: {
    fontSize: 13,
    color: '#666',
    fontStyle: 'italic',
  }
});
