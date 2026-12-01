
import { findMinimumWages } from "../services/wage.service.js";

const questions = [
  "What is the minimum wage for unskilled workers in Maharashtra?",

  "What was the unskilled minimum wage in Maharashtra in July 2025?",

  "What is the skilled wage in Maharashtra Zone 2 in 2026?",

  "Show semi skilled wages in Maharashtra in July 2026",

  "What is the minimum wage for skilled workers in Maharashtra in 2025?"
];

async function runTests() {
  console.log("\n======================================");
  console.log(" LABOURFORGE WAGE RETRIEVAL TEST ");
  console.log("======================================");

  for (const question of questions) {
    console.log("\n--------------------------------------");
    console.log("QUESTION:", question);
    console.log("--------------------------------------");

    try {
      const result = await findMinimumWages(question);

      console.dir(result, {
        depth: null,
        colors: true
      });

    } catch (error) {
      console.error("TEST FAILED:", error.message);
    }
  }

  console.log("\n======================================");
  console.log(" ALL TESTS EXECUTED ");
  console.log("======================================");
}

runTests();
