
const INTENTS = {
  minimumWages: [
    "minimum wage",
    "minimum wages",
    "wage rate",
    "daily wage",
    "monthly wage",
    "unskilled",
    "semi skilled",
    "skilled",
    "vda",
    "dearness allowance"
  ],

  industrialRelations: [
    "industrial relations",
    "trade union",
    "strike",
    "lockout",
    "industrial dispute",
    "standing orders",
    "retrenchment",
    "layoff"
  ],

  socialSecurity: [
    "epf",
    "pf",
    "provident fund",
    "esi",
    "esic",
    "employee state insurance",
    "gratuity",
    "maternity benefit",
    "social security"
  ],

  shopsAndEstablishments: [
    "shops and establishments",
    "shop act",
    "commercial establishment",
    "working hours",
    "weekly off",
    "shop registration"
  ],

  occupationalSafety: [
    "occupational safety",
    "workplace safety",
    "factory safety",
    "health and working conditions",
    "safety provisions"
  ],

  codeOnWages: [
    "code on wages",
    "payment of wages",
    "equal remuneration",
    "minimum wages act",
    "wage definition"
  ]
};

function normalize(text = "") {
  return text.toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

export function classifyKnowledgeIntent(question) {
  const query = normalize(question);

  const scores = Object.entries(INTENTS).map(
    ([intent, keywords]) => {
      const score = keywords.reduce(
        (total, keyword) => {
          const normalizedKeyword = normalize(keyword);

          return total +
            (query.includes(normalizedKeyword) ? 1 : 0);
        },
        0
      );

      return { intent, score };
    }
  );

  scores.sort((a, b) => b.score - a.score);

  if (!scores.length || scores[0].score === 0) {
    return {
      intent: "general",
      confidence: 0
    };
  }

  return {
    intent: scores[0].intent,
    confidence: scores[0].score
  };
}

// Map each intent to its Firebase collection and document.
const COLLECTION_MAPPING = {
  minimumWages: ["minimumWages"],

  industrialRelations: ["eLibraryPages"],

  socialSecurity: ["eLibraryPages"],

  shopsAndEstablishments: ["shop-and-establishment"],

  occupationalSafety: ["eLibraryPages"],

  codeOnWages: ["eLibraryPages"],

  general: [
    "eLibraryPages",
    "shop-and-establishment"
  ]
};

// Map intents to expected document titles.
const TITLE_MAPPING = {
  industrialRelations: [
    "industrial relations code"
  ],

  socialSecurity: [
    "code on social security"
  ],

  occupationalSafety: [
    "occupational safety"
  ],

  codeOnWages: [
    "code on wages"
  ]
};

export function getKnowledgeCollections(intent) {
  return COLLECTION_MAPPING[intent] ||
    COLLECTION_MAPPING.general;
}

export function getExpectedTitles(intent) {
  return TITLE_MAPPING[intent] || [];
}
