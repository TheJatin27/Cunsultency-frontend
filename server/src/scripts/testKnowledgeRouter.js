
import {
  classifyKnowledgeIntent
} from "../services/knowledgeRouter.service.js";

const questions = [
  "Explain Industrial Relations Code 2020",
  "How does EPF and ESI compliance work?",
  "What are Shops and Establishments laws?",
  "What is the minimum wage for unskilled workers?",
  "Explain workplace safety rules",
  "What is the Code on Wages?",
  "Tell me about LabourForge"
];

for (const question of questions) {
  console.log("\nQUESTION:", question);

  console.log(
    "CLASSIFICATION:",
    classifyKnowledgeIntent(question)
  );
}
