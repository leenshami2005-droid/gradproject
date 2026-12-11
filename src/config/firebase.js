import { initializeApp } from "firebase/app";
import {
  initializeAuth,
  getReactNativePersistence
} from "firebase/auth";
import { getFirestore } from "firebase/firestore";
import AsyncStorage from "@react-native-async-storage/async-storage";

const firebaseConfig = {
  apiKey: "AIzaSyBlM9M30Ln7NN8Potot3X1vtWf4Hw1kPTI",
  authDomain: "rifq-app-2026.firebaseapp.com",
  projectId: "rifq-app-2026",
  storageBucket: "rifq-app-2026.firebasestorage.app",
  messagingSenderId: "354054979043",
  appId: "1:354054979043:web:91f3cfc42b7a8f7042f4d6"
};
const app = initializeApp(firebaseConfig);
const db = getFirestore(app);
const auth = initializeAuth(app, {
  persistence: getReactNativePersistence(AsyncStorage)
});

export { auth, db };


export default app;