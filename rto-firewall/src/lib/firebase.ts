// src/lib/firebase.ts
import admin from "firebase-admin";
import { getFirestore, CollectionReference } from "firebase-admin/firestore";
import { Merchant, Store, Order, CallLog, AutomationEvent } from "./types";
import * as path from "path";
import * as fs from "fs";

// Initialize Firebase Admin
if (!admin.apps.length) {
  try {
    const isProduction = process.env.NODE_ENV === "production";

    if (isProduction) {
      // Production: Use Vercel env vars
      const serviceAccount = JSON.parse(
        process.env.FIREBASE_SERVICE_ACCOUNT || "{}",
      );
      admin.initializeApp({
        credential: admin.credential.cert(serviceAccount),
      });
    } else {
      // Local Development: Use file
      const serviceAccountPath = path.join(
        process.cwd(),
        "firebase-service-account.json",
      );

      if (!fs.existsSync(serviceAccountPath)) {
        throw new Error(
          "firebase-service-account.json not found. Download it from Firebase Console.",
        );
      }

      const serviceAccount = JSON.parse(
        fs.readFileSync(serviceAccountPath, "utf8"),
      );

      admin.initializeApp({
        credential: admin.credential.cert(serviceAccount),
      });
    }

    console.log("[Firebase] Initialized successfully");
  } catch (error) {
    console.error("[Firebase] Initialization failed:", error);
    throw error;
  }
}

const db = getFirestore();

// Helper to create typed collection references
const createCollection = <T>(collectionName: string) => {
  return db.collection(collectionName) as CollectionReference<T>;
};

// Export Typed Collections
export const merchants = createCollection<Merchant>("merchants");
export const stores = createCollection<Store>("stores");
export const orders = createCollection<Order>("orders");
export const callLogs = createCollection<CallLog>("call_logs");
export const automationEvents =
  createCollection<AutomationEvent>("automation_events");

export { db, admin };
