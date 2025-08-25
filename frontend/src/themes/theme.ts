import { MD3LightTheme, configureFonts } from 'react-native-paper';
import { DefaultTheme as NavigationDefaultTheme } from '@react-navigation/native';

const palette = {
  // Base colors
  primary: '#4DBB8E', // Main emerald green
  secondary: '#73BBC1', // Soft teal
  tertiary: '#9BCCA1', // Light sage
  accent: '#4A8394', // Deep ocean blue
  background: '#F9F5ED', // Warm cream
  surfaceLight: '#FFFFFF', // Pure white

  // Additional colors for UI elements
  success: '#9BCCA1', // Matching tertiary for consistency
  error: '#E57373', // Soft red
  warning: '#FFB74D', // Muted orange
  info: '#64B5F6', // Soft blue

  // Color variations
  primaryLight: '#7BCCA9', // Lighter emerald
  primaryDark: '#3A9471', // Darker emerald
  secondaryLight: '#9FD1D5', // Lighter teal
  secondaryDark: '#558B90', // Darker teal
};

const fonts = configureFonts({
  config: {
    fontFamily: 'System',
  },
});

export const paperTheme = {
  ...MD3LightTheme,
  fonts,
  colors: {
    ...MD3LightTheme.colors,

    // Base colors
    primary: palette.primary,
    primaryContainer: palette.primaryLight,
    secondary: palette.secondary,
    secondaryContainer: palette.secondaryLight,
    tertiary: palette.tertiary,
    tertiaryContainer: palette.accent,
    surface: palette.surfaceLight,
    surfaceVariant: palette.background,
    background: palette.background,

    // Text colors - using softer blacks for better readability
    onPrimary: '#FFFFFF',
    onPrimaryContainer: '#1A1A1A',
    onSecondary: '#FFFFFF',
    onSecondaryContainer: '#1A1A1A',
    onSurface: '#2D2D2D',
    onSurfaceVariant: '#2D2D2D',
    onBackground: '#2D2D2D',

    // Utility colors
    error: palette.error,
    errorContainer: '#FFEBEE',
    onError: '#FFFFFF',
    onErrorContainer: '#D32F2F',

    // Surface colors for different elevations
    elevation: {
      level0: 'transparent',
      level1: palette.surfaceLight,
      level2: `${palette.surfaceLight}F5`,
      level3: `${palette.surfaceLight}EA`,
      level4: `${palette.surfaceLight}E0`,
      level5: `${palette.surfaceLight}D6`,
    },

    // Additional UI colors with reduced opacity for subtlety
    disabled: 'rgba(0, 0, 0, 0.26)',
    placeholder: 'rgba(0, 0, 0, 0.54)',
    backdrop: 'rgba(0, 0, 0, 0.4)',
  },
};

export const navigationTheme = {
  ...NavigationDefaultTheme,
  colors: {
    ...NavigationDefaultTheme.colors,
    primary: palette.primary,
    background: palette.background,
    card: palette.surfaceLight,
    text: '#2D2D2D',
    border: palette.primaryLight,
    notification: palette.error,
  },
};

export const tabTheme = {
  tabBarActiveTintColor: palette.primary,
  tabBarInactiveTintColor: palette.primaryDark,
  tabBarStyle: {
    backgroundColor: palette.surfaceLight,
    borderTopColor: palette.primaryLight,
    borderTopWidth: 0.5,
    elevation: 0,
    shadowOpacity: 0,
  },
  headerStyle: {
    backgroundColor: palette.primary,
    elevation: 0,
    shadowOpacity: 0,
  },
  headerTintColor: '#FFFFFF',
};

export default {
  palette,
  paperTheme,
  navigationTheme,
  tabTheme,
};
