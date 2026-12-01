
import { searchKnowledge } from "../services/knowledgeSearch.service.js";

const questions = [
  "Explain Industrial Relations Code 2020",

  "How does EPF and ESI compliance work?",

  "What are Shops and Establishments laws?",

  "Explain workplace safety rules",

  "What is the Code on Wages?"
];

async function runTests() {
  for (const question of questions) {
    console.log("\n======================================");
    console.log("QUESTION:", question);
    console.log("======================================");

    try {
      const result = await searchKnowledge(question);

      console.log("INTENT:", result.intent);

      console.log("\nRETRIEVED DOCUMENTS:");

      result.documents.forEach((doc, index) => {
        console.log(`\n${index + 1}. ${doc.title}`);
        console.log("Collection:", doc.collection);
        console.log("Document ID:", doc.id);
        console.log("Score:", doc.score);
        console.log("Source:", doc.source || "Not available");
      });

      if (!result.documents.length) {
        console.log("No relevant documents found.");
      }

    } catch (error) {
      console.error("Search error:", error.message);
    }
  }
}

runTests();
