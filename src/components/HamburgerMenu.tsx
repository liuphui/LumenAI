import React, { useRef } from 'react';
import {
  View,
  StyleSheet,
  Animated,
  TouchableOpacity,
  TouchableWithoutFeedback,
  Dimensions,
  Text,
  Easing,
} from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { useTheme, MD3Theme, IconButton, Text as PaperText } from 'react-native-paper';
import { useNavigation } from '@react-navigation/native';

const { width: screenWidth } = Dimensions.get('window');

interface MenuItem {
  id: string;
  label: string;
  icon: keyof typeof MaterialIcons.glyphMap;
  screen: string;
}

interface HamburgerMenuProps {
  isVisible: boolean;
  onClose: () => void;
}

const menuItems: MenuItem[] = [
  { id: 'home', label: 'Home (Input)', icon: 'edit', screen: 'Input' },
  { id: 'challenges', label: 'Daily Challenges', icon: 'emoji-events', screen: 'DailyLogin' },
  {
    id: 'history',
    label: 'History & Analytics',
    icon: 'analytics',
    screen: 'History',
  },
  {
    id: 'activities',
    label: 'Activities',
    icon: 'fitness-center',
    screen: 'Activities',
  },
  {
    id: 'leaderboard',
    label: 'Leaderboard',
    icon: 'leaderboard',
    screen: 'Leaderboard',
  },
  {
    id: 'voiceLibrary',
    label: 'Voice Library',
    icon: 'library-music',
    screen: 'VoiceLibrary',
  },
  { id: 'settings', label: 'Settings', icon: 'settings', screen: 'Settings' },
];

export default function HamburgerMenu({
  isVisible,
  onClose,
}: HamburgerMenuProps) {
  const theme = useTheme();
  const styles = createStyles(theme);
  const navigation = useNavigation();
  const slideAnim = useRef(new Animated.Value(-280)).current;
  const backdropAnim = useRef(new Animated.Value(0)).current;
  const menuItemAnims = useRef(
    menuItems.map(() => new Animated.Value(0))
  ).current;
  const [isAnimating, setIsAnimating] = React.useState(false);

  React.useEffect(() => {
    if (isVisible) {
      setIsAnimating(true);
      // Opening animations
      Animated.parallel([
        Animated.timing(slideAnim, {
          toValue: 0,
          duration: 350,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.timing(backdropAnim, {
          toValue: 1,
          duration: 300,
          useNativeDriver: true,
        }),
      ]).start(() => {
        setIsAnimating(false);
      });

      // Staggered menu item animations
      const menuItemAnimations = menuItemAnims.map((anim, index) =>
        Animated.timing(anim, {
          toValue: 1,
          duration: 200,
          delay: 100 + index * 50,
          easing: Easing.out(Easing.quad),
          useNativeDriver: true,
        })
      );
      
      Animated.parallel(menuItemAnimations).start();
    } else if (!isVisible) {
      setIsAnimating(true);
      // Closing animations
      Animated.parallel([
        Animated.timing(slideAnim, {
          toValue: -280,
          duration: 280,
          easing: Easing.in(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.timing(backdropAnim, {
          toValue: 0,
          duration: 280,
          useNativeDriver: true,
        }),
      ]).start(() => {
        setIsAnimating(false);
        // Reset menu item animations after closing
        menuItemAnims.forEach(anim => anim.setValue(0));
      });
    }
  }, [isVisible, slideAnim, backdropAnim, menuItemAnims, isAnimating]);

  const handleMenuItemPress = (screen: string) => {
    onClose();
    navigation.navigate(screen as never);
  };

  if (!isVisible && !isAnimating) return null;

  return (
    <View style={styles.overlay}>
      <TouchableWithoutFeedback onPress={onClose}>
        <Animated.View 
          style={[
            styles.backdrop,
            {
              opacity: backdropAnim,
            },
          ]} 
        />
      </TouchableWithoutFeedback>

      <Animated.View
        style={[
          styles.menuContainer,
          {
            transform: [{ translateX: slideAnim }],
          },
        ]}
      >
        <View style={styles.menuHeader}>
          <View style={styles.logoContainer}>
            <IconButton
              icon="brain"
              size={36}
              iconColor={theme.colors.onPrimary}
              style={styles.logoIcon}
            />
            <PaperText variant="titleLarge" style={styles.appTitle}>
              LumenAI
            </PaperText>
          </View>
          <TouchableOpacity onPress={onClose} style={styles.closeButton}>
            <MaterialIcons
              name="close"
              size={24}
              color={theme.colors.onPrimary}
            />
          </TouchableOpacity>
        </View>

        <View style={styles.menuItems}>
          {menuItems.map((item, index) => (
            <Animated.View
              key={item.id}
              style={{
                opacity: menuItemAnims[index],
                transform: [
                  {
                    translateX: menuItemAnims[index].interpolate({
                      inputRange: [0, 1],
                      outputRange: [-50, 0],
                    }),
                  },
                ],
              }}
            >
              <TouchableOpacity
                style={styles.menuItem}
                onPress={() => handleMenuItemPress(item.screen)}
              >
                <MaterialIcons
                  name={item.icon}
                  size={24}
                  color={theme.colors.primary}
                  style={styles.menuIcon}
                />
                <Text style={styles.menuItemText}>{item.label}</Text>
              </TouchableOpacity>
            </Animated.View>
          ))}
        </View>

        <View style={styles.menuFooter}>
          <Text style={styles.footerText}>LumenAI v1.0</Text>
        </View>
      </Animated.View>
    </View>
  );
}

const createStyles = (theme: MD3Theme) =>
  StyleSheet.create({
    overlay: {
      position: 'absolute',
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      zIndex: 1000,
    },
    backdrop: {
      flex: 1,
      backgroundColor: 'rgba(0, 0, 0, 0.5)',
    },
    menuContainer: {
      position: 'absolute',
      left: 0,
      top: 0,
      bottom: 0,
      width: 280,
      backgroundColor: theme.colors.surface,
      shadowColor: theme.colors.shadow,
      shadowOffset: { width: 2, height: 0 },
      shadowOpacity: 0.25,
      shadowRadius: 5,
      elevation: 5,
    },
    menuHeader: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      padding: 20,
      paddingTop: 60, // Account for status bar
      backgroundColor: theme.colors.primary,
      borderBottomWidth: 1,
      borderBottomColor: theme.colors.outlineVariant,
    },
    logoContainer: {
      flexDirection: 'row',
      alignItems: 'center',
    },
    logoIcon: {
      margin: 0,
      marginRight: -8, // Reduce spacing between icon and text
    },
    appTitle: {
      fontWeight: 'bold',
      color: theme.colors.onPrimary,
      marginLeft: 4,
      fontSize: 22,
    },
    closeButton: {
      padding: 4,
    },
    menuItems: {
      flex: 1,
      paddingVertical: 20,
    },
    menuItem: {
      flexDirection: 'row',
      alignItems: 'center',
      paddingHorizontal: 20,
      paddingVertical: 15,
      borderBottomWidth: 1,
      borderBottomColor: theme.colors.outlineVariant,
    },
    menuIcon: {
      marginRight: 15,
      width: 24,
    },
    menuItemText: {
      fontSize: 16,
      color: theme.colors.onSurface,
      fontWeight: '500',
    },
    menuFooter: {
      padding: 20,
      borderTopWidth: 1,
      borderTopColor: theme.colors.outlineVariant,
      alignItems: 'center',
    },
    footerText: {
      fontSize: 12,
      color: theme.colors.onSurfaceVariant,
    },
  });
