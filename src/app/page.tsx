'use client';

import { useState, useRef, useEffect, useCallback, FormEvent, KeyboardEvent } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { CornerDownLeft, Moon, Sun, MessageSquare, ArrowRight, LogOut, ArrowDown, Sparkles } from 'lucide-react';

type Message = { role: 'user' | 'assistant'; content: string };

// ─── Theme Toggle ────────────────────────────────────────────────────────────

function ThemeToggle() {
  const [dark, setDark] = useState(false);

  useEffect(() => {
    const stored = localStorage.getItem('theme');
    const isDark = stored === 'dark' || (!stored && window.matchMedia('(prefers-color-scheme: dark)').matches);
    setDark(isDark);
    document.documentElement.setAttribute('data-theme', isDark ? 'dark' : 'light');
  }, []);

  const toggle = () => {
    const next = !dark;
    setDark(next);
    localStorage.setItem('theme', next ? 'dark' : 'light');
    document.documentElement.setAttribute('data-theme', next ? 'dark' : 'light');
  };

  return (
    <motion.button
      onClick={toggle}
      whileHover={{ scale: 1.08 }}
      whileTap={{ scale: 0.92 }}
      className="relative w-14 h-7 rounded-full cursor-pointer transition-colors duration-300 flex items-center"
      style={{ background: dark ? 'var(--bg-tertiary)' : 'var(--border)' }}
      aria-label="Toggle theme"
    >
      <motion.div
        className="absolute w-5 h-5 rounded-full flex items-center justify-center"
        style={{ background: dark ? 'var(--accent)' : 'var(--accent)', boxShadow: 'var(--glow)' }}
        animate={{ x: dark ? 30 : 4 }}
        transition={{ type: 'spring', stiffness: 500, damping: 30 }}
      >
        <AnimatePresence mode="wait">
          {dark ? (
            <motion.div key="moon" initial={{ rotate: -90, opacity: 0 }} animate={{ rotate: 0, opacity: 1 }} exit={{ rotate: 90, opacity: 0 }} transition={{ duration: 0.15 }}>
              <Moon size={12} color="white" />
            </motion.div>
          ) : (
            <motion.div key="sun" initial={{ rotate: 90, opacity: 0 }} animate={{ rotate: 0, opacity: 1 }} exit={{ rotate: -90, opacity: 0 }} transition={{ duration: 0.15 }}>
              <Sun size={12} color="white" />
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
    </motion.button>
  );
}

// ─── Typing Indicator ────────────────────────────────────────────────────────

function TypingIndicator() {
  return (
    <div className="flex items-center gap-1.5 px-4 py-3">
      {[0, 1, 2].map(i => (
        <motion.div
          key={i}
          className="w-2 h-2 rounded-full"
          style={{ background: 'var(--text-tertiary)' }}
          animate={{ y: [0, -6, 0], opacity: [0.4, 1, 0.4] }}
          transition={{ duration: 0.8, repeat: Infinity, delay: i * 0.15, ease: 'easeInOut' }}
        />
      ))}
    </div>
  );
}

// ─── Message Bubble ──────────────────────────────────────────────────────────

function MessageBubble({ message, index }: { message: Message; index: number }) {
  const isUser = message.role === 'user';

  return (
    <motion.div
      initial={{ opacity: 0, y: 12, scale: 0.97 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.3, delay: index * 0.02, ease: [0.25, 0.1, 0.25, 1] }}
      className={`flex ${isUser ? 'justify-end' : 'justify-start'}`}
    >
      {!isUser && (
        <div className="w-7 h-7 rounded-lg flex items-center justify-center shrink-0 mr-2 mt-1" style={{ background: 'var(--accent-subtle)' }}>
          <Sparkles size={14} style={{ color: 'var(--accent)' }} />
        </div>
      )}
      <motion.div
        whileHover={{ scale: 1.01 }}
        className="max-w-[80%] px-4 py-2.5 text-[14px] leading-relaxed whitespace-pre-wrap"
        style={{
          background: isUser ? 'var(--user-bubble)' : 'var(--ai-bubble)',
          color: isUser ? 'var(--user-text)' : 'var(--ai-text)',
          borderRadius: isUser ? '20px 20px 6px 20px' : '20px 20px 20px 6px',
          boxShadow: isUser ? 'var(--glow)' : 'var(--shadow-sm)',
        }}
      >
        {message.content}
      </motion.div>
    </motion.div>
  );
}

// ─── Scroll-to-bottom Button ─────────────────────────────────────────────────

function ScrollButton({ onClick, visible }: { onClick: () => void; visible: boolean }) {
  return (
    <AnimatePresence>
      {visible && (
        <motion.button
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 10 }}
          onClick={onClick}
          className="absolute bottom-24 left-1/2 -translate-x-1/2 z-10 w-9 h-9 rounded-full flex items-center justify-center backdrop-blur-md"
          style={{ background: 'var(--bg-secondary)', border: '1px solid var(--border)', boxShadow: 'var(--shadow-md)' }}
          whileHover={{ scale: 1.1 }}
          whileTap={{ scale: 0.9 }}
        >
          <ArrowDown size={16} style={{ color: 'var(--text-secondary)' }} />
        </motion.button>
      )}
    </AnimatePresence>
  );
}

// ─── Main Page ───────────────────────────────────────────────────────────────

export default function Home() {
  const [email, setEmail] = useState('');
  const [isSignedIn, setIsSignedIn] = useState(false);
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [isAtBottom, setIsAtBottom] = useState(true);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  const scrollToBottom = useCallback((instant?: boolean) => {
    messagesEndRef.current?.scrollIntoView({ behavior: instant ? 'auto' : 'smooth' });
  }, []);

  useEffect(() => {
    if (isAtBottom) scrollToBottom();
  }, [messages, loading, isAtBottom, scrollToBottom]);

  useEffect(() => {
    if (isSignedIn) inputRef.current?.focus();
  }, [isSignedIn]);

  const handleScroll = useCallback(() => {
    const el = scrollContainerRef.current;
    if (!el) return;
    const atBottom = el.scrollHeight - el.scrollTop - el.clientHeight < 40;
    setIsAtBottom(atBottom);
  }, []);

  const handleSignIn = async (e: FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;

    try {
      const res = await fetch(`/api/chat-history?email=${encodeURIComponent(email)}`);
      const data = await res.json();
      if (data.history?.length) {
        const restored: Message[] = [];
        for (const item of data.history) {
          if (item.type === 'message' && item.role && item.content?.[0]?.text) {
            restored.push({ role: item.role === 'user' ? 'user' : 'assistant', content: item.content[0].text });
          }
        }
        setMessages(restored);
      }
    } catch {
      // No history
    }

    setIsSignedIn(true);
  };

  const handleSend = async (e: FormEvent) => {
    e.preventDefault();
    const msg = input.trim();
    if (!msg || loading) return;

    setMessages(prev => [...prev, { role: 'user', content: msg }]);
    setInput('');
    setLoading(true);
    setIsAtBottom(true);

    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, message: msg }),
      });
      const data = await res.json();
      setMessages(prev => [...prev, { role: 'assistant', content: data.response || data.error || 'No response' }]);
    } catch {
      setMessages(prev => [...prev, { role: 'assistant', content: 'Failed to connect to the server.' }]);
    } finally {
      setLoading(false);
      inputRef.current?.focus();
    }
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend(e);
    }
  };

  // ─── Sign-in Screen ─────────────────────────────────────────────────────────

  if (!isSignedIn) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4 relative overflow-hidden" style={{ background: 'var(--bg-primary)' }}>
        {/* Ambient background */}
        <div className="absolute inset-0 overflow-hidden">
          <motion.div
            className="absolute w-[600px] h-[600px] rounded-full blur-[120px] opacity-20"
            style={{ background: 'var(--accent)', top: '-20%', left: '-10%' }}
            animate={{ x: [0, 60, 0], y: [0, 40, 0] }}
            transition={{ duration: 20, repeat: Infinity, ease: 'easeInOut' }}
          />
          <motion.div
            className="absolute w-[500px] h-[500px] rounded-full blur-[120px] opacity-15"
            style={{ background: 'var(--accent)', bottom: '-20%', right: '-10%' }}
            animate={{ x: [0, -50, 0], y: [0, -30, 0] }}
            transition={{ duration: 25, repeat: Infinity, ease: 'easeInOut' }}
          />
        </div>

        {/* Theme toggle */}
        <div className="absolute top-5 right-5 z-20">
          <ThemeToggle />
        </div>

        {/* Card */}
        <motion.form
          onSubmit={handleSignIn}
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: [0.25, 0.1, 0.25, 1] }}
          className="w-full max-w-sm relative z-10 p-8 rounded-2xl backdrop-blur-xl"
          style={{
            background: 'var(--bg-secondary)',
            border: '1px solid var(--border)',
            boxShadow: 'var(--shadow-lg)',
          }}
        >
          {/* Logo */}
          <motion.div
            initial={{ scale: 0.5, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ type: 'spring', stiffness: 300, damping: 20, delay: 0.1 }}
            className="mx-auto w-14 h-14 rounded-2xl flex items-center justify-center mb-6"
            style={{ background: 'var(--accent)', boxShadow: 'var(--glow)' }}
          >
            <MessageSquare size={24} color="white" />
          </motion.div>

          <motion.h1
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="text-2xl font-semibold text-center tracking-tight"
            style={{ color: 'var(--text-primary)' }}
          >
            CPM Assistant
          </motion.h1>

          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.3 }}
            className="text-sm text-center mt-2 mb-8"
            style={{ color: 'var(--text-secondary)' }}
          >
            Enter your email to start a conversation
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4 }}
            className="space-y-3"
          >
            <div className="relative group">
              <input
                type="email"
                value={email}
                onChange={e => setEmail(e.target.value)}
                placeholder="you@company.com"
                required
                className="w-full px-4 py-3 rounded-xl text-sm outline-none transition-all duration-300"
                style={{
                  background: 'var(--bg-input)',
                  color: 'var(--text-primary)',
                  border: '1px solid var(--border)',
                }}
                onFocus={e => {
                  e.currentTarget.style.borderColor = 'var(--accent)';
                  e.currentTarget.style.boxShadow = 'var(--glow)';
                  e.currentTarget.style.background = 'var(--bg-input-focus)';
                }}
                onBlur={e => {
                  e.currentTarget.style.borderColor = 'var(--border)';
                  e.currentTarget.style.boxShadow = 'none';
                  e.currentTarget.style.background = 'var(--bg-input)';
                }}
              />
            </div>

            <motion.button
              type="submit"
              whileHover={{ scale: 1.02, boxShadow: 'var(--glow)' }}
              whileTap={{ scale: 0.98 }}
              className="w-full py-3 rounded-xl text-sm font-medium text-white flex items-center justify-center gap-2 transition-colors duration-200"
              style={{ background: 'var(--accent)' }}
              onMouseEnter={e => (e.currentTarget.style.background = 'var(--accent-hover)')}
              onMouseLeave={e => (e.currentTarget.style.background = 'var(--accent)')}
            >
              Continue
              <ArrowRight size={16} />
            </motion.button>
          </motion.div>
        </motion.form>
      </div>
    );
  }

  // ─── Chat Screen ─────────────────────────────────────────────────────────────

  return (
    <div className="h-screen flex flex-col" style={{ background: 'var(--bg-primary)' }}>
      {/* Header */}
      <motion.header
        initial={{ opacity: 0, y: -12 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex items-center justify-between px-5 py-3 shrink-0"
        style={{ borderBottom: '1px solid var(--border)', background: 'var(--bg-secondary)' }}
      >
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg flex items-center justify-center" style={{ background: 'var(--accent)', boxShadow: 'var(--glow)' }}>
            <MessageSquare size={15} color="white" />
          </div>
          <div>
            <h1 className="text-sm font-semibold leading-tight" style={{ color: 'var(--text-primary)' }}>CPM Assistant</h1>
            <p className="text-xs" style={{ color: 'var(--text-tertiary)' }}>{email}</p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <ThemeToggle />
          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={() => { setIsSignedIn(false); setMessages([]); setEmail(''); }}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors duration-200"
            style={{ background: 'var(--bg-tertiary)', color: 'var(--text-secondary)', border: '1px solid var(--border)' }}
          >
            <LogOut size={13} />
            Sign out
          </motion.button>
        </div>
      </motion.header>

      {/* Messages Area */}
      <main className="flex-1 overflow-y-auto relative" ref={scrollContainerRef} onScroll={handleScroll}>
        <div className="max-w-2xl mx-auto px-4 py-6 space-y-4">
          {/* Empty State */}
          {messages.length === 0 && !loading && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.2 }}
              className="text-center py-24"
            >
              <motion.div
                className="mx-auto w-16 h-16 rounded-2xl flex items-center justify-center mb-5"
                style={{ background: 'var(--accent-subtle)' }}
                animate={{ y: [0, -6, 0] }}
                transition={{ duration: 3, repeat: Infinity, ease: 'easeInOut' }}
              >
                <Sparkles size={28} style={{ color: 'var(--accent)' }} />
              </motion.div>
              <h2 className="text-xl font-semibold mb-2" style={{ color: 'var(--text-primary)' }}>
                How can I help you?
              </h2>
              <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>
                Ask me anything about CPM
              </p>
            </motion.div>
          )}

          {/* Messages */}
          <AnimatePresence mode="popLayout">
            {messages.map((msg, i) => (
              <MessageBubble key={i} message={msg} index={i} />
            ))}
          </AnimatePresence>

          {/* Typing */}
          {loading && (
            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              className="flex items-start"
            >
              <div className="w-7 h-7 rounded-lg flex items-center justify-center shrink-0 mr-2 mt-1" style={{ background: 'var(--accent-subtle)' }}>
                <Sparkles size={14} style={{ color: 'var(--accent)' }} />
              </div>
              <div className="rounded-2xl" style={{ background: 'var(--ai-bubble)', borderRadius: '20px 20px 20px 6px' }}>
                <TypingIndicator />
              </div>
            </motion.div>
          )}

          <div ref={messagesEndRef} />
        </div>

        <ScrollButton onClick={() => scrollToBottom()} visible={!isAtBottom} />
      </main>

      {/* Input Area */}
      <motion.footer
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        className="shrink-0 px-4 py-4"
        style={{ background: 'var(--bg-secondary)' }}
      >
        <form onSubmit={handleSend} className="max-w-2xl mx-auto">
          <div
            className="rounded-xl transition-all duration-200 overflow-hidden"
            style={{
              border: '1px solid var(--border)',
              background: 'var(--bg-input)',
            }}
          >
            <textarea
              ref={inputRef}
              value={input}
              onChange={e => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Ask me a question about CPM..."
              rows={2}
              className="w-full resize-none px-4 pt-3 pb-2 text-sm outline-none bg-transparent block"
              style={{ color: 'var(--text-primary)', maxHeight: '140px' }}
              onFocus={e => {
                const container = e.currentTarget.parentElement!;
                container.style.borderColor = 'var(--border-focus)';
                container.style.boxShadow = '0 0 0 3px var(--accent-subtle)';
              }}
              onBlur={e => {
                const container = e.currentTarget.parentElement!;
                container.style.borderColor = 'var(--border)';
                container.style.boxShadow = 'none';
              }}
              onInput={e => {
                const t = e.currentTarget;
                t.style.height = 'auto';
                t.style.height = Math.min(t.scrollHeight, 140) + 'px';
              }}
            />
            <div className="flex items-center justify-between px-3 pb-2.5">
              <div className="flex items-center gap-2">
                <span className="text-xs px-2 py-0.5 rounded-md" style={{ color: 'var(--text-tertiary)' }}>
                  {input.length > 0 ? `${input.length} chars` : ''}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-xs hidden sm:inline" style={{ color: 'var(--text-tertiary)' }}>
                  {input.trim() ? 'Enter to send' : ''}
                </span>
                <AnimatePresence>
                  {input.trim() && (
                    <motion.button
                      type="submit"
                      disabled={loading}
                      initial={{ opacity: 0, scale: 0.8 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.8 }}
                      whileHover={{ scale: 1.05 }}
                      whileTap={{ scale: 0.95 }}
                      className="w-8 h-8 rounded-lg flex items-center justify-center text-white transition-colors duration-150 disabled:opacity-50"
                      style={{ background: 'var(--accent)' }}
                    >
                      <CornerDownLeft size={14} />
                    </motion.button>
                  )}
                </AnimatePresence>
              </div>
            </div>
          </div>
        </form>
      </motion.footer>
    </div>
  );
}
