// scripts/test-db-helpers.ts
import { DatabaseHelpers } from "../src/lib/db-helpers";

async function testHelpers() {
  try {
    // Test 1: Get store
    const store = await DatabaseHelpers.getStoreByDomain(
      "test-store.myshopify.com",
    );
    console.log("✅ Store lookup:", store ? "Found" : "Not found");

    // Test 2: Create order
    const orderId = await DatabaseHelpers.createOrder({
      shopify_order_id: "test_" + Date.now(),
      store_id: store?.id || "test_store",
      merchant_id: "test_merchant",
      customer: {
        name: "Test Customer",
        phone: "+919876543210",
        email: "test@test.com",
      },
      shipping_address: {
        address1: "Test Address",
        city: "Mumbai",
        province: "Maharashtra",
        zip: "400001",
        country: "India",
      },
      order_value: 1000,
      payment_method: "COD",
      line_items: [],
      risk_score: 0,
      risk_level: "LOW",
      risk_factors: {
        address_quality_score: 0,
        phone_validation_score: 0,
        order_value_score: 0,
        customer_history_score: 0,
        velocity_score: 0,
      },
      decision: "SHIP",
      decision_reason: "Test order",
      status: "PENDING",
      verification_required: false,
      verification_attempts: 0,
    });
    console.log("✅ Order created:", orderId);

    // Test 3: Create automation event
    const eventId = await DatabaseHelpers.createAutomationEvent({
      order_id: orderId,
      store_id: store?.id || "test_store",
      merchant_id: "test_merchant",
      type: "ORDER_SHIP_APPROVED",
      payload: { test: true },
    });
    console.log("✅ Event created:", eventId);

    // Test 4: Get unprocessed events
    const events = await DatabaseHelpers.getUnprocessedEvents();
    console.log("✅ Unprocessed events:", events.length);

    console.log("\n✅ All database helpers working!");
  } catch (error) {
    console.error("❌ Test failed:", error);
  }
}

testHelpers();
