import React, { useEffect, useState } from 'react';
import {
  View,
  StyleSheet,
  ScrollView,
  Alert,
} from 'react-native';
import {
  Text,
  ActivityIndicator,
  useTheme,
  MD3Theme,
  Card,
  Button,
  Searchbar,
  Divider,
} from 'react-native-paper';
import { MaterialIcons } from '@expo/vector-icons';
import { friendsService, User } from '../../services/data/friendsService';
import { useAuth } from '../../context/AuthContext';

export default function AddFriendsScreen() {
  const theme = useTheme();
  const styles = createStyles(theme);
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [allUsers, setAllUsers] = useState<User[]>([]);
  const [filteredUsers, setFilteredUsers] = useState<User[]>([]);
  const [addingFriends, setAddingFriends] = useState<Set<string>>(new Set());
  const [existingFriends, setExistingFriends] = useState<Set<string>>(new Set());
  const [error, setError] = useState<string | null>(null);

  const loadAllUsers = async () => {
    try {
      setError(null);
      const users = await friendsService.getAllUsers();
      // Filter out current user
      const otherUsers = users.filter(u => u.uid !== user?.uid);
      setAllUsers(otherUsers);
      setFilteredUsers(otherUsers);
      
      // Load existing friendships
      if (user?.uid) {
        const existingFriendUids = await friendsService.getExistingFriendUids(user.uid);
        setExistingFriends(new Set(existingFriendUids));
      }
    } catch (err) {
      console.error('Failed to load users:', err);
      setError('Failed to load users. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = (query: string) => {
    setSearchQuery(query);
    if (query.trim() === '') {
      setFilteredUsers(allUsers);
    } else {
      const filtered = allUsers.filter(user =>
        user.display_name.toLowerCase().includes(query.toLowerCase()) ||
        user.email.toLowerCase().includes(query.toLowerCase())
      );
      setFilteredUsers(filtered);
    }
  };

  const handleFriendToggle = async (friendUid: string) => {
    if (!user?.uid) return;

    const isCurrentlyFriend = existingFriends.has(friendUid);
    setAddingFriends(prev => new Set(prev).add(friendUid));
    
    try {
      let success: boolean;
      let message: string;
      
      if (isCurrentlyFriend) {
        // Remove friend
        success = await friendsService.deleteFriend(user.uid, friendUid);
        message = success ? 'Friend removed successfully!' : 'Failed to remove friend. Please try again.';
        
        if (success) {
          setExistingFriends(prev => {
            const newSet = new Set(prev);
            newSet.delete(friendUid);
            return newSet;
          });
        }
      } else {
        // Add friend
        success = await friendsService.addFriend(user.uid, friendUid);
        message = success ? 'Friend added successfully!' : 'Failed to add friend. Please try again.';
        
        if (success) {
          setExistingFriends(prev => new Set(prev).add(friendUid));
        }
      }
      
      if (success) {
        Alert.alert('Success', message);
      } else {
        Alert.alert('Error', message);
      }
    } catch (err) {
      console.error('Failed to toggle friend:', err);
      const action = isCurrentlyFriend ? 'remove' : 'add';
      Alert.alert('Error', `Failed to ${action} friend. Please try again.`);
    } finally {
      setAddingFriends(prev => {
        const newSet = new Set(prev);
        newSet.delete(friendUid);
        return newSet;
      });
    }
  };

  useEffect(() => {
    loadAllUsers();
  }, []);

  if (loading) {
    return (
      <View style={styles.container}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={theme.colors.primary} />
          <Text style={styles.loadingText}>Loading users...</Text>
        </View>
      </View>
    );
  }

  if (error) {
    return (
      <View style={styles.container}>
        <View style={styles.errorContainer}>
          <MaterialIcons
            name="error-outline"
            size={48}
            color={theme.colors.error}
            style={styles.errorIcon}
          />
          <Text style={styles.errorTitle}>Oops!</Text>
          <Text style={styles.errorText}>{error}</Text>
          <Button
            mode="contained"
            onPress={loadAllUsers}
            style={styles.retryButton}
          >
            Try Again
          </Button>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Search Bar */}
      <View style={styles.searchContainer}>
        <Searchbar
          placeholder="Search by name or email..."
          onChangeText={handleSearch}
          value={searchQuery}
          style={styles.searchBar}
          inputStyle={styles.searchInput}
          iconColor={theme.colors.primary}
        />
      </View>

      {/* Users List */}
      <ScrollView
        style={styles.scrollContainer}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {filteredUsers.length === 0 ? (
          <View style={styles.emptyContainer}>
            <MaterialIcons
              name="search-off"
              size={64}
              color={theme.colors.onSurfaceVariant}
              style={styles.emptyIcon}
            />
            <Text style={styles.emptyTitle}>
              {searchQuery ? 'No Users Found' : 'No Users Available'}
            </Text>
            <Text style={styles.emptyDescription}>
              {searchQuery 
                ? 'Try searching with different keywords' 
                : 'There are no users available to add as friends'
              }
            </Text>
          </View>
        ) : (
          <View style={styles.usersList}>
            {filteredUsers.map((userItem, index) => (
              <View key={userItem.uid}>
                <Card style={styles.userCard}>
                  <Card.Content style={styles.userCardContent}>
                    <View style={styles.userInfo}>
                      <View style={styles.userDetails}>
                        <Text style={styles.userName}>{userItem.display_name}</Text>
                        <Text style={styles.userEmail}>{userItem.email}</Text>
                      </View>
                      <Button
                        mode={existingFriends.has(userItem.uid) ? "outlined" : "contained"}
                        onPress={() => handleFriendToggle(userItem.uid)}
                        loading={addingFriends.has(userItem.uid)}
                        disabled={addingFriends.has(userItem.uid)}
                        style={styles.addButton}
                        labelStyle={styles.addButtonText}
                      >
                        {existingFriends.has(userItem.uid) ? 'Added' : 'Add Friend'}
                      </Button>
                    </View>
                  </Card.Content>
                </Card>
                {index < filteredUsers.length - 1 && (
                  <Divider style={styles.divider} />
                )}
              </View>
            ))}
          </View>
        )}
      </ScrollView>
    </View>
  );
}

const createStyles = (theme: MD3Theme) =>
  StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: theme.colors.background,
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
      marginBottom: 24,
    },
    retryButton: {
      marginTop: 16,
    },
    searchContainer: {
      paddingHorizontal: 16,
      paddingVertical: 12,
      backgroundColor: theme.colors.surface,
      elevation: 2,
    },
    searchBar: {
      backgroundColor: theme.colors.background,
    },
    searchInput: {
      fontSize: 16,
    },
    scrollContainer: {
      flex: 1,
    },
    scrollContent: {
      paddingBottom: 24,
    },
    usersList: {
      paddingHorizontal: 16,
      paddingTop: 16,
    },
    userCard: {
      backgroundColor: theme.colors.surface,
      elevation: 2,
      borderRadius: 12,
    },
    userCardContent: {
      paddingVertical: 16,
      paddingHorizontal: 16,
    },
    userInfo: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
    },
    userDetails: {
      flex: 1,
      marginRight: 16,
    },
    userName: {
      fontSize: 18,
      fontWeight: 'bold',
      color: theme.colors.onSurface,
      marginBottom: 4,
    },
    userEmail: {
      fontSize: 14,
      color: theme.colors.onSurfaceVariant,
      marginBottom: 2,
    },
    addButton: {
      minWidth: 100,
    },
    addButtonText: {
      fontSize: 14,
    },
    divider: {
      marginVertical: 8,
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
  });
