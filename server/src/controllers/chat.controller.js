
import { generateAIResponse } from "../services/gemini.service.js";

import {
  createConversation,
  getConversationHistory,
  saveMessage,
} from "../services/conversation.service.js";

export async function chatController(req, res) {
  try {
    const { message, conversationId = null } = req.body;
    const uid = req.user.uid;

    if (
      !message ||
      typeof message !== "string" ||
      !message.trim()
    ) {
      return res.status(400).json({
        success: false,
        message: "Please enter a valid message.",
      });
    }

    if (message.length > 3000) {
      return res.status(400).json({
        success: false,
        message: "Message cannot exceed 3000 characters.",
      });
    }

    let activeConversationId = conversationId;

    // Create a conversation if this is the first message
    if (!activeConversationId) {
      activeConversationId = await createConversation(
        uid,
        message
      );
    }

    // Get previous messages before saving the current message
    const history = await getConversationHistory(
      uid,
      activeConversationId
    );

    // Save current user message
    await saveMessage(
      uid,
      activeConversationId,
      "user",
      message.trim()
    );

    // Generate AI response
    const result = await generateAIResponse(
      message.trim(),
      history
    );

    // Save assistant response
    await saveMessage(
      uid,
      activeConversationId,
      "assistant",
      result.answer,
      result.sources || []
    );

    return res.status(200).json({
      success: true,
      conversationId: activeConversationId,
      answer: result.answer,
      intent: result.intent,
      sources: result.sources || [],
    });

  } catch (error) {
    console.error("Chat Controller Error:", error);

    if (error.code === "CONVERSATION_NOT_FOUND") {
      return res.status(404).json({
        success: false,
        message: "Conversation not found.",
      });
    }

    return res.status(500).json({
      success: false,
      message: "Unable to generate response. Please try again.",
    });
  }
}
