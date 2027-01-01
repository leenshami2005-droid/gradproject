import { pilotConfig } from "./pilot";
import { initializeApp } from "firebase/app";
import { connectAuthEmulator } from "firebase/auth";
import { getFirestore, connectFirestoreEmulator } from "firebase/firestore";
import { createAuth } from "./firebaseAuth";

const firebaseConfig = {
  apiKey: "AIzaSyBlM9M30Ln7NN8Potot3X1vtWf4Hw1kPTI",
  authDomain: "rifq-app-2026.firebaseapp.com",
  projectId: "rifq-app-2026",
  storageBucket: "rifq-app-2026.firebasestorage.app",
  messagingSenderId: "354054979043",
  appId: "1:354054979043:web:91f3cfc42b7a8f7042f4d6"
};
// Explicit opt-in for isolated Expo Go testing. A distinct app and key keep
// emulator sessions separate from accounts in the normal configuration.
const configuredHost = process.env.EXPO_PUBLIC_RIFQ_EMULATOR_HOST;
const host = configuredHost?.trim() ?? "127.0.0.1";
const local = process.env.EXPO_PUBLIC_RIFQ_LOCAL === "1";
if (configuredHost !== undefined && !local) {
  throw new Error("An emulator host requires EXPO_PUBLIC_RIFQ_LOCAL=1.");
}
if (host !== "127.0.0.1") {
  const parts = host.split(".").map(Number);
  const [first, second] = parts;
  const privateIP = first === 10 || (first === 192 && second === 168) ||
    (first === 172 && second >= 16 && second <= 31);
  if (!privateIP || parts.length !== 4 || parts.join(".") !== host ||
      !parts.every(n => Number.isInteger(n) && n >= 0 && n <= 255)) {
    throw new Error("Set EXPO_PUBLIC_RIFQ_LOCAL=1 and use a private Mac IPv4 address without a port.");
  }
}
const pilot = pilotConfig({
  mode: process.env.EXPO_PUBLIC_RIFQ_PILOT,
  local,
  demo: process.env.EXPO_PUBLIC_IMPACT_DEMO === "1",
  projectId: process.env.EXPO_PUBLIC_PILOT_PROJECT_ID,
  apiKey: process.env.EXPO_PUBLIC_PILOT_API_KEY,
  appId: process.env.EXPO_PUBLIC_PILOT_APP_ID,
}, firebaseConfig.apiKey);
export const isPilot = Boolean(pilot);
const app = pilot ? initializeApp(pilot, pilot.projectId) : local ? initializeApp({
  apiKey: "demo-rifq-only", projectId: "demo-rifq", appId: "demo-rifq",
}, "local-rifq") : initializeApp(firebaseConfig);
const db = getFirestore(app);
const auth = createAuth(app);
if (local) {
  connectAuthEmulator(auth, "http://" + host + ":9099");
  connectFirestoreEmulator(db, host, 8080);
}

export { auth, db };


export default app;
