import React, { useState, useEffect } from 'react';
import { View, StyleSheet, Alert } from 'react-native';
import { 
  Title, 
  Paragraph, 
  Card, 
  useTheme, 
  MD3Theme, 
  Button, 
  Avatar, 
  Divider,
  List,
  ActivityIndicator,
  Dialog,
  Portal,
  Text,
  IconButton
} from 'react-native-paper';
import { MaterialIcons } from '@expo/vector-icons';
import { useAuth } from '../../context/AuthContext';
import AsyncStorage from '@react-native-async-storage/async-storage';

export default function SettingsScreen() {
  const theme = useTheme();
  const styles = createStyles(theme);
  const { user, signOut } = useAuth();
  const [signingOut, setSigningOut] = useState(false);
  const [userEmail, setUserEmail] = useState<string | null>(null);
  const [showSignOutDialog, setShowSignOutDialog] = useState(false);

  useEffect(() => {
    const getUserEmail = async () => {
      try {
        const storedEmail = await AsyncStorage.getItem('userEmail');
        const currentEmail = storedEmail || user?.email || 'No email';
        setUserEmail(currentEmail);
        
        // Update AsyncStorage with current user email if available and different
        if (user?.email && user.email !== storedEmail) {
          await AsyncStorage.setItem('userEmail', user.email);
          setUserEmail(user.email);
        }
      } catch (error) {
        console.error('Error updating user email:', error);
        setUserEmail(user?.email || 'No email');
      }
    };
    getUserEmail();
  }, [user, user?.email]);

  const handleSignOut = () => {
    console.log('Sign out button pressed!'); // Debug log
    setShowSignOutDialog(true);
  };

  const confirmSignOut = async () => {
    console.log('Confirming sign out...'); // Debug log
    try {
      setSigningOut(true);
      setShowSignOutDialog(false);
      await signOut();
      console.log('Sign out successful!'); // Debug log
    } catch (error: any) {
      console.error('Sign out error:', error); // Debug log
      Alert.alert('Error', 'Failed to sign out. Please try again.');
    } finally {
      setSigningOut(false);
    }
  };

  const cancelSignOut = () => {
    console.log('Sign out cancelled'); // Debug log
    setShowSignOutDialog(false);
  };

  return (
    <View style={styles.container}>
      {/* User Profile Card */}
      <Card style={styles.card}>
        <Card.Content style={styles.profileCardContent}>
          <Avatar.Text
            size={80}
            label={(user?.displayName || 'U').charAt(0).toUpperCase()}
            style={styles.avatar}
            color="white"
          />
          <View style={styles.userInfoContainer}>
            <Title style={styles.userName}>{user?.displayName || 'User'}</Title>
            <Paragraph style={styles.userEmail}>{userEmail}</Paragraph>
          </View>
          <IconButton
            icon="logout"
            iconColor="#dc2626"
            size={24}
            onPress={handleSignOut}
            disabled={signingOut}
            style={styles.signOutIcon}
          />
        </Card.Content>
      </Card>

      {/* Settings Options Card */}
      <Card style={styles.card}>
        <Card.Content>
          <List.Section>
            <List.Subheader>Account</List.Subheader>
            <List.Item
              title="Profile"
              description="Manage your profile information"
              left={props => <List.Icon {...props} icon="account" />}
              onPress={() => {
                // TODO: Navigate to profile screen
                Alert.alert('Coming Soon', 'Profile settings will be available soon!');
              }}
            />
            <List.Item
              title="Notifications"
              description="Configure notification preferences"
              left={props => <List.Icon {...props} icon="bell" />}
              onPress={() => {
                // TODO: Navigate to notifications screen
                Alert.alert('Coming Soon', 'Notification settings will be available soon!');
              }}
            />
            <Divider />
            <List.Subheader>App</List.Subheader>
            <List.Item
              title="Privacy Policy"
              description="View our privacy policy"
              left={props => <List.Icon {...props} icon="shield-account" />}
              onPress={() => {
                // TODO: Open privacy policy
                Alert.alert('Coming Soon', 'Privacy policy will be available soon!');
              }}
            />
            <List.Item
              title="Terms of Service"
              description="View terms of service"
              left={props => <List.Icon {...props} icon="file-document" />}
              onPress={() => {
                // TODO: Open terms of service
                Alert.alert('Coming Soon', 'Terms of service will be available soon!');
              }}
            />
          </List.Section>
        </Card.Content>
      </Card>


      {/* Sign Out Confirmation Dialog */}
      <Portal>
        <Dialog visible={showSignOutDialog} onDismiss={cancelSignOut}>
          <Dialog.Title>Sign Out</Dialog.Title>
          <Dialog.Content>
            <Text variant="bodyMedium">Are you sure you want to sign out?</Text>
          </Dialog.Content>
          <Dialog.Actions>
            <Button onPress={cancelSignOut}>Cancel</Button>
            <Button 
              onPress={confirmSignOut} 
              buttonColor={theme.colors.error}
              textColor={theme.colors.onError}
              mode="contained"
            >
              Sign Out
            </Button>
          </Dialog.Actions>
        </Dialog>
      </Portal>
    </View>
  );
}

const createStyles = (theme: MD3Theme) =>
  StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: theme.colors.surfaceVariant,
      padding: 16,
    },
    card: {
      elevation: 4,
      backgroundColor: theme.colors.surface,
      marginBottom: 16,
    },
    cardContent: {
      alignItems: 'center',
      padding: 20,
    },
    profileCardContent: {
      flexDirection: 'row',
      alignItems: 'center',
      padding: 20,
    },
    userInfoContainer: {
      flex: 1,
      marginLeft: 20,
      justifyContent: 'center',
    },
    avatar: {
      marginBottom: 0,
    },
    userName: {
      color: theme.colors.primary,
      marginBottom: 8,
      textAlign: 'left',
    },
    userEmail: {
      textAlign: 'left',
      color: theme.colors.onSurfaceVariant,
    },
    signOutIcon: {
      margin: 0,
    },
    icon: {
      marginBottom: 16,
    },
    title: {
      color: theme.colors.primary,
      marginBottom: 16,
      textAlign: 'center',
    },
    description: {
      textAlign: 'center',
      color: theme.colors.onSurfaceVariant,
      lineHeight: 24,
    },
  });
