import { NextRequest, NextResponse } from "next/server";
import { headers } from "next/headers";
import { verifyShopifyHMAC } from "@/lib/shopify-webhook";
import { storeService } from "@/lib/store-service";
import { orders, admin } from "@/lib/firebase";
import { ShopifyWebhookOrder, Order } from "@/lib/types";
import { triggerOrderProcessing } from "@/lib/order-processor"; 

export async function POST(request: NextRequest) {
  try {
    const rawBody = await request.text();
    const headersList = await headers();
    
    // 1. Extract Headers
    const hmacHeader = headersList.get("x-shopify-hmac-sha256");
    const shopDomain = headersList.get("x-shopify-shop-domain");
    const topic = headersList.get("x-shopify-topic");

    if (!shopDomain || !hmacHeader) {
      console.warn("[Webhook] Missing critical headers");
      return NextResponse.json({ error: "Missing headers" }, { status: 401 });
    }

    // 2. Lookup Store
    const store = await storeService.getStoreByDomain(shopDomain);
    if (!store) {
      console.warn(`[Webhook] Store not found: ${shopDomain}`);
      // Return 401 as per requirements
      return NextResponse.json({ error: "Unauthorized store" }, { status: 401 });
    }

    // 3. Verify HMAC (Strict)
    // Use store specific secret, fallback to nothing (fail)
    if (!store.webhook_secret) {
      console.error(`[Webhook] Store ${shopDomain} has no webhook secret configured`);
      return NextResponse.json({ error: "Configuration error" }, { status: 401 });
    }

    const isValid = verifyShopifyHMAC(rawBody, hmacHeader, store.webhook_secret);
    if (!isValid) {
      console.error(`[Webhook] HMAC verification failed for ${shopDomain}`);
      return NextResponse.json({ error: "Invalid signature" }, { status: 401 });
    }

    // 4. Parse Body
    const shopifyOrder: ShopifyWebhookOrder = JSON.parse(rawBody);

    // 5. Idempotency Check & Persistence
    const orderId = `${shopifyOrder.id}_${store.id}`;
    const orderRef = orders.doc(orderId);
    
    const existingDoc = await orderRef.get();
    if (existingDoc.exists) {
      const existingOrder = existingDoc.data() as Order;
      // If finalized, do not reprocess
      if (existingOrder.status === "FINALIZED" || existingOrder.status === "PROCESSED") {
        console.log(`[Webhook] Order ${orderId} already processed (Status: ${existingOrder.status}). Skipping.`);
        return NextResponse.json({ success: true, action: "skipped_duplicate" });
      }
    }

    // Prepare Order Document
    // We map Shopify payload to our strict schema
    // Note: status is PENDING initially
    const newOrderData: Partial<Order> = {
        id: orderId,
        store_id: store.id,
        shopify_id: shopifyOrder.id,
        order_number: shopifyOrder.order_number,
        amount: parseFloat(shopifyOrder.total_price),
        currency: shopifyOrder.currency,
        phone: shopifyOrder.phone || shopifyOrder.shipping_address?.phone || "",
        pincode: shopifyOrder.shipping_address?.zip || "",
        customer_name: shopifyOrder.customer ? `${shopifyOrder.customer.first_name} ${shopifyOrder.customer.last_name}` : "Guest",
        status: "PENDING",
        created_at: admin.firestore.Timestamp.fromDate(new Date(shopifyOrder.created_at)), // Use shopify creation time? Or now? Using now usually better for *our* system record
        updated_at: admin.firestore.Timestamp.now()
    };
    
    // Upsert (merge: true) to handle retries without overwriting critical processed state if we missed the check above? 
    // Actually we did a check. set() is fine.
    await orderRef.set(newOrderData, { merge: true });

    console.log(`[Webhook] Persisted order ${orderId}. Enqueuing processing.`);

    // 6. Trigger Async Processing
    // In a real serverless env, we'd push to Pub/Sub.
    // For now, we call the processor but don't await the *entire* chain if we want to return fast?
    // User requirement: "Return 200 OK immediately"
    
    triggerOrderProcessing(orderId, store.id!).catch(err => console.error("Async Processing Error", err));

    return NextResponse.json({ success: true, order_id: orderId });

  } catch (error) {
    console.error("[Webhook] System Error:", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}

export async function GET() {
    return NextResponse.json({ status: "ready" });
}
