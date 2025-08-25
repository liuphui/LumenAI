import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { useTheme } from 'react-native-paper';
import FallbackNavigator from '../navigation/FallbackNavigator';

interface NavigationErrorBoundaryProps {
  children: React.ReactNode;
}

interface NavigationErrorBoundaryState {
  hasError: boolean;
  error?: Error;
}

class NavigationErrorBoundary extends React.Component<
  NavigationErrorBoundaryProps,
  NavigationErrorBoundaryState
> {
  constructor(props: NavigationErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(error: Error): NavigationErrorBoundaryState {
    // Check if it's a navigation-related error
    if (error.message.includes('has not been registered yet') || 
        error.message.includes('navigator') ||
        error.message.includes('navigation')) {
      return { hasError: true, error };
    }
    
    // For other errors, let them bubble up
    throw error;
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    console.error('Navigation Error Boundary caught an error:', error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      console.log('🚨 Navigation error detected, using fallback navigator');
      return <FallbackNavigator />;
    }

    return this.props.children;
  }
}

function NavigationErrorFallback({ error }: { error?: Error }) {
  // This is kept for compatibility but not used anymore
  return <FallbackNavigator />;
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  title: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 10,
  },
  message: {
    fontSize: 16,
    textAlign: 'center',
    marginBottom: 20,
  },
  debug: {
    fontSize: 12,
    textAlign: 'center',
    fontFamily: 'monospace',
  },
});

export default NavigationErrorBoundary;
