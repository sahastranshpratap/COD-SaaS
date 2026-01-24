/**
 * RTO Firewall V1 Decision Engine - Layer 3: Decision Matrix
 *
 * PURPOSE: Combine VRL + Intent -> Final Decision using strict, exhaustive rules.
 *
 * CRITICAL SAFETY RULES:
 * - NO_INTENT or UNREACHABLE must NEVER result in CANCEL
 * - Only EXPLICIT_DENIAL or EXPLICIT_CANCEL can trigger CANCEL
 * - All ambiguity results in HOLD
 */

import {
  VRL,
  VRLResult,
  CustomerIntent,
  IntentResult,
  FinalDecision,
  DecisionReason,
  TenantConfig,
} from "../types";

// ============================================================
// DECISION MATRIX (V1 - LOCKED)
// ============================================================

export interface DecisionMatrixInput {
  vrlResult: VRLResult;
  intentResult: IntentResult | null; // null if verification was not performed
  orderValue: number;
  config: Partial<TenantConfig>;
}

export interface DecisionMatrixOutput {
  decision: FinalDecision;
  reason: DecisionReason;
}

/**
 * Apply the decision matrix to determine final order action.
 * This is a PURE FUNCTION - same inputs always produce same outputs.
 *
 * DECISION RULES (EXHAUSTIVE):
 * 1. SHIP if intent == STRONG_CONFIRM
 * 2. SHIP if VRL == VRL-0 AND order_value < auto_ship_threshold AND no verification required
 * 3. CANCEL if intent == EXPLICIT_DENIAL
 * 4. CANCEL if intent == EXPLICIT_CANCEL
 * 5. HOLD for everything else (WEAK_CONFIRM, NO_INTENT, UNREACHABLE, PARTIAL_INPUT)
 */
export function applyDecisionMatrix(input: DecisionMatrixInput): DecisionMatrixOutput {
  const { vrlResult, intentResult, orderValue, config } = input;
  const autoShipMaxValue = config.auto_ship_max_value ?? 500;

  // Rule 1: STRONG_CONFIRM -> SHIP
  if (intentResult?.intent === CustomerIntent.STRONG_CONFIRM) {
    return {
      decision: FinalDecision.SHIP,
      reason: "Customer explicitly confirmed order via DTMF [1,1]",
    };
  }

  // Rule 3: EXPLICIT_DENIAL -> CANCEL
  if (intentResult?.intent === CustomerIntent.EXPLICIT_DENIAL) {
    return {
      decision: FinalDecision.CANCEL,
      reason: "Customer explicitly denied order via DTMF [2]",
    };
  }

  // Rule 4: EXPLICIT_CANCEL -> CANCEL
  if (intentResult?.intent === CustomerIntent.EXPLICIT_CANCEL) {
    return {
      decision: FinalDecision.CANCEL,
      reason: "Customer explicitly requested cancellation via DTMF [3]",
    };
  }

  // Rule 2: VRL-0 auto-ship (only if no verification was required)
  if (
    vrlResult.vrl === VRL.VRL_0 &&
    !vrlResult.requires_verification &&
    orderValue <= autoShipMaxValue
  ) {
    return {
      decision: FinalDecision.SHIP,
      reason: `Low-risk order (VRL-0, ₹${orderValue} <= ₹${autoShipMaxValue}) - auto-approved`,
    };
  }

  // Rule 5: Everything else -> HOLD (human review required)
  // This includes: WEAK_CONFIRM, NO_INTENT, UNREACHABLE, PARTIAL_INPUT
  return buildHoldDecision(vrlResult, intentResult);
}

/**
 * Build a HOLD decision with appropriate reason
 */
function buildHoldDecision(
  vrlResult: VRLResult,
  intentResult: IntentResult | null
): DecisionMatrixOutput {
  let reason: string;

  if (!intentResult) {
    // Verification not performed yet
    reason = `Order requires verification (${vrlResult.vrl})`;
  } else {
    switch (intentResult.intent) {
      case CustomerIntent.WEAK_CONFIRM:
        reason = "Customer provided weak confirmation [1,2] - requires human review";
        break;
      case CustomerIntent.NO_INTENT:
        if (intentResult.attempt_status === "UNREACHABLE") {
          reason = "Customer unreachable after verification attempt - requires human review";
        } else if (intentResult.attempt_status === "NO_INPUT") {
          reason = "No DTMF input received - requires human review";
        } else if (intentResult.attempt_status === "PARTIAL_INPUT") {
          reason = "Incomplete DTMF input received - requires human review";
        } else {
          reason = "No clear intent detected - requires human review";
        }
        break;
      default:
        reason = "Ambiguous verification result - requires human review";
    }
  }

  return {
    decision: FinalDecision.HOLD,
    reason,
  };
}

/**
 * SAFETY CHECK: Validate that a decision is legal.
 * This is a runtime assertion to catch bugs.
 */
export function validateDecisionSafety(
  intentResult: IntentResult | null,
  decision: FinalDecision
): void {
  // CRITICAL SAFETY RULE: NO_INTENT or UNREACHABLE must NEVER result in CANCEL
  if (decision === FinalDecision.CANCEL) {
    if (!intentResult) {
      throw new Error("SAFETY VIOLATION: Cannot CANCEL without verification result");
    }

    if (intentResult.intent === CustomerIntent.NO_INTENT) {
      throw new Error("SAFETY VIOLATION: NO_INTENT cannot trigger CANCEL");
    }

    const allowedCancelIntents = [
      CustomerIntent.EXPLICIT_DENIAL,
      CustomerIntent.EXPLICIT_CANCEL,
    ];

    if (!allowedCancelIntents.includes(intentResult.intent)) {
      throw new Error(
        `SAFETY VIOLATION: Intent ${intentResult.intent} cannot trigger CANCEL`
      );
    }
  }
}
