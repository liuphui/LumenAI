import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';

const firebaseConfig = {
  apiKey: "AIzaSyBdy9wcShN42skJlC7tZQn9nswsdvU4bNo",
  authDomain: "lumenai-c6888.firebaseapp.com",
  projectId: "lumenai-c6888",
  storageBucket: "lumenai-c6888.firebasestorage.app",
  messagingSenderId: "225570579247",
  appId: "1:225570579247:web:e09d1c754889824931f7da",
  measurementId: "G-7MRTW5EDTP"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);

// Initialize Firebase Auth and get a reference to the service
export const auth = getAuth(app);
export default app;
