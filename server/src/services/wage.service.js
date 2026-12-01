
import { adminDb } from "../config/firebaseAdmin.js";

// Month name to numeric value
const MONTHS = {
  january: 1,
  february: 2,
  march: 3,
  april: 4,
  may: 5,
  june: 6,
  july: 7,
  august: 8,
  september: 9,
  october: 10,
  november: 11,
  december: 12
};

// Normalize text for matching
function normalize(value = "") {
  return String(value)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

// Extract month and year from Firestore document
function getPeriod(data) {
  const period = data.period || "";

  const month =
    data.month ||
    period.match(/[a-z]+/i)?.[0] ||
    "";

  const year = Number(
    data.year ||
    period.match(/\b20\d{2}\b/)?.[0] ||
    0
  );

  return {
    month: String(month),
    year,
    sortValue:
      year * 100 +
      (MONTHS[normalize(month)] || 0)
  };
}

// Main minimum wage retrieval function
export async function findMinimumWages(question) {
  const q = normalize(question);

  // 1. Fetch wage documents
  const snapshot = await adminDb
    .collection("minimumWages")
    .get();

  const documents = snapshot.docs.map(doc => {
    const data = doc.data();

    return {
      id: doc.id,
      state: data.state || "",
      documentUrl: data.documentUrl || "",
      notes: data.notes || "",
      headers: data.headers || [],
      wages: data.wages || [],
      ...getPeriod(data)
    };
  });

  // 2. Identify state
  const matchedStates = [
    ...new Set(documents.map(doc => doc.state))
  ]
    .filter(Boolean)
    .filter(state => q.includes(normalize(state)));

  if (!matchedStates.length) {
    return {
      found: false,
      message:
        "I could not identify the state in your question."
    };
  }

  // Prefer the longest matching state name
  const state = matchedStates.sort(
    (a, b) =>
      normalize(b).length - normalize(a).length
  )[0];

  // 3. Filter documents for the selected state
  const stateDocuments = documents
    .filter(
      doc =>
        normalize(doc.state) === normalize(state)
    )
    .sort(
      (a, b) => b.sortValue - a.sortValue
    );

  if (!stateDocuments.length) {
    return {
      found: false,
      message: "No wage records found for this state."
    };
  }

  // 4. Detect requested year
  const requestedYearMatch = q.match(/\b(20\d{2})\b/);

  const requestedYear = requestedYearMatch
    ? Number(requestedYearMatch[1])
    : null;

  // 5. Detect requested month
  const requestedMonth = Object.keys(MONTHS).find(
    month => q.includes(month)
  );

  // 6. Filter by requested period
  const periodDocuments = stateDocuments.filter(doc => {
    if (
      requestedYear &&
      doc.year !== requestedYear
    ) {
      return false;
    }

    if (
      requestedMonth &&
      normalize(doc.month) !== requestedMonth
    ) {
      return false;
    }

    return true;
  });

  if (!periodDocuments.length) {
    return {
      found: false,
      message:
        "No wage record found for the requested period.",
      availablePeriods: stateDocuments.map(
        doc => `${doc.month} ${doc.year}`
      )
    };
  }

  // 7. Select latest matching record
  const latest = periodDocuments[0];

  // 8. Identify employment category
  const categories = [
    "unskilled",
    "semi skilled",
    "skilled"
  ];

  const category = categories.find(
    item => q.includes(item)
  ) || null;

  // 9. Identify zone
  const zoneMatch = q.match(
    /\bzone\s*(1|2|3)\b/
  );

  const zone = zoneMatch
    ? Number(zoneMatch[1])
    : null;

  // 10. Filter wage rows by category
  const filteredRows = latest.wages.filter(row => {
    const rowCategory = normalize(
      row.CATEGORY ||
      row["Class of Employment"] ||
      ""
    );

    return (
      !category ||
      rowCategory === category
    );
  });

  // 11. Filter columns by zone if requested
  const records = filteredRows.map(row => {
    if (!zone) {
      return row;
    }

    const result = {};

    for (const [key, value] of Object.entries(row)) {
      if (
        normalize(key).includes(
          `zone ${zone}`
        )
      ) {
        result[key] = value;
      }
    }

    // Preserve employment category
    const categoryKey = Object.keys(row).find(
      key =>
        [
          "category",
          "class of employment"
        ].includes(normalize(key))
    );

    if (categoryKey) {
      result[categoryKey] = row[categoryKey];
    }

    return result;
  });

  // 12. Return structured response
  return {
    found: records.length > 0,

    state: latest.state,

    period: `${latest.month} ${latest.year}`,

    category: category || "All categories",

    zone: zone || "All zones",

    records,

    source: latest.documentUrl || null,

    documentId: latest.id,

    note:
      "Figures are retrieved from LabourForge's stored records. Verify the applicable official notification before treating them as current statutory rates."
  };
}
