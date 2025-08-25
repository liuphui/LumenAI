import React, { useState } from 'react';
import { 
  View, 
  StyleSheet, 
  Alert, 
  ScrollView, 
  Dimensions,
  StatusBar 
} from 'react-native';
import { 
  Button, 
  Text, 
  TextInput, 
  Surface, 
  useTheme, 
  MD3Theme,
  HelperText,
  ActivityIndicator,
  IconButton 
} from 'react-native-paper';
import { LinearGradient } from 'expo-linear-gradient';
import { useAuth } from '../../context/AuthContext';
import { useNavigation } from '@react-navigation/native';

const { width, height } = Dimensions.get('window');
const isTablet = width >= 768;

export default function SignUpScreen() {
  const theme = useTheme();
  const styles = createStyles(theme, isTablet);
  const navigation = useNavigation();
  const { createAccount } = useAuth();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  // Validation states
  const [emailError, setEmailError] = useState('');
  const [passwordError, setPasswordError] = useState('');
  const [confirmPasswordError, setConfirmPasswordError] = useState('');
  const [displayNameError, setDisplayNameError] = useState('');

  const validateEmail = (email: string) => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  };

  const validatePassword = (password: string) => {
    return password.length >= 6;
  };

  const validateForm = () => {
    let isValid = true;

    // Reset errors
    setEmailError('');
    setPasswordError('');
    setConfirmPasswordError('');
    setDisplayNameError('');

    // Validate display name
    if (!displayName.trim()) {
      setDisplayNameError('Display name is required');
      isValid = false;
    }

    // Validate email
    if (!email.trim()) {
      setEmailError('Email is required');
      isValid = false;
    } else if (!validateEmail(email)) {
      setEmailError('Please enter a valid email address');
      isValid = false;
    }

    // Validate password
    if (!password) {
      setPasswordError('Password is required');
      isValid = false;
    } else if (!validatePassword(password)) {
      setPasswordError('Password must be at least 6 characters long');
      isValid = false;
    }

    // Validate confirm password
    if (!confirmPassword) {
      setConfirmPasswordError('Please confirm your password');
      isValid = false;
    } else if (password !== confirmPassword) {
      setConfirmPasswordError('Passwords do not match');
      isValid = false;
    }

    return isValid;
  };

  const handleSignUp = async () => {
    if (!validateForm()) {
      return;
    }

    try {
      setLoading(true);
      await createAccount(email.trim(), password, displayName.trim());
    } catch (error: any) {
      let errorMessage = 'Failed to create account. Please try again.';
      
      if (error.code === 'auth/email-already-in-use') {
        errorMessage = 'This email is already registered. Please use a different email or sign in.';
      } else if (error.code === 'auth/weak-password') {
        errorMessage = 'Password is too weak. Please choose a stronger password.';
      } else if (error.code === 'auth/invalid-email') {
        errorMessage = 'Please enter a valid email address.';
      }
      
      Alert.alert('Sign Up Error', errorMessage);
    } finally {
      setLoading(false);
    }
  };

  const handleBackToLogin = () => {
    navigation.goBack();
  };

  return (
    <>
      <StatusBar barStyle="light-content" backgroundColor="transparent" translucent />
      <View style={styles.container}>
        <LinearGradient
          colors={[theme.colors.tertiary, theme.colors.secondary, theme.colors.primary]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.gradientBackground}
        >
          {/* Floating decorative elements */}
          <View style={[styles.floatingElement, styles.floatingElement1]} />
          <View style={[styles.floatingElement, styles.floatingElement2]} />
          <View style={[styles.floatingElement, styles.floatingElement3]} />
        </LinearGradient>

        {isTablet ? (
          // Two-column layout for tablets and larger screens
          <View style={styles.mainContainer}>
            {/* Left Column - Branding */}
            <View style={styles.leftColumn}>
              <View style={styles.brandingContainer}>
                <View style={styles.logoContainer}>
                  <IconButton
                    icon="account-plus"
                    size={80}
                    iconColor={theme.colors.primary}
                    style={styles.logoIcon}
                  />
                </View>
                <Text variant="headlineLarge" style={styles.appTitle}>
                  Join LumenAI
                </Text>
                <Text variant="titleLarge" style={styles.tagline}>
                  because mental health matters
                </Text>
                <Text variant="bodyLarge" style={styles.welcomeText}>
                  Start your journey to better mental wellness today
                </Text>
              </View>
            </View>

            {/* Right Column - Form */}
            <ScrollView 
              style={styles.rightColumn}
              contentContainerStyle={styles.formScrollContent}
              showsVerticalScrollIndicator={false}
            >
              <View style={styles.formContainer}>
              <Surface style={styles.surface} elevation={5}>
                <Text variant="headlineSmall" style={styles.formTitle}>
                  Create your account
                </Text>
                <Text variant="bodyMedium" style={styles.formSubtitle}>
                  Join thousands on their wellness journey
                </Text>

                <View style={styles.form}>
                  {/* Display Name Input */}
                  <View style={styles.inputContainer}>
                    <TextInput
                      label="Display Name"
                      value={displayName}
                      onChangeText={setDisplayName}
                      mode="outlined"
                      style={styles.input}
                      error={!!displayNameError}
                      disabled={loading}
                      left={<TextInput.Icon icon="account-outline" />}
                      outlineStyle={styles.inputOutline}
                    />
                    <HelperText type="error" visible={!!displayNameError} style={styles.helperText}>
                      {displayNameError}
                    </HelperText>
                  </View>

                  {/* Email Input */}
                  <View style={styles.inputContainer}>
                    <TextInput
                      label="Email"
                      value={email}
                      onChangeText={setEmail}
                      mode="outlined"
                      keyboardType="email-address"
                      autoCapitalize="none"
                      style={styles.input}
                      error={!!emailError}
                      disabled={loading}
                      left={<TextInput.Icon icon="email-outline" />}
                      outlineStyle={styles.inputOutline}
                    />
                    <HelperText type="error" visible={!!emailError} style={styles.helperText}>
                      {emailError}
                    </HelperText>
                  </View>

                  {/* Password Input */}
                  <View style={styles.inputContainer}>
                    <TextInput
                      label="Password"
                      value={password}
                      onChangeText={setPassword}
                      mode="outlined"
                      secureTextEntry={!showPassword}
                      left={<TextInput.Icon icon="lock-outline" />}
                      right={
                        <TextInput.Icon
                          icon={showPassword ? 'eye-off' : 'eye'}
                          onPress={() => setShowPassword(!showPassword)}
                        />
                      }
                      style={styles.input}
                      error={!!passwordError}
                      disabled={loading}
                      outlineStyle={styles.inputOutline}
                    />
                    <HelperText type="error" visible={!!passwordError} style={styles.helperText}>
                      {passwordError}
                    </HelperText>
                  </View>

                  {/* Confirm Password Input */}
                  <View style={styles.inputContainer}>
                    <TextInput
                      label="Confirm Password"
                      value={confirmPassword}
                      onChangeText={setConfirmPassword}
                      mode="outlined"
                      secureTextEntry={!showConfirmPassword}
                      left={<TextInput.Icon icon="lock-check-outline" />}
                      right={
                        <TextInput.Icon
                          icon={showConfirmPassword ? 'eye-off' : 'eye'}
                          onPress={() => setShowConfirmPassword(!showConfirmPassword)}
                        />
                      }
                      style={styles.input}
                      error={!!confirmPasswordError}
                      disabled={loading}
                      outlineStyle={styles.inputOutline}
                    />
                    <HelperText type="error" visible={!!confirmPasswordError} style={styles.helperText}>
                      {confirmPasswordError}
                    </HelperText>
                  </View>

                  {/* Sign Up Button */}
                  <Button
                    mode="contained"
                    onPress={handleSignUp}
                    disabled={loading}
                    style={styles.signUpButton}
                    contentStyle={styles.buttonContent}
                    buttonColor={theme.colors.primary}
                    icon="account-plus"
                  >
                    {loading ? (
                      <ActivityIndicator size="small" color="white" />
                    ) : (
                      'Create Account'
                    )}
                  </Button>

                  {/* Back to Login */}
                  <Button
                    mode="text"
                    onPress={handleBackToLogin}
                    disabled={loading}
                    style={styles.backButton}
                    textColor={theme.colors.primary}
                    icon="arrow-left"
                  >
                    Already have an account? Sign In
                  </Button>
                </View>
              </Surface>
              </View>
            </ScrollView>
          </View>
        ) : (
          // Single-column layout for mobile phones
          <ScrollView 
            style={styles.mobileContainer}
            contentContainerStyle={styles.mobileScrollContent}
            showsVerticalScrollIndicator={false}
          >
            {/* Mobile Branding Section */}
            <View style={styles.mobileBrandingContainer}>
              <View style={styles.mobileLogoContainer}>
                <IconButton
                  icon="account-plus"
                  size={60}
                  iconColor={theme.colors.primary}
                  style={styles.logoIcon}
                />
              </View>
              <Text variant="headlineMedium" style={styles.mobileAppTitle}>
                Join LumenAI
              </Text>
              <Text variant="titleMedium" style={styles.mobileTagline}>
                because mental health matters
              </Text>
              <Text variant="bodyMedium" style={styles.mobileWelcomeText}>
                Start your journey to better mental wellness today
              </Text>
            </View>

            {/* Mobile Form */}
            <View style={styles.mobileFormContainer}>
              <Surface style={styles.mobileSurface} elevation={5}>
                <Text variant="headlineSmall" style={styles.formTitle}>
                  Create your account
                </Text>
                <Text variant="bodyMedium" style={styles.formSubtitle}>
                  Join thousands on their wellness journey
                </Text>

                <View style={styles.form}>
                  {/* Display Name Input */}
                  <View style={styles.inputContainer}>
                    <TextInput
                      label="Display Name"
                      value={displayName}
                      onChangeText={setDisplayName}
                      mode="outlined"
                      style={styles.input}
                      error={!!displayNameError}
                      disabled={loading}
                      left={<TextInput.Icon icon="account-outline" />}
                      outlineStyle={styles.inputOutline}
                    />
                    <HelperText type="error" visible={!!displayNameError} style={styles.helperText}>
                      {displayNameError}
                    </HelperText>
                  </View>

                  {/* Email Input */}
                  <View style={styles.inputContainer}>
                    <TextInput
                      label="Email"
                      value={email}
                      onChangeText={setEmail}
                      mode="outlined"
                      keyboardType="email-address"
                      autoCapitalize="none"
                      style={styles.input}
                      error={!!emailError}
                      disabled={loading}
                      left={<TextInput.Icon icon="email-outline" />}
                      outlineStyle={styles.inputOutline}
                    />
                    <HelperText type="error" visible={!!emailError} style={styles.helperText}>
                      {emailError}
                    </HelperText>
                  </View>

                  {/* Password Input */}
                  <View style={styles.inputContainer}>
                    <TextInput
                      label="Password"
                      value={password}
                      onChangeText={setPassword}
                      mode="outlined"
                      secureTextEntry={!showPassword}
                      left={<TextInput.Icon icon="lock-outline" />}
                      right={
                        <TextInput.Icon
                          icon={showPassword ? 'eye-off' : 'eye'}
                          onPress={() => setShowPassword(!showPassword)}
                        />
                      }
                      style={styles.input}
                      error={!!passwordError}
                      disabled={loading}
                      outlineStyle={styles.inputOutline}
                    />
                    <HelperText type="error" visible={!!passwordError} style={styles.helperText}>
                      {passwordError}
                    </HelperText>
                  </View>

                  {/* Confirm Password Input */}
                  <View style={styles.inputContainer}>
                    <TextInput
                      label="Confirm Password"
                      value={confirmPassword}
                      onChangeText={setConfirmPassword}
                      mode="outlined"
                      secureTextEntry={!showConfirmPassword}
                      left={<TextInput.Icon icon="lock-check-outline" />}
                      right={
                        <TextInput.Icon
                          icon={showConfirmPassword ? 'eye-off' : 'eye'}
                          onPress={() => setShowConfirmPassword(!showConfirmPassword)}
                        />
                      }
                      style={styles.input}
                      error={!!confirmPasswordError}
                      disabled={loading}
                      outlineStyle={styles.inputOutline}
                    />
                    <HelperText type="error" visible={!!confirmPasswordError} style={styles.helperText}>
                      {confirmPasswordError}
                    </HelperText>
                  </View>

                  {/* Sign Up Button */}
                  <Button
                    mode="contained"
                    onPress={handleSignUp}
                    disabled={loading}
                    style={styles.signUpButton}
                    contentStyle={styles.buttonContent}
                    buttonColor={theme.colors.primary}
                    icon="account-plus"
                  >
                    {loading ? (
                      <ActivityIndicator size="small" color="white" />
                    ) : (
                      'Create Account'
                    )}
                  </Button>

                  {/* Back to Login */}
                  <Button
                    mode="text"
                    onPress={handleBackToLogin}
                    disabled={loading}
                    style={styles.backButton}
                    textColor={theme.colors.primary}
                    icon="arrow-left"
                  >
                    Already have an account? Sign In
                  </Button>
                </View>
              </Surface>
            </View>
          </ScrollView>
        )}
      </View>
    </>
  );
}

const createStyles = (theme: MD3Theme, isTablet: boolean) =>
  StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: theme.colors.background,
    },
    gradientBackground: {
      position: 'absolute',
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      opacity: 0.1,
    },
    floatingElement: {
      position: 'absolute',
      backgroundColor: theme.colors.onPrimary,
      borderRadius: 50,
      opacity: 0.1,
    },
    floatingElement1: {
      width: 120,
      height: 120,
      top: height * 0.08,
      left: width * 0.1,
    },
    floatingElement2: {
      width: 80,
      height: 80,
      top: height * 0.4,
      right: width * 0.15,
    },
    floatingElement3: {
      width: 90,
      height: 90,
      bottom: height * 0.15,
      left: width * 0.2,
    },
    // Tablet/Desktop styles
    mainContainer: {
      flex: 1,
      flexDirection: 'row',
      minHeight: height,
    },
    leftColumn: {
      flex: 1,
      justifyContent: 'center',
      alignItems: 'center',
      paddingHorizontal: 40,
      paddingVertical: 60,
    },
    rightColumn: {
      flex: 1,
      backgroundColor: theme.colors.surface,
    },
    brandingContainer: {
      alignItems: 'center',
      maxWidth: 400,
    },
    formScrollContent: {
      flexGrow: 1,
      justifyContent: 'center',
      paddingHorizontal: 40,
      paddingVertical: 60,
    },
    logoContainer: {
      backgroundColor: theme.colors.onPrimary,
      borderRadius: 50,
      padding: 15,
      marginBottom: 30,
      shadowColor: theme.colors.primary,
      shadowOffset: { width: 0, height: 6 },
      shadowOpacity: 0.3,
      shadowRadius: 12,
      elevation: 12,
    },
    logoIcon: {
      margin: 0,
    },
    appTitle: {
      fontWeight: 'bold',
      color: theme.colors.primary,
      marginBottom: 16,
      textAlign: 'center',
      fontSize: 48,
    },
    tagline: {
      color: theme.colors.secondary,
      fontStyle: 'italic',
      marginBottom: 24,
      textAlign: 'center',
      letterSpacing: 1,
      fontSize: 20,
    },
    welcomeText: {
      color: theme.colors.onSurfaceVariant,
      textAlign: 'center',
      lineHeight: 28,
      opacity: 0.8,
      fontSize: 16,
      maxWidth: 350,
    },
    formContainer: {
      width: '100%',
      maxWidth: 400,
      alignSelf: 'center',
    },

    // Mobile styles
    mobileContainer: {
      flex: 1,
    },
    mobileScrollContent: {
      flexGrow: 1,
      paddingHorizontal: 20,
      paddingVertical: 40,
    },
    mobileBrandingContainer: {
      alignItems: 'center',
      marginBottom: 40,
      paddingHorizontal: 20,
    },
    mobileLogoContainer: {
      backgroundColor: theme.colors.onPrimary,
      borderRadius: 40,
      padding: 12,
      marginBottom: 20,
      shadowColor: theme.colors.primary,
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.3,
      shadowRadius: 8,
      elevation: 8,
    },
    mobileAppTitle: {
      fontWeight: 'bold',
      color: theme.colors.primary,
      marginBottom: 12,
      textAlign: 'center',
      fontSize: 32,
    },
    mobileTagline: {
      color: theme.colors.secondary,
      fontStyle: 'italic',
      marginBottom: 16,
      textAlign: 'center',
      letterSpacing: 0.5,
      fontSize: 16,
    },
    mobileWelcomeText: {
      color: theme.colors.onSurfaceVariant,
      textAlign: 'center',
      lineHeight: 22,
      opacity: 0.8,
      fontSize: 14,
      maxWidth: 300,
    },
    mobileFormContainer: {
      width: '100%',
      alignSelf: 'center',
    },
    mobileSurface: {
      padding: 24,
      borderRadius: 20,
      backgroundColor: theme.colors.surface,
      shadowColor: theme.colors.primary,
      shadowOffset: { width: 0, height: 6 },
      shadowOpacity: 0.15,
      shadowRadius: 12,
    },
    surface: {
      padding: 32,
      borderRadius: 24,
      backgroundColor: theme.colors.surface,
      shadowColor: theme.colors.primary,
      shadowOffset: { width: 0, height: 8 },
      shadowOpacity: 0.15,
      shadowRadius: 16,
    },
    formTitle: {
      textAlign: 'center',
      fontWeight: 'bold',
      color: theme.colors.primary,
      marginBottom: 8,
    },
    formSubtitle: {
      textAlign: 'center',
      color: theme.colors.onSurfaceVariant,
      marginBottom: 32,
      opacity: 0.8,
    },
    form: {
      width: '100%',
    },
    inputContainer: {
      marginBottom: 20,
    },
    input: {
      backgroundColor: theme.colors.surface,
    },
    inputOutline: {
      borderRadius: 16,
      borderWidth: 2,
    },
    helperText: {
      marginLeft: 12,
      marginTop: 4,
    },
    signUpButton: {
      marginTop: 24,
      marginBottom: 16,
      borderRadius: 28,
      shadowColor: theme.colors.primary,
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.3,
      shadowRadius: 8,
      elevation: 6,
    },
    backButton: {
      marginTop: 16,
      borderRadius: 20,
    },
    buttonContent: {
      paddingVertical: 12,
      paddingHorizontal: 16,
    },
  });
