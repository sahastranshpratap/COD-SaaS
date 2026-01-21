/**
 * Voice Call Orchestration Service
 * Manages the voice verification workflow
 */

import { createRetellClient, RetellClient, CallResult } from "./retell";
import { createShopifyClient, ShopifyClient } from "./shopify";
import { RiskAssessment } from "./types";

export interface VoiceVerificationRequest {
  orderId: number;
  orderNumber: number;
  customerName: string;
  customerPhone: string;
  orderAmount: number;
  pincode: string;
  shopDomain: string;
  shopifyToken: string;
}

export interface VoiceVerificationResult {
  orderId: number;
  callId: string;
  status: "success" | "failed" | "no_answer";
  customerResponse: "confirmed" | "denied" | "suspicious" | "unknown";
  duration: number;
  transcription: string;
  recordingUrl: string;
  riskAdjustment: number; // Adjustment to risk score based on call
}

// Environment configuration
const RETELL_API_KEY = process.env.RETELL_API_KEY || "";
const RETELL_AGENT_ID = process.env.RETELL_AGENT_ID || "";

/**
 * Voice Verification Service
 */
export class VoiceVerificationService {
  private retellClient: RetellClient;

  constructor() {
    this.retellClient = createRetellClient(RETELL_API_KEY, RETELL_AGENT_ID);
  }

  /**
   * Initiate voice verification for an order
   */
  async verifyOrder(
    request: VoiceVerificationRequest
  ): Promise<VoiceVerificationResult> {
    const { orderId, orderNumber, customerName, customerPhone, orderAmount, pincode } =
      request;

    // Determine language based on region
    const language = RetellClient.getPreferredLanguage(pincode);

    console.log(`[Voice] Initiating call for order #${orderNumber}`);
    console.log(`  - Customer: ${customerName}`);
    console.log(`  - Phone: ${customerPhone}`);
    console.log(`  - Language: ${language}`);

    try {
      // Initiate the call
      const callResponse = await this.retellClient.initiateCall({
        orderId,
        orderNumber,
        customerName,
        customerPhone,
        orderAmount,
        language,
      });

      console.log(`[Voice] Call initiated: ${callResponse.callId}`);

      // Wait for call to complete (with timeout)
      const result = await this.waitForCallCompletion(
        callResponse.callId,
        120000 // 2 minute timeout
      );

      // Calculate risk adjustment based on call result
      const riskAdjustment = this.calculateRiskAdjustment(result);

      return {
        orderId,
        callId: result.callId,
        status: result.status === "completed" ? "success" : "failed",
        customerResponse: result.customerResponse,
        duration: result.duration,
        transcription: result.transcription,
        recordingUrl: result.recordingUrl,
        riskAdjustment,
      };
    } catch (error) {
      console.error(`[Voice] Call failed for order #${orderNumber}:`, error);

      return {
        orderId,
        callId: "",
        status: "failed",
        customerResponse: "unknown",
        duration: 0,
        transcription: "",
        recordingUrl: "",
        riskAdjustment: 20, // Increase risk if call fails
      };
    }
  }

  /**
   * Wait for call to complete with polling
   */
  private async waitForCallCompletion(
    callId: string,
    timeoutMs: number
  ): Promise<CallResult> {
    const startTime = Date.now();
    const pollInterval = 3000; // 3 seconds

    while (Date.now() - startTime < timeoutMs) {
      const status = await this.retellClient.getCallStatus(callId);

      if (
        status.status === "completed" ||
        status.status === "failed" ||
        status.status === "no_answer" ||
        status.status === "busy"
      ) {
        return status;
      }

      // Wait before next poll
      await new Promise((resolve) => setTimeout(resolve, pollInterval));
    }

    // Timeout - cancel the call
    await this.retellClient.cancelCall(callId);
    throw new Error("Call timed out");
  }

  /**
   * Calculate risk score adjustment based on call result
   */
  private calculateRiskAdjustment(result: CallResult): number {
    // Confirmed = reduce risk significantly
    if (result.customerResponse === "confirmed") {
      // Higher confidence = larger reduction
      return -30 * (result.confidence / 100);
    }

    // Denied = increase risk significantly
    if (result.customerResponse === "denied") {
      return 40;
    }

    // Suspicious = moderate risk increase
    if (result.customerResponse === "suspicious") {
      return 25;
    }

    // Unknown/failed = slight risk increase
    return 15;
  }

  /**
   * Handle completed call and update order
   */
  async processCallResult(
    result: VoiceVerificationResult,
    shopDomain: string,
    shopifyToken: string
  ): Promise<void> {
    const shopify = createShopifyClient(shopDomain, shopifyToken);

    // Add call result as order note
    const note = `[RTO Firewall Voice Verification]
Status: ${result.status}
Customer Response: ${result.customerResponse}
Duration: ${result.duration}s
Call ID: ${result.callId}`;

    await shopify.addOrderNote(result.orderId, note);

    // Tag order based on response
    if (result.customerResponse === "confirmed") {
      await shopify.addOrderTags(result.orderId, ["VOICE-CONFIRMED"]);
    } else if (result.customerResponse === "denied") {
      await shopify.addOrderTags(result.orderId, ["VOICE-DENIED", "HIGH-RISK"]);
    } else if (result.customerResponse === "suspicious") {
      await shopify.addOrderTags(result.orderId, ["VOICE-SUSPICIOUS", "REVIEW"]);
    } else {
      await shopify.addOrderTags(result.orderId, ["VOICE-UNKNOWN"]);
    }
  }
}

/**
 * Create voice verification service instance
 */
export function createVoiceService(): VoiceVerificationService {
  return new VoiceVerificationService();
}
