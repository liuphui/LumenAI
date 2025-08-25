import React, { useState } from 'react';
import { useTheme, ActivityIndicator } from 'react-native-paper';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { View, StyleSheet } from 'react-native';
import { tabTheme } from '../themes/theme';
import DailyLoginScreen from '../screens/main/DailyLoginScreen';
import InputScreen from '../screens/main/InputScreen';
import SummaryScreen from '../screens/main/SummaryScreen';
import HistoryScreen from '../screens/main/HistoryScreen';
import ActivitiesScreen from '../screens/main/ActivitiesScreen';
import ActivityDetailScreen from '../screens/main/ActivityDetailScreen';
import VoiceLibraryScreen from '../screens/main/VoiceLibraryScreen';
import SettingsScreen from '../screens/main/SettingsScreen';
import LeaderboardScreen from '../screens/main/LeaderboardScreen';
import AddFriendsScreen from '../screens/main/AddFriendsScreen';
import LoginScreen from '../screens/auth/LoginScreen';
import SignUpScreen from '../screens/auth/SignUpScreen';
import { RootStackParamList } from '../types/navigation';
import HamburgerMenu from '../components/HamburgerMenu';
import CustomHeader from '../components/CustomHeader';
import { useAuth } from '../context/AuthContext';

const Stack = createNativeStackNavigator<RootStackParamList>();

export default function AppNavigator() {
  const theme = useTheme();
  const [menuVisible, setMenuVisible] = useState(false);
  const { user, loading } = useAuth();

  const openMenu = () => setMenuVisible(true);
  const closeMenu = () => setMenuVisible(false);

  const createScreenWithHeader = (title: string, showLogo = false) => ({
    header: () => <CustomHeader title={title} onMenuPress={openMenu} showLogo={showLogo} />,
  });

  // Show loading spinner while checking authentication
  if (loading) {
    return (
      <View style={[styles.container, styles.loadingContainer]}>
        <ActivityIndicator size="large" />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Stack.Navigator
        initialRouteName={user ? "Input" : "Login"}
        screenOptions={{
          headerShown: true,
          animation: 'slide_from_right',
          ...tabTheme,
          headerStyle: {
            ...tabTheme.headerStyle,
            shadowColor: theme.colors.primary,
            shadowOffset: { width: 0, height: 2 },
            shadowOpacity: 0.25,
            shadowRadius: 3.84,
          } as any,
          headerTitleStyle: {
            fontWeight: 'bold',
            color: tabTheme.headerTintColor,
          },
        }}
      >
        {user ? (
          // Main app screens (user is authenticated)
          <>
            <Stack.Screen
              name="DailyLogin"
              component={DailyLoginScreen}
              options={({ route }) => {
                const fromMessage = (route.params as any)?.fromMessage;
                return fromMessage 
                  ? { headerShown: false }
                  : createScreenWithHeader('Daily Challenges');
              }}
            />
            <Stack.Screen
              name="Input"
              component={InputScreen}
              options={createScreenWithHeader('Send Message', true)}
            />
            <Stack.Screen
              name="MessageHistory"
              component={HistoryScreen}
          options={createScreenWithHeader('History & Analytics')}
        />
        <Stack.Screen
          name="History"
          component={HistoryScreen}
              options={createScreenWithHeader('History & Analytics')}
            />
            <Stack.Screen
              name="Activities"
              component={ActivitiesScreen}
              options={createScreenWithHeader('Activities')}
            />
            <Stack.Screen
              name="ActivityDetail"
              component={ActivityDetailScreen}
              options={createScreenWithHeader('Activity Details')}
            />
            <Stack.Screen
              name="VoiceLibrary"
              component={VoiceLibraryScreen}
              options={createScreenWithHeader('Voice Library')}
            />
            <Stack.Screen
              name="Leaderboard"
              component={LeaderboardScreen}
              options={createScreenWithHeader('Leaderboard')}
            />
            <Stack.Screen
              name="AddFriends"
              component={AddFriendsScreen}
              options={{
                presentation: 'modal',
                title: 'Add Friends',
                animation: 'slide_from_bottom',
              }}
            />
            <Stack.Screen
              name="Settings"
              component={SettingsScreen}
              options={createScreenWithHeader('Settings')}
            />
            <Stack.Screen
              name="Summary"
              component={SummaryScreen}
              options={{
                title: 'Summary Report',
              }}
            />
          </>
        ) : (
          // Authentication screens (user is not authenticated)
          <>
            <Stack.Screen
              name="Login"
              component={LoginScreen}
              options={{
                headerShown: false,
              }}
            />
            <Stack.Screen
              name="SignUp"
              component={SignUpScreen}
              options={{
                headerShown: false,
              }}
            />
          </>
        )}
      </Stack.Navigator>

      {user && <HamburgerMenu isVisible={menuVisible} onClose={closeMenu} />}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  loadingContainer: {
    justifyContent: 'center',
    alignItems: 'center',
  },
});
