import { ArrowRight, RotateCcw, Send, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import type { AssistantMessage, Shop } from '../types/mall';
import {
  createInitialAssistantMessage,
  generateAssistantReply,
} from '../utils/assistant';

interface AssistantPanelProps {
  isOpen: boolean;
  onClose: () => void;
  initialPrompt?: string;
  onConsumeInitialPrompt: () => void;
  onLocateShop: (shop: Shop) => void;
  onApplyRoute: (startId: string, destinationId: string) => void;
}

export function AssistantPanel({
  isOpen,
  onClose,
  initialPrompt,
  onConsumeInitialPrompt,
  onLocateShop,
  onApplyRoute,
}: AssistantPanelProps) {
  const [messages, setMessages] = useState<AssistantMessage[]>(() => [
    createInitialAssistantMessage(),
  ]);
  const [input, setInput] = useState('');
  const endRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const sendMessage = (text: string) => {
    const trimmed = text.trim();
    if (!trimmed) return;

    const userMsg: AssistantMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      text: trimmed,
      timestamp: new Date().toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit',
      }),
    };

    const reply = generateAssistantReply(trimmed);
    setMessages((prev) => [...prev, userMsg, reply]);
    setInput('');
  };

  useEffect(() => {
    if (isOpen) {
      const timer = window.setTimeout(() => {
        inputRef.current?.focus();
      }, 120);
      return () => window.clearTimeout(timer);
    }
  }, [isOpen]);

  useEffect(() => {
    if (isOpen && initialPrompt) {
      sendMessage(initialPrompt);
      onConsumeInitialPrompt();
    }
  }, [isOpen, initialPrompt, onConsumeInitialPrompt]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-label="Oman Mall Store Assistant"
    >
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-ink/40 backdrop-blur-[2px]"
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Slide-over Panel */}
      <div className="relative z-10 flex h-full w-full max-w-md flex-col border-l border-hairline bg-surface shadow-2xl">
        {/* Panel Header */}
        <div className="flex items-start justify-between gap-3 border-b border-hairline px-5 py-4">
          <div>
            <h2 className="font-display text-lg font-semibold text-ink">
              Store Assistant
            </h2>
            <p className="mt-0.5 text-xs text-muted">
              Local helper · Uses illustrative Oman Mall sample data
            </p>
          </div>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => setMessages([createInitialAssistantMessage()])}
              aria-label="Reset conversation"
              title="Reset conversation"
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-muted hover:bg-stone hover:text-ink transition-colors cursor-pointer"
            >
              <RotateCcw className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close Store Assistant"
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-muted hover:bg-stone hover:text-ink transition-colors cursor-pointer"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Message Stream */}
        <div className="flex-1 space-y-4 overflow-y-auto px-5 py-4">
          {messages.map((msg) => (
            <div
              key={msg.id}
              className={`flex flex-col ${
                msg.role === 'user' ? 'items-end' : 'items-start'
              }`}
            >
              <div
                className={`max-w-[90%] rounded-xl px-4 py-3 text-sm leading-relaxed ${
                  msg.role === 'user'
                    ? 'bg-ink text-white'
                    : msg.isNoResult
                      ? 'border border-hairline bg-canvas text-ink'
                      : 'bg-stone/70 text-ink'
                }`}
              >
                <p>{msg.text}</p>

                {/* Embedded shop matches */}
                {msg.shops && msg.shops.length > 0 && (
                  <div className="mt-3 space-y-2 border-t border-hairline/80 pt-3">
                    {msg.shops.map(({ shop, reason }) => (
                      <button
                        key={shop.id}
                        type="button"
                        onClick={() => {
                          onLocateShop(shop);
                          onClose();
                        }}
                        className="flex w-full items-center justify-between gap-3 rounded-lg border border-hairline bg-surface px-3 py-2.5 text-left hover:border-accent transition-colors cursor-pointer"
                      >
                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold text-ink">
                            {shop.name}
                          </p>
                          {reason && (
                            <p className="mt-0.5 truncate text-xs text-muted">
                              {reason}
                            </p>
                          )}
                        </div>
                        <ArrowRight
                          className="h-4 w-4 shrink-0 text-accent"
                          aria-hidden="true"
                        />
                      </button>
                    ))}
                  </div>
                )}

                {/* Direct route CTA */}
                {msg.suggestedRoute && (
                  <button
                    type="button"
                    onClick={() => {
                      onApplyRoute(
                        msg.suggestedRoute!.startId,
                        msg.suggestedRoute!.destinationId
                      );
                      onClose();
                    }}
                    className="mt-3 inline-flex h-9 w-full items-center justify-center gap-2 rounded-lg bg-accent px-3.5 text-xs font-semibold text-white hover:bg-accent-hover transition-colors cursor-pointer"
                  >
                    <span>
                      Show route to {msg.suggestedRoute.destinationLabel}
                    </span>
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                )}
              </div>

              {/* Quick Reply Buttons */}
              {msg.quickReplies && msg.quickReplies.length > 0 && (
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {msg.quickReplies.map((prompt) => (
                    <button
                      key={prompt}
                      type="button"
                      onClick={() => sendMessage(prompt)}
                      className="rounded-lg border border-hairline bg-surface px-3 py-1.5 text-xs font-medium text-ink hover:border-accent hover:text-accent transition-colors cursor-pointer"
                    >
                      {prompt}
                    </button>
                  ))}
                </div>
              )}

              <span className="mt-1 px-1 text-[10px] text-muted tabular-nums">
                {msg.timestamp}
              </span>
            </div>
          ))}
          <div ref={endRef} />
        </div>

        {/* Input Form */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            sendMessage(input);
          }}
          className="border-t border-hairline bg-surface p-4"
        >
          <div className="flex items-center gap-2">
            <label htmlFor="assistant-input" className="sr-only">
              Ask the Store Assistant to find a shop
            </label>
            <input
              ref={inputRef}
              id="assistant-input"
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask e.g. coffee, perfume, Gate 1 to Zara..."
              className="h-11 flex-1 rounded-lg border border-hairline bg-canvas px-3.5 text-sm text-ink placeholder:text-muted/80 focus:border-accent focus:bg-surface focus:outline-none focus:ring-2 focus:ring-accent/20"
            />
            <button
              type="submit"
              disabled={!input.trim()}
              aria-label="Send message"
              className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-accent text-white hover:bg-accent-hover disabled:opacity-40 transition-colors cursor-pointer"
            >
              <Send className="h-4 w-4" />
            </button>
          </div>
          <p className="mt-2 text-[11px] text-muted">
            Works offline with zero API keys required.
          </p>
        </form>
      </div>
    </div>
  );
}
