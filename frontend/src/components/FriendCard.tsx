import React, { useState } from 'react';
import { View, StyleSheet } from 'react-native';
import { Card, Text, useTheme, MD3Theme, Badge, Menu, IconButton, ActivityIndicator, Portal, Dialog, Button } from 'react-native-paper';
import { MaterialIcons } from '@expo/vector-icons';
import { Friend, friendsService } from '../services/data/friendsService';

interface FriendCardProps {
  friend: Friend;
  onPress?: () => void;
  onDelete?: (friendId: string) => void;
  currentUserUid?: string;
}

export default function FriendCard({ friend, onPress, onDelete, currentUserUid }: FriendCardProps) {
  const theme = useTheme();
  const styles = createStyles(theme);
  const hasMedal = friendsService.hasMedal(friend.ranking);
  const medalEmoji = friendsService.getMedalEmoji(friend.ranking);
  
  const [menuVisible, setMenuVisible] = useState(false);
  const [dialogVisible, setDialogVisible] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  const handleDeletePress = () => {
    setMenuVisible(false);
    setDialogVisible(true);
  };

  const handleConfirmDelete = async () => {
    if (!currentUserUid || !onDelete) return;
    
    setDialogVisible(false);
    setIsDeleting(true);
    try {
      const success = await friendsService.deleteFriend(currentUserUid, friend.id);
      if (success) {
        onDelete(friend.id);
      } else {
        // Show error state could be handled here
        console.error('Failed to remove friend');
      }
    } catch (error) {
      console.error('Error deleting friend:', error);
    } finally {
      setIsDeleting(false);
    }
  };

  const handleCancelDelete = () => {
    setDialogVisible(false);
  };

  return (
    <>
      <Card 
        style={[
          styles.card,
          styles.medalCard, // Apply medal card styling to all friends
          friend.isCurrentUser && styles.currentUserCard
        ]} 
        onPress={onPress}
        mode="contained"
      >
        <Card.Content style={styles.cardContent}>
          {/* Ranking Badge */}
          <View style={styles.rankingContainer}>
            <View style={[
              styles.rankingBadge,
              styles.medalRankingBadge // Apply medal ranking badge styling to all friends
            ]}>
              <Text style={[
                styles.rankingText,
                styles.medalRankingText // Apply medal ranking text styling to all friends
              ]}>
                #{friend.ranking}
              </Text>
            </View>
            {hasMedal && (
              <Text style={styles.medalEmoji}>{medalEmoji}</Text>
            )}
          </View>

          {/* Friend Info */}
          <View style={styles.friendInfo}>
            <Text style={[
              styles.friendName,
              friend.isCurrentUser && styles.currentUserName
            ]}>{friend.name}</Text>
            
            <View style={styles.statsContainer}>
              <View style={[
                styles.statBadge,
                friend.isCurrentUser && styles.currentUserStatBadge
              ]}>
                <View style={[
                  styles.statIconContainer,
                  friend.isCurrentUser && styles.currentUserStatIconContainer
                ]}>
                  <MaterialIcons
                    name="military-tech"
                    size={20}
                    color={friend.isCurrentUser ? theme.colors.primary : theme.colors.onPrimary}
                  />
                </View>
                <View style={styles.statTextContainer}>
                  <Text style={[
                    styles.statValue,
                    friend.isCurrentUser && styles.currentUserStatValue
                  ]}>{friend.level}</Text>
                  <Text style={[
                    styles.statLabel,
                    friend.isCurrentUser && styles.currentUserStatLabel
                  ]}>Level</Text>
                </View>
              </View>

              <View style={[
                styles.statBadge,
                friend.isCurrentUser && styles.currentUserStatBadge
              ]}>
                <View style={[
                  styles.statIconContainer, 
                  styles.streakIconContainer,
                  friend.isCurrentUser && styles.currentUserStreakIconContainer
                ]}>
                  <MaterialIcons
                    name="local-fire-department"
                    size={20}
                    color={friend.isCurrentUser ? theme.colors.secondary : theme.colors.onSecondary}
                  />
                </View>
                <View style={styles.statTextContainer}>
                  <Text style={[
                    styles.statValue,
                    friend.isCurrentUser && styles.currentUserStatValue
                  ]}>{friend.streak}</Text>
                  <Text style={[
                    styles.statLabel,
                    friend.isCurrentUser && styles.currentUserStatLabel
                  ]}>Streak</Text>
                </View>
              </View>
            </View>
          </View>

          {/* Medal Indicator for All Friends */}
          <View style={styles.medalIndicator}>
            <MaterialIcons
              name="emoji-events"
              size={24}
              color={friend.isCurrentUser ? theme.colors.surfaceVariant : theme.colors.tertiary}
            />
          </View>

          {/* Three Dots Menu (only for non-current users) */}
          {!friend.isCurrentUser && (
            <View style={styles.menuContainer}>
              {isDeleting ? (
                <ActivityIndicator size="small" color={theme.colors.onSurface} />
              ) : (
                <Menu
                  visible={menuVisible}
                  onDismiss={() => setMenuVisible(false)}
                  anchor={
                    <IconButton
                      icon="dots-vertical"
                      size={20}
                      onPress={() => setMenuVisible(true)}
                      iconColor={theme.colors.onSurface}
                    />
                  }
                >
                  <Menu.Item
                    onPress={handleDeletePress}
                    title="Remove Friend"
                    leadingIcon="account-remove"
                  />
                </Menu>
              )}
            </View>
          )}
        </Card.Content>
      </Card>

      {/* Confirmation Dialog */}
      <Portal>
        <Dialog visible={dialogVisible} onDismiss={handleCancelDelete}>
          <Dialog.Icon icon="account-remove" />
          <Dialog.Title>Remove Friend</Dialog.Title>
          <Dialog.Content>
            <Text variant="bodyMedium">
              Are you sure you want to remove {friend.name} from your friends list?
            </Text>
          </Dialog.Content>
          <Dialog.Actions>
            <Button onPress={handleCancelDelete}>Cancel</Button>
            <Button onPress={handleConfirmDelete} mode="contained" buttonColor={theme.colors.error}>
              Remove
            </Button>
          </Dialog.Actions>
        </Dialog>
      </Portal>
    </>
  );
}

const createStyles = (theme: MD3Theme) =>
  StyleSheet.create({
    card: {
      marginHorizontal: 16,
      marginVertical: 6,
      elevation: 3,
      backgroundColor: theme.colors.surface,
      borderRadius: 12,
    },
    medalCard: {
      elevation: 6,
      backgroundColor: theme.colors.surfaceVariant,
      borderWidth: 2,
      borderColor: theme.colors.primary,
    },
    currentUserCard: {
      backgroundColor: theme.colors.primaryContainer,
      borderWidth: 2,
      borderColor: theme.colors.secondary,
      elevation: 8,
    },
    cardContent: {
      flexDirection: 'row',
      alignItems: 'center',
      paddingVertical: 16,
      paddingHorizontal: 20,
    },
    rankingContainer: {
      alignItems: 'center',
      marginRight: 16,
      minWidth: 60,
    },
    rankingBadge: {
      backgroundColor: theme.colors.primaryContainer,
      borderRadius: 20,
      paddingHorizontal: 12,
      paddingVertical: 6,
      minWidth: 50,
      alignItems: 'center',
    },
    medalRankingBadge: {
      backgroundColor: theme.colors.primary,
    },
    rankingText: {
      fontSize: 16,
      fontWeight: 'bold',
      color: theme.colors.onPrimaryContainer,
    },
    medalRankingText: {
      color: theme.colors.onPrimary,
    },
    medalEmoji: {
      fontSize: 20,
      marginTop: 4,
    },
    friendInfo: {
      flex: 1,
      marginLeft: 8,
    },
    friendName: {
      fontSize: 18,
      fontWeight: 'bold',
      color: theme.colors.onSurface,
      marginBottom: 12,
      textShadowColor: 'rgba(0, 0, 0, 0.1)',
      textShadowOffset: { width: 0, height: 1 },
      textShadowRadius: 2,
    },
    currentUserName: {
      color: theme.colors.onPrimaryContainer,
      fontWeight: '900',
      textShadowColor: 'rgba(0, 0, 0, 0.3)',
      textShadowOffset: { width: 0, height: 1 },
      textShadowRadius: 3,
    },
    statsContainer: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
    },
    statBadge: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: theme.colors.surfaceVariant,
      borderRadius: 20,
      paddingVertical: 8,
      paddingHorizontal: 12,
      elevation: 2,
      flex: 1,
    },
    statIconContainer: {
      backgroundColor: theme.colors.primary,
      borderRadius: 16,
      width: 32,
      height: 32,
      justifyContent: 'center',
      alignItems: 'center',
      marginRight: 10,
    },
    streakIconContainer: {
      backgroundColor: theme.colors.secondary,
    },
    statTextContainer: {
      flex: 1,
      alignItems: 'center',
    },
    statValue: {
      fontSize: 20,
      fontWeight: 'bold',
      color: theme.colors.onSurface,
      lineHeight: 24,
    },
    statLabel: {
      fontSize: 11,
      color: theme.colors.onSurfaceVariant,
      fontWeight: '500',
      textTransform: 'uppercase',
      letterSpacing: 0.5,
    },
    currentUserStatValue: {
      color: theme.colors.onPrimaryContainer,
      textShadowColor: 'rgba(0, 0, 0, 0.2)',
      textShadowOffset: { width: 0, height: 1 },
      textShadowRadius: 2,
    },
    currentUserStatLabel: {
      color: theme.colors.onPrimaryContainer,
      fontWeight: '600',
    },
    currentUserStatBadge: {
      backgroundColor: theme.colors.surface,
    },
    currentUserStatIconContainer: {
      backgroundColor: theme.colors.onPrimary,
    },
    currentUserStreakIconContainer: {
      backgroundColor: theme.colors.onSecondary,
    },
    medalIndicator: {
      marginLeft: 8,
    },
    menuContainer: {
      marginLeft: 8,
      justifyContent: 'center',
      alignItems: 'center',
    },
  });
