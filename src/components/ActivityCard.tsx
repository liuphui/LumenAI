import React from 'react';
import { TouchableOpacity, StyleSheet, View } from 'react-native';
import { Text, Card, useTheme, MD3Theme } from 'react-native-paper';
import { MaterialIcons } from '@expo/vector-icons';
import { Activity } from '../services/data/activityService';

interface ActivityCardProps {
  activity: Activity;
  onPress: () => void;
  isFeatured?: boolean;
  isCompleted?: boolean;
}

export default function ActivityCard({
  activity,
  onPress,
  isFeatured = false,
  isCompleted = false,
}: ActivityCardProps) {
  const theme = useTheme();
  const styles = createStyles(theme);
  const cardStyle = isFeatured ? styles.featuredCard : styles.regularCard;
  const iconSize = isFeatured ? 48 : 36;
  const nameStyle = isFeatured ? styles.featuredName : styles.regularName;
  const durationStyle = isFeatured
    ? styles.featuredDuration
    : styles.regularDuration;

  return (
    <TouchableOpacity onPress={onPress} style={cardStyle}>
      <Card style={[styles.card, isFeatured && styles.featuredCardInner]}>
        <View style={styles.iconContainer}>
          <MaterialIcons
            name={activity.icon as any}
            size={iconSize}
            color={
              isFeatured ? theme.colors.primary : theme.colors.onSurfaceVariant
            }
          />
          {isCompleted && (
            <View style={styles.completionBadge}>
              <MaterialIcons
                name="check-circle"
                size={isFeatured ? 28 : 24}
                color={theme.colors.primary}
              />
            </View>
          )}
        </View>

        <View style={styles.textContainer}>
          <Text style={nameStyle} numberOfLines={2}>
            {activity.name}
          </Text>
          <Text style={durationStyle}>{activity.duration}</Text>
        </View>
      </Card>
    </TouchableOpacity>
  );
}

const createStyles = (theme: MD3Theme) =>
  StyleSheet.create({
    // Featured card styles
    featuredCard: {
      marginBottom: 20,
    },
    featuredCardInner: {
      height: 160,
      borderWidth: 3,
      borderColor: theme.colors.primary,
      elevation: 8,
      shadowColor: theme.colors.primary,
      shadowOffset: {
        width: 0,
        height: 4,
      },
      shadowOpacity: 0.3,
      shadowRadius: 8,
    },

    // Regular card styles
    regularCard: {
      width: '100%',
      marginBottom: 0,
    },

    // Shared card styles
    card: {
      backgroundColor: theme.colors.surface,
      height: 120,
      elevation: 4,
      shadowColor: theme.colors.shadow,
      shadowOffset: {
        width: 0,
        height: 2,
      },
      shadowOpacity: 0.25,
      shadowRadius: 3.84,
    },

    iconContainer: {
      flex: 1,
      justifyContent: 'flex-start',
      alignItems: 'center',
      paddingTop: 20,
      paddingBottom: 50,
      position: 'relative',
    },

    completionBadge: {
      position: 'absolute',
      top: 5,
      right: 15,
      backgroundColor: theme.colors.surface,
      borderRadius: 14,
      padding: 2,
      elevation: 4,
      shadowColor: theme.colors.shadow,
      shadowOffset: {
        width: 0,
        height: 2,
      },
      shadowOpacity: 0.25,
      shadowRadius: 3.84,
    },

    textContainer: {
      position: 'absolute',
      bottom: 0,
      left: 0,
      right: 0,
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      padding: 12,
      backgroundColor: `${theme.colors.surface}F2`,
      minHeight: 40,
    },

    // Text styles
    featuredName: {
      fontSize: 18,
      fontWeight: 'bold',
      color: theme.colors.onSurface,
      flex: 1,
      marginRight: 8,
    },

    regularName: {
      fontSize: 14,
      fontWeight: '600',
      color: theme.colors.onSurface,
      flex: 1,
      marginRight: 8,
    },

    featuredDuration: {
      fontSize: 14,
      color: theme.colors.primary,
      fontWeight: '500',
    },

    regularDuration: {
      fontSize: 12,
      color: theme.colors.onSurfaceVariant,
    },
  });
