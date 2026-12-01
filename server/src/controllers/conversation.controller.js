
import {
  listConversations,
  getConversation,
  deleteConversation,
} from "../services/conversation.service.js";

// GET /api/conversations
export async function listConversationsController(req, res) {
  try {
    const conversations = await listConversations(req.user.uid);

    return res.status(200).json({
      success: true,
      conversations,
    });
  } catch (error) {
    console.error("List Conversations Error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to fetch conversations.",
    });
  }
}

// GET /api/conversations/:conversationId
export async function getConversationController(req, res) {
  try {
    const conversation = await getConversation(
      req.user.uid,
      req.params.conversationId
    );

    if (!conversation) {
      return res.status(404).json({
        success: false,
        message: "Conversation not found.",
      });
    }

    return res.status(200).json({
      success: true,
      conversation,
    });
  } catch (error) {
    console.error("Get Conversation Error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to fetch conversation.",
    });
  }
}

// DELETE /api/conversations/:conversationId
export async function deleteConversationController(req, res) {
  try {
    const deleted = await deleteConversation(
      req.user.uid,
      req.params.conversationId
    );

    if (!deleted) {
      return res.status(404).json({
        success: false,
        message: "Conversation not found.",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Conversation deleted successfully.",
    });
  } catch (error) {
    console.error("Delete Conversation Error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to delete conversation.",
    });
  }
}
