import { NextRequest, NextResponse } from "next/server";
import { createVoiceService } from "@/lib/voice-service";

/**
 * POST /api/voice/call
 * Initiate a voice verification call for an order
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const {
      orderId,
      orderNumber,
      customerName,
      customerPhone,
      orderAmount,
      pincode,
      shopDomain,
      shopifyToken,
    } = body;

    // Validate required fields
    if (!orderId || !customerPhone || !orderAmount) {
      return NextResponse.json(
        { error: "Missing required fields: orderId, customerPhone, orderAmount" },
        { status: 400 }
      );
    }

    // Validate phone number
    const cleanPhone = customerPhone.replace(/\D/g, "");
    if (cleanPhone.length < 10) {
      return NextResponse.json(
        { error: "Invalid phone number" },
        { status: 400 }
      );
    }

    const voiceService = createVoiceService();

    // Initiate voice verification (async - returns quickly)
    const result = await voiceService.verifyOrder({
      orderId,
      orderNumber: orderNumber || orderId,
      customerName: customerName || "Customer",
      customerPhone,
      orderAmount,
      pincode: pincode || "110001",
      shopDomain: shopDomain || "",
      shopifyToken: shopifyToken || "",
    });

    // If we have Shopify credentials, update the order
    if (shopDomain && shopifyToken) {
      await voiceService.processCallResult(result, shopDomain, shopifyToken);
    }

    return NextResponse.json({
      success: true,
      result: {
        orderId: result.orderId,
        callId: result.callId,
        status: result.status,
        customerResponse: result.customerResponse,
        duration: result.duration,
        riskAdjustment: result.riskAdjustment,
      },
    });
  } catch (error) {
    console.error("[Voice API] Call failed:", error);
    return NextResponse.json(
      { error: "Voice verification failed" },
      { status: 500 }
    );
  }
}

/**
 * GET /api/voice/call?callId=xxx
 * Get call status
 */
export async function GET(request: NextRequest) {
  const callId = request.nextUrl.searchParams.get("callId");

  if (!callId) {
    return NextResponse.json(
      { error: "Missing callId parameter" },
      { status: 400 }
    );
  }

  // For now, return a placeholder
  // In production, this would query the database or Retell API
  return NextResponse.json({
    callId,
    status: "completed",
    message: "Call status endpoint - implement with database storage",
  });
}
