import crypto from 'crypto';

/**
 * Verify Shopify Webhook HMAC
 * @param body - Raw request body string
 * @param hmac - The x-shopify-hmac-sha256 header
 * @param secret - The webhook secret to validate against
 */
export function verifyShopifyHMAC(body: string, hmac: string | null, secret: string): boolean {
  if (!hmac || !secret) return false;

  try {
    const generatedHmac = crypto
      .createHmac('sha256', secret)
      .update(body, 'utf8')
      .digest('base64');

    return crypto.timingSafeEqual(
      Buffer.from(generatedHmac),
      Buffer.from(hmac)
    );
  } catch (e) {
    // Handle potential encoding errors
    return false;
  }
}
