import { NextRequest, NextResponse } from "next/server";
import { createOrderProcessor } from "@/lib/order-processor";
import { createNotificationService } from "@/lib/notifications";
import { ShopifyWebhookOrder } from "@/lib/types";

/**
 * POST /api/process/order
 * Process an order through the verification pipeline
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const {
      order,
      config,
    }: {
      order: ShopifyWebhookOrder;
      config: {
        shopDomain: string;
        shopifyToken: string;
        enableVoiceCalls: boolean;
        autoCancel: boolean;
        autoConfirm: boolean;
        highRiskThreshold: number;
        mediumRiskThreshold: number;
        maxOrderValue: number;
        emailAddress: string;
        webhookUrl: string;
      };
    } = body;

    if (!order || !config) {
      return NextResponse.json(
        { error: "Missing order or config" },
        { status: 400 }
      );
    }

    // Create processor with merchant config
    const processor = createOrderProcessor({
      shopDomain: config.shopDomain,
      shopifyToken: config.shopifyToken,
      enableVoiceCalls: config.enableVoiceCalls ?? true,
      autoCancel: config.autoCancel ?? true,
      autoConfirm: config.autoConfirm ?? true,
      riskThresholds: {
        highRiskThreshold: config.highRiskThreshold ?? 75,
        mediumRiskThreshold: config.mediumRiskThreshold ?? 40,
        maxOrderValue: config.maxOrderValue ?? 5000,
      },
    });

    // Process the order
    const result = await processor.processOrder(order);

    // Send notifications
    const notificationService = createNotificationService({
      emailEnabled: !!config.emailAddress,
      emailAddress: config.emailAddress || "",
      webhookEnabled: !!config.webhookUrl,
      webhookUrl: config.webhookUrl || "",
    });

    await notificationService.notifyOrderAction({
      orderId: result.orderId,
      orderNumber: result.orderNumber,
      action: result.action,
      riskScore: result.riskScore,
      riskLevel: result.riskLevel,
      reason: result.reason,
      customerName: order.customer
        ? `${order.customer.first_name} ${order.customer.last_name}`
        : "Unknown",
      orderAmount: parseFloat(order.total_price),
      timestamp: new Date().toISOString(),
    });

    return NextResponse.json({
      success: true,
      result,
    });
  } catch (error) {
    console.error("[Process API] Error:", error);
    return NextResponse.json(
      { error: "Order processing failed" },
      { status: 500 }
    );
  }
}
