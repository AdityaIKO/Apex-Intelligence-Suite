import { initializeApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider } from 'firebase/auth';
import { getAnalytics } from 'firebase/analytics';

// Your web app's Firebase configuration
// For Firebase JS SDK v7.20.0 and later, measurementId is optional
// Your web app's Firebase configuration
// For Firebase JS SDK v7.20.0 and later, measurementId is optional
const firebaseConfig = {
    apiKey: "AIzaSyCeyCJ3uaD4TL_N-zkhC8x614ViOQ7UL88",
    authDomain: "apex-intelligence-suite-4ecb9.firebaseapp.com",
    projectId: "apex-intelligence-suite-4ecb9",
    storageBucket: "apex-intelligence-suite-4ecb9.firebasestorage.app",
    messagingSenderId: "64442774307",
    appId: "1:64442774307:web:83f4e18f09e7bf4d781296",
    measurementId: "G-SQ9YJP6WVP"
  };

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const analytics = getAnalytics(app);
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({
  prompt: 'select_account'
});
