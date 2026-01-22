// src/lib/db-helpers.ts
import { db } from "./firebase";
import { Timestamp } from "firebase-admin/firestore";

export class DatabaseHelpers {
  // Merchants
  static async getMerchant(merchantId: string) {
    const doc = await db.collection("merchants").doc(merchantId).get();
    return doc.exists ? { id: doc.id, ...doc.data() } : null;
  }

  // Stores
  static async getStoreByDomain(domain: string) {
    const snapshot = await db
      .collection("stores")
      .where("domain", "==", domain)
      .limit(1)
      .get();

    if (snapshot.empty) return null;

    const doc = snapshot.docs[0];
    return { id: doc.id, ...doc.data() };
  }
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  static async updateStore(storeId: string, data: any) {
    await db
      .collection("stores")
      .doc(storeId)
      .update({
        ...data,
        updated_at: Timestamp.now(),
      });
  }

  // Orders
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  static async createOrder(orderData: any) {
    const orderId = `${orderData.shopify_order_id}_${orderData.store_id}`;
    await db
      .collection("orders")
      .doc(orderId)
      .set({
        ...orderData,
        created_at: Timestamp.now(),
        updated_at: Timestamp.now(),
      });
    return orderId;
  }

  static async getOrder(orderId: string) {
    const doc = await db.collection("orders").doc(orderId).get();
    return doc.exists ? { id: doc.id, ...doc.data() } : null;
  }
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  static async updateOrder(orderId: string, data: any) {
    await db
      .collection("orders")
      .doc(orderId)
      .update({
        ...data,
        updated_at: Timestamp.now(),
      });
  }

  // Automation Events
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  static async createAutomationEvent(eventData: any) {
    const ref = await db.collection("automation_events").add({
      ...eventData,
      processed: false,
      retry_count: 0,
      created_at: Timestamp.now(),
    });
    return ref.id;
  }

  static async getUnprocessedEvents(limit = 10) {
    const snapshot = await db
      .collection("automation_events")
      .where("processed", "==", false)
      .orderBy("created_at", "asc")
      .limit(limit)
      .get();

    return snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
  }

  static async markEventProcessed(eventId: string, error?: string) {
    await db
      .collection("automation_events")
      .doc(eventId)
      .update({
        processed: true,
        processed_at: Timestamp.now(),
        ...(error && { error }),
      });
  }
}
