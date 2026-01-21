import admin from 'firebase-admin';
import { getFirestore, CollectionReference } from 'firebase-admin/firestore';
import { Merchant, Store, Order, CallLog, AutomationEvent } from './types';

// Initialize Firebase Admin
if (!admin.apps.length) {
  try {
    admin.initializeApp({
      credential: admin.credential.applicationDefault(),
      // If identifying via env vars directly without a file, use:
      // credential: admin.credential.cert(JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT!))
    });
    console.log('[Firebase] Initialized successfully');
  } catch (error) {
    console.error('[Firebase] Initialization failed:', error);
  }
}

const db = getFirestore();

// Helper to create typed collection references
const createCollection = <T>(collectionName: string) => {
  return db.collection(collectionName) as CollectionReference<T>;
};

// Export Typed Collections
export const merchants = createCollection<Merchant>('merchants');
export const stores = createCollection<Store>('stores');
export const orders = createCollection<Order>('orders');
export const callLogs = createCollection<CallLog>('call_logs');
export const automationEvents = createCollection<AutomationEvent>('automation_events');

export { db, admin };
