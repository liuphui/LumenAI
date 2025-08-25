# Firebase Authentication Setup

This document explains the Firebase authentication implementation in the LumenAI app.

## Current Implementation

The app now includes Firebase authentication with the following features:

### 📁 Files Created/Modified

1. **Firebase Configuration**
   - `src/config/firebaseConfig.ts` - Firebase app initialization

2. **Authentication Service**
   - `src/services/auth/authService.ts` - Handles authentication logic

3. **Context & State Management**
   - `src/context/AuthContext.tsx` - Global authentication state

4. **Screens**
   - `src/screens/auth/LoginScreen.tsx` - Login interface
   - Updated `src/screens/main/SettingsScreen.tsx` - User profile & logout

5. **Navigation**
   - Updated `src/navigation/AppNavigator.tsx` - Conditional navigation
   - Updated `src/types/navigation.ts` - Navigation types

6. **App Entry Point**
   - Updated `App.tsx` - Wrapped with AuthProvider

### 🚀 Features Implemented

- **Demo Authentication**: Currently uses anonymous Firebase auth with demo user profile
- **Conditional Navigation**: Shows login screen when not authenticated, main app when authenticated
- **User Profile Display**: Shows user info in settings screen
- **Logout Functionality**: Sign out with confirmation dialog
- **Loading States**: Shows loading spinner during authentication
- **Error Handling**: Proper error messages and handling
- **Persistent State**: Authentication state persists across app restarts

### 🎯 How It Works

1. **App Start**: App checks authentication state
2. **Not Authenticated**: Shows login screen
3. **Login**: User taps "Sign in with Google" (demo implementation)
4. **Authentication**: Creates anonymous user with demo Google profile
5. **Authenticated**: Redirects to main app
6. **Logout**: Available in Settings screen

### 🔧 Current Demo Implementation

The current implementation uses **anonymous Firebase authentication** with demo user data for development purposes:

- **Display Name**: "Demo User"
- **Email**: "demo.user@gmail.com" (stored in AsyncStorage)
- **Profile Photo**: Default Google avatar URL

### 🌟 Production Setup

To implement real Google authentication for production:

#### 1. Google Cloud Console Setup

1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Create or select your project
3. Enable Google+ API and Google Sign-In API
4. Create OAuth 2.0 credentials:
   - **Web client**: For Firebase Console
   - **Android client**: For Android app (if building for Android)
   - **iOS client**: For iOS app (if building for iOS)

#### 2. Firebase Console Setup

1. Go to [Firebase Console](https://console.firebase.google.com/)
2. Select your project
3. Go to Authentication > Sign-in method
4. Enable Google authentication
5. Add your OAuth client IDs

#### 3. Update Code for Production

Replace the demo implementation in `src/services/auth/authService.ts`:

```typescript
// Replace the signInWithGoogle method with:
async signInWithGoogle(): Promise<User | null> {
  try {
    const redirectUri = AuthSession.makeRedirectUri();
    
    const request = new AuthSession.AuthRequest({
      clientId: 'YOUR_ACTUAL_GOOGLE_CLIENT_ID', // From Google Cloud Console
      scopes: ['openid', 'profile', 'email'],
      redirectUri,
      responseType: AuthSession.ResponseType.IdToken,
    });

    const result = await request.promptAsync({
      authorizationEndpoint: 'https://accounts.google.com/oauth/authorize',
    });

    if (result.type === 'success' && result.params?.id_token) {
      const credential = GoogleAuthProvider.credential(result.params.id_token);
      const userCredential = await signInWithCredential(auth, credential);
      return userCredential.user;
    } else {
      throw new Error('Authentication was cancelled or failed');
    }
  } catch (error: any) {
    console.error('Error signing in with Google:', error);
    throw this.handleAuthError(error);
  }
}
```

#### 4. App Configuration

Update `app.json` or `app.config.js` with OAuth scheme:

```json
{
  "expo": {
    "scheme": "your-app-scheme",
    "android": {
      "googleServicesFile": "./google-services.json"
    },
    "ios": {
      "googleServicesFile": "./GoogleService-Info.plist"
    }
  }
}
```

### 📱 Testing

The current demo implementation allows you to:

1. Start the app
2. See the login screen
3. Tap "Sign in with Google"
4. Get authenticated with demo user
5. Navigate through the app
6. View user profile in Settings
7. Sign out from Settings

### 🔐 Security Notes

- Firebase rules should be configured for production
- User data should be validated on the backend
- Implement proper error handling for network issues
- Consider implementing refresh token logic for long sessions

### 🎨 UI/UX Features

- **Material Design**: Uses React Native Paper components
- **Loading States**: Shows activity indicators during auth operations
- **Error Messages**: User-friendly error alerts
- **Consistent Theming**: Matches app's existing design
- **Responsive Design**: Works on different screen sizes

The authentication system is now fully integrated and ready for development and testing!
