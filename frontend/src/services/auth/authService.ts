import { 
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signInAnonymously,
  signOut, 
  User,
  onAuthStateChanged,
  updateProfile
} from 'firebase/auth';
import { auth } from '../../config/firebaseConfig';
import AsyncStorage from '@react-native-async-storage/async-storage';

class AuthService {
  constructor() {
    // Initialize any required setup
  }

  // Anonymous Sign-In (Guest mode)
  async signInAnonymously(): Promise<User | null> {
    try {
      const userCredential = await signInAnonymously(auth);
      const user = userCredential.user;
      
      // Update profile with guest user data
      await updateProfile(user, {
        displayName: 'Guest User',
        photoURL: 'https://lh3.googleusercontent.com/a/default-user=s96-c'
      });

      // Store guest user info
      await AsyncStorage.setItem('userEmail', 'guest@lumenai.app');
      
      return user;
    } catch (error: any) {
      console.error('Error signing in anonymously:', error);
      throw this.handleAuthError(error);
    }
  }

  // Demo Google Sign-In (keep for compatibility)
  async signInWithGoogle(): Promise<User | null> {
    // Redirect to anonymous sign-in for now
    return this.signInAnonymously();
  }

  // Email/Password sign in (for future use)
  async signInWithEmail(email: string, password: string): Promise<User | null> {
    try {
      const userCredential = await signInWithEmailAndPassword(auth, email, password);
      return userCredential.user;
    } catch (error: any) {
      console.error('Error signing in with email:', error);
      throw this.handleAuthError(error);
    }
  }

  // Create account with email/password (for future use)
  async createAccount(email: string, password: string, displayName: string): Promise<User | null> {
    try {
      const userCredential = await createUserWithEmailAndPassword(auth, email, password);
      const user = userCredential.user;
      
      await updateProfile(user, {
        displayName: displayName,
      });
      
      return user;
    } catch (error: any) {
      console.error('Error creating account:', error);
      throw this.handleAuthError(error);
    }
  }

  // Sign out
  async signOut(): Promise<void> {
    try {
      await signOut(auth);
    } catch (error: any) {
      console.error('Error signing out:', error);
      throw error;
    }
  }

  // Get current user
  getCurrentUser(): User | null {
    return auth.currentUser;
  }

  // Listen to auth state changes
  onAuthStateChanged(callback: (user: User | null) => void) {
    return onAuthStateChanged(auth, callback);
  }

  // Handle authentication errors
  private handleAuthError(error: any): Error {
    switch (error.code) {
      case 'auth/email-already-in-use':
        return new Error('This email is already registered. Please use a different email or sign in.');
      case 'auth/weak-password':
        return new Error('Password is too weak. Please choose a stronger password.');
      case 'auth/invalid-email':
        return new Error('Please enter a valid email address.');
      case 'auth/user-not-found':
        return new Error('No account found with this email. Please check your email or create an account.');
      case 'auth/wrong-password':
        return new Error('Incorrect password. Please try again.');
      case 'auth/user-disabled':
        return new Error('This account has been disabled. Please contact support.');
      case 'auth/operation-not-allowed':
        return new Error('This authentication method is not enabled. Please contact support.');
      case 'auth/network-request-failed':
        return new Error('Network error. Please check your internet connection and try again.');
      case 'auth/too-many-requests':
        return new Error('Too many failed attempts. Please try again later.');
      case 'auth/popup-closed-by-user':
        return new Error('Sign-in was cancelled');
      case 'auth/popup-blocked':
        return new Error('Pop-up was blocked by the browser');
      default:
        return new Error(error.message || 'Authentication failed. Please try again.');
    }
  }
}

export default new AuthService();
