import React, { useState, useEffect } from 'react';
import { View, StyleSheet, TouchableOpacity } from 'react-native';
import { Card, Text, useTheme, MD3Theme, TextInput } from 'react-native-paper';
import { emojies, showEmojiesCount } from '../utils/inputScreen/constants';

interface EmojiCardProps {
  onEmojiPress: (emoji: string) => void;
  disabled?: boolean;
  entry: string;
  onChangeText: (text: string) => void;
  onSendEntry: () => void;
  loading: boolean;
}

export default function EmojiCard({ 
  onEmojiPress, 
  disabled = false, 
  entry, 
  onChangeText, 
  onSendEntry, 
  loading 
}: EmojiCardProps) {
  const theme = useTheme();
  const styles = createStyles(theme);
  const [selectedEmojis, setSelectedEmojis] = useState<string[]>([]);

  useEffect(() => {
    // Randomly select 6 emojis from the full list
    const shuffled = [...emojies].sort(() => Math.random() - 0.5);
    setSelectedEmojis(shuffled.slice(0, showEmojiesCount));
  }, []);

  return (
    <Card style={styles.card} mode="contained">
      <Card.Content style={styles.cardContent}>
        <Text style={styles.title}>Express Yourself</Text>
        <View style={styles.emojiGrid}>
          {selectedEmojis.map((emoji, index) => (
            <TouchableOpacity
              key={index}
              onPress={() => onEmojiPress(emoji)}
              style={[styles.emojiButton, disabled && styles.emojiButtonDisabled]}
              disabled={disabled}
              activeOpacity={0.7}
            >
              <Text style={styles.emojiText}>{emoji}</Text>
            </TouchableOpacity>
          ))}
        </View>
        
        {/* Text Input within the card */}
        <View style={styles.textInputContainer}>
          <TextInput
            value={entry}
            onChangeText={onChangeText}
            mode="outlined"
            numberOfLines={1}
            style={styles.textInput}
            placeholder="Type your feelings here..."
            placeholderTextColor={theme.colors.primary}
            outlineColor={theme.colors.primary}
            activeOutlineColor={theme.colors.primary}
            right={
              <TextInput.Icon
                icon="send"
                onPress={onSendEntry}
                disabled={loading || !entry.trim() || entry.length > 1000}
              />
            }
            error={entry.length > 1000}
          />
        </View>
      </Card.Content>
    </Card>
  );
}

const createStyles = (theme: MD3Theme) =>
  StyleSheet.create({
    card: {
      backgroundColor: theme.colors.surface,
      elevation: 6,
      shadowColor: theme.colors.primary,
      shadowOffset: {
        width: 0,
        height: 3,
      },
      shadowOpacity: 0.2,
      shadowRadius: 6,
      borderRadius: 16,
      marginVertical: 8,
    },
    cardContent: {
      paddingVertical: 20,
      paddingHorizontal: 16,
    },
    title: {
      fontSize: 18,
      fontWeight: 'bold',
      color: theme.colors.primary,
      textAlign: 'center',
      marginBottom: 16,
    },
    emojiGrid: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      justifyContent: 'center',
      alignItems: 'center',
      gap: 8,
    },
    emojiButton: {
      width: 44,
      height: 44,
      backgroundColor: theme.colors.surfaceVariant,
      borderRadius: 22,
      justifyContent: 'center',
      alignItems: 'center',
      elevation: 4,
      shadowColor: '#4abb8e',
      shadowOffset: {
        width: 0,
        height: 2,
      },
      shadowOpacity: 0.5,
      shadowRadius: 5,
      borderWidth: 1,
      borderColor: `#4abb8e40`,
    },
    emojiButtonDisabled: {
      opacity: 0.5,
    },
    emojiText: {
      fontSize: 24,
    },
    textInputContainer: {
      marginTop: 16,
    },
    textInput: {
      fontSize: 16,
      borderRadius: 10,
      backgroundColor: 'white',
    },
  });
