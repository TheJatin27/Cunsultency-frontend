
import { adminDb } from "../config/firebaseAdmin.js";
import { FieldValue } from "firebase-admin/firestore";

const conversationsRef = (uid) =>
  adminDb.collection("users").doc(uid).collection("conversations");

const messagesRef = (uid, conversationId) =>
  conversationsRef(uid).doc(conversationId).collection("messages");

// Create a new conversation
export async function createConversation(uid, firstMessage) {
  const conversationRef = conversationsRef(uid).doc();

  await conversationRef.set({
    title: firstMessage.trim().slice(0, 65),
    createdAt: FieldValue.serverTimestamp(),
    updatedAt: FieldValue.serverTimestamp(),
  });

  return conversationRef.id;
}

// Save user or assistant message
export async function saveMessage(
  uid,
  conversationId,
  role,
  content,
  sources = []
) {
  const conversationRef = conversationsRef(uid).doc(conversationId);

  await adminDb.runTransaction(async (transaction) => {
    const conversationSnapshot = await transaction.get(conversationRef);

    if (!conversationSnapshot.exists) {
      const error = new Error("Conversation not found");
      error.code = "CONVERSATION_NOT_FOUND";
      throw error;
    }

    const messageRef = conversationRef.collection("messages").doc();

    transaction.set(messageRef, {
      role,
      content,
      sources,
      createdAt: FieldValue.serverTimestamp(),
    });

    transaction.update(conversationRef, {
      updatedAt: FieldValue.serverTimestamp(),
    });
  });
}

// Get recent conversation history for Gemini
export async function getConversationHistory(uid, conversationId) {
  const conversationRef = conversationsRef(uid).doc(conversationId);
  const conversationSnapshot = await conversationRef.get();

  if (!conversationSnapshot.exists) {
    const error = new Error("Conversation not found");
    error.code = "CONVERSATION_NOT_FOUND";
    throw error;
  }

  const snapshot = await conversationRef
    .collection("messages")
    .orderBy("createdAt", "desc")
    .limit(16)
    .get();

  return snapshot.docs
    .reverse()
    .map((doc) => {
      const data = doc.data();

      return {
        role: data.role === "assistant" ? "model" : "user",
        content: data.content,
      };
    });
}

// List user's conversations
export async function listConversations(uid) {
  const snapshot = await conversationsRef(uid)
    .orderBy("updatedAt", "desc")
    .limit(50)
    .get();

  return snapshot.docs.map((doc) => ({
    id: doc.id,
    ...doc.data(),
  }));
}

// Get one complete conversation
export async function getConversation(uid, conversationId) {
  const conversationRef = conversationsRef(uid).doc(conversationId);
  const conversationSnapshot = await conversationRef.get();

  if (!conversationSnapshot.exists) {
    return null;
  }

  const messagesSnapshot = await conversationRef
    .collection("messages")
    .orderBy("createdAt", "asc")
    .limit(200)
    .get();

  return {
    id: conversationSnapshot.id,
    ...conversationSnapshot.data(),
    messages: messagesSnapshot.docs.map((doc) => ({
      id: doc.id,
      ...doc.data(),
    })),
  };
}

// Delete one conversation and its messages
export async function deleteConversation(uid, conversationId) {
  const conversationRef = conversationsRef(uid).doc(conversationId);
  const conversationSnapshot = await conversationRef.get();

  if (!conversationSnapshot.exists) {
    return false;
  }

  // Delete messages in manageable batches
  while (true) {
    const snapshot = await conversationRef
      .collection("messages")
      .limit(400)
      .get();

    if (snapshot.empty) break;

    const batch = adminDb.batch();

    snapshot.docs.forEach((doc) => {
      batch.delete(doc.ref);
    });

    await batch.commit();
  }

  await conversationRef.delete();

  return true;
}
