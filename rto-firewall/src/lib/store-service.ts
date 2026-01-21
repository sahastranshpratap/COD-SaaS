import { stores } from './firebase';
import { decrypt } from './encryption';
import { Store } from './types';

export class StoreService {
  /**
   * Find a store by its Shopify domain
   * @param shopDomain - The myshopify.com domain (e.g. "example-shop.myshopify.com")
   * @returns The Store document with decrypted access token, or null if not found
   */
  async getStoreByDomain(shopDomain: string): Promise<Store | null> {
    try {
      // Normalize domain
      const domain = shopDomain.toLowerCase().trim();
      
      const snapshot = await stores.where('domain', '==', domain).limit(1).get();
      
      if (snapshot.empty) {
        console.warn(`[StoreService] Store not found for domain: ${domain}`);
        return null;
      }

      const doc = snapshot.docs[0];
      const data = doc.data();

      // Decrypt the access token securely
      let decryptedToken = "";
      try {
        decryptedToken = decrypt(data.shopify_access_token);
      } catch (err) {
        console.error(`[StoreService] Failed to decrypt token for store ${doc.id}:`, err);
        // We return null because the store is effectively unusable without the token
        return null;
      }

      // Return the complete Store object with the decrypted token exposed
      // Note: We might want typically to separate the decrypted token or overwrite it.
      // For this implementation, we will overwrite the property in the returned object 
      // but NOT in the database.
      return {
        ...data,
        id: doc.id,
        shopify_access_token: decryptedToken, 
        // We keep the rest of the fields as is
      };
    } catch (error) {
      console.error('[StoreService] Error querying store:', error);
      return null;
    }
  }

  /**
   * Get store by ID (internal use)
   */
  async getStoreById(storeId: string): Promise<Store | null> {
    try {
      const doc = await stores.doc(storeId).get();
      if (!doc.exists) return null;
      
      const data = doc.data() as Store;
      
      try {
         const decryptedToken = decrypt(data.shopify_access_token);
         return { ...data, id: doc.id, shopify_access_token: decryptedToken };
      } catch (e) {
         console.error(`[StoreService] Decryption failed for store ${storeId}`);
         return null;
      }
    } catch (error) {
      console.error('[StoreService] Error fetching store by ID:', error);
      return null;
    }
  }
}

export const storeService = new StoreService();
