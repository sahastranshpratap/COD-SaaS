import { admin, db, merchants, stores } from '../src/lib/firebase';
import { encrypt } from '../src/lib/encryption';
import { RiskThresholds } from '../src/lib/types';
import dotenv from 'dotenv';

dotenv.config({ path: '.env.local' }); // Load local env

async function seed() {
    console.log('🌱 Seeding Database...');

    // 1. Create Merchant
    const merchantEmail = 'test-merchant@example.com';
    let merchantId = 'merchant_123';

    // Check if exists
    const mQuery = await merchants.where('email', '==', merchantEmail).get();
    if (!mQuery.empty) {
        merchantId = mQuery.docs[0].id;
        console.log('Merchant already exists:', merchantId);
    } else {
        const mRef = await merchants.add({
            email: merchantEmail,
            created_at: admin.firestore.Timestamp.now()
        });
        merchantId = mRef.id;
        console.log('Created Merchant:', merchantId);
    }

    // 2. Create Store
    const domain = 'test-store.myshopify.com';
    const sQuery = await stores.where('domain', '==', domain).get();
    
    const riskSettings: RiskThresholds = {
        highRiskThreshold: 75,
        mediumRiskThreshold: 40,
        maxOrderValue: 5000
    };

    if (!sQuery.empty) {
        console.log('Store already exists:', sQuery.docs[0].id);
        const storeRef = sQuery.docs[0].ref;
        await storeRef.update({
             shopify_access_token: encrypt('shpat_test_token_123'),
             webhook_secret: 'test_secret_123',
             risk_settings: riskSettings
        });
        console.log('Updated existing store settings');
    } else {
        await stores.add({
            merchant_id: merchantId,
            domain: domain,
            shopify_access_token: encrypt('shpat_test_token_123'),
            webhook_secret: 'test_secret_123',
            risk_settings: riskSettings,
            created_at: admin.firestore.Timestamp.now()
        });
        console.log('Created Store for domain:', domain);
    }

    console.log('✅ Seeding Complete');
    process.exit(0);
}

seed().catch(err => {
    console.error('Seeding failed:', err);
    process.exit(1);
});
