
import dotenv from "dotenv";
import { readFileSync } from "node:fs";
import { getApps, initializeApp, cert } from "firebase-admin/app";
import { getFirestore } from "firebase-admin/firestore";
import { getAuth } from "firebase-admin/auth";

// Load environment variables
dotenv.config();

// Load Firebase service account credentials
const serviceAccountPath = new URL(
  "../../serviceAccountKey.json",
  import.meta.url
);

const serviceAccount = JSON.parse(
  readFileSync(serviceAccountPath, "utf8")
);

// Verify Firebase project
const EXPECTED_PROJECT_ID = "laborforge-e4b22";

if (serviceAccount.project_id !== EXPECTED_PROJECT_ID) {
  throw new Error(
    `Firebase project mismatch. Expected ${EXPECTED_PROJECT_ID}, received ${serviceAccount.project_id}`
  );
}

// Initialize Firebase Admin only once
export const firebaseApp = getApps().length
  ? getApps()[0]
  : initializeApp({
      credential: cert(serviceAccount),
      projectId: serviceAccount.project_id
    });

// Firestore database
export const adminDb = getFirestore(firebaseApp);

// Firebase Authentication
export const adminAuth = getAuth(firebaseApp);

console.log("Firebase Admin SDK initialized successfully.");
