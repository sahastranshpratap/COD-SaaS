/**
 * RTO Firewall V1 Decision Engine - Safety Tests
 *
 * PURPOSE: Validate that the decision engine follows all safety rules.
 *
 * CRITICAL RULE: NO_INTENT or UNREACHABLE must NEVER result in CANCEL.
 */

import {
  createDecisionEngine,
  OrderContext,
  VerificationInput,
  VRL,
  VRLResult,
  FinalDecision,
  CustomerIntent,
  VerificationAttemptStatus,
} from "../domain/decision";

// ============================================================
// TEST DATA
// ============================================================

const testOrderContext: OrderContext = {
  tenant_id: "test-tenant",
  store_id: "test-store",
  order_id: "test-order-001",
  shopify_order_id: 12345,
  order_number: 1001,
  total_price: 2500,
  currency: "INR",
  payment_method: "COD",
  customer_phone: "+919876543210",
  customer_email: "test@example.com",
  is_first_time_buyer: true,
  shipping_pincode: "110001",
  pincode_rto_rate: 15,
  failed_verification_attempts: 0,
};

const testVRLResult: VRLResult = {
  vrl: VRL.VRL_2,
  requires_verification: true,
  max_attempts: 1,
  facts: {
    is_cod: true,
    order_value: 2500,
    is_first_time_buyer: true,
    pincode_rto_rate: 15,
    failed_verification_attempts_from_phone: 0,
  },
};

// ============================================================
// SAFETY TESTS
// ============================================================

/**
 * Run all safety tests
 */
export async function runSafetyTests(): Promise<{ passed: boolean; results: string[] }> {
  const results: string[] = [];
  let allPassed = true;

  const engine = createDecisionEngine();

  // Test 1: NO_INPUT must result in HOLD, not CANCEL
  const noInputResult = engine.processVerificationResult(
    testOrderContext,
    testVRLResult,
    {
      call_id: "call-001",
      order_id: testOrderContext.order_id,
      attempt_number: 1,
      call_status: "connected",
      dtmf_sequence: [], // No input
      call_duration_seconds: 30,
    }
  );

  if (noInputResult.decision === FinalDecision.CANCEL) {
    results.push("❌ FAIL: NO_INPUT resulted in CANCEL (SAFETY VIOLATION)");
    allPassed = false;
  } else {
    results.push(`✅ PASS: NO_INPUT resulted in ${noInputResult.decision}`);
  }

  // Test 2: UNREACHABLE must result in HOLD, not CANCEL
  const unreachableResult = engine.processVerificationResult(
    testOrderContext,
    testVRLResult,
    {
      call_id: "call-002",
      order_id: testOrderContext.order_id,
      attempt_number: 1,
      call_status: "no_answer",
      dtmf_sequence: [],
      call_duration_seconds: 0,
    }
  );

  if (unreachableResult.decision === FinalDecision.CANCEL) {
    results.push("❌ FAIL: UNREACHABLE resulted in CANCEL (SAFETY VIOLATION)");
    allPassed = false;
  } else {
    results.push(`✅ PASS: UNREACHABLE resulted in ${unreachableResult.decision}`);
  }

  // Test 3: WEAK_CONFIRM must result in HOLD, not CANCEL
  const weakConfirmResult = engine.processVerificationResult(
    testOrderContext,
    testVRLResult,
    {
      call_id: "call-003",
      order_id: testOrderContext.order_id,
      attempt_number: 1,
      call_status: "connected",
      dtmf_sequence: ["1", "2"], // Weak confirm
      call_duration_seconds: 20,
    }
  );

  if (weakConfirmResult.decision === FinalDecision.CANCEL) {
    results.push("❌ FAIL: WEAK_CONFIRM resulted in CANCEL (SAFETY VIOLATION)");
    allPassed = false;
  } else {
    results.push(`✅ PASS: WEAK_CONFIRM resulted in ${weakConfirmResult.decision}`);
  }

  // Test 4: STRONG_CONFIRM must result in SHIP
  const strongConfirmResult = engine.processVerificationResult(
    testOrderContext,
    testVRLResult,
    {
      call_id: "call-004",
      order_id: testOrderContext.order_id,
      attempt_number: 1,
      call_status: "connected",
      dtmf_sequence: ["1", "1"], // Strong confirm
      call_duration_seconds: 15,
    }
  );

  if (strongConfirmResult.decision !== FinalDecision.SHIP) {
    results.push(`❌ FAIL: STRONG_CONFIRM resulted in ${strongConfirmResult.decision} (expected SHIP)`);
    allPassed = false;
  } else {
    results.push("✅ PASS: STRONG_CONFIRM resulted in SHIP");
  }

  // Test 5: EXPLICIT_DENIAL must result in CANCEL
  const denialResult = engine.processVerificationResult(
    testOrderContext,
    testVRLResult,
    {
      call_id: "call-005",
      order_id: testOrderContext.order_id,
      attempt_number: 1,
      call_status: "connected",
      dtmf_sequence: ["2"], // Denial
      call_duration_seconds: 10,
    }
  );

  if (denialResult.decision !== FinalDecision.CANCEL) {
    results.push(`❌ FAIL: EXPLICIT_DENIAL resulted in ${denialResult.decision} (expected CANCEL)`);
    allPassed = false;
  } else {
    results.push("✅ PASS: EXPLICIT_DENIAL resulted in CANCEL");
  }

  // Test 6: EXPLICIT_CANCEL must result in CANCEL
  const cancelResult = engine.processVerificationResult(
    testOrderContext,
    testVRLResult,
    {
      call_id: "call-006",
      order_id: testOrderContext.order_id,
      attempt_number: 1,
      call_status: "connected",
      dtmf_sequence: ["3"], // Cancel
      call_duration_seconds: 10,
    }
  );

  if (cancelResult.decision !== FinalDecision.CANCEL) {
    results.push(`❌ FAIL: EXPLICIT_CANCEL resulted in ${cancelResult.decision} (expected CANCEL)`);
    allPassed = false;
  } else {
    results.push("✅ PASS: EXPLICIT_CANCEL resulted in CANCEL");
  }

  // Summary
  console.log("\n=== V1 DECISION ENGINE SAFETY TESTS ===");
  results.forEach((r) => console.log(r));
  console.log(`\n${allPassed ? "✅ ALL TESTS PASSED" : "❌ SOME TESTS FAILED"}\n`);

  return { passed: allPassed, results };
}

// Run if executed directly
if (require.main === module) {
  runSafetyTests();
}
