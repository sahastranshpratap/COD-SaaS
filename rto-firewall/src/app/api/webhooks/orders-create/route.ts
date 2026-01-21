import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import { ShopifyWebhookOrder } from "@/lib/types";

// Webhook secret for HMAC verification (set in environment)
const SHOPIFY_WEBHOOK_SECRET = process.env.SHOPIFY_WEBHOOK_SECRET || "";

/**
 * Verify Shopify webhook signature
 */
function verifyWebhookSignature(
  body: string,
  hmacHeader: string | null
): boolean {
  if (!hmacHeader || !SHOPIFY_WEBHOOK_SECRET) {
    console.warn("Missing HMAC header or webhook secret");
    return false;
  }

  const generatedHmac = crypto
    .createHmac("sha256", SHOPIFY_WEBHOOK_SECRET)
    .update(body, "utf8")
    .digest("base64");

  return crypto.timingSafeEqual(
    Buffer.from(generatedHmac),
    Buffer.from(hmacHeader)
  );
}

/**
 * Check if order is Cash on Delivery
 */
function isCODOrder(order: ShopifyWebhookOrder): boolean {
  const codGateways = ["cash on delivery", "cod", "cash_on_delivery", "manual"];
  return order.payment_gateway_names.some((gateway) =>
    codGateways.includes(gateway.toLowerCase())
  );
}

/**
 * POST /api/webhooks/orders-create
 * Handle Shopify orders/create webhook
 */
export async function POST(request: NextRequest) {
  try {
    const rawBody = await request.text();
    const hmacHeader = request.headers.get("x-shopify-hmac-sha256");
    const shopDomain = request.headers.get("x-shopify-shop-domain");
    const topic = request.headers.get("x-shopify-topic");

    console.log(`[Webhook] Received ${topic} from ${shopDomain}`);

    // Verify webhook signature in production
    if (SHOPIFY_WEBHOOK_SECRET && !verifyWebhookSignature(rawBody, hmacHeader)) {
      console.error("[Webhook] Invalid signature");
      return NextResponse.json({ error: "Invalid signature" }, { status: 401 });
    }

    const order: ShopifyWebhookOrder = JSON.parse(rawBody);

    // Skip non-COD orders
    if (!isCODOrder(order)) {
      console.log(`[Webhook] Order ${order.order_number} is not COD, skipping`);
      return NextResponse.json({ 
        success: true, 
        action: "skipped",
        reason: "Not a COD order" 
      });
    }

    console.log(`[Webhook] Processing COD order #${order.order_number}`);
    console.log(`  - Customer: ${order.customer?.first_name} ${order.customer?.last_name}`);
    console.log(`  - Phone: ${order.phone || order.shipping_address?.phone}`);
    console.log(`  - Amount: ₹${order.total_price}`);
    console.log(`  - Pincode: ${order.shipping_address?.zip}`);

    // TODO: Trigger risk assessment pipeline
    // 1. Calculate risk score based on signals
    // 2. If needed, trigger voice verification call
    // 3. Take appropriate action (confirm/flag/cancel)

    // For now, queue for processing
    const orderData = {
      id: order.id,
      orderNumber: order.order_number,
      shopDomain,
      customer: order.customer ? {
        name: `${order.customer.first_name} ${order.customer.last_name}`,
        email: order.customer.email,
        phone: order.customer.phone,
        ordersCount: order.customer.orders_count,
      } : null,
      phone: order.phone || order.shipping_address?.phone || "",
      pincode: order.shipping_address?.zip || "",
      amount: parseFloat(order.total_price),
      createdAt: order.created_at,
    };

    // TODO: Send to message queue or directly process
    console.log("[Webhook] Order queued for risk assessment:", orderData);

    return NextResponse.json({
      success: true,
      action: "queued",
      orderId: order.id,
      orderNumber: order.order_number,
    });
  } catch (error) {
    console.error("[Webhook] Error processing order:", error);
    return NextResponse.json(
      { error: "Webhook processing failed" },
      { status: 500 }
    );
  }
}

/**
 * GET for webhook verification
 */
export async function GET() {
  return NextResponse.json({
    status: "active",
    endpoint: "/api/webhooks/orders-create",
    topic: "orders/create",
  });
}
