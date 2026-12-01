
import { getKnowledgeDocuments } from "./knowledge.service.js";

const STOP_WORDS = new Set([
  "the", "is", "are", "a", "an", "of", "in",
  "to", "for", "and", "or", "what", "how",
  "which", "can", "could", "should", "my",
  "me", "please", "tell", "about", "with",
  "from", "does", "do", "under"
]);

function tokenize(text) {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\u0900-\u097F\s]/g, " ")
    .split(/\s+/)
    .filter(word => word.length > 1 && !STOP_WORDS.has(word));
}

function calculateScore(query, document) {
  const queryWords = tokenize(query);
  const text = document.searchText;

  let score = 0;

  for (const word of queryWords) {
    if (text.includes(word)) {
      score += 2;
    }
  }

  // Prefer matching states in wage questions
  if (
    document.collection === "minimumWages" &&
    document.state &&
    query.toLowerCase().includes(document.state.toLowerCase())
  ) {
    score += 15;
  }

  // Boost relevant collection for wage questions
  if (
    document.collection === "minimumWages" &&
    /wage|salary|minimum|unskilled|skilled|daily|monthly|वेतन|मजदूरी/i.test(query)
  ) {
    score += 5;
  }

  // Boost legal knowledge for compliance questions
  if (
    ["eLibraryPages", "shop-and-establishment"].includes(document.collection) &&
    /act|law|compliance|rule|amendment|pf|esi|gratuity/i.test(query)
  ) {
    score += 4;
  }

  return score;
}

export async function retrieveKnowledge(query, limit = 5) {
  const documents = await getKnowledgeDocuments();

  const results = documents
    .map(document => ({
      ...document,
      score: calculateScore(query, document),
    }))
    .filter(document => document.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit);

  return results;
}
