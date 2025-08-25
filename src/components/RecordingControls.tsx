import React from 'react';
import { View, StyleSheet, TouchableOpacity } from 'react-native';
import { Text, IconButton, useTheme, MD3Theme } from 'react-native-paper';

interface RecordingControlsProps {
  isPlaying: boolean;
  onCancel: () => void;
  onTogglePlayback: () => void;
  onSave: () => void;
}

export default function RecordingControls({
  isPlaying,
  onCancel,
  onTogglePlayback,
  onSave,
}: RecordingControlsProps) {
  const theme = useTheme();
  const styles = createStyles(theme);

  return (
    <View style={styles.recordingControls}>
      <TouchableOpacity
        onPress={onCancel}
        style={[styles.customSmallButton, { backgroundColor: theme.colors.error }]}
      >
        <IconButton 
          icon="close" 
          size={20} 
          iconColor={theme.colors.onError}
          style={{ margin: 0 }}
        />
        <Text style={[styles.customSmallButtonText, { color: theme.colors.onError }]}>
          Cancel
        </Text>
      </TouchableOpacity>

      <TouchableOpacity
        onPress={onTogglePlayback}
        style={[styles.customSmallButton, { backgroundColor: theme.colors.primary }]}
      >
        <IconButton 
          icon={isPlaying ? 'pause' : 'play'} 
          size={20} 
          iconColor={theme.colors.onPrimary}
          style={{ margin: 0 }}
        />
        <Text style={[styles.customSmallButtonText, { color: theme.colors.onPrimary }]}>
          {isPlaying ? 'Pause' : 'Play'}
        </Text>
      </TouchableOpacity>

      <TouchableOpacity
        onPress={onSave}
        style={[styles.customSmallButton, { backgroundColor: theme.colors.secondary }]}
      >
        <IconButton 
          icon="check" 
          size={20} 
          iconColor={theme.colors.onSecondary}
          style={{ margin: 0 }}
        />
        <Text style={[styles.customSmallButtonText, { color: theme.colors.onSecondary }]}>
          Save
        </Text>
      </TouchableOpacity>
    </View>
  );
}

const createStyles = (theme: MD3Theme) =>
  StyleSheet.create({
    recordingControls: {
      flexDirection: 'row',
      justifyContent: 'center',
      alignItems: 'center',
      marginTop: 16,
    },
    customSmallButton: {
      borderRadius: 8,
      marginHorizontal: 4,
      elevation: 2,
      shadowColor: theme.colors.outline,
      shadowOffset: {
        width: 0,
        height: 2,
      },
      shadowOpacity: 0.15,
      shadowRadius: 3.84,
      paddingHorizontal: 12,
      paddingVertical: 8,
      minHeight: 50,
      alignItems: 'center',
      justifyContent: 'center',
      flexDirection: 'row',
    },
    customSmallButtonText: {
      fontSize: 12,
      fontWeight: '500',
      textAlign: 'left',
      marginLeft: 6,
    },
  });
