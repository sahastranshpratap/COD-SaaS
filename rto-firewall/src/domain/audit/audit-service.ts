/**
 * RTO Firewall V1 Decision Engine - Audit Service
 *
 * PURPOSE: Create immutable audit records for every decision.
 *
 * CRITICAL REQUIREMENTS:
 * - Every decision MUST produce an audit record
 * - Audit records are immutable once created
 * - Fields include tenant_id, order_id, vrl, intent, decision, decision_version, facts
 */

import {
  DecisionAuditRecord,
  DecisionVersion,
  DECISION_VERSION,
  VRL,
  VRLResult,
  CustomerIntent,
  IntentResult,
  FinalDecision,
  DecisionReason,
  OrderContext,
} from "../types";

// ============================================================
// AUDIT SERVICE
// ============================================================

export interface CreateAuditRecordParams {
  order: OrderContext;
  vrlResult: VRLResult;
  intentResult: IntentResult | null;
  decision: FinalDecision;
  decision_reason: DecisionReason;
  processing_time_ms: number;
}

/**
 * Create an immutable audit record for a decision.
 * This record serves as the source of truth for legal and operational accountability.
 */
export function createAuditRecord(params: CreateAuditRecordParams): DecisionAuditRecord {
  const { order, vrlResult, intentResult, decision, decision_reason, processing_time_ms } = params;

  return {
    // Identification
    tenant_id: order.tenant_id,
    store_id: order.store_id,
    order_id: order.order_id,
    shopify_order_id: order.shopify_order_id,
    order_number: order.order_number,

    // Decision
    decision_version: DECISION_VERSION,
    vrl: vrlResult.vrl,
    intent: intentResult?.intent ?? null,
    decision,
    decision_reason,

    // Facts (immutable snapshot)
    facts: {
      vrl_facts: vrlResult.facts,
      intent_facts: intentResult ?? null,
    },

    // Metadata
    created_at: new Date(),
    processing_time_ms,
  };
}

/**
 * Format audit record for logging (JSON string)
 */
export function formatAuditForLog(record: DecisionAuditRecord): string {
  return JSON.stringify(
    {
      tenant_id: record.tenant_id,
      order_id: record.order_id,
      vrl: record.vrl,
      intent: record.intent,
      decision: record.decision,
      decision_reason: record.decision_reason,
      decision_version: record.decision_version,
      facts: {
        dtmf_sequence: record.facts.intent_facts?.dtmf_sequence ?? [],
        attempts: record.facts.intent_facts?.attempt_number ?? 0,
      },
    },
    null,
    2
  );
}

/**
 * Validate audit record completeness
 */
export function validateAuditRecord(record: DecisionAuditRecord): boolean {
  const requiredFields = [
    "tenant_id",
    "store_id",
    "order_id",
    "decision_version",
    "vrl",
    "decision",
    "decision_reason",
  ];

  for (const field of requiredFields) {
    if (!(field in record) || record[field as keyof DecisionAuditRecord] === undefined) {
      console.error(`[Audit] Missing required field: ${field}`);
      return false;
    }
  }

  return true;
}
