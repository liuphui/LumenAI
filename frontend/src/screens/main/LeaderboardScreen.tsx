import React, { useEffect, useState } from 'react';
import {
  View,
  StyleSheet,
  ScrollView,
  RefreshControl,
} from 'react-native';
import {
  Text,
  ActivityIndicator,
  useTheme,
  MD3Theme,
  Card,
} from 'react-native-paper';
import { MaterialIcons } from '@expo/vector-icons';
import { Friend, friendsService } from '../../services/data/friendsService';
import FriendCard from '../../components/FriendCard';
import { useAuth } from '../../context/AuthContext';
import { TouchableOpacity } from 'react-native';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RootStackParamList } from '../../types/navigation';

type NavigationProp = NativeStackNavigationProp<RootStackParamList, 'Leaderboard'>;

export default function LeaderboardScreen() {
  const theme = useTheme();
  const styles = createStyles(theme);
  const { user } = useAuth();
  const navigation = useNavigation<NavigationProp>();
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [friends, setFriends] = useState<Friend[]>([]);
  const [error, setError] = useState<string | null>(null);

  const loadFriends = async () => {
    if (!user?.uid) {
      setError('User not authenticated');
      setLoading(false);
      return;
    }

    try {
      setError(null);
      const friendsData = await friendsService.getFriends(user.uid);
      setFriends(friendsData);
    } catch (err) {
      console.error('Failed to load friends:', err);
      setError('Failed to load leaderboard. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleRefresh = async () => {
    setRefreshing(true);
    await loadFriends();
    setRefreshing(false);
  };

  const handleFriendPress = (friend: Friend) => {
    // For now, just log the friend - could navigate to friend profile in future
    console.log('Pressed friend:', friend.name);
  };

  const handleDeleteFriend = async (friendId: string) => {
    // Remove friend from local state immediately for better UX
    setFriends(prevFriends => prevFriends.filter(f => f.id !== friendId));
    // Refresh the list to get updated data from server
    await loadFriends();
  };

  useEffect(() => {
    loadFriends();
  }, []);

  // Refresh friends list when screen comes into focus (e.g., after adding friends)
  useFocusEffect(
    React.useCallback(() => {
      if (!loading) {
        loadFriends();
      }
    }, [loading])
  );


  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={theme.colors.primary} />
        <Text style={styles.loadingText}>Loading leaderboard...</Text>
      </View>
    );
  }

  if (error) {
    return (
      <View style={styles.errorContainer}>
        <MaterialIcons
          name="error-outline"
          size={48}
          color={theme.colors.error}
          style={styles.errorIcon}
        />
        <Text style={styles.errorTitle}>Oops!</Text>
        <Text style={styles.errorText}>{error}</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <ScrollView
        style={styles.scrollContainer}
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            colors={[theme.colors.primary]}
            tintColor={theme.colors.primary}
          />
        }
        showsVerticalScrollIndicator={false}
      >
        {/* Header Section */}
        <View style={styles.headerContainer}>
          <View style={styles.headerContent}>
            <MaterialIcons
              name="emoji-events"
              size={28}
              color={theme.colors.primary}
              style={styles.headerIcon}
            />
            <Text style={styles.headerTitle}>Leaderboard</Text>
          </View>
        </View>

        {/* Stats Summary */}
        {friends.length > 0 && (
          <Card style={styles.statsCard}>
            <Card.Content style={styles.statsContent}>
              <Text style={styles.statsTitle}>Leaderboard Stats</Text>
              <View style={styles.statsGrid}>
                <View style={styles.statItem}>
                  <Text style={styles.statNumber}>{friends.filter(f => !f.isCurrentUser).length}</Text>
                  <Text style={styles.statLabel}>Total Friends</Text>
                </View>
                <View style={styles.statItem}>
                  <Text style={styles.statNumber}>
                    {Math.max(...friends.map(f => f.level))}
                  </Text>
                  <Text style={styles.statLabel}>Highest Level</Text>
                </View>
                <View style={styles.statItem}>
                  <Text style={styles.statNumber}>
                    {Math.max(...friends.map(f => f.streak))}
                  </Text>
                  <Text style={styles.statLabel}>Best Streak</Text>
                </View>
              </View>
            </Card.Content>
          </Card>
        )}

        {/* Friends Leaderboard Section */}
        {friends.length > 0 && (
          <View style={styles.leaderboardSection}>
            <Text style={styles.sectionTitle}>🏆 Friends Leaderboard</Text>
            <View style={styles.friendsList}>
              {friends.map((friend) => (
                <FriendCard
                  key={friend.id}
                  friend={friend}
                  onPress={() => handleFriendPress(friend)}
                  onDelete={handleDeleteFriend}
                  currentUserUid={user?.uid}
                />
              ))}
            </View>
          </View>
        )}


        {/* Empty State */}
        {friends.length === 0 && (
          <View style={styles.emptyContainer}>
            <MaterialIcons
              name="people-outline"
              size={64}
              color={theme.colors.onSurfaceVariant}
              style={styles.emptyIcon}
            />
            <Text style={styles.emptyTitle}>No Friends Yet</Text>
            <Text style={styles.emptyDescription}>
              Add friends to see the leaderboard and compete together!
            </Text>
          </View>
        )}
      </ScrollView>

      {/* Floating Action Button for Adding Friends */}
      <TouchableOpacity
        style={styles.fab}
        onPress={() => navigation.navigate('AddFriends')}
        activeOpacity={0.8}
      >
        <MaterialIcons
          name="person-add"
          size={24}
          color={theme.colors.onPrimary}
        />
      </TouchableOpacity>
    </View>
  );
}

const createStyles = (theme: MD3Theme) =>
  StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: theme.colors.background,
    },
    scrollContainer: {
      flex: 1,
    },
    scrollContent: {
      paddingBottom: 24,
    },
    loadingContainer: {
      flex: 1,
      justifyContent: 'center',
      alignItems: 'center',
      backgroundColor: theme.colors.background,
    },
    loadingText: {
      marginTop: 16,
      fontSize: 16,
      color: theme.colors.onSurfaceVariant,
    },
    errorContainer: {
      flex: 1,
      justifyContent: 'center',
      alignItems: 'center',
      backgroundColor: theme.colors.background,
      paddingHorizontal: 32,
    },
    errorIcon: {
      marginBottom: 16,
    },
    errorTitle: {
      fontSize: 24,
      fontWeight: 'bold',
      color: theme.colors.error,
      marginBottom: 8,
      textAlign: 'center',
    },
    errorText: {
      fontSize: 16,
      color: theme.colors.onSurfaceVariant,
      textAlign: 'center',
      lineHeight: 24,
    },
    headerContainer: {
      marginBottom: 24,
      paddingHorizontal: 16,
      paddingVertical: 12,
    },
    headerContent: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
    },
    headerIcon: {
      marginRight: 8,
    },
    headerTitle: {
      fontSize: 24,
      fontWeight: 'bold',
      color: theme.colors.onSurface,
    },
    leaderboardSection: {
      marginBottom: 24,
    },
    sectionTitle: {
      fontSize: 20,
      fontWeight: 'bold',
      color: theme.colors.onSurface,
      marginBottom: 16,
      marginHorizontal: 16,
    },
    friendsList: {
      gap: 0,
    },
    statsCard: {
      marginHorizontal: 16,
      marginBottom: 16,
      elevation: 4,
      backgroundColor: theme.colors.surface,
      borderRadius: 16,
    },
    statsContent: {
      padding: 20,
    },
    statsTitle: {
      fontSize: 18,
      fontWeight: 'bold',
      color: theme.colors.onSurface,
      marginBottom: 16,
      textAlign: 'center',
    },
    statsGrid: {
      flexDirection: 'row',
      justifyContent: 'space-around',
      alignItems: 'center',
    },
    statItem: {
      alignItems: 'center',
      flex: 1,
    },
    statNumber: {
      fontSize: 24,
      fontWeight: 'bold',
      color: theme.colors.primary,
      marginBottom: 4,
    },
    statLabel: {
      fontSize: 12,
      color: theme.colors.onSurfaceVariant,
      textAlign: 'center',
    },
    emptyContainer: {
      flex: 1,
      justifyContent: 'center',
      alignItems: 'center',
      paddingVertical: 64,
      paddingHorizontal: 32,
    },
    emptyIcon: {
      marginBottom: 24,
    },
    emptyTitle: {
      fontSize: 24,
      fontWeight: 'bold',
      color: theme.colors.onSurface,
      marginBottom: 12,
      textAlign: 'center',
    },
    emptyDescription: {
      fontSize: 16,
      color: theme.colors.onSurfaceVariant,
      textAlign: 'center',
      lineHeight: 24,
    },
    fab: {
      position: 'absolute',
      bottom: 20,
      right: 20,
      width: 56,
      height: 56,
      borderRadius: 28,
      backgroundColor: theme.colors.primary,
      justifyContent: 'center',
      alignItems: 'center',
      elevation: 8,
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.3,
      shadowRadius: 6,
      shadowColor: theme.colors.shadow,
    },
  });
