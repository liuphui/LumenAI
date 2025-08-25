import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Dimensions,
  Modal,
  RefreshControl,
} from 'react-native';
import {
  Title,
  Text,
  Card,
  IconButton,
  Button,
  Divider,
  ActivityIndicator,
  useTheme,
  MD3Theme,
} from 'react-native-paper';
import { MaterialIcons } from '@expo/vector-icons';
import Svg, { Line, Circle, Polyline, Text as SvgText } from 'react-native-svg';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { aiService } from '../../services/api/aiService';
import {
  summaryService,
  LocalSummary,
} from '../../services/database/summaryService';
import FloatingActionButton from '../../components/FloatingActionButton';
import { RootStackParamList } from '../../types/navigation';
import { useAuth } from '../../context/AuthContext';
import { progressTracker } from '../../services/gamification/progressTracker';

interface MoodData {
  date: string;
  day: string;
  happy: number;
  stress: number;
  angry: number;
}

type MoodType = 'happy' | 'stress' | 'angry';

type NavigationProp = NativeStackNavigationProp<RootStackParamList, 'History'>;

interface Entry {
  id: string;
  text: string;
  timestamp: string;
  created_at: string;
}

interface GroupedMessages {
  [key: string]: Entry[];
}

const chartHeight = 200;

export default function HistoryScreen() {
  const theme = useTheme();
  const styles = createStyles(theme);
  const navigation = useNavigation<NavigationProp>();
  const { user } = useAuth();

  // Mood tracking state
  const [selectedMood, setSelectedMood] = useState<MoodType>('happy');
  const [currentWeekOffset, setCurrentWeekOffset] = useState(0); // 0 = current week, -1 = last week, etc.
  const [showCalendar, setShowCalendar] = useState(false);
  const [calendarDate, setCalendarDate] = useState(new Date());

  // Message history state
  const [messages, setMessages] = useState<Entry[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  // Historical summaries state
  const [historicalSummaries, setHistoricalSummaries] = useState<{
    [date: string]: LocalSummary[];
  }>({});
  const [summaryDates, setSummaryDates] = useState<string[]>([]);

  // Calculate mood scores based on summary data
  const calculateMoodScores = (
    summaries: LocalSummary[],
    moodType: MoodType
  ): number => {
    // For happiness, start at 10 if no entries, otherwise use normal logic
    if (moodType === 'happy' && summaries.length === 0) return 10;
    if (summaries.length === 0) return 0;

    let score = 5; // Start with neutral score (middle of 1-10 scale)

    summaries.forEach((summary) => {
      switch (moodType) {
        case 'happy':
          if (summary.mood === 'happy') score += 2;
          else if (summary.mood === 'sad') score -= 2;
          // regular/neutral doesn't change the score much
          break;
        case 'stress':
          if (summary.mood === 'sad')
            score += 2; // sad mood increases stress
          else if (summary.mood === 'happy') score -= 1; // happy mood reduces stress
          break;
        case 'angry':
          if (summary.mood === 'sad')
            score += 1; // sad can indicate some anger/frustration
          else if (summary.mood === 'happy') score -= 2; // happy reduces anger
          break;
      }
    });

    // Ensure score stays within 1-10 range
    return Math.max(1, Math.min(10, Math.round(score)));
  };

  // Generate week data based on actual summary data
  const generateWeekData = (weekOffset: number): MoodData[] => {
    const today = new Date();
    const todayStart = new Date(
      today.getFullYear(),
      today.getMonth(),
      today.getDate()
    ); // Normalize to start of day
    const startOfWeek = new Date(today);
    startOfWeek.setDate(today.getDate() - today.getDay() + 1 + weekOffset * 7); // Monday of the target week

    const weekData: MoodData[] = [];
    const dayNames = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

    for (let i = 0; i < 7; i++) {
      const currentDate = new Date(startOfWeek);
      currentDate.setDate(startOfWeek.getDate() + i);
      const currentDateStart = new Date(
        currentDate.getFullYear(),
        currentDate.getMonth(),
        currentDate.getDate()
      );
      const dateKey = currentDate.toISOString().split('T')[0];

      // Only generate mood data for days that have actually occurred (past or today)
      const hasPassed = currentDateStart <= todayStart;

      if (hasPassed) {
        // Get summaries for this specific date
        const daySummaries = historicalSummaries[dateKey] || [];

        weekData.push({
          date: dateKey,
          day: dayNames[i],
          happy: calculateMoodScores(daySummaries, 'happy'),
          stress: calculateMoodScores(daySummaries, 'stress'),
          angry: calculateMoodScores(daySummaries, 'angry'),
        });
      } else {
        // No data for future days
        weekData.push({
          date: dateKey,
          day: dayNames[i],
          happy: 0,
          stress: 0,
          angry: 0,
        });
      }
    }

    return weekData;
  };

  const moodData = generateWeekData(currentWeekOffset);

  // Calculate week date range for display
  const getWeekDateRange = () => {
    const today = new Date();
    const startOfWeek = new Date(today);
    startOfWeek.setDate(
      today.getDate() - today.getDay() + 1 + currentWeekOffset * 7
    );
    const endOfWeek = new Date(startOfWeek);
    endOfWeek.setDate(startOfWeek.getDate() + 6);

    const formatDate = (date: Date) => {
      return date.toLocaleDateString('en-US', {
        day: 'numeric',
        month: 'short',
      });
    };

    return `${formatDate(startOfWeek)} - ${formatDate(endOfWeek)}`;
  };

  const moodConfig = {
    happy: {
      emoji: '😊',
      label: 'Happy',
      color: '#4CAF50',
      scale: ['😢', '😔', '😞', '😐', '🙂', '😊', '😄', '😍', '🤩', '🥳'],
    },
    stress: {
      emoji: '😰',
      label: 'Stress',
      color: '#FF9800',
      scale: ['😌', '🙂', '😐', '😕', '😟', '😰', '😨', '😱', '🤯', '💥'],
      inverted: true, // Lower stress is better
    },
    angry: {
      emoji: '😠',
      label: 'Angry',
      color: '#F44336',
      scale: ['😇', '😊', '😐', '😒', '😤', '😠', '😡', '🤬', '👿', '💢'],
    },
  };

  const getCurrentMoodConfig = () => moodConfig[selectedMood];
  const getCurrentData = () => moodData.map((d) => d[selectedMood]);

  // Calculate week offset from a selected date
  const calculateWeekOffsetFromDate = (selectedDate: Date) => {
    const today = new Date();
    const todayStart = new Date(
      today.getFullYear(),
      today.getMonth(),
      today.getDate()
    );
    const selectedStart = new Date(
      selectedDate.getFullYear(),
      selectedDate.getMonth(),
      selectedDate.getDate()
    );

    // Get Monday of current week
    const currentMonday = new Date(todayStart);
    currentMonday.setDate(todayStart.getDate() - todayStart.getDay() + 1);

    // Get Monday of selected week
    const selectedMonday = new Date(selectedStart);
    selectedMonday.setDate(
      selectedStart.getDate() - selectedStart.getDay() + 1
    );

    // Calculate difference in weeks
    const diffTime = selectedMonday.getTime() - currentMonday.getTime();
    const diffWeeks = Math.floor(diffTime / (1000 * 60 * 60 * 24 * 7));

    return diffWeeks;
  };

  const handleDateSelect = (selectedDate: Date) => {
    const weekOffset = calculateWeekOffsetFromDate(selectedDate);
    setCurrentWeekOffset(weekOffset);
    setShowCalendar(false);
  };

  const renderCalendar = () => {
    const today = new Date();
    const currentMonth = calendarDate.getMonth();
    const currentYear = calendarDate.getFullYear();

    // Get first day of month
    const firstDay = new Date(currentYear, currentMonth, 1);
    const lastDay = new Date(currentYear, currentMonth + 1, 0);

    // Get starting date (Monday of first week)
    const startDate = new Date(firstDay);
    const firstDayOfWeek = firstDay.getDay();
    // Adjust for Monday start (0=Sunday, 1=Monday, etc.)
    const mondayOffset = firstDayOfWeek === 0 ? 6 : firstDayOfWeek - 1;
    startDate.setDate(firstDay.getDate() - mondayOffset);

    const weeks = [];

    // Generate 6 weeks to cover the month
    for (let week = 0; week < 6; week++) {
      const days = [];
      for (let day = 0; day < 7; day++) {
        // Create a proper isolated date for this specific day
        const dayDate = new Date(startDate);
        dayDate.setDate(startDate.getDate() + week * 7 + day);

        const isCurrentMonth = dayDate.getMonth() === currentMonth;
        const isToday = dayDate.toDateString() === today.toDateString();
        const isFuture = dayDate > today;
        const dayNumber = dayDate.getDate();

        // Check if this date would result in a week with data
        const weekOffset = calculateWeekOffsetFromDate(dayDate);
        const hasDataForWeek = weekOffset <= 0; // Only current and past weeks have data

        days.push(
          <TouchableOpacity
            key={`${week}-${day}`}
            style={[
              styles.calendarDay,
              !isCurrentMonth && styles.calendarDayOtherMonth,
              isToday && styles.calendarDayToday,
              (!hasDataForWeek || isFuture) && styles.calendarDayDisabled,
            ]}
            onPress={() => handleDateSelect(new Date(dayDate))}
            disabled={!isCurrentMonth || !hasDataForWeek || isFuture}
          >
            <Text
              style={[
                styles.calendarDayText,
                !isCurrentMonth && styles.calendarDayTextOtherMonth,
                isToday && styles.calendarDayTextToday,
                (!hasDataForWeek || isFuture) && styles.calendarDayTextDisabled,
              ]}
            >
              {dayNumber}
            </Text>
          </TouchableOpacity>
        );
      }

      weeks.push(
        <View key={week} style={styles.calendarWeek}>
          {days}
        </View>
      );
    }

    return weeks;
  };

  const navigateMonth = (direction: number) => {
    const newDate = new Date(calendarDate);
    newDate.setMonth(calendarDate.getMonth() + direction);
    setCalendarDate(newDate);
  };

  const renderCalendarModal = () => (
    <Modal
      visible={showCalendar}
      transparent
      animationType="fade"
      onRequestClose={() => setShowCalendar(false)}
    >
      <View style={styles.modalOverlay}>
        <View style={styles.calendarContainer}>
          <View style={styles.calendarHeader}>
            <IconButton
              icon="chevron-left"
              size={20}
              onPress={() => navigateMonth(-1)}
            />
            <Text style={styles.calendarMonthYear}>
              {calendarDate.toLocaleDateString('en-US', {
                month: 'long',
                year: 'numeric',
              })}
            </Text>
            <IconButton
              icon="chevron-right"
              size={20}
              onPress={() => navigateMonth(1)}
            />
          </View>

          <View style={styles.calendarWeekHeader}>
            {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((day) => (
              <Text key={day} style={styles.calendarWeekDay}>
                {day}
              </Text>
            ))}
          </View>

          <View style={styles.calendarBody}>{renderCalendar()}</View>

          <View style={styles.calendarActions}>
            <Button
              mode="outlined"
              onPress={() => setShowCalendar(false)}
              style={styles.calendarButton}
            >
              Cancel
            </Button>
            <Button
              mode="contained"
              onPress={() => {
                setCurrentWeekOffset(0);
                setShowCalendar(false);
              }}
              style={styles.calendarButton}
            >
              This Week
            </Button>
          </View>
        </View>
      </View>
    </Modal>
  );

  const renderChart = () => {
    const config = getCurrentMoodConfig();
    const data = getCurrentData();
    const maxValue = 10;

    // Get current screen width and calculate responsive chart width
    const { width: currentScreenWidth } = Dimensions.get('window');
    // Add more horizontal padding (40 on each side) to ensure edges are fully visible
    // Calculate chart dimensions
    // Calculate chart dimensions with padding
    const chartDims = {
      width: Math.max(currentScreenWidth - 80, 300),
      padding: {
        horizontal: 40,
        top: 40,
        bottom: 40,
      },
    };
    const effectiveWidth = chartDims.width - chartDims.padding.horizontal * 2;
    const totalHeight =
      chartHeight + chartDims.padding.top + chartDims.padding.bottom;

    // Check if there's any valid data
    const hasData = data.length > 0 && data.some((value) => value && value > 0);

    // Calculate positions - ensure we always have proper spacing
    const stepX =
      data.length > 1 ? effectiveWidth / (data.length - 1) : effectiveWidth / 2;
    const stepY = chartHeight / maxValue;

    // Generate points for the line only if we have data
    const points = hasData
      ? data
          .map((value, index) => {
            const x =
              chartDims.padding.horizontal +
              (data.length === 1 ? effectiveWidth / 2 : index * stepX);
            const y = chartDims.padding.top + (chartHeight - value * stepY);
            return `${x},${y}`;
          })
          .join(' ')
      : '';

    return (
      <View
        style={{
          width: '100%',
          alignItems: 'center',
          overflow: 'visible',
          marginHorizontal: -16,
          marginVertical: 10,
        }}
      >
        <Svg
          width={chartDims.width}
          height={totalHeight + 40}
          viewBox={`0 0 ${chartDims.width} ${totalHeight + 40}`}
          style={{ maxWidth: '100%' }}
        >
          {/* Grid lines */}
          {[2, 4, 6, 8, 10].map((value) => (
            <Line
              key={value}
              x1={chartDims.padding.horizontal}
              y1={chartDims.padding.top + (chartHeight - value * stepY)}
              x2={chartDims.width - chartDims.padding.horizontal}
              y2={chartDims.padding.top + (chartHeight - value * stepY)}
              stroke="#E0E0E0"
              strokeWidth="1"
            />
          ))}

          {/* Y-axis labels */}
          {[2, 4, 6, 8, 10].map((value) => (
            <SvgText
              key={value}
              x={chartDims.padding.horizontal / 2}
              y={chartDims.padding.top + (chartHeight - value * stepY) + 4}
              fontSize="10"
              fill="#666"
              textAnchor="start"
            >
              {value} {/* Remove the emoji display */}
            </SvgText>
          ))}

          {/* X-axis labels */}
          {moodData.map((item, index) => (
            <SvgText
              key={item.day}
              x={
                chartDims.padding.horizontal +
                (data.length === 1 ? effectiveWidth / 2 : index * stepX)
              }
              y={chartDims.padding.top + chartHeight + 15}
              fontSize="10"
              fill="#666"
              textAnchor="middle"
            >
              {item.day}
            </SvgText>
          ))}

          {/* Show "No Data" message if no valid data */}
          {!hasData && (
            <SvgText
              x={chartDims.width / 2}
              y={chartDims.padding.top + chartHeight / 2}
              fontSize="14"
              fill="#999"
              textAnchor="middle"
            >
              No data available for this week
            </SvgText>
          )}

          {/* Main line - only render if we have data */}
          {hasData && data.length > 1 && (
            <Polyline
              points={points}
              fill="none"
              stroke={config.color}
              strokeWidth="2"
              strokeLinecap="round"
            />
          )}

          {/* Data points - only render if we have data */}
          {hasData &&
            data.map((value, index) => (
              <Circle
                key={index}
                cx={
                  chartDims.padding.horizontal +
                  (data.length === 1 ? effectiveWidth / 2 : index * stepX)
                }
                cy={chartDims.padding.top + (chartHeight - value * stepY)}
                r="4"
                fill={config.color}
                stroke="#fff"
                strokeWidth="1"
              />
            ))}
        </Svg>
      </View>
    );
  };

  const renderMoodSelector = () => (
    <View style={styles.moodSelector}>
      {(Object.keys(moodConfig) as MoodType[]).map((mood) => (
        <TouchableOpacity
          key={mood}
          style={[
            styles.moodButton,
            selectedMood === mood && styles.selectedMoodButton,
          ]}
          onPress={() => setSelectedMood(mood)}
        >
          <Text style={styles.moodEmoji}>{moodConfig[mood].emoji}</Text>
          <Text
            style={[
              styles.moodLabel,
              selectedMood === mood && styles.selectedMoodLabel,
            ]}
          >
            {moodConfig[mood].label}
          </Text>
        </TouchableOpacity>
      ))}
    </View>
  );

  const renderTimelineNavigation = () => (
    <Card style={styles.timelineCard}>
      <Card.Content>
        <View style={styles.timelineContainer}>
          <IconButton
            icon="chevron-left"
            size={24}
            iconColor={theme.colors.primary}
            style={styles.navigationButton}
            onPress={() => setCurrentWeekOffset(currentWeekOffset - 1)}
          />

          <TouchableOpacity
            style={styles.dateRangeButton}
            onPress={() => setShowCalendar(true)}
          >
            <Text style={styles.dateRangeText}>{getWeekDateRange()}</Text>
            <Text style={styles.weekIndicator}>
              {currentWeekOffset === 0
                ? 'This Week'
                : currentWeekOffset === -1
                  ? 'Last Week'
                  : currentWeekOffset < -1
                    ? `${Math.abs(currentWeekOffset)} weeks ago`
                    : currentWeekOffset === 1
                      ? 'Next Week'
                      : `${currentWeekOffset} weeks ahead`}
            </Text>
          </TouchableOpacity>

          <IconButton
            icon="chevron-right"
            size={24}
            iconColor={theme.colors.primary}
            style={styles.navigationButton}
            onPress={() => setCurrentWeekOffset(currentWeekOffset + 1)}
            disabled={currentWeekOffset >= 0} // Don't allow future weeks beyond current
          />
        </View>
      </Card.Content>
    </Card>
  );

  // Load historical summaries
  const loadHistoricalSummaries = useCallback(async () => {
    try {
      const dates = await summaryService.getAvailableDates(
        user?.uid || 'guest'
      );
      setSummaryDates(dates);

      // Load recent summaries (last 7 days)
      const recentSummaries = await summaryService.getRecentSummaries(
        user?.uid || 'guest',
        7
      );
      setHistoricalSummaries(recentSummaries);
    } catch (error) {
      console.error('Failed to load historical summaries:', error);
    }
  }, []);

  // Message history functions
  const loadMessages = useCallback(async () => {
    if (!user?.uid) {
      console.error('No authenticated user found');
      setLoading(false);
      return;
    }

    try {
      const entries = await aiService.getEntries(user.uid);
      setMessages(entries);
    } catch (error) {
      console.error('Failed to load messages:', error);
    } finally {
      setLoading(false);
    }
  }, [user?.uid]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await loadMessages();
    setRefreshing(false);
  }, [loadMessages]);

  useEffect(() => {
    loadMessages();
    loadHistoricalSummaries();
    // Track page visit for gamification
    progressTracker.trackPageVisit('history');
  }, [loadMessages, loadHistoricalSummaries]);

  useFocusEffect(
    useCallback(() => {
      loadMessages();
      loadHistoricalSummaries();
      // Track page visit for gamification
      progressTracker.trackPageVisit('history');
    }, [loadMessages, loadHistoricalSummaries])
  );

  // Filter messages for the selected week (using currentWeekOffset)
  const getSelectedWeekMessages = () => {
    if (messages.length === 0) return [];

    const today = new Date();
    const startOfWeek = new Date(today);
    startOfWeek.setDate(
      today.getDate() - today.getDay() + 1 + currentWeekOffset * 7
    ); // Monday of the selected week
    const endOfWeek = new Date(startOfWeek);
    endOfWeek.setDate(startOfWeek.getDate() + 6); // Sunday of the selected week

    return messages.filter((message) => {
      const messageDate = new Date(message.timestamp);
      return messageDate >= startOfWeek && messageDate <= endOfWeek;
    });
  };

  const formatDateGroup = (date: Date): string => {
    const today = new Date();
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);

    const messageDate = new Date(
      date.getFullYear(),
      date.getMonth(),
      date.getDate()
    );
    const todayDate = new Date(
      today.getFullYear(),
      today.getMonth(),
      today.getDate()
    );
    const yesterdayDate = new Date(
      yesterday.getFullYear(),
      yesterday.getMonth(),
      yesterday.getDate()
    );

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

  const groupMessagesByDate = (messages: Entry[]): GroupedMessages => {
    return messages.reduce((groups: GroupedMessages, message) => {
      const messageDate = new Date(message.timestamp);
      const dateKey = formatDateGroup(messageDate);

      if (!groups[dateKey]) {
        groups[dateKey] = [];
      }
      groups[dateKey].push(message);
      return groups;
    }, {});
  };

  const handleSummaryPress = () => {
    navigation.navigate('Summary');
  };

  const renderMessageCard = (entry: Entry) => (
    <Card key={entry.id} style={styles.messageCard} mode="outlined">
      <Card.Content style={styles.cardContent}>
        <View style={styles.messageHeader}>
          <MaterialIcons
            name="chat-bubble"
            size={16}
            color={theme.colors.primary}
          />
          <Text style={styles.timeText}>{formatTime(entry.timestamp)}</Text>
        </View>
        <Text style={styles.messageText}>{entry.text}</Text>
      </Card.Content>
    </Card>
  );

  const renderDateGroup = (dateKey: string, groupMessages: Entry[]) => (
    <View key={dateKey} style={styles.dateGroup}>
      <View style={styles.dateHeader}>
        <Divider style={styles.dateDivider} />
        <Text style={styles.dateText}>{dateKey}</Text>
        <Divider style={styles.dateDivider} />
      </View>
      {groupMessages.map(renderMessageCard)}
    </View>
  );

  const renderMessagesSection = () => {
    const weekMessages = getSelectedWeekMessages();
    const groupedMessages = groupMessagesByDate(weekMessages);

    if (weekMessages.length === 0) {
      return (
        <Card style={styles.messagesCard}>
          <Card.Content>
            <View style={styles.emptyMessagesContainer}>
              <MaterialIcons
                name="message"
                size={48}
                color={theme.colors.outlineVariant}
              />
              <Text style={styles.emptyMessagesTitle}>
                No Messages This Week
              </Text>
              <Text style={styles.emptyMessagesSubtitle}>
                Messages you send will appear here
              </Text>
            </View>
          </Card.Content>
        </Card>
      );
    }

    return (
      <Card style={styles.messagesCard}>
        <Card.Content>
          <View style={styles.messagesHeader}>
            <Text style={styles.messagesTitle}>📝 Weekly Messages</Text>
            <Text style={styles.messagesCount}>
              {weekMessages.length} message
              {weekMessages.length !== 1 ? 's' : ''}
            </Text>
          </View>

          {Object.entries(groupedMessages).map(([dateKey, groupMessages]) =>
            renderDateGroup(dateKey, groupMessages)
          )}
        </Card.Content>
      </Card>
    );
  };

  const getMoodEmoji = (mood: string): string => {
    switch (mood) {
      case 'happy':
        return '😊';
      case 'sad':
        return '😢';
      case 'neutral':
        return '😐';
      case 'excited':
        return '🤗';
      case 'anxious':
        return '😰';
      case 'tired':
        return '😴';
      default:
        return '😐';
    }
  };

  const formatSummaryDate = (dateStr: string): string => {
    const date = new Date(dateStr);
    const today = new Date();
    const yesterday = new Date(today);
    yesterday.setDate(today.getDate() - 1);

    const summaryDate = new Date(
      date.getFullYear(),
      date.getMonth(),
      date.getDate()
    );
    const todayDate = new Date(
      today.getFullYear(),
      today.getMonth(),
      today.getDate()
    );
    const yesterdayDate = new Date(
      yesterday.getFullYear(),
      yesterday.getMonth(),
      yesterday.getDate()
    );

    if (summaryDate.getTime() === todayDate.getTime()) {
      return 'Today';
    } else if (summaryDate.getTime() === yesterdayDate.getTime()) {
      return 'Yesterday';
    } else {
      return date.toLocaleDateString('en-US', {
        weekday: 'long',
        month: 'short',
        day: 'numeric',
      });
    }
  };

  const renderSummaryCard = (summary: LocalSummary) => (
    <Card
      key={`${summary.date}-${summary.timestamp}`}
      style={[styles.summaryCard, getMoodCardStyle(summary.mood)]}
      mode="outlined"
    >
      <Card.Content style={styles.cardContent}>
        <View style={styles.summaryHeader}>
          <Text style={styles.summaryEmoji}>{getMoodEmoji(summary.mood)}</Text>
          <Text style={styles.summaryTimeRange}>
            {summary.timeStart.toString().padStart(2, '0')}:00 -{' '}
            {summary.timeEnd.toString().padStart(2, '0')}:00
          </Text>
        </View>
        <Text style={styles.summaryText}>{summary.text}</Text>
        <View style={styles.tipContainer}>
          <Text style={styles.tipLabel}>💡 Tip:</Text>
          <Text style={styles.tipText}>{summary.tip}</Text>
        </View>
      </Card.Content>
    </Card>
  );

  const getMoodCardStyle = (mood: string) => {
    switch (mood) {
      case 'happy':
        return [styles.summaryCard, styles.happySummaryCard];
      case 'sad':
        return [styles.summaryCard, styles.sadSummaryCard];
      case 'neutral':
        return [styles.summaryCard, styles.regularSummaryCard];
      case 'excited':
        return [styles.summaryCard, styles.excitedSummaryCard];
      case 'anxious':
        return [styles.summaryCard, styles.anxiousSummaryCard];
      case 'tired':
        return [styles.summaryCard, styles.tiredSummaryCard];
      default:
        return [styles.summaryCard, styles.regularSummaryCard];
    }
  };

  const renderHistoricalSummariesSection = () => {
    // Filter summaries for the selected week
    const today = new Date();
    const startOfWeek = new Date(today);
    startOfWeek.setDate(
      today.getDate() - today.getDay() + 1 + currentWeekOffset * 7
    ); // Monday of the selected week
    const endOfWeek = new Date(startOfWeek);
    endOfWeek.setDate(startOfWeek.getDate() + 6); // Sunday of the selected week

    const weekSummaries: { [date: string]: LocalSummary[] } = {};
    let totalSummariesCount = 0;

    Object.entries(historicalSummaries).forEach(([date, summaries]) => {
      const summaryDate = new Date(date);
      if (summaryDate >= startOfWeek && summaryDate <= endOfWeek) {
        weekSummaries[date] = summaries;
        totalSummariesCount += summaries.length;
      }
    });

    const summaryEntries = Object.entries(weekSummaries);

    if (summaryEntries.length === 0) {
      return (
        <Card style={styles.summariesCard}>
          <Card.Content>
            <View style={styles.emptySummariesContainer}>
              <MaterialIcons
                name="analytics"
                size={48}
                color={theme.colors.outlineVariant}
              />
              <Text style={styles.emptySummariesTitle}>
                No Summaries This Week
              </Text>
              <Text style={styles.emptySummariesSubtitle}>
                Summary reports for this week will appear here
              </Text>
            </View>
          </Card.Content>
        </Card>
      );
    }

    return (
      <Card style={styles.summariesCard}>
        <Card.Content>
          <View style={styles.summariesHeader}>
            <Text style={styles.summariesTitle}>📊 Weekly Summaries</Text>
            <Text style={styles.summariesCount}>
              {totalSummariesCount} report{totalSummariesCount !== 1 ? 's' : ''}
            </Text>
          </View>

          {summaryEntries.map(([date, summaries]) => (
            <View key={date} style={styles.summaryDateGroup}>
              <View style={styles.summaryDateHeader}>
                <Divider style={styles.dateDivider} />
                <Text style={styles.summaryDateText}>
                  {formatSummaryDate(date)}
                </Text>
                <Divider style={styles.dateDivider} />
              </View>
              {summaries.map(renderSummaryCard)}
            </View>
          ))}
        </Card.Content>
      </Card>
    );
  };

  const currentConfig = getCurrentMoodConfig();
  const currentData = getCurrentData();
  const validDays = currentData.filter((value) => value && value > 0);
  const hasValidData = validDays.length > 0;
  const averageValue = hasValidData
    ? validDays.reduce((a, b) => a + b, 0) / validDays.length
    : 0;

  return (
    <View style={styles.container}>
      <ScrollView
        style={styles.container}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
      >
        <Card style={styles.card}>
          <Card.Content>
            <Title style={styles.title}>Mood History</Title>
            <Text style={styles.subtitle}>
              Track your daily mood patterns over time
            </Text>
          </Card.Content>
        </Card>

        {renderMoodSelector()}

        {renderTimelineNavigation()}

        <Card style={styles.chartCard}>
          <Card.Content>
            <View style={styles.chartHeader}>
              <Text style={styles.chartTitle}>
                {currentConfig.emoji} {currentConfig.label}
              </Text>
              {hasValidData ? (
                <Text style={styles.averageText}>
                  Avg: {currentConfig.scale[Math.round(averageValue) - 1]} (
                  {averageValue.toFixed(1)}/10)
                </Text>
              ) : (
                <Text style={styles.averageText}>No data available</Text>
              )}
            </View>

            <View style={styles.chartContainer}>{renderChart()}</View>

            <Text style={styles.chartNote}>
              Past 7 days • Tap emoji buttons to switch views
            </Text>
          </Card.Content>
        </Card>

        <Card style={styles.insightsCard}>
          <Card.Content>
            <Title style={styles.insightsTitle}>Weekly Insights</Title>
            {hasValidData ? (
              <>
                <View style={styles.insightRow}>
                  <Text style={styles.insightEmoji}>📈</Text>
                  <Text style={styles.insightText}>
                    Your {currentConfig.label.toLowerCase()} has been{' '}
                    {averageValue > 7
                      ? 'excellent'
                      : averageValue > 5
                        ? 'good'
                        : 'varying'}{' '}
                    this week
                  </Text>
                </View>
                <View style={styles.insightRow}>
                  <Text style={styles.insightEmoji}>⭐</Text>
                  <Text style={styles.insightText}>
                    Best day:{' '}
                    {
                      moodData[currentData.indexOf(Math.max(...currentData))]
                        .day
                    }
                  </Text>
                </View>
              </>
            ) : (
              <View style={styles.insightRow}>
                <Text style={styles.insightEmoji}>📊</Text>
                <Text style={styles.insightText}>
                  No mood data available for this week. Start tracking your{' '}
                  {currentConfig.label.toLowerCase()} to see insights here.
                </Text>
              </View>
            )}
          </Card.Content>
        </Card>

        {renderHistoricalSummariesSection()}

        {renderMessagesSection()}

        {renderCalendarModal()}
      </ScrollView>
      <FloatingActionButton onPress={handleSummaryPress} />
    </View>
  );
}

const createStyles = (theme: MD3Theme) =>
  StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: theme.colors.background,
    },
    card: {
      margin: 16,
      marginBottom: 40,
    },
    title: {
      textAlign: 'center',
      marginBottom: 8,
      color: theme.colors.primary,
    },
    subtitle: {
      textAlign: 'center',
      color: theme.colors.onSurfaceVariant,
      fontSize: 14,
    },
    moodSelector: {
      flexDirection: 'row',
      justifyContent: 'space-around',
      marginHorizontal: 16,
      marginBottom: 16,
    },
    moodButton: {
      alignItems: 'center',
      padding: 12,
      borderRadius: 12,
      backgroundColor: theme.colors.surface,
      minWidth: 70,
      elevation: 2,
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 1 },
      shadowOpacity: 0.2,
      shadowRadius: 2,
    },
    selectedMoodButton: {
      backgroundColor: theme.colors.primary,
    },
    selectedMoodLabel: {
      color: theme.colors.onPrimary,
    },
    moodEmoji: {
      fontSize: 24,
      marginBottom: 4,
    },
    moodLabel: {
      fontSize: 12,
      color: theme.colors.onSurfaceVariant,
      fontWeight: '500',
    },
    chartCard: {
      marginHorizontal: 16,
      marginBottom: 16,
    },
    chartHeader: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      marginBottom: 16,
    },
    chartTitle: {
      fontSize: 18,
      fontWeight: 'bold',
      color: theme.colors.onSurface,
    },
    averageText: {
      fontSize: 14,
      color: theme.colors.onSurfaceVariant,
    },
    chartScrollContainer: {
      flexGrow: 0,
    },
    chartContainer: {
      alignItems: 'center',
      paddingHorizontal: 0,
      marginHorizontal: -20, // Compensate for card padding
    },
    chart: {
      marginVertical: 10,
    },
    chartNote: {
      textAlign: 'center',
      color: theme.colors.onSurfaceVariant,
      fontSize: 12,
      marginTop: 10,
    },
    insightsCard: {
      marginHorizontal: 16,
      marginBottom: 32,
    },
    insightsTitle: {
      fontSize: 16,
      fontWeight: 'bold',
      marginBottom: 12,
      color: theme.colors.onSurface,
    },
    insightRow: {
      flexDirection: 'row',
      alignItems: 'center',
      marginBottom: 8,
    },
    insightEmoji: {
      fontSize: 16,
      marginRight: 12,
      width: 20,
    },
    insightText: {
      flex: 1,
      fontSize: 14,
      color: '#555',
      lineHeight: 20,
    },
    timelineCard: {
      marginHorizontal: 16,
      marginBottom: 16,
    },
    timelineContainer: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
    },
    navigationButton: {
      margin: 0,
    },
    dateRangeButton: {
      flex: 1,
      alignItems: 'center',
      paddingVertical: 8,
      paddingHorizontal: 16,
      marginHorizontal: 8,
      backgroundColor: theme.colors.primary,
      borderRadius: 8,
    },
    dateRangeText: {
      fontSize: 16,
      fontWeight: 'bold',
      color: '#fff',
      marginBottom: 2,
    },
    weekIndicator: {
      fontSize: 12,
      color: theme.colors.onPrimary,
    },
    modalOverlay: {
      flex: 1,
      backgroundColor: 'rgba(0, 0, 0, 0.5)',
      justifyContent: 'center',
      alignItems: 'center',
    },
    calendarContainer: {
      backgroundColor: theme.colors.surface,
      borderRadius: 12,
      padding: 20,
      margin: 20,
      maxWidth: 350,
      width: '90%',
    },
    calendarHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      marginBottom: 16,
    },
    calendarMonthYear: {
      fontSize: 18,
      fontWeight: 'bold',
      color: theme.colors.onSurface,
    },
    calendarWeekHeader: {
      flexDirection: 'row',
      marginBottom: 8,
    },
    calendarWeekDay: {
      flex: 1,
      textAlign: 'center',
      fontSize: 12,
      fontWeight: 'bold',
      color: theme.colors.onSurfaceVariant,
      paddingVertical: 8,
    },
    calendarBody: {
      marginBottom: 20,
    },
    calendarWeek: {
      flexDirection: 'row',
    },
    calendarDay: {
      flex: 1,
      height: 40,
      justifyContent: 'center',
      alignItems: 'center',
      margin: 1,
      borderRadius: 4,
    },
    calendarDayOtherMonth: {
      opacity: 0.3,
    },
    calendarDayToday: {
      backgroundColor: theme.colors.primary,
    },
    calendarDayText: {
      fontSize: 14,
      color: theme.colors.onSurface,
    },
    calendarDayTextOtherMonth: {
      color: '#ccc',
    },
    calendarDayTextToday: {
      color: '#fff',
      fontWeight: 'bold',
    },
    calendarActions: {
      flexDirection: 'row',
      justifyContent: 'space-between',
    },
    calendarButton: {
      flex: 1,
      marginHorizontal: 8,
    },
    calendarDayDisabled: {
      opacity: 0.3,
      backgroundColor: '#f5f5f5',
    },
    calendarDayTextDisabled: {
      color: theme.colors.outline,
    },
    messagesCard: {
      marginHorizontal: 16,
      marginBottom: 16,
    },
    messagesHeader: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      marginBottom: 16,
    },
    messagesTitle: {
      fontSize: 18,
      fontWeight: 'bold',
      color: '#333',
    },
    messagesCount: {
      fontSize: 14,
      color: '#666',
    },
    emptyMessagesContainer: {
      alignItems: 'center',
      justifyContent: 'center',
      paddingVertical: 32,
    },
    emptyMessagesTitle: {
      fontSize: 16,
      fontWeight: 'bold',
      color: '#666',
      marginTop: 12,
      marginBottom: 4,
    },
    emptyMessagesSubtitle: {
      fontSize: 14,
      color: '#888',
      textAlign: 'center',
    },
    dateGroup: {
      marginBottom: 16,
    },
    dateHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      marginBottom: 8,
    },
    dateDivider: {
      flex: 1,
      backgroundColor: '#E0E0E0',
    },
    dateText: {
      fontSize: 12,
      fontWeight: '600',
      color: '#666',
      paddingHorizontal: 12,
      textTransform: 'uppercase',
    },
    messageCard: {
      marginBottom: 8,
      elevation: 2,
      backgroundColor: theme.colors.surface,
      borderLeftWidth: 3,
      borderLeftColor: theme.colors.primary,
    },
    cardContent: {
      paddingVertical: 10,
    },
    messageHeader: {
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
    },
    summariesCard: {
      marginHorizontal: 16,
      marginBottom: 16,
    },
    summariesHeader: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      marginBottom: 16,
    },
    summariesTitle: {
      fontSize: 18,
      fontWeight: 'bold',
      color: '#333',
    },
    summariesCount: {
      fontSize: 14,
      color: '#666',
    },
    emptySummariesContainer: {
      alignItems: 'center',
      justifyContent: 'center',
      paddingVertical: 32,
    },
    emptySummariesTitle: {
      fontSize: 16,
      fontWeight: 'bold',
      color: '#666',
      marginTop: 12,
      marginBottom: 4,
    },
    emptySummariesSubtitle: {
      fontSize: 14,
      color: '#888',
      textAlign: 'center',
    },
    summaryDateGroup: {
      marginBottom: 16,
    },
    summaryDateHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      marginBottom: 8,
    },
    summaryDateText: {
      fontSize: 12,
      fontWeight: '600',
      color: '#666',
      paddingHorizontal: 12,
      textTransform: 'uppercase',
    },
    summaryCard: {
      marginBottom: 8,
      elevation: 2,
      backgroundColor: theme.colors.surface,
      borderLeftWidth: 3,
    },
    happySummaryCard: {
      borderLeftColor: '#4CAF50',
    },
    sadSummaryCard: {
      borderLeftColor: '#2196F3',
    },
    regularSummaryCard: {
      borderLeftColor: '#9E9E9E',
    },
    excitedSummaryCard: {
      borderLeftColor: '#FFD700',
    },
    anxiousSummaryCard: {
      borderLeftColor: '#9C27B0',
    },
    tiredSummaryCard: {
      borderLeftColor: '#90CAF9',
    },
    summaryHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      marginBottom: 8,
    },
    summaryEmoji: {
      fontSize: 20,
      marginRight: 12,
    },
    summaryTimeRange: {
      fontSize: 14,
      fontWeight: '600',
      color: '#333',
      flex: 1,
    },
    summaryText: {
      fontSize: 14,
      lineHeight: 20,
      color: '#555',
      marginBottom: 8,
    },
    tipContainer: {
      backgroundColor: 'rgba(77, 187, 142, 0.1)',
      borderRadius: 6,
      padding: 8,
      borderLeftWidth: 3,
      borderLeftColor: '#4DBB8E',
    },
    tipLabel: {
      fontSize: 12,
      fontWeight: '600',
      color: '#495057',
      marginBottom: 4,
    },
    tipText: {
      fontSize: 12,
      lineHeight: 16,
      color: '#495057',
      fontStyle: 'italic',
    },
  });
