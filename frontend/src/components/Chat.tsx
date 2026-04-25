"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import ReactMarkdown from "react-markdown";

interface Message {
  role: "user" | "assistant";
  content: string;
}

const API_URL = process.env.NEXT_PUBLIC_API_URL || "";

const SUGGESTION_PROMPTS = [
  {
    title: "Nash Equilibrium",
    subtitle: "Analyze a competitive pricing strategy",
    prompt:
      "I'm launching a new SaaS product in a market with two major competitors. Help me find the Nash Equilibrium for pricing strategy. My costs are $20/user/month, competitor A charges $49, competitor B charges $39.",
  },
  {
    title: "Decision Under Uncertainty",
    subtitle: "Evaluate options with incomplete information",
    prompt:
      "I need to decide between three investment opportunities with uncertain outcomes. Help me use information theory and Bayesian reasoning to evaluate: (A) Low risk, 8% return, (B) Medium risk, 15% return, (C) High risk, 40% return.",
  },
  {
    title: "Game Theory Analysis",
    subtitle: "Solve a strategic negotiation problem",
    prompt:
      "I'm negotiating a partnership deal. Both parties want to maximize their share, but if we can't agree, we both lose. Frame this as a Stackelberg game and help me find the optimal strategy as the first mover.",
  },
  {
    title: "Information Gain",
    subtitle: "Optimize data collection strategy",
    prompt:
      "I'm running A/B tests for a product. I have 5 features to test but limited traffic. Using information theory, help me determine which test to run first to maximize information gain and reduce uncertainty the fastest.",
  },
];

export default function Chat() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [streamingContent, setStreamingContent] = useState("");
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  const scrollToBottom = useCallback(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, []);

  useEffect(() => {
    scrollToBottom();
  }, [messages, streamingContent, scrollToBottom]);

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  const sendMessage = async (content: string) => {
    if (!content.trim() || isLoading) return;

    const userMessage: Message = { role: "user", content: content.trim() };
    const updatedMessages = [...messages, userMessage];
    setMessages(updatedMessages);
    setInput("");
    setIsLoading(true);
    setStreamingContent("");

    try {
      const response = await fetch(`${API_URL}/api/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: updatedMessages.map((m) => ({
            role: m.role,
            content: m.content,
          })),
          stream: true,
        }),
      });

      if (!response.ok) {
        throw new Error(`API error: ${response.status}`);
      }

      const contentType = response.headers.get("content-type") || "";

      if (contentType.includes("text/event-stream")) {
        const reader = response.body?.getReader();
        const decoder = new TextDecoder();
        let accumulated = "";

        if (reader) {
          while (true) {
            const { done, value } = await reader.read();
            if (done) break;

            const text = decoder.decode(value, { stream: true });
            const lines = text.split("\n");

            for (const line of lines) {
              if (line.startsWith("data: ")) {
                const data = line.slice(6).trim();
                if (data === "[DONE]") continue;
                try {
                  const parsed = JSON.parse(data);
                  if (parsed.content) {
                    accumulated += parsed.content;
                    setStreamingContent(accumulated);
                  }
                } catch {
                  // skip malformed chunks
                }
              }
            }
          }
        }

        setMessages((prev) => [
          ...prev,
          { role: "assistant", content: accumulated },
        ]);
      } else {
        const data = await response.json();
        if (data.error) {
          throw new Error(
            typeof data.error === "string"
              ? data.error
              : data.error.message || "API error"
          );
        }
        setMessages((prev) => [
          ...prev,
          { role: "assistant", content: data.message },
        ]);
      }
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : "An error occurred";
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content: `I encountered an error: ${errorMessage}. Please try again.`,
        },
      ]);
    } finally {
      setIsLoading(false);
      setStreamingContent("");
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    sendMessage(input);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendMessage(input);
    }
  };

  const handleSuggestionClick = (prompt: string) => {
    sendMessage(prompt);
  };

  const isShowingWelcome = messages.length === 0 && !isLoading;

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <header className="flex-shrink-0 border-b border-white/[0.06] bg-dark-bg/80 backdrop-blur-xl z-10">
        <div className="max-w-4xl mx-auto w-full px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-sm bg-accent/20 flex items-center justify-center">
              <span className="text-accent font-serif text-sm font-semibold">
                G
              </span>
            </div>
            <div>
              <h1 className="text-sm font-medium tracking-wide text-stone-100">
                GAMINFO.AI
              </h1>
              <p className="text-[10px] uppercase tracking-[0.2em] text-stone-500">
                Decision Intelligence
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-sm bg-white/[0.04] border border-white/[0.06]">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
              <span className="text-[10px] uppercase tracking-widest text-stone-400">
                Llama 3.1 8B
              </span>
            </span>
          </div>
        </div>
      </header>

      {/* Messages Area */}
      <div className="flex-1 overflow-y-auto">
        <div className="max-w-4xl mx-auto w-full px-6">
          {isShowingWelcome ? (
            <div className="flex flex-col items-center justify-center min-h-[calc(100vh-180px)] animate-fade-in-up">
              <div className="text-center mb-12">
                <span className="block text-[10px] uppercase tracking-[0.3em] text-stone-500 mb-4">
                  Strategic AI Agent
                </span>
                <h2 className="font-serif text-4xl md:text-5xl lg:text-6xl text-stone-100 tracking-tight leading-[1.1] mb-4">
                  Make Optimal
                  <br />
                  <span className="text-accent">Decisions.</span>
                </h2>
                <p className="text-stone-400 text-sm md:text-base font-light max-w-md mx-auto leading-relaxed">
                  Powered by Information Theory and Game Theory.
                  <br />
                  Nash Equilibrium. Bayesian Reasoning. Entropy Analysis.
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 w-full max-w-2xl">
                {SUGGESTION_PROMPTS.map((suggestion, index) => (
                  <button
                    key={index}
                    onClick={() => handleSuggestionClick(suggestion.prompt)}
                    className="group text-left p-4 rounded-sm glass glass-hover transition-all duration-300 cursor-pointer"
                    style={{
                      animationDelay: `${index * 100 + 300}ms`,
                    }}
                  >
                    <span className="block text-xs font-medium text-stone-200 mb-1 group-hover:text-accent transition-colors">
                      {suggestion.title}
                    </span>
                    <span className="block text-[11px] text-stone-500 leading-relaxed">
                      {suggestion.subtitle}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div className="py-6 space-y-6">
              {messages.map((message, index) => (
                <div
                  key={index}
                  className={`animate-fade-in-up ${
                    message.role === "user" ? "flex justify-end" : ""
                  }`}
                >
                  {message.role === "user" ? (
                    <div className="max-w-[80%] bg-white/[0.08] border border-white/[0.08] rounded-sm px-5 py-3">
                      <p className="text-sm text-stone-200 leading-relaxed whitespace-pre-wrap">
                        {message.content}
                      </p>
                    </div>
                  ) : (
                    <div className="w-full">
                      <div className="flex items-center gap-2 mb-2">
                        <div className="w-5 h-5 rounded-sm bg-accent/20 flex items-center justify-center">
                          <span className="text-accent text-[10px] font-serif font-bold">
                            G
                          </span>
                        </div>
                        <span className="text-[10px] uppercase tracking-[0.2em] text-stone-500">
                          Gaminfo.ai
                        </span>
                      </div>
                      <div className="prose-chat text-sm pl-7">
                        <ReactMarkdown>{message.content}</ReactMarkdown>
                      </div>
                    </div>
                  )}
                </div>
              ))}

              {isLoading && streamingContent && (
                <div className="animate-fade-in-up">
                  <div className="flex items-center gap-2 mb-2">
                    <div className="w-5 h-5 rounded-sm bg-accent/20 flex items-center justify-center">
                      <span className="text-accent text-[10px] font-serif font-bold">
                        G
                      </span>
                    </div>
                    <span className="text-[10px] uppercase tracking-[0.2em] text-stone-500">
                      Gaminfo.ai
                    </span>
                  </div>
                  <div className="prose-chat text-sm pl-7">
                    <ReactMarkdown>{streamingContent}</ReactMarkdown>
                  </div>
                </div>
              )}

              {isLoading && !streamingContent && (
                <div className="animate-fade-in-up">
                  <div className="flex items-center gap-2 mb-2">
                    <div className="w-5 h-5 rounded-sm bg-accent/20 flex items-center justify-center">
                      <span className="text-accent text-[10px] font-serif font-bold">
                        G
                      </span>
                    </div>
                    <span className="text-[10px] uppercase tracking-[0.2em] text-stone-500">
                      Gaminfo.ai
                    </span>
                  </div>
                  <div className="pl-7 flex items-center gap-2">
                    <div className="flex gap-1">
                      <span className="w-1.5 h-1.5 bg-accent/60 rounded-full animate-bounce [animation-delay:0ms]" />
                      <span className="w-1.5 h-1.5 bg-accent/60 rounded-full animate-bounce [animation-delay:150ms]" />
                      <span className="w-1.5 h-1.5 bg-accent/60 rounded-full animate-bounce [animation-delay:300ms]" />
                    </div>
                    <span className="text-[10px] text-stone-600 uppercase tracking-widest">
                      Analyzing strategies...
                    </span>
                  </div>
                </div>
              )}

              <div ref={messagesEndRef} />
            </div>
          )}
        </div>
      </div>

      {/* Input Area */}
      <div className="flex-shrink-0 border-t border-white/[0.06] bg-dark-bg/80 backdrop-blur-xl">
        <div className="max-w-4xl mx-auto w-full px-6 py-4">
          <form onSubmit={handleSubmit} className="relative">
            <div className="glass rounded-sm overflow-hidden transition-all duration-300 focus-within:border-accent/30">
              <textarea
                ref={inputRef}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Describe your decision problem..."
                rows={1}
                disabled={isLoading}
                className="w-full bg-transparent text-sm text-stone-200 placeholder:text-stone-600 px-5 py-4 pr-14 resize-none outline-none font-light leading-relaxed disabled:opacity-50"
                style={{
                  minHeight: "52px",
                  maxHeight: "160px",
                }}
                onInput={(e) => {
                  const target = e.target as HTMLTextAreaElement;
                  target.style.height = "auto";
                  target.style.height = `${Math.min(target.scrollHeight, 160)}px`;
                }}
              />
              <button
                type="submit"
                disabled={!input.trim() || isLoading}
                className="absolute right-3 bottom-3 w-8 h-8 flex items-center justify-center rounded-sm bg-accent/90 text-dark-bg transition-all duration-200 hover:bg-accent disabled:opacity-20 disabled:hover:bg-accent/90 cursor-pointer"
              >
                <svg
                  width="14"
                  height="14"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M5 12h14M12 5l7 7-7 7" />
                </svg>
              </button>
            </div>
          </form>
          <p className="text-center text-[10px] text-stone-600 mt-3 tracking-wide">
            Gaminfo.ai uses Llama 3.1 8B via Cerebras. Game Theory + Information
            Theory powered analysis.
          </p>
        </div>
      </div>
    </div>
  );
}
