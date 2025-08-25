import React, { useEffect, useState, useRef, useMemo } from 'react';
import { View, StyleSheet, Text, Animated, Dimensions, TouchableOpacity } from 'react-native';
import { useTheme, MD3Theme, IconButton } from 'react-native-paper';
import { LinearGradient } from 'expo-linear-gradient';
import { aiService } from '../services/api/aiService';
import { useAuth } from '../context/AuthContext';

const { width: screenWidth, height: screenHeight } = Dimensions.get('window');

export default function ChatInterface() {
  const theme = useTheme();
  const { user } = useAuth();
  
  const [currentPhase, setCurrentPhase] = useState<'greeting' | 'question' | 'quote'>('greeting');
  const [timeOfDay, setTimeOfDay] = useState('');
  const [quote, setQuote] = useState('Loading your inspirational quote...');
  
  // Animation values
  const greetingOpacity = useRef(new Animated.Value(0)).current;
  const greetingTranslateY = useRef(new Animated.Value(15)).current;
  const questionOpacity = useRef(new Animated.Value(0)).current;
  const questionTranslateY = useRef(new Animated.Value(15)).current;
  const quoteOpacity = useRef(new Animated.Value(0)).current;
  const quoteTranslateY = useRef(new Animated.Value(15)).current;
  const brainPulse = useRef(new Animated.Value(1)).current;
  const bubbleFloat = useRef(new Animated.Value(0)).current;

  // Determine time of day greeting
  useEffect(() => {
    const hour = new Date().getHours();
    if (hour >= 6 && hour < 12) {
      setTimeOfDay('Good morning');
    } else if (hour >= 12 && hour < 18) {
      setTimeOfDay('Good afternoon');
    } else if (hour >= 18 && hour < 22) {
      setTimeOfDay('Good evening');
    } else {
      setTimeOfDay('Good night');
    }
  }, []);

  // Fetch quote function
  const fetchQuote = async () => {
    if (user?.uid) {
      try {
        console.log('Fetching quote for user:', user.uid);
        setQuote('Loading new quote...');
        const fetchedQuote = await aiService.getQuote(user.uid);
        if (fetchedQuote) {
          setQuote(fetchedQuote);
          console.log('Quote received:', fetchedQuote);
        } else {
          setQuote('Stay positive and keep moving forward!');
          console.log('No quote received, using fallback');
        }
      } catch (error) {
        console.error('Error fetching quote:', error);
        setQuote('Every moment is a fresh beginning.');
      }
    }
  };

  // Fetch quote when component mounts
  useEffect(() => {
    fetchQuote();
  }, [user?.uid]);

  // Animation effects
  useEffect(() => {
    // Bubble floating animation with easing
    const floatingAnimation = Animated.loop(
      Animated.sequence([
        Animated.timing(bubbleFloat, {
          toValue: -8,
          duration: 3000,
          useNativeDriver: true,
        }),
        Animated.timing(bubbleFloat, {
          toValue: 8,
          duration: 3000,
          useNativeDriver: true,
        }),
      ])
    );
    floatingAnimation.start();

    return () => {
      floatingAnimation.stop();
    };
  }, [bubbleFloat]);

  // Handle quote bubble tap with animation
  const handleQuoteTap = () => {
    if (currentPhase === 'quote') {
      // Animate slight bounce for tap feedback
      Animated.sequence([
        Animated.timing(quoteTranslateY, {
          toValue: 5,
          duration: 100,
          useNativeDriver: true,
        }),
        Animated.timing(quoteTranslateY, {
          toValue: 0,
          duration: 100,
          useNativeDriver: true,
        })
      ]).start();
      
      fetchQuote();
    }
  };

  // Phase transitions with smooth slide animations
  useEffect(() => {
    const animateIn = (opacityAnim: Animated.Value, translateYAnim: Animated.Value) => {
      Animated.parallel([
        Animated.timing(opacityAnim, {
          toValue: 1,
          duration: 400,
          useNativeDriver: true,
        }),
        Animated.spring(translateYAnim, {
          toValue: 0,
          tension: 80,
          friction: 8,
          useNativeDriver: true,
        })
      ]).start();
    };

    const animateOut = (opacityAnim: Animated.Value, translateYAnim: Animated.Value) => {
      return new Promise<void>((resolve) => {
        Animated.parallel([
          Animated.timing(opacityAnim, {
            toValue: 0,
            duration: 300,
            useNativeDriver: true,
          }),
          Animated.timing(translateYAnim, {
            toValue: -15,
            duration: 300,
            useNativeDriver: true,
          })
        ]).start(() => resolve());
      });
    };

    if (currentPhase === 'greeting') {
      animateIn(greetingOpacity, greetingTranslateY);
      
      const timer = setTimeout(async () => {
        await animateOut(greetingOpacity, greetingTranslateY);
        setCurrentPhase('question');
      }, 2500);
      
      return () => clearTimeout(timer);
    } else if (currentPhase === 'question') {
      animateIn(questionOpacity, questionTranslateY);
      
      const timer = setTimeout(async () => {
        await animateOut(questionOpacity, questionTranslateY);
        setCurrentPhase('quote');
      }, 3500);
      
      return () => clearTimeout(timer);
    } else if (currentPhase === 'quote') {
      animateIn(quoteOpacity, quoteTranslateY);
    }
  }, [currentPhase, greetingOpacity, greetingTranslateY, questionOpacity, questionTranslateY, quoteOpacity, quoteTranslateY]);

  const SpeechBubble = ({ text, opacityAnim, translateYAnim }: { text: string; opacityAnim: Animated.Value; translateYAnim: Animated.Value }) => (
    <Animated.View style={[
      styles.bubbleWrapper, 
      { 
        opacity: opacityAnim,
        transform: [
          { translateY: Animated.add(translateYAnim, bubbleFloat) }
        ] 
      }
    ]}>
      <View style={styles.bubbleTail} />
      <LinearGradient
        colors={[theme.colors.surface, '#FFFFFF']}
        style={styles.bubble}
      >
        <Text style={styles.bubbleText} numberOfLines={4}>{text}</Text>
      </LinearGradient>
    </Animated.View>
  );

  const ChatCard = ({ text, opacityAnim, translateYAnim }: { text: string; opacityAnim: Animated.Value; translateYAnim: Animated.Value }) => {
    return (
      <View style={styles.chatRow}>
        {/* Enhanced Brain Logo */}
        <TouchableOpacity 
          style={styles.avatarContainer}
          onPress={handleQuoteTap}
          activeOpacity={0.8}
        >
          <View style={styles.avatarWrapper}>
            <LinearGradient
              colors={[theme.colors.primary, theme.colors.secondary, theme.colors.tertiary]}
              style={styles.avatarGradient}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
            >
              <View style={styles.avatarInner}>
                <IconButton
                  icon="brain"
                  size={50}
                  iconColor={theme.colors.onPrimary}
                  style={styles.avatarIcon}
                />
              </View>
            </LinearGradient>
          </View>
          
          {/* Glow effect */}
          <View style={styles.avatarGlow} />
        </TouchableOpacity>

        {/* Enhanced Speech Bubble Area */}
        <View style={styles.bubbleArea}>
          <SpeechBubble text={text} opacityAnim={opacityAnim} translateYAnim={translateYAnim} />
        </View>
      </View>
    );
  };

  const styles = useMemo(() => createStyles(theme, currentPhase), [theme, currentPhase]);

  return (
    <View style={styles.container}>
      {currentPhase === 'greeting' && <ChatCard text={timeOfDay} opacityAnim={greetingOpacity} translateYAnim={greetingTranslateY} />}
      {currentPhase === 'question' && <ChatCard text="How are you?" opacityAnim={questionOpacity} translateYAnim={questionTranslateY} />}
      {currentPhase === 'quote' && <ChatCard text={quote} opacityAnim={quoteOpacity} translateYAnim={quoteTranslateY} />}
    </View>
  );
}

const createStyles = (theme: MD3Theme, currentPhase: 'greeting' | 'question' | 'quote') =>
  StyleSheet.create({
    container: {
      width: '100%',
      paddingHorizontal: 24,
      paddingVertical: 20,
      alignItems: 'center',
      justifyContent: 'flex-start',
      marginTop: 0,
      minHeight: 140,
    },
    chatRow: {
      flexDirection: 'row',
      alignItems: 'flex-start',
      justifyContent: 'flex-start',
      width: '100%',
      minHeight: 120,
      paddingVertical: 10,
    },
    avatarContainer: {
      marginRight: 20,
      alignItems: 'center',
      justifyContent: 'center',
    },
    avatarWrapper: {
      position: 'relative',
    },
    avatarGradient: {
      borderRadius: 50,
      padding: 8,
      elevation: 8,
      shadowColor: theme.colors.primary,
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.3,
      shadowRadius: 8,
    },
    avatarInner: {
      backgroundColor: 'rgba(255, 255, 255, 0.1)',
      borderRadius: 42,
      padding: 4,
    },
    avatarIcon: {
      margin: 0,
      width: 84,
      height: 84,
    },
    avatarGlow: {
      position: 'absolute',
      top: -10,
      left: -10,
      right: -10,
      bottom: -10,
      borderRadius: 60,
      backgroundColor: theme.colors.primary,
      opacity: 0.1,
      zIndex: -1,
    },
    bubbleArea: {
      flex: 1,
      alignItems: 'flex-start',
      justifyContent: 'center',
    },
    bubbleWrapper: {
      flexDirection: 'row',
      alignItems: 'flex-start',
      maxWidth: '100%',
    },
    bubble: {
      borderRadius: 24,
      paddingHorizontal: 24,
      paddingVertical: 18,
      maxWidth: screenWidth - 200,
      minWidth: 120,
      elevation: 6,
      shadowColor: theme.colors.primary,
      shadowOffset: { width: 0, height: 3 },
      shadowOpacity: 0.2,
      shadowRadius: 6,
    },
    bubbleText: {
      fontSize: 18,
      color: theme.colors.onSurface,
      lineHeight: 26,
      textAlign: 'left',
      fontWeight: '500',
      letterSpacing: 0.3,
    },
    bubbleTail: {
      width: 0,
      height: 0,
      borderTopWidth: 12,
      borderBottomWidth: 12,
      borderRightWidth: 16,
      borderTopColor: 'transparent',
      borderBottomColor: 'transparent',
      borderRightColor: theme.colors.surface,
      marginTop: 20,
      marginLeft: -2,
      elevation: 6,
    },
  });
