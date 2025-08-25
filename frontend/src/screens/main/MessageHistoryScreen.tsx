import React, { useState, useEffect, useCallback } from 'react';
import { View, StyleSheet, ScrollView, RefreshControl } from 'react-native';
import {
  Card,
  Title,
  Text,
  Divider,
  ActivityIndicator,
  useTheme,
  MD3Theme,
} from 'react-native-paper';
import { MaterialIcons } from '@expo/vector-icons';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { aiService } from '../../services/api/aiService';
import FloatingActionButton from '../../components/FloatingActionButton';
import { RootStackParamList } from '../../types/navigation';
import { useAuth } from '../../context/AuthContext';

type NavigationProp = NativeStackNavigationProp<
  RootStackParamList,
  'MessageHistory'
>;

interface GroupedMessages {
  [key: string]: Entry[];
}

interface Entry {
  id: string;
  text: string;
  timestamp: string;
  created_at: string;
}

export default function MessageHistoryScreen() {
  const theme = useTheme();
  const styles = createStyles(theme);
  const { user } = useAuth();
  const [messages, setMessages] = useState<Entry[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const navigation = useNavigation<NavigationProp>();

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
  }, [loadMessages]);

  // Automatically refresh messages when the screen comes into focus
  useFocusEffect(
    useCallback(() => {
      loadMessages();
    }, [loadMessages])
  );

  const formatDateGroup = (date: Date): string => {
    const today = new Date();
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);

    // Reset time to compare only dates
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
        year: 'numeric',
        month: 'long',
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

  const handleSummaryPress = () => {
    navigation.navigate('Summary');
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

  const renderEmptyState = () => (
    <View style={styles.emptyContainer}>
      <MaterialIcons
        name="message"
        size={64}
        color={theme.colors.outlineVariant}
      />
      <Title style={styles.emptyTitle}>No Messages Yet</Title>
      <Text style={styles.emptySubtitle}>
        Messages you send will appear here, organized by day
      </Text>
    </View>
  );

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

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={theme.colors.primary} />
        <Text style={styles.loadingText}>Loading message history...</Text>
      </View>
    );
  }

  if (messages.length === 0) {
    return (
      <View style={styles.container}>
        <ScrollView
          style={styles.container}
          contentContainerStyle={styles.emptyScrollContainer}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
          }
        >
          {renderEmptyState()}
        </ScrollView>
        <FloatingActionButton onPress={handleSummaryPress} />
      </View>
    );
  }

  const groupedMessages = groupMessagesByDate(messages);

  return (
    <View style={styles.container}>
      <ScrollView
        style={styles.container}
        contentContainerStyle={styles.scrollContainer}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.header}>
          <Title style={styles.headerTitle}>Message History</Title>
          <Text style={styles.headerSubtitle}>
            {messages.length} message{messages.length !== 1 ? 's' : ''} total
          </Text>
        </View>

        {Object.entries(groupedMessages).map(([dateKey, groupMessages]) =>
          renderDateGroup(dateKey, groupMessages)
        )}
      </ScrollView>
      <FloatingActionButton onPress={handleSummaryPress} />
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
      padding: 16,
    },
    emptyScrollContainer: {
      flexGrow: 1,
      justifyContent: 'center',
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
      color: theme.colors.onSurfaceVariant,
    },
    header: {
      marginBottom: 24,
      alignItems: 'center',
    },
    headerTitle: {
      fontSize: 24,
      fontWeight: 'bold',
      color: theme.colors.onSurface,
      marginBottom: 4,
    },
    headerSubtitle: {
      fontSize: 14,
      color: theme.colors.onSurfaceVariant,
    },
    dateGroup: {
      marginBottom: 24,
    },
    dateHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      marginBottom: 12,
    },
    dateDivider: {
      flex: 1,
      backgroundColor: theme.colors.outlineVariant,
    },
    dateText: {
      fontSize: 14,
      fontWeight: '600',
      color: theme.colors.onSurfaceVariant,
      paddingHorizontal: 16,
      textTransform: 'uppercase',
      letterSpacing: 0.5,
    },
    messageCard: {
      marginBottom: 8,
      elevation: 2,
      backgroundColor: theme.colors.surface,
      borderLeftWidth: 4,
      borderLeftColor: theme.colors.primary,
    },
    cardContent: {
      paddingVertical: 12,
    },
    messageHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      marginBottom: 8,
    },
    timeText: {
      fontSize: 12,
      color: theme.colors.onSurfaceVariant,
      marginLeft: 8,
      fontWeight: '500',
    },
    messageText: {
      fontSize: 16,
      lineHeight: 22,
      color: theme.colors.onSurface,
    },
    emptyContainer: {
      alignItems: 'center',
      justifyContent: 'center',
      paddingVertical: 48,
    },
    emptyTitle: {
      fontSize: 20,
      fontWeight: 'bold',
      color: theme.colors.onSurfaceVariant,
      marginTop: 16,
      marginBottom: 8,
    },
    emptySubtitle: {
      fontSize: 14,
      color: theme.colors.onSurfaceVariant,
      textAlign: 'center',
      paddingHorizontal: 32,
      lineHeight: 20,
    },
  });
