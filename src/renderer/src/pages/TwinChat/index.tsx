import { useState, useRef, useEffect, useCallback } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Send, MessageSquare, Sparkles, ChevronDown, RotateCcw, Brain, AlertTriangle } from 'lucide-react'
import ProGate from '@components/ui/ProGate'
import { useMemoryStore } from '@store/memoryStore'
import { useTwinStore } from '@store/twinStore'
import { TWIN_CHAT_MIN_MEMORIES } from '../../../../shared/constants'

// ── Types ─────────────────────────────────────────────────────────────────────

interface ChatMessage {
  id:        string
  role:      'user' | 'assistant'
  content:   string
  createdAt: number
}

// ── Threshold gate ─────────────────────────────────────────────────────────────

function MemoryThresholdGate({ count }: { count: number }) {
  const needed = TWIN_CHAT_MIN_MEMORIES - count
  const pct    = Math.min((count / TWIN_CHAT_MIN_MEMORIES) * 100, 100)

  return (
    <div className="h-full flex items-center justify-center p-8">
      <motion.div
        initial={{ opacity: 0, scale: 0.92, y: 20 }}
        animate={{ opacity: 1, scale: 1,    y: 0  }}
        transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
        className="max-w-sm w-full text-center select-none"
      >
        {/* Brain orb */}
        <div className="relative w-28 h-28 mx-auto mb-8">
          <motion.div
            className="absolute inset-0 rounded-full"
            style={{ background: 'radial-gradient(circle, rgba(217,119,6,0.18) 0%, transparent 70%)' }}
            animate={{ scale: [1, 1.18, 1], opacity: [0.5, 0.9, 0.5] }}
            transition={{ duration: 3.5, repeat: Infinity, ease: 'easeInOut' }}
          />
          <motion.div
            className="absolute rounded-full"
            style={{ inset: '-6px', border: '1px dashed rgba(217,119,6,0.20)' }}
            animate={{ rotate: 360 }}
            transition={{ duration: 16, repeat: Infinity, ease: 'linear' }}
          />
          <div className="absolute inset-0 flex items-center justify-center">
            <div
              className="w-12 h-12 rounded-2xl flex items-center justify-center"
              style={{
                background: 'linear-gradient(135deg, rgba(217,119,6,0.16) 0%, rgba(245,158,11,0.10) 100%)',
                border: '1px solid rgba(217,119,6,0.25)',
              }}
            >
              <Brain size={20} className="text-amber-400/80" />
            </div>
          </div>
        </div>

        <h3 className="text-[18px] font-semibold text-white/80 mb-3 tracking-tight">
          Your model needs more reflections
        </h3>
        <p className="text-[13px] text-white/32 leading-relaxed mb-6">
          Add {needed} more {needed === 1 ? 'reflection' : 'reflections'} so your model has enough to give you
          meaningful, realistic answers — not generic ones.
        </p>

        {/* Progress ring */}
        <div className="mb-6">
          <div className="flex items-center justify-between text-[11px] mb-2">
            <span className="text-white/25">Memories added</span>
            <span className="text-white/45 font-mono tabular-nums">{count} / {TWIN_CHAT_MIN_MEMORIES}</span>
          </div>
          <div className="h-[3px] bg-white/[0.05] rounded-full overflow-hidden">
            <motion.div
              className="h-full rounded-full"
              style={{ background: 'linear-gradient(90deg, rgba(180,83,9,0.8), rgba(217,119,6,0.95))' }}
              initial={{ width: 0 }}
              animate={{ width: `${pct}%` }}
              transition={{ duration: 1, ease: [0.16, 1, 0.3, 1] }}
            />
          </div>
        </div>

        <p className="text-[11px] text-white/20">
          Go to <span className="text-white/40">Memory</span> and log your thoughts, goals, and experiences
        </p>
      </motion.div>
    </div>
  )
}

// ── Message bubble ─────────────────────────────────────────────────────────────

function MessageBubble({ msg }: { msg: ChatMessage }) {
  const isUser = msg.role === 'user'

  return (
    <motion.div
      initial={{ opacity: 0, y: 10, scale: 0.97 }}
      animate={{ opacity: 1,  y: 0,  scale: 1    }}
      transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
      className={`flex items-end gap-3 ${isUser ? 'flex-row-reverse' : 'flex-row'}`}
    >
      {/* Avatar */}
      {!isUser && (
        <div
          className="w-7 h-7 rounded-xl flex-shrink-0 flex items-center justify-center mb-0.5"
          style={{
            background: 'linear-gradient(135deg, rgba(217,119,6,0.20) 0%, rgba(245,158,11,0.12) 100%)',
            border: '1px solid rgba(217,119,6,0.30)',
          }}
        >
          <motion.div
            animate={{ opacity: [0.6, 1, 0.6] }}
            transition={{ duration: 3, repeat: Infinity, ease: 'easeInOut' }}
          >
            <span
              className="text-[10px] font-bold"
              style={{ background: 'linear-gradient(135deg, #FCD34D 0%, #D97706 100%)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}
            >
              O
            </span>
          </motion.div>
        </div>
      )}

      {/* Bubble */}
      <div
        className={`
          max-w-[72%] px-4 py-3 rounded-2xl text-[13px] leading-relaxed
          ${isUser
            ? 'text-white/92 rounded-br-[6px]'
            : 'text-white/78 rounded-bl-[6px]'
          }
        `}
        style={isUser ? {
          background: 'rgba(37,99,235,0.88)',
          border: '1px solid rgba(59,130,246,0.30)',
          boxShadow: '0 0 16px rgba(37,99,235,0.18)',
        } : {
          background: 'rgba(255,255,255,0.035)',
          border: '1px solid rgba(255,255,255,0.055)',
          backdropFilter: 'blur(12px)',
        }}
      >
        {msg.content}
      </div>
    </motion.div>
  )
}

// ── Thinking indicator ──────────────────────────────────────────────────────────

function ThinkingBubble() {
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1,  y: 0  }}
      exit={{ opacity: 0, y: 4 }}
      transition={{ duration: 0.22 }}
      className="flex items-end gap-3"
    >
      <div
        className="w-7 h-7 rounded-xl flex-shrink-0 flex items-center justify-center"
        style={{
          background: 'linear-gradient(135deg, rgba(217,119,6,0.20) 0%, rgba(245,158,11,0.12) 100%)',
          border: '1px solid rgba(217,119,6,0.28)',
        }}
      >
        <span
          className="text-[10px] font-bold"
          style={{ background: 'linear-gradient(135deg, #FCD34D 0%, #D97706 100%)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}
        >
          O
        </span>
      </div>
      <div
        className="px-4 py-3 rounded-2xl rounded-bl-md flex items-center gap-1.5"
        style={{
          background: 'rgba(255,255,255,0.04)',
          border: '1px solid rgba(255,255,255,0.06)',
        }}
      >
        {[0, 1, 2].map(i => (
          <motion.div
            key={i}
            className="w-1.5 h-1.5 rounded-full bg-white/30"
            animate={{ y: [0, -5, 0], opacity: [0.35, 0.85, 0.35] }}
            transition={{ duration: 0.9, repeat: Infinity, delay: i * 0.18, ease: 'easeInOut' }}
          />
        ))}
      </div>
    </motion.div>
  )
}

// ── Suggested starters ──────────────────────────────────────────────────────────

const STARTERS = [
  'What do I really want right now?',
  "What's holding me back the most?",
  'How do I usually handle tough decisions?',
  'What patterns keep showing up in my life?',
  'What would I tell myself 6 months ago?',
  "What's my biggest blind spot right now?",
]

// ── Main component ──────────────────────────────────────────────────────────────

export default function TwinChat() {
  return (
    <ProGate
      feature="twin_chat"
      title="Reflect with Your Model"
      description="Unlock the ability to have a reflective conversation with your psychological model — it responds based on your actual writing, personality, and patterns."
      icon={<MessageSquare size={20} className="text-violet-400/80" />}
    >
      <TwinChatInner />
    </ProGate>
  )
}

function TwinChatInner() {
  const allMemories = useMemoryStore(s => s.memories)
  // Exclude onboarding-seeded entries from counts and context (they were never user reflections)
  const memories = allMemories.filter(m => (m as any).source !== 'onboarding')
  const profile  = useTwinStore(s => s.profile)

  const [messages,   setMessages]  = useState<ChatMessage[]>([])
  const [input,      setInput]     = useState('')
  const [thinking,   setThinking]  = useState(false)
  const [showScroll, setShowScroll] = useState(false)

  const bottomRef = useRef<HTMLDivElement>(null)
  const scrollRef = useRef<HTMLDivElement>(null)
  const inputRef  = useRef<HTMLTextAreaElement>(null)

  // ── All hooks must be declared before any early return (Rules of Hooks) ────

  // Auto-scroll to bottom whenever a new message arrives or thinking state changes
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, thinking])

  // Warn before page unload if there are active messages
  useEffect(() => {
    const handler = (e: BeforeUnloadEvent) => {
      if (messages.length === 0) return
      e.preventDefault()
      e.returnValue = ''
    }
    window.addEventListener('beforeunload', handler)
    return () => window.removeEventListener('beforeunload', handler)
  }, [messages.length])

  // Detect when the user has scrolled up so we can show the scroll-to-bottom pill
  const handleScroll = useCallback(() => {
    if (!scrollRef.current) return
    const { scrollTop, scrollHeight, clientHeight } = scrollRef.current
    setShowScroll(scrollHeight - scrollTop - clientHeight > 80)
  }, [])

  const scrollToBottom = useCallback(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [])

  // ── Send message ────────────────────────────────────────────────────────────
  const sendMessage = useCallback(async (text: string) => {
    const trimmed = text.trim()
    if (!trimmed || thinking) return

    const userMsg: ChatMessage = {
      id: crypto.randomUUID(),
      role: 'user',
      content: trimmed,
      createdAt: Date.now()
    }

    setMessages(prev => [...prev, userMsg])
    setInput('')
    setThinking(true)

    // Build history from the current messages snapshot (excludes the just-added user msg)
    const history = messages.map(m => ({ role: m.role, content: m.content }))

    try {
      const response = await window.api.twin.chat(trimmed, history)
      const twinMsg: ChatMessage = {
        id: crypto.randomUUID(),
        role: 'assistant',
        content: response ?? 'Something went wrong. Try again.',
        createdAt: Date.now()
      }
      setMessages(prev => [...prev, twinMsg])
    } catch {
      const errMsg: ChatMessage = {
        id: crypto.randomUUID(),
        role: 'assistant',
        content: "Couldn't connect. Check your NVIDIA API key in Settings and try again.",
        createdAt: Date.now()
      }
      setMessages(prev => [...prev, errMsg])
    } finally {
      setThinking(false)
      setTimeout(() => inputRef.current?.focus(), 50)
    }
  }, [messages, thinking])

  const handleKeyDown = useCallback((e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      sendMessage(input)
    }
  }, [sendMessage, input])

  const clearChat = useCallback(() => setMessages([]), [])

  // ── Threshold gate (after all hooks) ───────────────────────────────────────
  if (memories.length < TWIN_CHAT_MIN_MEMORIES) {
    return <MemoryThresholdGate count={memories.length} />
  }

  // ── Render ──────────────────────────────────────────────────────────────────
  return (
    <div className="h-full flex flex-col overflow-hidden">

      {/* Header */}
      <div className="flex-shrink-0 px-4 md:px-5 py-3 md:py-3.5 border-b flex items-center justify-between" style={{ borderColor: 'rgba(255,255,255,0.05)' }}>
        <div className="flex items-center gap-3">
          {/* Twin avatar */}
          <div
            className="relative w-8 h-8 rounded-[10px] flex items-center justify-center flex-shrink-0"
            style={{
              background: 'linear-gradient(145deg, rgba(217,119,6,0.22) 0%, rgba(245,158,11,0.14) 100%)',
              border: '1px solid rgba(217,119,6,0.32)',
            }}
          >
            <span className="relative z-10 text-[11px] font-bold" style={{ background: 'linear-gradient(135deg, #FCD34D 0%, #D97706 100%)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>O</span>
            {/* Live indicator */}
            <div className="absolute -bottom-0.5 -right-0.5 w-2 h-2 rounded-full bg-black flex items-center justify-center">
              <motion.div
                className="w-1.5 h-1.5 rounded-full bg-white/60"
                animate={{ opacity: [1, 0.3, 1] }}
                transition={{ duration: 2, repeat: Infinity }}
              />
            </div>
          </div>
          <div>
            <p className="text-[12.5px] font-semibold text-white/72 leading-none" style={{ letterSpacing: '-0.02em' }}>Self Model</p>
            <p className="text-[10.5px] text-white/25 mt-0.5">
              {profile ? `${profile.evidenceCount} memories · ${Math.round(profile.confidence * 100)}% confidence` : 'Loading...'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {/* Memory count badge */}
          <div
            className="flex items-center gap-1.5 px-2.5 py-1 rounded-full"
            style={{ background: 'rgba(255,255,255,0.035)', border: '1px solid rgba(255,255,255,0.06)' }}
          >
            <Sparkles size={9} className="text-white/40" />
            <span className="text-[10px] text-white/28">{memories.length} memories</span>
          </div>

          {/* Clear */}
          {messages.length > 0 && (
            <motion.button
              onClick={clearChat}
              title="Clear conversation"
              whileHover={{ scale: 1.08 }}
              whileTap={{ scale: 0.93 }}
              className="w-7 h-7 rounded-lg flex items-center justify-center text-white/20 hover:text-white/50 hover:bg-white/[0.04] transition-colors"
            >
              <RotateCcw size={13} />
            </motion.button>
          )}
        </div>
      </div>

      {/* Ephemeral warning banner — shown only when there are messages */}
      <AnimatePresence>
        {messages.length > 0 && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.2 }}
            className="flex-shrink-0 overflow-hidden"
          >
            <div className="flex items-center gap-2 px-4 py-2 bg-amber-950/25 border-b border-amber-500/[0.12]">
              <AlertTriangle size={10} className="text-amber-400/60 flex-shrink-0" />
              <p className="text-[10.5px] text-amber-400/55">
                This conversation is session-only — navigating away or refreshing will erase it.
              </p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Message area */}
      <div
        ref={scrollRef}
        onScroll={handleScroll}
        className="flex-1 overflow-y-auto px-3 md:px-6 py-4 md:py-5 space-y-4 scrollbar-none"
      >
        {/* Empty state / starters */}
        {messages.length === 0 && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.5 }}
            className="h-full flex flex-col items-center justify-center pb-8 select-none"
          >
            {/* Ambient orb */}
            <div className="relative mb-8">
              <motion.div
                className="w-20 h-20 rounded-full"
                style={{ background: 'radial-gradient(circle, rgba(217,119,6,0.14) 0%, transparent 70%)' }}
                animate={{ scale: [1, 1.2, 1], opacity: [0.6, 1, 0.6] }}
                transition={{ duration: 4, repeat: Infinity, ease: 'easeInOut' }}
              />
              <div className="absolute inset-0 flex items-center justify-center">
                <div
                  className="w-12 h-12 rounded-2xl flex items-center justify-center"
                  style={{
                    background: 'linear-gradient(135deg, rgba(217,119,6,0.16) 0%, rgba(245,158,11,0.10) 100%)',
                    border: '1px solid rgba(217,119,6,0.22)',
                  }}
                >
                  <MessageSquare size={18} className="text-amber-400/70" />
                </div>
              </div>
            </div>

            <p className="text-[15px] font-semibold text-white/55 mb-1.5 tracking-tight">Talk to yourself</p>
            <p className="text-[12px] text-white/22 text-center max-w-[260px] mb-8 leading-relaxed">
              Reflect deeply — drawing from your {memories.length} reflections and psychological profile.
            </p>

            {/* Starter prompts */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-w-[400px] w-full">
              {STARTERS.map((s, i) => (
                <motion.button
                  key={i}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1,  y: 0  }}
                  transition={{ delay: i * 0.06, duration: 0.25 }}
                  onClick={() => sendMessage(s)}
                  whileHover={{ scale: 1.02, y: -1 }}
                  whileTap={{ scale: 0.97 }}
                  className="px-3 py-2.5 rounded-xl text-left text-[11.5px] text-white/40 hover:text-white/65 transition-colors leading-snug"
                  style={{
                    background: 'rgba(255,255,255,0.03)',
                    border: '1px solid rgba(255,255,255,0.06)',
                  }}
                >
                  {s}
                </motion.button>
              ))}
            </div>
          </motion.div>
        )}

        {/* Messages */}
        <AnimatePresence initial={false}>
          {messages.map(msg => (
            <MessageBubble key={msg.id} msg={msg} />
          ))}
        </AnimatePresence>

        {/* Thinking */}
        <AnimatePresence>
          {thinking && <ThinkingBubble />}
        </AnimatePresence>

        <div ref={bottomRef} />
      </div>

      {/* Scroll-to-bottom pill */}
      <AnimatePresence>
        {showScroll && (
          <motion.button
            initial={{ opacity: 0, y: 6, scale: 0.9 }}
            animate={{ opacity: 1,  y: 0, scale: 1   }}
            exit={{ opacity: 0, y: 6, scale: 0.9 }}
            onClick={scrollToBottom}
            className="absolute bottom-[76px] left-1/2 -translate-x-1/2 flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[11px] text-white/50 hover:text-white/75 transition-colors"
            style={{ background: 'rgba(20,20,20,0.85)', border: '1px solid rgba(255,255,255,0.08)', backdropFilter: 'blur(8px)' }}
          >
            <ChevronDown size={12} />
            Scroll to bottom
          </motion.button>
        )}
      </AnimatePresence>

      {/* Input bar */}
      <div
        className="flex-shrink-0 px-3 md:px-4 pb-3 md:pb-4 pt-2.5 md:pt-3 border-t"
        style={{ borderColor: 'rgba(255,255,255,0.05)', background: 'rgba(0,0,0,0.96)', backdropFilter: 'blur(20px)' }}
      >
        <div
          className="flex items-end gap-3 rounded-[14px] px-4 py-3 transition-all duration-200"
          style={{
            background: 'rgba(255,255,255,0.032)',
            border: `1px solid ${input.length > 0 ? 'rgba(217,119,6,0.35)' : 'rgba(255,255,255,0.065)'}`,
            boxShadow: input.length > 0 ? '0 0 20px rgba(217,119,6,0.06)' : 'none',
          }}
        >
          <textarea
            ref={inputRef}
            value={input}
            onChange={e => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Reflect on anything…"
            disabled={thinking}
            rows={1}
            className="flex-1 bg-transparent text-[13px] text-white/78 placeholder-white/18 resize-none outline-none leading-relaxed min-h-[22px] max-h-[120px] disabled:opacity-50"
            style={{ scrollbarWidth: 'none' }}
            onInput={e => {
              const t = e.currentTarget
              t.style.height = 'auto'
              t.style.height = `${Math.min(t.scrollHeight, 120)}px`
            }}
          />

          <motion.button
            onClick={() => sendMessage(input)}
            disabled={!input.trim() || thinking}
            whileHover={input.trim() && !thinking ? { scale: 1.08 } : {}}
            whileTap={input.trim() && !thinking ? { scale: 0.93 } : {}}
            className="flex-shrink-0 w-7 h-7 rounded-[9px] flex items-center justify-center transition-all duration-200"
            style={input.trim() && !thinking ? {
              background: 'linear-gradient(135deg, rgba(180,83,9,0.9), rgba(217,119,6,1))',
              boxShadow: '0 0 14px rgba(217,119,6,0.30)',
            } : {
              background: 'rgba(255,255,255,0.05)',
            }}
          >
            <Send
              size={13}
              className={input.trim() && !thinking ? 'text-white/90' : 'text-white/20'}
            />
          </motion.button>
        </div>

        <p className="text-center text-[9.5px] text-white/12 mt-2 select-none">
          Shift + Enter for new line · Enter to send
        </p>
      </div>
    </div>
  )
}
