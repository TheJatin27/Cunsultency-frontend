
import { adminDb } from "../config/firebaseAdmin.js";

import {
  classifyKnowledgeIntent,
  getKnowledgeCollections,
  getExpectedTitles
} from "./knowledgeRouter.service.js";

function normalize(text = "") {
  return String(text)
    .toLowerCase()
    .replace(/<[^>]*>/g, " ")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

function calculateScore(document, query, intent) {
  const title = normalize(document.title || "");
  const content = normalize(
    JSON.stringify(document)
  );

  const expectedTitles = getExpectedTitles(intent);

  let score = 0;

  // Exact title relevance
  if (title && query.includes(title)) {
    score += 15;
  }

  // Expected document title
  for (const expected of expectedTitles) {
    if (title.includes(normalize(expected))) {
      score += 20;
    }
  }

  // Query keyword matching
  const queryWords = normalize(query)
    .split(" ")
    .filter(word => word.length > 2);

  for (const word of queryWords) {
    if (title.includes(word)) score += 3;
    else if (content.includes(word)) score += 1;
  }

  return score;
}

export async function searchKnowledge(question) {
  const classification =
    classifyKnowledgeIntent(question);

  const collections =
    getKnowledgeCollections(classification.intent);

  const results = [];

  for (const collectionName of collections) {
    const snapshot = await adminDb
      .collection(collectionName)
      .get();

    snapshot.forEach(doc => {
      const data = doc.data();

      results.push({
        id: doc.id,
        collection: collectionName,
        ...data
      });
    });
  }

  const rankedDocuments = results
    .map(document => ({
      ...document,
      relevanceScore: calculateScore(
        document,
        question,
        classification.intent
      )
    }))
    .filter(document => document.relevanceScore >= 5)
    .sort(
      (a, b) =>
        b.relevanceScore - a.relevanceScore
    );

  return {
    question,
    intent: classification.intent,
    documents: rankedDocuments.slice(0, 3).map(doc => ({
      id: doc.id,
      collection: doc.collection,
      title: doc.title || doc.state || "Untitled",
      score: doc.relevanceScore,
      source: doc.documentUrl || doc.bareActPdf || null,
      content: doc
    }))
  };
}
