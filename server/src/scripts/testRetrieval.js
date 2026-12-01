
import { retrieveKnowledge } from "../services/retrieval.service.js";

async function testRetrieval() {
  const questions = [
    "What is the minimum wage for unskilled workers in Maharashtra?",
    "Explain the Industrial Relations Code 2020",
    "What are the Shops and Establishments laws?",
    "Explain EPF and ESI compliance",
  ];

  for (const question of questions) {
    console.log("\n================================");
    console.log("QUESTION:", question);
    console.log("================================");

    const results = await retrieveKnowledge(question);

    if (!results.length) {
      console.log("No relevant documents found.");
      continue;
    }

    for (const result of results) {
      console.log({
        title: result.title,
        collection: result.collection,
        state: result.state,
        period: result.period,
        score: result.score,
        documentId: result.id,
        source: result.documentUrl,
        preview: result.content.substring(0, 300),
      });
    }
  }
}

testRetrieval().catch(console.error);
