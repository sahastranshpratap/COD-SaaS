import crypto from 'crypto';
import fetch from 'node-fetch';

const WEBHOOK_SECRET = 'test_secret_123';
const DOMAIN = 'test-store.myshopify.com';
const URL = 'http://localhost:3000/api/webhooks/orders-create';

const payload = {
  id: 1234567890,
  order_number: 1001,
  email: "test@example.com",
  phone: "+919999999999",
  total_price: "2500.00",
  currency: "INR",
  financial_status: "pending",
  created_at: new Date().toISOString(),
  payment_gateway_names: ["cod"], // Critical for our check
  customer: {
    id: 987654321,
    email: "test@example.com",
    first_name: "John",
    last_name: "Doe",
    phone: "+919999999999",
    orders_count: 0,
    verified_email: true
  },
  shipping_address: {
    first_name: "John",
    last_name: "Doe",
    address1: "123 Test St",
    city: "New Delhi",
    zip: "110001", // Delhi pincode
    country: "India",
    phone: "+919999999999"
  }
};

async function testWebhook() {
  const body = JSON.stringify(payload);
  
  // Calculate HMAC
  const hmac = crypto
    .createHmac('sha256', WEBHOOK_SECRET)
    .update(body, 'utf8')
    .digest('base64');

  console.log(`Sending webhook to ${URL}...`);
  console.log(`HMAC: ${hmac}`);

  try {
    const response = await fetch(URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-shopify-hmac-sha256': hmac,
        'x-shopify-shop-domain': DOMAIN,
        'x-shopify-topic': 'orders/create'
      },
      body: body
    });

    console.log(`Response Status: ${response.status}`);
    const data = await response.json();
    console.log('Response Body:', data);
    
  } catch (err) {
    console.error('Test Failed:', err);
  }
}

testWebhook();
