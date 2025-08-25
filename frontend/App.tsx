import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { Provider as PaperProvider } from 'react-native-paper';
import { StatusBar } from 'expo-status-bar';
import AppNavigator from './src/navigation/AppNavigator';
import { paperTheme, navigationTheme } from './src/themes/theme';
import { AuthProvider } from './src/context/AuthContext';
import { AudioProvider } from './src/context/AudioContext';

export default function App() {
  return (
    <AuthProvider>
      <AudioProvider>
        <PaperProvider theme={paperTheme}>
          <NavigationContainer theme={navigationTheme}>
            <AppNavigator />
            <StatusBar style="light" backgroundColor={paperTheme.colors.primary} />
          </NavigationContainer>
        </PaperProvider>
      </AudioProvider>
    </AuthProvider>
  );
}
