/**
 * Order Processing Pipeline
 * Orchestrates the complete order verification flow
 */

import { createRiskEngine, RiskScoringEngine } from "./risk-engine";
import { createVoiceService, VoiceVerificationService } from "./voice-service";
import { createShopifyClient, ShopifyClient } from "./shopify";
import { ShopifyWebhookOrder, RiskAssessment } from "./types";

export interface ProcessingResult {
  orderId: number;
  orderNumber: number;
  action: "confirmed" | "cancelled" | "flagged";
  riskScore: number;
  riskLevel: "low" | "medium" | "high";
  voiceVerified: boolean;
  reason: string;
  signals: string[];
}

export interface ProcessingConfig {
  shopDomain: string;
  shopifyToken: string;
  enableVoiceCalls: boolean;
  autoCancel: boolean;
  autoConfirm: boolean;
  riskThresholds: {
    highRiskThreshold: number;
    mediumRiskThreshold: number;
    maxOrderValue: number;
  };
}

/**
 * Order Processing Pipeline
 */
export class OrderProcessor {
  private riskEngine: RiskScoringEngine;
  private voiceService: VoiceVerificationService;
  private shopify: ShopifyClient;
  private config: ProcessingConfig;

  constructor(config: ProcessingConfig) {
    this.config = config;
    this.riskEngine = createRiskEngine(config.riskThresholds);
    this.voiceService = createVoiceService();
    this.shopify = createShopifyClient(config.shopDomain, config.shopifyToken);
  }

  /**
   * Process a new COD order through the verification pipeline
   */
  async processOrder(order: ShopifyWebhookOrder): Promise<ProcessingResult> {
    console.log(`[Pipeline] Processing order #${order.order_number}`);

    // Step 1: Calculate initial risk score
    const riskAssessment = this.riskEngine.assessOrder(order);
    console.log(`[Pipeline] Initial risk: ${riskAssessment.riskScore} (${riskAssessment.riskLevel})`);

    let finalScore = riskAssessment.riskScore;
    let voiceVerified = false;
    let voiceResult: "confirmed" | "denied" | "suspicious" | "unknown" = "unknown";

    // Step 2: Voice verification for medium/high risk orders
    if (
      this.config.enableVoiceCalls &&
      riskAssessment.riskLevel !== "low" &&
      riskAssessment.phone
    ) {
      console.log(`[Pipeline] Initiating voice verification...`);

      try {
        const voiceVerification = await this.voiceService.verifyOrder({
          orderId: order.id,
          orderNumber: order.order_number,
          customerName: order.customer
            ? `${order.customer.first_name} ${order.customer.last_name}`
            : "Customer",
          customerPhone: riskAssessment.phone,
          orderAmount: riskAssessment.orderValue,
          pincode: riskAssessment.pincode,
          shopDomain: this.config.shopDomain,
          shopifyToken: this.config.shopifyToken,
        });

        voiceVerified = voiceVerification.status === "success";
        voiceResult = voiceVerification.customerResponse;
        finalScore = this.riskEngine.adjustScoreForVoiceResult(
          finalScore,
          voiceResult
        );

        console.log(`[Pipeline] Voice result: ${voiceResult}, adjusted score: ${finalScore}`);
      } catch (error) {
        console.error(`[Pipeline] Voice verification failed:`, error);
        // Voice failure increases risk slightly
        finalScore = Math.min(100, finalScore + 10);
      }
    }

    // Step 3: Determine final action
    const thresholds = this.riskEngine.getThresholds();
    let action: ProcessingResult["action"];
    let reason: string;

    if (finalScore >= thresholds.highRiskThreshold) {
      if (this.config.autoCancel) {
        action = "cancelled";
        await this.cancelOrder(order.id, finalScore, riskAssessment.signals);
        reason = "Auto-cancelled due to high risk score";
      } else {
        action = "flagged";
        await this.flagOrder(order.id, "high", riskAssessment.signals);
        reason = "Flagged for manual review (high risk)";
      }
    } else if (finalScore >= thresholds.mediumRiskThreshold) {
      action = "flagged";
      await this.flagOrder(order.id, "medium", riskAssessment.signals);
      reason = "Flagged for manual review (medium risk)";
    } else {
      if (this.config.autoConfirm) {
        action = "confirmed";
        await this.confirmOrder(order.id);
        reason = "Auto-confirmed as low risk";
      } else {
        action = "flagged";
        await this.flagOrder(order.id, "low", riskAssessment.signals);
        reason = "Pending manual confirmation";
      }
    }

    console.log(`[Pipeline] Final action: ${action} - ${reason}`);

    return {
      orderId: order.id,
      orderNumber: order.order_number,
      action,
      riskScore: finalScore,
      riskLevel:
        finalScore >= thresholds.highRiskThreshold
          ? "high"
          : finalScore >= thresholds.mediumRiskThreshold
          ? "medium"
          : "low",
      voiceVerified,
      reason,
      signals: riskAssessment.signals.map((s) => s.description),
    };
  }

  /**
   * Cancel high-risk order
   */
  private async cancelOrder(
    orderId: number,
    riskScore: number,
    signals: RiskAssessment["signals"]
  ): Promise<void> {
    try {
      await this.shopify.cancelOrder(orderId, "fraud");
      await this.shopify.addOrderTags(orderId, [
        "RTO-FIREWALL",
        "AUTO-CANCELLED",
        "HIGH-RISK",
      ]);
      await this.shopify.addOrderNote(
        orderId,
        `[RTO Firewall] Order auto-cancelled
Risk Score: ${riskScore}/100
Reason: ${signals.map((s) => s.description).join("; ")}`
      );
    } catch (error) {
      console.error(`[Pipeline] Failed to cancel order ${orderId}:`, error);
      throw error;
    }
  }

  /**
   * Flag order for review
   */
  private async flagOrder(
    orderId: number,
    riskLevel: "low" | "medium" | "high",
    signals: RiskAssessment["signals"]
  ): Promise<void> {
    const tags = ["RTO-FIREWALL", "REVIEW-NEEDED"];
    if (riskLevel === "high") tags.push("HIGH-RISK");
    if (riskLevel === "medium") tags.push("MEDIUM-RISK");

    try {
      await this.shopify.addOrderTags(orderId, tags);
      await this.shopify.addOrderNote(
        orderId,
        `[RTO Firewall] Order flagged for review
Risk Level: ${riskLevel.toUpperCase()}
Signals: ${signals.map((s) => s.description).join("; ")}`
      );
    } catch (error) {
      console.error(`[Pipeline] Failed to flag order ${orderId}:`, error);
      throw error;
    }
  }

  /**
   * Confirm low-risk order
   */
  private async confirmOrder(orderId: number): Promise<void> {
    try {
      await this.shopify.addOrderTags(orderId, [
        "RTO-FIREWALL",
        "VERIFIED",
        "LOW-RISK",
      ]);
      await this.shopify.addOrderNote(
        orderId,
        "[RTO Firewall] Order verified - Low risk, safe to ship."
      );
    } catch (error) {
      console.error(`[Pipeline] Failed to confirm order ${orderId}:`, error);
      throw error;
    }
  }
}

/**
 * Create order processor instance
 */
export function createOrderProcessor(config: ProcessingConfig): OrderProcessor {
  return new OrderProcessor(config);
}
