
import { adminDb } from "../config/firebaseAdmin.js";

function summarize(value, depth = 0) {
  if (value === null) return null;

  if (value instanceof Date) {
    return value.toISOString();
  }

  if (value?.toDate instanceof Function) {
    return value.toDate().toISOString();
  }

  if (Array.isArray(value)) {
    return {
      type: "array",
      length: value.length,
      sample: value.length
        ? summarize(value[0], depth + 1)
        : [],
    };
  }

  if (typeof value === "object") {
    if (depth >= 3) {
      return "[Nested object]";
    }

    const result = {};

    for (const [key, val] of Object.entries(value)) {
      result[key] = summarize(val, depth + 1);
    }

    return result;
  }

  if (typeof value === "string" && value.length > 150) {
    return value.substring(0, 150) + "...";
  }

  return value;
}

async function inspectCollection(name) {
  console.log(`\n========== ${name} ==========`);

  const snapshot = await adminDb
    .collection(name)
    .limit(2)
    .get();

  if (snapshot.empty) {
    console.log("No documents found.");
    return;
  }

  for (const doc of snapshot.docs) {
    console.log(`\nDocument ID: ${doc.id}`);
    console.dir(summarize(doc.data()), {
      depth: null,
      colors: true,
    });
  }
}

async function main() {
  try {
    await inspectCollection("minimumWages");
    await inspectCollection("eLibraryPages");
    await inspectCollection("shop-and-establishment");

    console.log("\nKnowledge inspection completed.");
  } catch (error) {
    console.error("Inspection failed:", error.message);
  }
}

main();
