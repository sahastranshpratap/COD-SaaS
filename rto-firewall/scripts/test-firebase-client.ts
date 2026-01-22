// scripts/test-firebase-client.ts
import dotenv from "dotenv";
import * as path from "path";

// LOAD .env.local FIRST
dotenv.config({ path: path.join(process.cwd(), ".env.local") });

// NOW import firebase-client (after env is loaded)
import { db } from "../src/lib/firebase-client";
import { collection, getDocs, limit, query } from "firebase/firestore";

async function testClientConnection() {
  console.log("\n🔍 Testing Firebase Client SDK...\n");

  try {
    // Debug: Check if env vars are loaded
    console.log("Environment check:");
    console.log(
      "API Key:",
      process.env.NEXT_PUBLIC_FIREBASE_API_KEY ? "✅ Loaded" : "❌ Missing",
    );
    console.log(
      "Project ID:",
      process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID || "❌ Missing",
    );
    console.log("");

    // Test 1: Check if db is initialized
    console.log("Test 1: Database instance");
    if (db) {
      console.log("✅ Client SDK initialized");
      console.log(`   Database: ${db.app.options.projectId}`);
    } else {
      throw new Error("Database not initialized");
    }

    // Test 2: Try to read from merchants collection
    console.log("\nTest 2: Reading merchants collection");
    const merchantsRef = collection(db, "merchants");
    const q = query(merchantsRef, limit(1));

    const snapshot = await getDocs(q);
    console.log(`✅ Query executed`);
    console.log(`   Documents found: ${snapshot.size}`);

    if (!snapshot.empty) {
      const doc = snapshot.docs[0];
      console.log(`   Sample merchant ID: ${doc.id}`);
      console.log(`   Data:`, doc.data());
    }

    console.log("\n✅ Firebase Client SDK is working!\n");
    process.exit(0);
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
  } catch (error: any) {
    console.error("\n❌ Test failed:");
    console.error(error.message);

    if (error.code === "permission-denied") {
      console.log(
        "\n💡 This is EXPECTED if security rules block client access.",
      );
      console.log(
        "   Your setup is correct - client SDK works but is locked down.",
      );
      console.log("   ✅ Security rules are protecting your data!\n");
      process.exit(0);
    } else {
      console.error("\n🔧 Check:");
      console.error("1. Firebase config in firebase-client.ts is correct");
      console.error("2. .env.local has NEXT_PUBLIC_* variables");
      console.error("3. Web app is registered in Firebase Console\n");
      process.exit(1);
    }
  }
}

testClientConnection();
