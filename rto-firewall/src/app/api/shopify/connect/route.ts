import { NextRequest, NextResponse } from "next/server";
import { createShopifyClient } from "@/lib/shopify";

/**
 * POST /api/shopify/connect
 * Connect a Shopify store and verify credentials
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { shopDomain, accessToken } = body;

    if (!shopDomain || !accessToken) {
      return NextResponse.json(
        { error: "Missing shopDomain or accessToken" },
        { status: 400 }
      );
    }

    // Create client and verify connection
    const client = createShopifyClient(shopDomain, accessToken);
    
    try {
      const { shop } = await client.verifyConnection();
      
      // TODO: Store credentials securely in database
      // For now, return success with shop info
      
      return NextResponse.json({
        success: true,
        shop: {
          name: shop.name,
          email: shop.email,
          domain: shopDomain,
        },
        message: "Store connected successfully!",
      });
    } catch (shopifyError) {
      return NextResponse.json(
        { 
          error: "Invalid Shopify credentials",
          details: "Please check your store URL and Access Token",
        },
        { status: 401 }
      );
    }
  } catch (error) {
    console.error("Store connection error:", error);
    return NextResponse.json(
      { error: "Failed to connect store" },
      { status: 500 }
    );
  }
}
