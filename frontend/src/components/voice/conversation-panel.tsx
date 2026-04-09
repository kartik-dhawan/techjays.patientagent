"use client";

import { useRef, useEffect, useState } from "react";
import { ScrollArea } from "@/components/ui/scroll-area";
import { User, Users } from "lucide-react";

interface Message {
  role: "user" | "agent";
  content: string;
}

interface ConversationPanelProps {
  messages: Message[];
  isProcessing?: boolean;
  onQuickReply?: (text: string) => void;
}

const WELCOME_TEXT =
  "Welcome! I'm your registration assistant \u2014 I'll walk you through the form step by step. Just speak naturally and I'll fill everything in for you.";

const POLL_LABELS: Record<string, string> = {
  "I am filling this out for myself": "Myself",
  "I am filling this out on behalf of someone else, a dependent": "Someone else",
};

// Shows three bouncing dots to indicate the AI is thinking/typing a response
function TypingIndicator() {
  return (
    <div className="flex justify-start">
      <div className="rounded-xl px-4 py-3 bg-white/5 border border-white/10 flex items-center gap-1">
        <span className="h-1.5 w-1.5 rounded-full bg-white/40 animate-bounce [animation-delay:0ms]" />
        <span className="h-1.5 w-1.5 rounded-full bg-white/40 animate-bounce [animation-delay:150ms]" />
        <span className="h-1.5 w-1.5 rounded-full bg-white/40 animate-bounce [animation-delay:300ms]" />
      </div>
    </div>
  );
}

// The chat panel that shows all messages. Displays a welcome message, a poll to choose
// "Myself" or "Someone else", and then the back-and-forth conversation between user and AI.
// Auto-scrolls to the bottom whenever new messages arrive.
export function ConversationPanel({ messages, isProcessing, onQuickReply }: ConversationPanelProps) {
  const bottomRef = useRef<HTMLDivElement>(null);
  const [pollChoice, setPollChoice] = useState<string | null>(null);
  const [pollLoading, setPollLoading] = useState(false);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, pollChoice, isProcessing]);

  // Reset when messages clear
  useEffect(() => {
    if (messages.length === 0) {
      setPollChoice(null);
      setPollLoading(false);
    }
  }, [messages.length]);

  // Poll loading ends when first bot message arrives
  useEffect(() => {
    if (pollLoading && messages.length > 0) {
      setPollLoading(false);
    }
  }, [pollLoading, messages.length]);

  // When the user clicks one of the poll buttons, start a session and send their choice
  const handlePollClick = (choice: string) => {
    setPollChoice(choice);
    setPollLoading(true);
    onQuickReply?.(choice);
  };

  const showPoll = true; // always show, but disable after selection

  // Check if the last message is from the user (bot is thinking)
  const lastMessage = messages[messages.length - 1];
  const showTyping = isProcessing || (lastMessage?.role === "user" && pollChoice);

  return (
    <ScrollArea className="flex-1 px-5">
      <div className="space-y-3 py-4">
        {/* Welcome message */}
        <div className="flex justify-start">
          <div className="max-w-[85%] rounded-xl px-4 py-2.5 text-xs leading-relaxed bg-white/5 border border-white/10 text-white/80">
            {WELCOME_TEXT}
          </div>
        </div>

        {/* Poll */}
        {showPoll && (
          <div className="flex justify-start">
            <div className="max-w-[85%] space-y-2">
              <p className="text-xs text-white/50 px-1">To get started, who are you filling this for?</p>
              <div className="flex gap-2">
                {([
                  { key: "I am filling this out for myself", label: "Myself", icon: User },
                  { key: "I am filling this out on behalf of someone else, a dependent", label: "Someone else", icon: Users },
                ] as const).map(({ key, label, icon: Icon }) => {
                  const isSelected = pollChoice === key;
                  const isOther = pollChoice !== null && !isSelected;

                  return (
                    <button
                      key={key}
                      onClick={() => !pollChoice && handlePollClick(key)}
                      disabled={!!pollChoice}
                      className={`flex items-center gap-2 px-4 py-2.5 rounded-lg border text-xs transition-all ${
                        isSelected
                          ? "border-white/30 bg-white/15 text-white cursor-default"
                          : isOther
                            ? "border-white/5 bg-white/2 text-white/30 cursor-default opacity-50"
                            : "border-white/10 bg-white/5 text-white/80 hover:bg-white/10 hover:border-white/20 cursor-pointer"
                      }`}
                    >
                      <Icon className={`h-3.5 w-3.5 ${isSelected ? "text-white/70" : "text-white/50"}`} />
                      {label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* User's poll selection — shown as user bubble */}
        {pollChoice && (
          <div className="flex justify-end">
            <div className="max-w-[80%] rounded-xl px-4 py-2.5 text-xs leading-relaxed bg-white text-black">
              {POLL_LABELS[pollChoice]}
            </div>
          </div>
        )}

        {/* Loading after poll click, before first bot response */}
        {pollLoading && messages.length === 0 && <TypingIndicator />}

        {/* Conversation messages (skip first user msg if it's the poll choice) */}
        {messages
          .filter((_, i) => !(i === 0 && pollChoice))
          .map((msg, i) => (
            <div
              key={i}
              className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}
            >
              <div
                className={`max-w-[80%] rounded-xl px-4 py-2.5 text-xs leading-relaxed ${
                  msg.role === "user"
                    ? "bg-white text-black"
                    : "bg-white/5 border border-white/10 text-white/80"
                }`}
              >
                {msg.content}
              </div>
            </div>
          ))}

        {/* Typing indicator when bot is processing a voice message */}
        {isProcessing && messages.length > 0 && <TypingIndicator />}

        <div ref={bottomRef} />
      </div>
    </ScrollArea>
  );
}
