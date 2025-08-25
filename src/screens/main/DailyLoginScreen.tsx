import React, { useState, useEffect } from 'react';
import {
  View,
  StyleSheet,
  ScrollView,
  Text,
  TouchableOpacity,
  Animated,
  Dimensions,
} from 'react-native';
import { useTheme, ActivityIndicator, Button } from 'react-native-paper';
import { MaterialIcons } from '@expo/vector-icons';
import { useNavigation, useRoute } from '@react-navigation/native';
import { LinearGradient } from 'expo-linear-gradient';
import {
  gamificationService,
  GamificationData,
  DailyChallenge,
} from '../../services/gamification/gamificationService';

const { width } = Dimensions.get('window');

interface ChallengeCardProps {
  challenge: DailyChallenge;
  index: number;
}

const ChallengeCard: React.FC<ChallengeCardProps> = ({ challenge, index }) => {
  const theme = useTheme();
  const progress =
    challenge.target > 0 ? challenge.current / challenge.target : 0;
  const progressWidth = progress * 100;
  const fadeAnim = React.useRef(new Animated.Value(0)).current;
  const slideAnim = React.useRef(new Animated.Value(20)).current;

  React.useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 300,
        delay: index * 100,
        useNativeDriver: true,
      }),
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 300,
        delay: index * 100,
        useNativeDriver: true,
      }),
    ]).start();
  }, []);

  const cardStyle = StyleSheet.create({
    card: {
      backgroundColor: theme.colors.surface,
      borderRadius: 12,
      padding: 16,
      marginVertical: 8,
      shadowColor: theme.colors.shadow,
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.1,
      shadowRadius: 4,
      elevation: 3,
      borderLeftWidth: 4,
      borderLeftColor: challenge.completed
        ? theme.colors.primary
        : theme.colors.outline,
    },
    header: {
      flexDirection: 'row',
      alignItems: 'center',
      marginBottom: 8,
    },
    icon: {
      fontSize: 24,
      marginRight: 12,
    },
    title: {
      fontSize: 16,
      fontWeight: 'bold',
      color: theme.colors.onSurface,
      flex: 1,
    },
    status: {
      fontSize: 12,
      fontWeight: '600',
      color: challenge.completed
        ? theme.colors.primary
        : theme.colors.onSurfaceVariant,
    },
    description: {
      fontSize: 14,
      color: theme.colors.onSurfaceVariant,
      marginBottom: 12,
    },
    progressContainer: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
    },
    progressBar: {
      flex: 1,
      height: 8,
      backgroundColor: theme.colors.surfaceVariant,
      borderRadius: 4,
      marginRight: 12,
      overflow: 'hidden',
    },
    progressFill: {
      height: '100%',
      backgroundColor: challenge.completed
        ? theme.colors.primary
        : theme.colors.secondary,
      borderRadius: 4,
    },
    progressText: {
      fontSize: 12,
      fontWeight: '600',
      color: theme.colors.onSurfaceVariant,
      minWidth: 50,
      textAlign: 'right',
    },
  });

  return (
    <Animated.View
      style={[
        cardStyle.card,
        {
          opacity: fadeAnim,
          transform: [{ translateY: slideAnim }],
        },
      ]}
    >
      <View style={cardStyle.header}>
        <Text style={cardStyle.icon}>{challenge.icon}</Text>
        <Text style={cardStyle.title}>{challenge.title}</Text>
        <Text style={cardStyle.status}>
          {challenge.completed ? '✅' : 'Pending'}
        </Text>
      </View>

      <Text style={cardStyle.description}>{challenge.description}</Text>

      <View style={cardStyle.progressContainer}>
        <View style={cardStyle.progressBar}>
          <View
            style={[cardStyle.progressFill, { width: `${progressWidth}%` }]}
          />
        </View>
        <Text style={cardStyle.progressText}>
          {challenge.current}/{challenge.target}
        </Text>
      </View>
    </Animated.View>
  );
};

export default function DailyLoginScreen() {
  const theme = useTheme();
  const navigation = useNavigation();
  const route = useRoute();
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState<GamificationData | null>(null);

  // Check if accessed from message sending
  const fromMessage = (route.params as any)?.fromMessage || false;

  useEffect(() => {
    loadGamificationData();
  }, []);

  useEffect(() => {
    if (data) {
      // Animate challenge cards
      data.challenges.forEach((_, index) => {
        Animated.timing(new Animated.Value(0), {
          toValue: 1,
          duration: 300,
          delay: index * 100,
          useNativeDriver: true,
        }).start();
      });
    }
  }, [data]);

  const loadGamificationData = async () => {
    try {
      const gamificationData = await gamificationService.getData();
      console.log('Loaded gamification data:', gamificationData);
      setData(gamificationData);
    } catch (error) {
      console.error('Failed to load gamification data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleContinueToApp = () => {
    navigation.navigate('Input' as never);
  };

  const styles = StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: '#F9F5ED',
    },
    gradient: {
      paddingTop: 20,
      paddingHorizontal: 20,
      paddingBottom: 20,
    },
    header: {
      alignItems: 'center',
      marginBottom: 30,
    },
    greeting: {
      fontSize: 28,
      fontWeight: 'bold',
      color: '#FFFFFF',
      marginBottom: 8,
      textAlign: 'center',
    },
    subtitle: {
      fontSize: 16,
      color: '#FFFFFF',
      opacity: 0.9,
      textAlign: 'center',
    },
    content: {
      flex: 1,
      paddingHorizontal: 20,
    },
    sectionTitle: {
      fontSize: 22,
      fontWeight: 'bold',
      color: theme.colors.onBackground,
      marginVertical: 20,
      textAlign: 'center',
    },
    challengesContainer: {
      flex: 1,
    },
    buttonContainer: {
      paddingHorizontal: 20,
      paddingBottom: 30,
      gap: 12,
    },
    checkInButton: {
      backgroundColor: theme.colors.primary,
      borderRadius: 12,
      paddingVertical: 16,
    },
    continueButton: {
      backgroundColor: theme.colors.secondary,
      borderRadius: 12,
      paddingVertical: 16,
    },
    buttonText: {
      color: '#FFFFFF',
      fontSize: 16,
      fontWeight: 'bold',
      textAlign: 'center',
    },
    loadingContainer: {
      flex: 1,
      justifyContent: 'center',
      alignItems: 'center',
    },
    emptyState: {
      flex: 1,
      justifyContent: 'center',
      alignItems: 'center',
      paddingHorizontal: 40,
    },
    emptyText: {
      fontSize: 16,
      color: theme.colors.onSurfaceVariant,
      textAlign: 'center',
      marginTop: 20,
    },
  });

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={theme.colors.primary} />
      </View>
    );
  }

  if (!data) {
    return (
      <View style={styles.emptyState}>
        <MaterialIcons
          name="error"
          size={48}
          color={theme.colors.onSurfaceVariant}
        />
        <Text style={styles.emptyText}>
          Failed to load your daily challenges. Please try again.
        </Text>
      </View>
    );
  }

  const now = new Date();
  const hour = now.getHours();
  const getGreeting = () => {
    if (hour < 12) return 'Good Morning!';
    if (hour < 17) return 'Good Afternoon!';
    return 'Good Evening!';
  };

  return (
    <View style={styles.container}>
      <LinearGradient
        colors={[theme.colors.primary, theme.colors.secondary]}
        style={styles.gradient}
      >
        <View style={styles.header}>
          {!fromMessage && (
            <Text style={styles.greeting}>Daily Challenges</Text>
          )}
          <Text style={styles.subtitle}>
            Check your daily challenge progress
          </Text>
        </View>
      </LinearGradient>

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        <Text style={styles.sectionTitle}>Today's Challenges</Text>

        <View style={styles.challengesContainer}>
          {data.challenges.map((challenge, index) => (
            <ChallengeCard
              key={challenge.id}
              challenge={challenge}
              index={index}
            />
          ))}
        </View>
      </ScrollView>

      {fromMessage && (
        <View style={styles.buttonContainer}>
          <TouchableOpacity
            style={styles.continueButton}
            onPress={handleContinueToApp}
          >
            <Text style={styles.buttonText}>Continue</Text>
          </TouchableOpacity>
        </View>
      )}
    </View>
  );
}
