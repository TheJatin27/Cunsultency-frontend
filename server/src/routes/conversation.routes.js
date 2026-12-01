
import express from "express";

import {
  listConversationsController,
  getConversationController,
  deleteConversationController,
} from "../controllers/conversation.controller.js";

const router = express.Router();

router.get("/", listConversationsController);
router.get("/:conversationId", getConversationController);
router.delete("/:conversationId", deleteConversationController);

export default router;
