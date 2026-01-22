import { db } from "../src/lib/firebase";

async function testConnection() {
  try {
    console.log("Testing Firebase connection...");

    // Test 1: Read merchants
    const merchantsSnapshot = await db.collection("merchants").limit(1).get();
    console.log("✅ Merchants collection accessible");
    console.log(`   Found ${merchantsSnapshot.size} document(s)`);

    // Test 2: Write test document
    const testRef = await db.collection("_test").add({
      timestamp: new Date(),
      test: true,
    });
    console.log("✅ Write operation successful");

    // Test 3: Read back
    const testDoc = await testRef.get();
    console.log("✅ Read operation successful");
    console.log("   Data:", testDoc.data());

    // Test 4: Delete test document
    await testRef.delete();
    console.log("✅ Delete operation successful");

    console.log("\n✅ All Firebase operations working!");
    process.exit(0);
  } catch (error) {
    console.error("❌ Firebase test failed:", error);
    process.exit(1);
  }
}

testConnection();
