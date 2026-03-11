// Import the functions you need from the SDKs you need
import { initializeApp } from "firebase/app";
import { getAnalytics } from "firebase/analytics";
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signOut,
} from "firebase/auth";

// Your web app's Firebase configuration
// For Firebase JS SDK v7.20.0 and later, measurementId is optional
const firebaseConfig = {
  apiKey: "AIzaSyC5PUhBLvTg_cKkJcB5LCTTuZ2j0BSPuHY",
  authDomain: "progress-ai-253af.firebaseapp.com",
  projectId: "progress-ai-253af",
  storageBucket: "progress-ai-253af.firebasestorage.app",
  messagingSenderId: "968242644608",
  appId: "1:968242644608:web:439eb1c42a30d8449e4865",
  measurementId: "G-LXCKHK0E9D",
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const analytics = getAnalytics(app);

// Auth
export const auth = getAuth(app);
export const provider = new GoogleAuthProvider();
export { signInWithPopup, signOut };
