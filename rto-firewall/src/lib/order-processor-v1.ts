/**
 * RTO Firewall - Order Processor (V1 Decision Engine Integration)
 *
 * PURPOSE: Process incoming orders using the V1 Decision Engine.
 *
 * ARCHITECTURE:
 * - This module is the entry point for order processing
 * - It delegates ALL decision logic to the Decision Engine
 * - It emits automation events based on decisions
 * - It NEVER executes side effects (no Shopify mutations, no voice calls)
 *
 * MULTI-TENANCY:
 * - All operations are scoped by tenant_id and store_id
 * - No global state or hardcoded assumptions
 */

import { orders, stores, automationEvents, admin } from "./firebase";
import {
  createDecisionEngine,
  DecisionEngineV1,
  OrderContext,
  VRLResult,
  VerificationInput,
  FinalDecision,
  DecisionOutput,
} from "../domain/decision";
import { Order, Store, EventType } from "./types";

// ============================================================
// ORDER PROCESSOR (V1)
// ============================================================

/**
 * Process a new order through the V1 Decision Engine.
 * This is called when a new COD order webhook is received.
 */
export async function processNewOrderV1(
  orderId: string,
  storeId: string,
  tenantId: string
): Promise<DecisionOutput | null> {
  console.log(`[OrderProcessor V1] Processing new order ${orderId}`);

  try {
    // 1. Fetch order and store data
    const [orderDoc, storeDoc] = await Promise.all([
      orders.doc(orderId).get(),
      stores.doc(storeId).get(),
    ]);

    if (!orderDoc.exists || !storeDoc.exists) {
      console.error(`[OrderProcessor V1] Order or store not found: ${orderId}, ${storeId}`);
      return null;
    }

    const orderData = orderDoc.data() as Order;
    const storeData = storeDoc.data() as Store;

    // 2. Check idempotency - don't reprocess finalized orders
    if (orderData.status === "FINALIZED") {
      console.log(`[OrderProcessor V1] Order ${orderId} already finalized. Skipping.`);
      return null;
    }

    // 3. Build order context
    const orderContext = buildOrderContext(orderData, storeData, tenantId);

    // 4. Create Decision Engine with tenant config
    const engine = createDecisionEngine({
      tenant_id: tenantId,
      store_id: storeId,
      vrl_0_max_order_value: storeData.risk_settings?.vrl_0_max_order_value,
      vrl_3_min_order_value: storeData.risk_settings?.vrl_3_min_order_value,
      auto_ship_max_value: storeData.risk_settings?.auto_ship_max_value,
      max_verification_attempts: storeData.risk_settings?.max_verification_attempts,
    });

    // 5. Process order and get decision
    const decision = engine.processNewOrder(orderContext);

    // 6. Update order in database
    await updateOrderWithDecision(orderId, decision);

    // 7. Emit automation event
    await emitAutomationEvent(orderId, storeId, decision, orderData);

    console.log(`[OrderProcessor V1] Decision for ${orderId}: ${decision.decision}`);
    return decision;
  } catch (error) {
    console.error(`[OrderProcessor V1] Error processing order ${orderId}:`, error);
    throw error;
  }
}

/**
 * Process verification result and update decision.
 * This is called when a voice call completes.
 */
export async function processVerificationResultV1(
  orderId: string,
  storeId: string,
  tenantId: string,
  verificationInput: VerificationInput,
  vrlResult: VRLResult
): Promise<DecisionOutput | null> {
  console.log(`[OrderProcessor V1] Processing verification for ${orderId}`);

  try {
    // 1. Fetch order and store data
    const [orderDoc, storeDoc] = await Promise.all([
      orders.doc(orderId).get(),
      stores.doc(storeId).get(),
    ]);

    if (!orderDoc.exists || !storeDoc.exists) {
      console.error(`[OrderProcessor V1] Order or store not found: ${orderId}, ${storeId}`);
      return null;
    }

    const orderData = orderDoc.data() as Order;
    const storeData = storeDoc.data() as Store;

    // 2. Build order context
    const orderContext = buildOrderContext(orderData, storeData, tenantId);

    // 3. Create Decision Engine with tenant config
    const engine = createDecisionEngine({
      tenant_id: tenantId,
      store_id: storeId,
      auto_ship_max_value: storeData.risk_settings?.auto_ship_max_value,
    });

    // 4. Process verification result
    const decision = engine.processVerificationResult(
      orderContext,
      vrlResult,
      verificationInput
    );

    // 5. Update order with final decision
    await updateOrderWithDecision(orderId, decision);

    // 6. Emit automation event
    await emitAutomationEvent(orderId, storeId, decision, orderData);

    console.log(`[OrderProcessor V1] Final decision for ${orderId}: ${decision.decision}`);
    return decision;
  } catch (error) {
    console.error(`[OrderProcessor V1] Error processing verification for ${orderId}:`, error);
    throw error;
  }
}

// ============================================================
// HELPER FUNCTIONS
// ============================================================

/**
 * Build OrderContext from Firestore data.
 */
function buildOrderContext(
  order: Order,
  store: Store,
  tenantId: string
): OrderContext {
  return {
    tenant_id: tenantId,
    store_id: store.id || order.store_id,
    order_id: order.id || `${order.shopify_id}_${order.store_id}`,
    shopify_order_id: order.shopify_id,
    order_number: order.order_number,
    total_price: order.amount,
    currency: order.currency,
    payment_method: order.payment_method === "COD" ? "COD" : "PREPAID",
    customer_phone: order.phone,
    customer_email: order.customer_email || null,
    is_first_time_buyer: order.is_first_time_buyer ?? true,
    shipping_pincode: order.pincode,
    pincode_rto_rate: order.pincode_rto_rate ?? 10, // Default 10% if unknown
    failed_verification_attempts: order.failed_verification_attempts ?? 0,
  };
}

/**
 * Update order document with decision.
 */
async function updateOrderWithDecision(
  orderId: string,
  decision: DecisionOutput
): Promise<void> {
  const updates: Partial<Order> = {
    decision: decision.decision as any,
    decision_reason: decision.decision_reason,
    decision_version: decision.audit_record.decision_version,
    vrl: decision.audit_record.vrl,
    status: decision.decision === FinalDecision.HOLD ? "PENDING_REVIEW" : "FINALIZED",
    updated_at: admin.firestore.Timestamp.now(),
  };

  await orders.doc(orderId).update(updates);
}

/**
 * Emit automation event based on decision.
 * CRITICAL: Check for duplicate events to maintain idempotency.
 */
async function emitAutomationEvent(
  orderId: string,
  storeId: string,
  decision: DecisionOutput,
  orderData: Order
): Promise<void> {
  // Map decision to event type
  let eventType: EventType;

  switch (decision.decision) {
    case FinalDecision.SHIP:
      eventType = EventType.ORDER_SHIP_APPROVED;
      break;
    case FinalDecision.CANCEL:
      eventType = EventType.ORDER_HIGH_RISK_CANCEL;
      break;
    case FinalDecision.HOLD:
      eventType = EventType.ORDER_REQUIRES_VERIFICATION;
      break;
    default:
      eventType = EventType.ORDER_REQUIRES_VERIFICATION;
  }

  // Check for duplicate event (idempotency)
  const existingEvents = await automationEvents
    .where("order_id", "==", orderId)
    .where("type", "==", eventType)
    .limit(1)
    .get();

  if (!existingEvents.empty) {
    console.log(`[OrderProcessor V1] Event ${eventType} already exists for ${orderId}. Skipping.`);
    return;
  }

  // Create event
  await automationEvents.add({
    type: eventType,
    store_id: storeId,
    order_id: orderId,
    payload: {
      orderId,
      shopifyId: orderData.shopify_id,
      orderNumber: orderData.order_number,
      decision: decision.decision,
      decision_reason: decision.decision_reason,
      vrl: decision.audit_record.vrl,
      customerName: orderData.customer_name,
      phone: orderData.phone,
      amount: orderData.amount,
    },
    processed: false,
    created_at: admin.firestore.Timestamp.now(),
  });

  console.log(`[OrderProcessor V1] Emitted event: ${eventType}`);
}
