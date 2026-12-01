
import { adminDb } from "../config/firebaseAdmin.js";

const collections = [
  "minimumWages",
  "eLibraryPages",
  "shop-and-establishment",
];

async function testFirebase() {
  console.log("\n===== LABOURFORGE FIREBASE TEST =====\n");

  for (const collectionName of collections) {
    try {
      const snapshot = await adminDb
        .collection(collectionName)
        .limit(1)
        .get();

      if (snapshot.empty) {
        console.log(`⚠️ ${collectionName}: No documents found`);
        continue;
      }

      const doc = snapshot.docs[0];

      console.log(`✅ ${collectionName}: Connected`);
      console.log("   Sample document ID:", doc.id);
      console.log(
        "   Available fields:",
        Object.keys(doc.data())
      );

    } catch (error) {
      console.error(`❌ ${collectionName}:`, error.message);
    }
  }

  console.log("\n===== TEST COMPLETE =====\n");
}

testFirebase().catch(console.error);
