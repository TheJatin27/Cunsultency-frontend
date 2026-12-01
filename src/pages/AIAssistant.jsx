
import React, {
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";

import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

import {
  Bot,
  Send,
  Plus,
  User,
  Loader2,
  FileText,
  Sparkles,
  AlertCircle,
  MessageSquare,
  Trash2,
  History,
} from "lucide-react";

import { auth } from "../firebase";

const API_URL =
  import.meta.env.VITE_API_URL || "http://localhost:5000";

const suggestions = [
  "What are the minimum wages in Maharashtra?",
  "Explain EPF and ESI compliance.",
  "Explain the Industrial Relations Code, 2020.",
  "What are Shops and Establishments laws?",
];

const AIAssistant = () => {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const [conversationId, setConversationId] = useState(null);
  const [conversations, setConversations] = useState([]);

  const [loadingConversations, setLoadingConversations] =
    useState(true);

  const [loadingChat, setLoadingChat] = useState(false);
  const [deletingId, setDeletingId] = useState(null);

  const bottomRef = useRef(null);
  const inputRef = useRef(null);

  // Get Firebase authentication token
  const getAuthToken = async () => {
    const user = auth.currentUser;

    if (!user) {
      throw new Error(
        "Your session has expired. Please sign in again."
      );
    }

    return await user.getIdToken();
  };

  // Fetch all saved conversations
  const fetchConversations = useCallback(async () => {
    try {
      setLoadingConversations(true);

      const token = await getAuthToken();

      const response = await fetch(
        `${API_URL}/api/conversations`,
        {
          method: "GET",
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || "Unable to load conversations."
        );
      }

      setConversations(data.conversations || []);
    } catch (err) {
      console.error("Conversation List Error:", err);
      setError(err.message);
    } finally {
      setLoadingConversations(false);
    }
  }, []);

  // Load conversation history when page opens
  useEffect(() => {
    fetchConversations();
  }, [fetchConversations]);

  // Scroll to latest message
  useEffect(() => {
    bottomRef.current?.scrollIntoView({
      behavior: "smooth",
    });
  }, [messages, loading]);

  // Start a fresh conversation
  const startNewChat = () => {
    if (loading || loadingChat) return;

    setMessages([]);
    setInput("");
    setError("");
    setConversationId(null);
  };

  // Open an existing conversation
  const openConversation = async (id) => {
    if (loading || loadingChat || deletingId) return;

    if (id === conversationId) return;

    try {
      setError("");
      setLoadingChat(true);

      const token = await getAuthToken();

      const response = await fetch(
        `${API_URL}/api/conversations/${id}`,
        {
          method: "GET",
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || "Unable to open conversation."
        );
      }

      const conversation = data.conversation;

      const formattedMessages = (
        conversation.messages || []
      ).map((item) => ({
        role: item.role,
        content: item.content,
        sources: item.sources || [],
      }));

      setMessages(formattedMessages);
      setConversationId(conversation.id);
      setInput("");
    } catch (err) {
      console.error("Open Conversation Error:", err);
      setError(err.message);
    } finally {
      setLoadingChat(false);
    }
  };

  // Delete a conversation
  const handleDeleteConversation = async (id, event) => {
    event.stopPropagation();

    if (loading || loadingChat || deletingId) return;

    const confirmed = window.confirm(
      "Are you sure you want to delete this conversation?"
    );

    if (!confirmed) return;

    try {
      setDeletingId(id);
      setError("");

      const token = await getAuthToken();

      const response = await fetch(
        `${API_URL}/api/conversations/${id}`,
        {
          method: "DELETE",
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || "Unable to delete conversation."
        );
      }

      setConversations((current) =>
        current.filter((item) => item.id !== id)
      );

      // Reset chat if the deleted conversation was active
      if (conversationId === id) {
        setMessages([]);
        setConversationId(null);
        setInput("");
      }
    } catch (err) {
      console.error("Delete Conversation Error:", err);
      setError(err.message);
    } finally {
      setDeletingId(null);
    }
  };

  // Send a message to LabourForge AI
  const sendMessage = async (customMessage) => {
    const message = (customMessage ?? input).trim();

    if (!message || loading || loadingChat) return;

    setError("");

    const updatedMessages = [
      ...messages,
      {
        role: "user",
        content: message,
      },
    ];

    setMessages(updatedMessages);
    setInput("");
    setLoading(true);

    try {
      const token = await getAuthToken();

      const response = await fetch(`${API_URL}/api/chat`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          message,
          conversationId,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || "Unable to generate response."
        );
      }

      // Save the conversation ID returned by backend
      setConversationId(data.conversationId);

      // Display AI response
      setMessages((current) => [
        ...current,
        {
          role: "assistant",
          content: data.answer,
          sources: data.sources || [],
          intent: data.intent,
        },
      ]);

      // Refresh sidebar with latest conversation
      await fetchConversations();
    } catch (err) {
      console.error("LabourForge AI Error:", err);

      setError(
        err.message || "Something went wrong. Please try again."
      );
    } finally {
      setLoading(false);
      inputRef.current?.focus();
    }
  };

  // Handle message submission
  const handleSubmit = (e) => {
    e.preventDefault();
    sendMessage();
  };

  return (
    <div className="min-h-[calc(100vh-80px)] bg-[#f7ede2] text-[#241b18]">

      <div className="max-w-7xl mx-auto px-4 py-6 md:px-8">

        {/* Header */}
        <div className="flex items-center justify-between gap-4 mb-6">

          <div className="flex items-center gap-3">

            <div className="w-12 h-12 rounded-2xl bg-[#241b18] flex items-center justify-center">
              <Sparkles className="text-[#e9967a]" size={24} />
            </div>

            <div>
              <h1 className="text-2xl font-bold">
                LabourForge AI
              </h1>

              <p className="text-sm text-gray-600">
                Your Indian Labour Law Assistant
              </p>
            </div>

          </div>

          <button
            onClick={startNewChat}
            disabled={loading || loadingChat}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#241b18] text-white text-sm hover:bg-[#3c2d27] disabled:opacity-50"
          >
            <Plus size={17} />
            <span className="hidden sm:inline">New Chat</span>
          </button>

        </div>

        {/* Main Layout */}
        <div className="grid grid-cols-1 md:grid-cols-[250px_minmax(0,1fr)] gap-4">

          {/* Conversation Sidebar */}
          <aside className="bg-white rounded-3xl shadow-sm border border-[#eadfd5] p-4 h-fit md:sticky md:top-4">

            <div className="flex items-center justify-between mb-4">

              <div className="flex items-center gap-2">
                <History size={17} className="text-[#b66e53]" />

                <h2 className="font-bold text-sm">
                  Chat History
                </h2>
              </div>

              <span className="text-xs text-gray-400">
                {conversations.length}
              </span>

            </div>

            {/* New Chat Button */}
            <button
              onClick={startNewChat}
              disabled={loading || loadingChat}
              className="w-full flex items-center gap-2 p-3 mb-3 rounded-xl border border-dashed border-[#d8c5b8] text-sm font-medium hover:bg-[#fffaf6] disabled:opacity-50"
            >
              <Plus size={17} />
              Start New Chat
            </button>

            {/* Conversation List */}
            <div className="space-y-2 max-h-[55vh] overflow-y-auto pr-1">

              {loadingConversations ? (

                <div className="flex items-center justify-center gap-2 py-6 text-gray-400 text-sm">
                  <Loader2 size={16} className="animate-spin" />
                  Loading history...
                </div>

              ) : conversations.length === 0 ? (

                <div className="text-center py-8 text-gray-400">

                  <MessageSquare
                    size={25}
                    className="mx-auto mb-2 opacity-50"
                  />

                  <p className="text-xs">
                    No previous conversations.
                  </p>

                </div>

              ) : (

                conversations.map((conversation) => (

                  <div
                    key={conversation.id}
                    onClick={() =>
                      openConversation(conversation.id)
                    }
                    className={`group flex items-center gap-2 p-3 rounded-xl cursor-pointer transition ${
                      conversationId === conversation.id
                        ? "bg-[#f7ede2] border border-[#e5cdbd]"
                        : "hover:bg-[#faf8f5] border border-transparent"
                    }`}
                  >

                    <MessageSquare
                      size={16}
                      className="shrink-0 text-[#b66e53]"
                    />

                    <span className="flex-1 min-w-0 text-sm truncate">
                      {conversation.title || "New Conversation"}
                    </span>

                    <button
                      onClick={(event) =>
                        handleDeleteConversation(
                          conversation.id,
                          event
                        )
                      }
                      disabled={Boolean(deletingId)}
                      title="Delete conversation"
                      className="shrink-0 p-1.5 rounded-lg text-gray-400 hover:text-red-600 hover:bg-red-50 opacity-100 md:opacity-0 md:group-hover:opacity-100 disabled:opacity-50"
                    >
                      {deletingId === conversation.id ? (
                        <Loader2
                          size={15}
                          className="animate-spin"
                        />
                      ) : (
                        <Trash2 size={15} />
                      )}
                    </button>

                  </div>

                ))

              )}

            </div>

          </aside>

          {/* Chat Area */}
          <div className="bg-white rounded-3xl shadow-sm border border-[#eadfd5] overflow-hidden min-w-0">

            <div className="h-[65vh] min-h-[450px] overflow-y-auto p-4 md:p-8">

              {/* Loading Existing Conversation */}
              {loadingChat && (

                <div className="flex items-center justify-center gap-2 py-10 text-gray-500">
                  <Loader2
                    size={19}
                    className="animate-spin text-[#b66e53]"
                  />

                  <span className="text-sm">
                    Loading conversation...
                  </span>
                </div>

              )}

              {/* Empty State */}
              {!loadingChat && messages.length === 0 && (

                <div className="max-w-2xl mx-auto pt-8 md:pt-16">

                  <div className="w-16 h-16 rounded-2xl bg-[#f7ede2] flex items-center justify-center mx-auto mb-5">
                    <Bot size={34} className="text-[#b66e53]" />
                  </div>

                  <h2 className="text-2xl md:text-3xl font-bold text-center">
                    How can I help you today?
                  </h2>

                  <p className="text-gray-500 text-center mt-3 mb-10">
                    Ask questions about Indian labour laws, wages,
                    statutory compliance and employment regulations.
                  </p>

                  <div className="grid sm:grid-cols-2 gap-3">

                    {suggestions.map((question, index) => (

                      <button
                        key={index}
                        onClick={() => sendMessage(question)}
                        disabled={loading}
                        className="text-left p-4 border border-[#eadfd5] rounded-2xl hover:border-[#d49a80] hover:bg-[#fffaf6] transition disabled:opacity-50"
                      >
                        <p className="text-sm font-medium">
                          {question}
                        </p>

                        <span className="text-xs text-gray-400 mt-3 block">
                          Ask LabourForge AI →
                        </span>
                      </button>

                    ))}

                  </div>

                </div>

              )}

              {/* Conversation Messages */}
              {!loadingChat && (

                <div className="max-w-3xl mx-auto space-y-8">

                  {messages.map((message, index) => (

                    <div
                      key={index}
                      className={`flex gap-3 ${
                        message.role === "user"
                          ? "flex-row-reverse"
                          : ""
                      }`}
                    >

                      {/* Avatar */}
                      <div
                        className={`w-9 h-9 shrink-0 rounded-xl flex items-center justify-center ${
                          message.role === "user"
                            ? "bg-[#241b18] text-white"
                            : "bg-[#f7ede2] text-[#b66e53]"
                        }`}
                      >
                        {message.role === "user" ? (
                          <User size={18} />
                        ) : (
                          <Bot size={19} />
                        )}
                      </div>

                      <div
                        className={`max-w-[88%] min-w-0 ${
                          message.role === "user"
                            ? "text-right"
                            : ""
                        }`}
                      >

                        <div
                          className={`inline-block rounded-2xl px-4 py-3 text-left ${
                            message.role === "user"
                              ? "bg-[#241b18] text-white"
                              : "bg-[#faf8f5] text-[#241b18] w-full"
                          }`}
                        >

                          {message.role === "user" ? (

                            <p className="text-sm whitespace-pre-wrap">
                              {message.content}
                            </p>

                          ) : (

                            <div className="prose prose-sm max-w-none prose-headings:text-[#241b18] prose-a:text-[#b66e53] prose-th:bg-[#f7ede2] prose-table:text-sm">

                              <ReactMarkdown remarkPlugins={[remarkGfm]}>
                                {message.content}
                              </ReactMarkdown>

                            </div>

                          )}

                        </div>

                        {/* Source References */}
                        {message.role === "assistant" &&
                          message.sources?.length > 0 && (

                          <div className="mt-4 text-left">

                            <p className="text-xs font-bold uppercase tracking-wider text-gray-500 mb-2">
                              Sources
                            </p>

                            <div className="flex flex-wrap gap-2">

                              {message.sources.map(
                                (source, sourceIndex) => (

                                <div
                                  key={sourceIndex}
                                  className="flex items-center gap-2 bg-[#f7ede2] rounded-xl px-3 py-2 text-xs"
                                >

                                  <FileText size={14} />

                                  <span className="font-medium">
                                    {source.title}
                                  </span>

                                  {source.url && (

                                    <a
                                      href={source.url}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className="underline text-[#a55d43]"
                                    >
                                      Open
                                    </a>

                                  )}

                                </div>

                              ))}

                            </div>

                          </div>

                        )}

                      </div>

                    </div>

                  ))}

                  {/* AI Loading Indicator */}
                  {loading && (

                    <div className="flex items-center gap-3">

                      <div className="w-9 h-9 rounded-xl bg-[#f7ede2] flex items-center justify-center">
                        <Bot size={19} className="text-[#b66e53]" />
                      </div>

                      <div className="flex items-center gap-2 bg-[#faf8f5] px-4 py-3 rounded-2xl">

                        <Loader2
                          size={17}
                          className="animate-spin text-[#b66e53]"
                        />

                        <span className="text-sm text-gray-500">
                          LabourForge AI is thinking...
                        </span>

                      </div>

                    </div>

                  )}

                  <div ref={bottomRef} />

                </div>

              )}

            </div>

            {/* Error Message */}
            {error && (

              <div className="mx-4 md:mx-8 mb-3 p-3 rounded-xl bg-red-50 text-red-700 text-sm flex gap-2 items-center">

                <AlertCircle size={17} />

                <span>{error}</span>

              </div>

            )}

            {/* Message Input */}
            <div className="border-t border-[#eee5dd] p-4 md:p-5">

              <form
                onSubmit={handleSubmit}
                className="max-w-3xl mx-auto flex items-end gap-3 bg-[#faf8f5] border border-[#eadfd5] rounded-2xl p-2"
              >

                <textarea
                  ref={inputRef}
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (
                      e.key === "Enter" &&
                      !e.shiftKey &&
                      !e.nativeEvent.isComposing
                    ) {
                      e.preventDefault();
                      handleSubmit(e);
                    }
                  }}
                  placeholder="Ask anything about Indian labour laws..."
                  rows={1}
                  maxLength={3000}
                  disabled={loading || loadingChat}
                  className="flex-1 resize-none bg-transparent outline-none px-3 py-3 text-sm min-h-[44px] max-h-32 disabled:opacity-50"
                />

                <button
                  type="submit"
                  disabled={
                    !input.trim() ||
                    loading ||
                    loadingChat
                  }
                  className="w-11 h-11 shrink-0 rounded-xl bg-[#241b18] text-white flex items-center justify-center hover:bg-[#49342c] disabled:opacity-40"
                >
                  <Send size={18} />
                </button>

              </form>

              <p className="text-[11px] text-gray-400 text-center mt-3">
                AI-generated information can contain errors.
                Verify applicable official notifications before taking legal action.
              </p>

            </div>

          </div>

        </div>

      </div>

    </div>
  );
};

export default AIAssistant;
