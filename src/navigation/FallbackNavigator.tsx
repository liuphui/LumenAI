import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { useTheme } from 'react-native-paper';
import { useAuth } from '../context/AuthContext';

// Simple fallback navigation when the main navigator fails
export default function FallbackNavigator() {
  const theme = useTheme();
  const { user, signOut } = useAuth();
  const styles = createStyles(theme);

  if (!user) {
    return (
      <View style={styles.container}>
        <View style={styles.content}>
          <Text style={styles.title}>LumenAI</Text>
          <Text style={styles.subtitle}>Navigation Error Recovery Mode</Text>
          <Text style={styles.message}>
            The main navigation system encountered an issue. Please restart the app.
          </Text>
          <Text style={styles.debug}>
            Error: Component registration failed (runtime not ready)
          </Text>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.content}>
        <Text style={styles.title}>LumenAI</Text>
        <Text style={styles.subtitle}>Navigation Error Recovery Mode</Text>
        <Text style={styles.message}>
          The main navigation system encountered an issue. You can still sign out and restart.
        </Text>
        <TouchableOpacity style={styles.button} onPress={signOut}>
          <Text style={styles.buttonText}>Sign Out & Restart</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const createStyles = (theme: any) =>
  StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: theme.colors.background,
      justifyContent: 'center',
      alignItems: 'center',
      padding: 20,
    },
    content: {
      alignItems: 'center',
      maxWidth: 300,
    },
    title: {
      fontSize: 32,
      fontWeight: 'bold',
      color: theme.colors.primary,
      marginBottom: 10,
    },
    subtitle: {
      fontSize: 16,
      color: theme.colors.secondary,
      marginBottom: 20,
      textAlign: 'center',
    },
    message: {
      fontSize: 14,
      color: theme.colors.onSurface,
      textAlign: 'center',
      marginBottom: 20,
      lineHeight: 20,
    },
    debug: {
      fontSize: 12,
      color: theme.colors.error,
      textAlign: 'center',
      marginBottom: 30,
      fontFamily: 'monospace',
    },
    button: {
      backgroundColor: theme.colors.primary,
      paddingHorizontal: 24,
      paddingVertical: 12,
      borderRadius: 8,
    },
    buttonText: {
      color: theme.colors.onPrimary,
      fontSize: 16,
      fontWeight: 'bold',
    },
  });
