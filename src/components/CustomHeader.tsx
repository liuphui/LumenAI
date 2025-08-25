import React from 'react';
import { View, StyleSheet, TouchableOpacity, Text } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { useTheme, MD3Theme, IconButton } from 'react-native-paper';

interface CustomHeaderProps {
  title: string;
  onMenuPress: () => void;
  showLogo?: boolean;
}

export default function CustomHeader({
  title,
  onMenuPress,
  showLogo = false,
}: CustomHeaderProps) {
  const theme = useTheme();
  const styles = createStyles(theme);
  return (
    <View style={styles.header}>
      <TouchableOpacity style={styles.menuButton} onPress={onMenuPress}>
        <MaterialIcons name="menu" size={24} color={theme.colors.onPrimary} />
      </TouchableOpacity>

      {showLogo ? (
        <View style={styles.logoContainer}>
          <IconButton
            icon="brain"
            size={20}
            iconColor={theme.colors.onPrimary}
            style={styles.logoIcon}
          />
          <Text style={styles.logoText}>LumenAI</Text>
        </View>
      ) : (
        <Text style={styles.title}>{title}</Text>
      )}

      <View style={styles.placeholder} />
    </View>
  );
}

const createStyles = (theme: MD3Theme) =>
  StyleSheet.create({
    header: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      backgroundColor: theme.colors.primary,
      paddingTop: 50, // Account for status bar
      paddingBottom: 15,
      paddingHorizontal: 15,
      elevation: 4,
      shadowColor: theme.colors.shadow,
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.25,
      shadowRadius: 4,
    },
    menuButton: {
      padding: 8,
      borderRadius: 20,
    },
    title: {
      fontSize: 18,
      fontWeight: 'bold',
      color: theme.colors.onPrimary,
      flex: 1,
      textAlign: 'center',
    },
    logoContainer: {
      flexDirection: 'row',
      alignItems: 'center',
      flex: 1,
      marginLeft: 8,
    },
    logoIcon: {
      margin: 0,
      padding: 0,
    },
    logoText: {
      fontSize: 18,
      fontWeight: 'bold',
      color: theme.colors.onPrimary,
      marginLeft: 4,
    },
    placeholder: {
      width: 40, // Same width as menu button to center title
    },
  });
