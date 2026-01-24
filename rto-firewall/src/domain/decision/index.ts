/**
 * RTO Firewall V1 Decision Engine - Main Orchestrator
 *
 * PURPOSE: Orchestrate the 3-layer decision process and emit structured decisions.
 *
 * ARCHITECTURE:
 * - Layer 1: VRL Evaluator -> Assigns Verification Requirement Level
 * - Layer 2: Intent Classifier -> Maps DTMF to Intent
 * - Layer 3: Decision Matrix -> Combines VRL + Intent -> Final Decision
 *
 * CRITICAL RULES:
 * - This is a DECISION-ONLY engine (no side effects)
 * - All decisions are versioned (V1)
 * - All decisions produce immutable audit records
 * - Multi-tenant isolation is mandatory
 */

import {
  OrderContext,
  VerificationInput,
  TenantConfig,
  DecisionOutput,
  FinalDecision,
  VRLResult,
  IntentResult,
  DecisionAuditRecord,
  DECISION_VERSION,
} from "./types";

import { evaluateVRL, canAutoShip } from "./v1/vrl-evaluator";
import { classifyIntent } from "./v1/intent-classifier";
import { applyDecisionMatrix, validateDecisionSafety } from "./v1/decision-matrix";
import { createAuditRecord, formatAuditForLog, validateAuditRecord } from "../audit/audit-service";

// ============================================================
// DECISION ENGINE
// ============================================================

export class DecisionEngineV1 {
  private config: Partial<TenantConfig>;

  constructor(config: Partial<TenantConfig> = {}) {
    this.config = config;
  }

  /**
   * Process an order and return an initial decision (before verification).
   * This is called when a new COD order is received.
   */
  processNewOrder(order: OrderContext): DecisionOutput {
    const startTime = performance.now();

    // Layer 1: Evaluate VRL
    const vrlResult = evaluateVRL(order, this.config);

    // Check if we can auto-ship without verification
    if (canAutoShip(vrlResult, order.total_price, this.config)) {
      const endTime = performance.now();

      const decision = FinalDecision.SHIP;
      const reason = `Low-risk order (VRL-0, ₹${order.total_price}) - auto-approved without verification`;

      const auditRecord = createAuditRecord({
        order,
        vrlResult,
        intentResult: null,
        decision,
        decision_reason: reason,
        processing_time_ms: endTime - startTime,
      });

      this.logDecision(auditRecord);

      return {
        decision,
        decision_reason: reason,
        audit_record: auditRecord,
      };
    }

    // Order requires verification - return HOLD until verified
    const endTime = performance.now();

    const decision = FinalDecision.HOLD;
    const reason = `Order requires verification (${vrlResult.vrl}, ${vrlResult.max_attempts} attempts allowed)`;

    const auditRecord = createAuditRecord({
      order,
      vrlResult,
      intentResult: null,
      decision,
      decision_reason: reason,
      processing_time_ms: endTime - startTime,
    });

    this.logDecision(auditRecord);

    return {
      decision,
      decision_reason: reason,
      audit_record: auditRecord,
    };
  }

  /**
   * Process verification result and return final decision.
   * This is called after a voice call completes.
   */
  processVerificationResult(
    order: OrderContext,
    vrlResult: VRLResult,
    verificationInput: VerificationInput
  ): DecisionOutput {
    const startTime = performance.now();

    // Layer 2: Classify intent from DTMF
    const intentResult = classifyIntent(verificationInput);

    // Layer 3: Apply decision matrix
    const matrixOutput = applyDecisionMatrix({
      vrlResult,
      intentResult,
      orderValue: order.total_price,
      config: this.config,
    });

    // SAFETY CHECK: Validate the decision
    validateDecisionSafety(intentResult, matrixOutput.decision);

    const endTime = performance.now();

    const auditRecord = createAuditRecord({
      order,
      vrlResult,
      intentResult,
      decision: matrixOutput.decision,
      decision_reason: matrixOutput.reason,
      processing_time_ms: endTime - startTime,
    });

    this.logDecision(auditRecord);

    return {
      decision: matrixOutput.decision,
      decision_reason: matrixOutput.reason,
      audit_record: auditRecord,
    };
  }

  /**
   * Get VRL for an order (without making a decision).
   * Used to determine if verification is required.
   */
  getVRL(order: OrderContext): VRLResult {
    return evaluateVRL(order, this.config);
  }

  /**
   * Update tenant configuration.
   */
  updateConfig(config: Partial<TenantConfig>): void {
    this.config = { ...this.config, ...config };
  }

  /**
   * Log decision for audit trail.
   */
  private logDecision(record: DecisionAuditRecord): void {
    if (!validateAuditRecord(record)) {
      console.error("[DecisionEngine] Invalid audit record:", record);
      throw new Error("Audit record validation failed");
    }

    console.log(`[DecisionEngine] Decision made:`, formatAuditForLog(record));
  }
}

// ============================================================
// FACTORY
// ============================================================

/**
 * Create a new Decision Engine instance for a tenant.
 */
export function createDecisionEngine(config?: Partial<TenantConfig>): DecisionEngineV1 {
  return new DecisionEngineV1(config);
}

// ============================================================
// RE-EXPORTS
// ============================================================

export { evaluateVRL, canAutoShip } from "./v1/vrl-evaluator";
export { classifyIntent, isConfirmIntent, isCancelIntent, isAmbiguousIntent } from "./v1/intent-classifier";
export { applyDecisionMatrix, validateDecisionSafety } from "./v1/decision-matrix";
export { createAuditRecord, formatAuditForLog, validateAuditRecord } from "../audit/audit-service";
export * from "./types";
