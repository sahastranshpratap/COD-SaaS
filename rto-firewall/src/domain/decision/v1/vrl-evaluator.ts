/**
 * RTO Firewall V1 Decision Engine - Layer 1: VRL Evaluator
 *
 * PURPOSE: Evaluate objective order context and assign a Verification Requirement Level.
 *
 * CRITICAL RULES:
 * - VRL NEVER cancels orders
 * - VRL only controls: whether verification is required, number of attempts, escalation
 * - All thresholds are tenant-configurable
 * - No inference, no ML, only objective facts
 */

import {
  VRL,
  VRLResult,
  VRLFacts,
  OrderContext,
  TenantConfig,
} from "../types";

// ============================================================
// DEFAULT THRESHOLDS (Used when tenant config is incomplete)
// ============================================================

const DEFAULT_CONFIG: Pick<
  TenantConfig,
  "vrl_0_max_order_value" | "vrl_3_min_order_value" | "max_verification_attempts"
> = {
  vrl_0_max_order_value: 1000,  // Orders below ₹1000 with good signals = VRL-0
  vrl_3_min_order_value: 5000,  // Orders above ₹5000 start at VRL-2+
  max_verification_attempts: 2,
};

// ============================================================
// VRL EVALUATOR
// ============================================================

/**
 * Evaluate order context and return VRL result.
 * This is a PURE FUNCTION - same inputs always produce same outputs.
 */
export function evaluateVRL(
  order: OrderContext,
  config: Partial<TenantConfig> = {}
): VRLResult {
  const startTime = performance.now();

  // Merge with defaults
  const thresholds = {
    vrl_0_max_order_value: config.vrl_0_max_order_value ?? DEFAULT_CONFIG.vrl_0_max_order_value,
    vrl_3_min_order_value: config.vrl_3_min_order_value ?? DEFAULT_CONFIG.vrl_3_min_order_value,
    max_verification_attempts: config.max_verification_attempts ?? DEFAULT_CONFIG.max_verification_attempts,
  };

  // Extract facts
  const facts: VRLFacts = {
    is_cod: order.payment_method === "COD",
    order_value: order.total_price,
    is_first_time_buyer: order.is_first_time_buyer,
    pincode_rto_rate: order.pincode_rto_rate,
    failed_verification_attempts_from_phone: order.failed_verification_attempts,
  };

  // PREPAID orders are always VRL-0 (no verification needed)
  if (!facts.is_cod) {
    return {
      vrl: VRL.VRL_0,
      requires_verification: false,
      max_attempts: 0,
      facts,
    };
  }

  // Calculate VRL based on objective signals
  let riskScore = 0;

  // Signal 1: Order Value
  if (facts.order_value > thresholds.vrl_3_min_order_value) {
    riskScore += 3; // High value = higher risk
  } else if (facts.order_value > thresholds.vrl_0_max_order_value) {
    riskScore += 1; // Medium value
  }

  // Signal 2: First-time buyer
  if (facts.is_first_time_buyer) {
    riskScore += 2; // New customers are riskier
  }

  // Signal 3: Pincode RTO rate (store-specific)
  if (facts.pincode_rto_rate > 30) {
    riskScore += 3; // Very high RTO pincode
  } else if (facts.pincode_rto_rate > 15) {
    riskScore += 2; // High RTO pincode
  } else if (facts.pincode_rto_rate > 8) {
    riskScore += 1; // Medium RTO pincode
  }

  // Signal 4: Past failed verification attempts
  if (facts.failed_verification_attempts_from_phone >= 2) {
    riskScore += 3; // Multiple failures = suspicious
  } else if (facts.failed_verification_attempts_from_phone === 1) {
    riskScore += 1;
  }

  // Map score to VRL
  let vrl: VRL;
  let requires_verification: boolean;
  let max_attempts: number;

  if (riskScore <= 1) {
    vrl = VRL.VRL_0;
    requires_verification = false;
    max_attempts = 0;
  } else if (riskScore <= 3) {
    vrl = VRL.VRL_1;
    requires_verification = false; // Optional verification
    max_attempts = 1;
  } else if (riskScore <= 5) {
    vrl = VRL.VRL_2;
    requires_verification = true;
    max_attempts = 1;
  } else {
    vrl = VRL.VRL_3;
    requires_verification = true;
    max_attempts = thresholds.max_verification_attempts;
  }

  const endTime = performance.now();
  console.log(
    `[VRL Evaluator] Order ${order.order_id}: Score=${riskScore}, VRL=${vrl}, Time=${(endTime - startTime).toFixed(2)}ms`
  );

  return {
    vrl,
    requires_verification,
    max_attempts,
    facts,
  };
}

/**
 * Check if an order can auto-ship without verification.
 * This is only true for VRL-0 orders below the auto-ship threshold.
 */
export function canAutoShip(
  vrlResult: VRLResult,
  orderValue: number,
  config: Partial<TenantConfig> = {}
): boolean {
  const autoShipMaxValue = config.auto_ship_max_value ?? 500;

  return (
    vrlResult.vrl === VRL.VRL_0 &&
    !vrlResult.requires_verification &&
    orderValue <= autoShipMaxValue
  );
}
