// src/lib/firebase-client.ts
import { initializeApp, getApps } from "firebase/app";
import { getFirestore } from "firebase/firestore";
import { getAuth } from "firebase/auth";

// Your web app's Firebase configuration
// Get this from Firebase Console > Project Settings > Web App
const firebaseConfig = {
  apiKey: "AIzaSyCs4yECkT-e0Z2BflAL63qnYKpQJ8McTpA",
  authDomain: "makeitclick-b825d.firebaseapp.com",
  projectId: "makeitclick-b825d",
  storageBucket: "makeitclick-b825d.firebasestorage.app",
  messagingSenderId: "793829689558",
  appId: "1:793829689558:web:6b2afa656482a037592177",
};

// Initialize Firebase (client-side)
// Only initialize once
let app;
if (!getApps().length) {
  app = initializeApp(firebaseConfig);
} else {
  app = getApps()[0];
}

// Initialize services
export const db = getFirestore(app);
export const auth = getAuth(app);

export default app;
