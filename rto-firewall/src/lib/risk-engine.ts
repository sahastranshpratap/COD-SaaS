/**
 * Risk Scoring Engine
 * Calculates RTO risk score for COD orders
 */

import { ShopifyWebhookOrder, RiskAssessment, RiskSignal, RiskLevel, OrderDecision } from "./types";

// Risk score thresholds (configurable per merchant)
export interface RiskThresholds {
  highRiskThreshold: number;    // Above this = auto-cancel (default: 75)
  mediumRiskThreshold: number;  // Above this = flag for review (default: 40)
  maxOrderValue: number;        // Orders above this get extra scrutiny (default: 5000)
}

const DEFAULT_THRESHOLDS: RiskThresholds = {
  highRiskThreshold: 75,
  mediumRiskThreshold: 40,
  maxOrderValue: 5000,
};

/**
 * High-risk pincodes database
 * Based on historical RTO data for Indian regions
 * Score: 0-30 (higher = more risky)
 */
const PINCODE_RISK_DATABASE: Record<string, number> = {
  // Very High Risk Areas (25-30)
  "110085": 28, // Delhi - High RTO
  "110092": 27,
  "400601": 26, // Thane
  "421301": 25,
  
  // High Risk Areas (20-24)
  "700001": 22, // Kolkata
  "700028": 21,
  "560001": 20, // Bangalore outskirts
  
  // Medium Risk Areas (10-19)
  "411001": 15, // Pune
  "500001": 14, // Hyderabad
  "600001": 13, // Chennai
  
  // Default by region (first 2 digits)
  // North India - slightly higher risk
  // South India - lower risk
};

/**
 * Get pincode risk score
 */
function getPincodeRisk(pincode: string): { score: number; signal: RiskSignal } {
  // Check exact pincode
  if (PINCODE_RISK_DATABASE[pincode]) {
    return {
      score: PINCODE_RISK_DATABASE[pincode],
      signal: {
        signal: "high_risk_pincode",
        score: PINCODE_RISK_DATABASE[pincode],
        description: `Pincode ${pincode} has high historical RTO rate`,
      },
    };
  }

  // Check by region (first 2 digits)
  const region = pincode.substring(0, 2);
  const regionRiskMap: Record<string, number> = {
    "11": 15, // Delhi
    "12": 12, // Haryana
    "20": 14, // UP West
    "22": 13, // UP East
    "30": 10, // Rajasthan
    "40": 12, // Maharashtra (Mumbai)
    "41": 8,  // Maharashtra (Pune)
    "50": 7,  // Telangana
    "56": 6,  // Karnataka
    "60": 5,  // Tamil Nadu
    "70": 11, // West Bengal
  };

  const regionScore = regionRiskMap[region] || 8;

  return {
    score: regionScore,
    signal: {
      signal: "pincode_region",
      score: regionScore,
      description: `Region ${region}xxx has ${regionScore > 10 ? "above average" : "average"} RTO rate`,
    },
  };
}

/**
 * Calculate order value risk
 */
function getOrderValueRisk(
  amount: number,
  maxValue: number
): { score: number; signal: RiskSignal } {
  // Very high value orders = higher risk
  if (amount > maxValue * 2) {
    return {
      score: 20,
      signal: {
        signal: "very_high_value",
        score: 20,
        description: `Order value ₹${amount} is very high (>${maxValue * 2})`,
      },
    };
  }

  // High value orders
  if (amount > maxValue) {
    return {
      score: 12,
      signal: {
        signal: "high_value",
        score: 12,
        description: `Order value ₹${amount} exceeds threshold (₹${maxValue})`,
      },
    };
  }

  // Very low value (suspicious)
  if (amount < 200) {
    return {
      score: 8,
      signal: {
        signal: "low_value_suspicious",
        score: 8,
        description: `Unusually low order value ₹${amount}`,
      },
    };
  }

  return {
    score: 0,
    signal: {
      signal: "normal_value",
      score: 0,
      description: `Order value ₹${amount} is within normal range`,
    },
  };
}

/**
 * Calculate customer history risk
 */
function getCustomerHistoryRisk(
  ordersCount: number,
  isVerifiedEmail: boolean
): { score: number; signals: RiskSignal[] } {
  const signals: RiskSignal[] = [];
  let score = 0;

  // New customer = higher risk
  if (ordersCount === 0) {
    score += 15;
    signals.push({
      signal: "new_customer",
      score: 15,
      description: "First-time customer with no order history",
    });
  } else if (ordersCount === 1) {
    score += 8;
    signals.push({
      signal: "limited_history",
      score: 8,
      description: "Customer has only 1 previous order",
    });
  } else if (ordersCount >= 5) {
    score -= 10; // Reduce risk for repeat customers
    signals.push({
      signal: "repeat_customer",
      score: -10,
      description: `Trusted repeat customer (${ordersCount} previous orders)`,
    });
  }

  // Unverified email
  if (!isVerifiedEmail) {
    score += 5;
    signals.push({
      signal: "unverified_email",
      score: 5,
      description: "Customer email is not verified",
    });
  }

  return { score: Math.max(0, score), signals };
}

/**
 * Calculate phone number risk
 */
function getPhoneRisk(phone: string): { score: number; signal: RiskSignal } {
  const cleaned = phone.replace(/\D/g, "");

  // Invalid phone
  if (cleaned.length < 10) {
    return {
      score: 30,
      signal: {
        signal: "invalid_phone",
        score: 30,
        description: "Phone number is invalid or incomplete",
      },
    };
  }

  // Check for fake/temporary number patterns
  const fakePatterns = [
    /^0{10}$/,           // All zeros
    /^1234567890$/,      // Sequential
    /^9999999999$/,      // All nines
    /^(\d)\1{9}$/,       // All same digit
  ];

  for (const pattern of fakePatterns) {
    if (pattern.test(cleaned.slice(-10))) {
      return {
        score: 35,
        signal: {
          signal: "fake_phone_pattern",
          score: 35,
          description: "Phone number matches known fake pattern",
        },
      };
    }
  }

  return {
    score: 0,
    signal: {
      signal: "valid_phone",
      score: 0,
      description: "Phone number format is valid",
    },
  };
}

/**
 * Main Risk Scoring Engine
 */
export class RiskScoringEngine {
  private thresholds: RiskThresholds;

  constructor(thresholds: Partial<RiskThresholds> = {}) {
    this.thresholds = { ...DEFAULT_THRESHOLDS, ...thresholds };
  }

  /**
   * Calculate composite risk score for an order
   */
  assessOrder(order: ShopifyWebhookOrder): RiskAssessment {
    const signals: RiskSignal[] = [];
    let totalScore = 0;

    // 1. Pincode Risk (0-30)
    const pincode = order.shipping_address?.zip || "";
    const pincodeRisk = getPincodeRisk(pincode);
    totalScore += pincodeRisk.score;
    signals.push(pincodeRisk.signal);

    // 2. Order Value Risk (0-20)
    const orderAmount = parseFloat(order.total_price);
    const valueRisk = getOrderValueRisk(orderAmount, this.thresholds.maxOrderValue);
    totalScore += valueRisk.score;
    if (valueRisk.score > 0) signals.push(valueRisk.signal);

    // 3. Customer History Risk (-10 to 20)
    const customerHistory = getCustomerHistoryRisk(
      order.customer?.orders_count || 0,
      order.customer?.verified_email || false
    );
    totalScore += customerHistory.score;
    signals.push(...customerHistory.signals);

    // 4. Phone Risk (0-35)
    const phone = order.phone || order.shipping_address?.phone || "";
    const phoneRisk = getPhoneRisk(phone);
    totalScore += phoneRisk.score;
    if (phoneRisk.score > 0) signals.push(phoneRisk.signal);

    // 5. Address Signals
    if (!order.shipping_address?.address1) {
      totalScore += 10;
      signals.push({
        signal: "missing_address",
        score: 10,
        description: "Shipping address is incomplete",
      });
    }

    // Normalize score to 0-100
    const normalizedScore = Math.min(100, Math.max(0, totalScore));

    // Determine risk level
    let riskLevel: RiskLevel;
    let recommendation: OrderDecision;

    if (normalizedScore >= this.thresholds.highRiskThreshold) {
      riskLevel = RiskLevel.HIGH;
      recommendation = OrderDecision.DONT_SHIP;
    } else if (normalizedScore >= this.thresholds.mediumRiskThreshold) {
      riskLevel = RiskLevel.MEDIUM;
      recommendation = OrderDecision.HOLD; // "flag" -> HOLD
    } else {
      riskLevel = RiskLevel.LOW;
      recommendation = OrderDecision.SHIP; // "confirm" -> SHIP
    }

    return {
      orderId: order.id,
      orderNumber: order.order_number,
      riskScore: normalizedScore,
      riskLevel,
      signals,
      recommendation,
      phone,
      pincode,
      orderValue: orderAmount,
      customerOrderCount: order.customer?.orders_count || 0,
    };
  }

  /**
   * Adjust risk score after voice verification
   */
  adjustScoreForVoiceResult(
    currentScore: number,
    voiceResult: "confirmed" | "denied" | "suspicious" | "unknown"
  ): number {
    const adjustments: Record<string, number> = {
      confirmed: -30,
      denied: 40,
      suspicious: 20,
      unknown: 10,
    };

    const newScore = currentScore + adjustments[voiceResult];
    return Math.min(100, Math.max(0, newScore));
  }

  /**
   * Update thresholds
   */
  setThresholds(thresholds: Partial<RiskThresholds>): void {
    this.thresholds = { ...this.thresholds, ...thresholds };
  }

  /**
   * Get current thresholds
   */
  getThresholds(): RiskThresholds {
    return { ...this.thresholds };
  }
}

/**
 * Create risk scoring engine instance
 */
export function createRiskEngine(
  thresholds?: Partial<RiskThresholds>
): RiskScoringEngine {
  return new RiskScoringEngine(thresholds);
}
