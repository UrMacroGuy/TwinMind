import { useState, useRef, useEffect, useCallback } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Send, Paperclip, RotateCcw, ChevronDown, X,
  CheckSquare, Mail, Calendar, Search, FileText, StickyNote,
  Bot, Key, Eye, EyeOff, ExternalLink, Sparkles, AlertTriangle
} from 'lucide-react'

// ── Types ─────────────────────────────────────────────────────────────────────

interface ChatMessage {
  id:        string
  role:      'user' | 'assistant'
  content:   string
  fileName?: string
  isError?:  boolean
  createdAt: number
}

interface AttachedFile {
  name:     string
  mimeType: string
  base64:   string
}

// ── Quick actions ─────────────────────────────────────────────────────────────

const QUICK_ACTIONS = [
  { icon: CheckSquare, label: 'To-Do List',     prompt: 'Create a to-do list for: ' },
  { icon: Mail,        label: 'Draft Email',     prompt: 'Draft an email to ' },
  { icon: Calendar,    label: 'Calendar Event',  prompt: 'Create a calendar event: ' },
  { icon: Search,      label: 'Quick Search',    prompt: 'Search and explain: ' },
  { icon: FileText,    label: 'Summarize',       prompt: 'Summarize the following: ' },
  { icon: StickyNote,  label: 'Quick Note',      prompt: 'Write a note about: ' },
]

// ── Simple markdown renderer ──────────────────────────────────────────────────

function MarkdownText({ text }: { text: string }) {
  const lines = text.split('\n')
  const nodes: React.ReactNode[] = []
  let i = 0

  while (i < lines.length) {
    const line = lines[i]

    // Code block
    if (line.startsWith('```')) {
      const lang = line.slice(3).trim()
      const codeLines: string[] = []
      i++
      while (i < lines.length && !lines[i].startsWith('```')) {
        codeLines.push(lines[i])
        i++
      }
      nodes.push(
        <pre
          key={i}
          className="my-2 px-3 py-2.5 rounded-xl text-[11.5px] font-mono leading-relaxed overflow-x-auto"
          style={{ background: 'rgba(0,0,0,0.35)', border: '1px solid rgba(255,255,255,0.07)', color: 'rgba(255,255,255,0.72)' }}
        >
          {lang && <div className="text-[9px] text-white/25 mb-1.5 uppercase tracking-wider">{lang}</div>}
          {codeLines.join('\n')}
        </pre>
      )
      i++
      continue
    }

    // Heading
    if (line.startsWith('### ')) {
      nodes.push(<p key={i} className="text-[12px] font-semibold text-white/70 mt-3 mb-1">{renderInline(line.slice(4))}</p>)
    } else if (line.startsWith('## ')) {
      nodes.push(<p key={i} className="text-[13px] font-semibold text-white/78 mt-3 mb-1">{renderInline(line.slice(3))}</p>)
    } else if (line.startsWith('# ')) {
      nodes.push(<p key={i} className="text-[14px] font-semibold text-white/82 mt-3 mb-1">{renderInline(line.slice(2))}</p>)
    // Checkbox (unchecked)
    } else if (line.match(/^- \[ \] /)) {
      nodes.push(
        <div key={i} className="flex items-start gap-2 py-0.5">
          <div className="w-3.5 h-3.5 mt-0.5 rounded-sm flex-shrink-0 border border-white/25" />
          <span className="text-[13px] text-white/72 leading-relaxed">{renderInline(line.slice(6))}</span>
        </div>
      )
    // Checkbox (checked)
    } else if (line.match(/^- \[x\] /i)) {
      nodes.push(
        <div key={i} className="flex items-start gap-2 py-0.5">
          <div className="w-3.5 h-3.5 mt-0.5 rounded-sm flex-shrink-0 flex items-center justify-center" style={{ background: '#0071e3' }}>
            <svg width="8" height="6" viewBox="0 0 8 6" fill="none">
              <path d="M1 3L3 5L7 1" stroke="white" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
          </div>
          <span className="text-[13px] text-white/40 line-through leading-relaxed">{renderInline(line.slice(6))}</span>
        </div>
      )
    // Bullet point
    } else if (line.match(/^[-*] /)) {
      nodes.push(
        <div key={i} className="flex items-start gap-2 py-0.5">
          <div className="w-1 h-1 rounded-full mt-[7px] flex-shrink-0 bg-white/35" />
          <span className="text-[13px] text-white/72 leading-relaxed">{renderInline(line.slice(2))}</span>
        </div>
      )
    // Numbered list
    } else if (line.match(/^\d+\. /)) {
      const match = line.match(/^(\d+)\. (.*)/)
      if (match) {
        nodes.push(
          <div key={i} className="flex items-start gap-2 py-0.5">
            <span className="text-[11px] font-mono text-white/35 mt-0.5 w-4 flex-shrink-0 text-right">{match[1]}.</span>
            <span className="text-[13px] text-white/72 leading-relaxed">{renderInline(match[2])}</span>
          </div>
        )
      }
    // Horizontal rule
    } else if (line.match(/^---+$/)) {
      nodes.push(<div key={i} className="my-2 h-px bg-white/[0.06]" />)
    // Empty line
    } else if (line.trim() === '') {
      nodes.push(<div key={i} className="h-1.5" />)
    // Normal paragraph line
    } else {
      nodes.push(<p key={i} className="text-[13px] text-white/78 leading-relaxed">{renderInline(line)}</p>)
    }

    i++
  }

  return <div className="space-y-0.5">{nodes}</div>
}

function renderInline(text: string): React.ReactNode {
  const parts = text.split(/(\*\*[^*]+\*\*|`[^`]+`|\*[^*]+\*|__[^_]+__)/g)
  return parts.map((part, idx) => {
    if (part.startsWith('**') && part.endsWith('**')) {
      return <strong key={idx} className="font-semibold text-white/88">{part.slice(2, -2)}</strong>
    }
    if (part.startsWith('*') && part.endsWith('*') && part.length > 2) {
      return <em key={idx} className="italic text-white/78">{part.slice(1, -1)}</em>
    }
    if (part.startsWith('__') && part.endsWith('__')) {
      return <strong key={idx} className="font-semibold text-white/88">{part.slice(2, -2)}</strong>
    }
    if (part.startsWith('`') && part.endsWith('`')) {
      return (
        <code
          key={idx}
          className="text-[12px] font-mono px-1.5 py-0.5 rounded-md"
          style={{ background: 'rgba(0,0,0,0.3)', color: 'rgba(147,197,253,0.9)', border: '1px solid rgba(255,255,255,0.07)' }}
        >
          {part.slice(1, -1)}
        </code>
      )
    }
    return part
  })
}

// ── Message bubble ─────────────────────────────────────────────────────────────

function MessageBubble({ msg }: { msg: ChatMessage }) {
  const isUser = msg.role === 'user'

  return (
    <motion.div
      initial={{ opacity: 0, y: 10, scale: 0.97 }}
      animate={{ opacity: 1,  y: 0,  scale: 1    }}
      transition={{ duration: 0.26, ease: [0.16, 1, 0.3, 1] }}
      className={`flex items-end gap-3 ${isUser ? 'flex-row-reverse' : 'flex-row'}`}
    >
      {!isUser && (
        <div
          className="w-7 h-7 rounded-xl flex-shrink-0 flex items-center justify-center mb-0.5"
          style={msg.isError
            ? { background: 'rgba(245,158,11,0.12)', border: '1px solid rgba(245,158,11,0.25)' }
            : { background: 'rgba(0,113,227,0.18)', border: '1px solid rgba(0,113,227,0.30)' }
          }
        >
          {msg.isError
            ? <AlertTriangle size={12} className="text-amber-400/75" />
            : <Bot size={13} style={{ color: 'rgba(96,165,250,0.85)' }} />
          }
        </div>
      )}

      <div
        className={`max-w-[74%] px-4 py-3 rounded-2xl ${isUser ? 'rounded-br-[6px]' : 'rounded-bl-[6px]'}`}
        style={isUser ? {
          background: 'rgba(0,93,187,0.85)',
          border: '1px solid rgba(0,113,227,0.30)',
          boxShadow: '0 0 14px rgba(0,113,227,0.14)',
        } : msg.isError ? {
          background: 'rgba(120,53,15,0.20)',
          border: '1px solid rgba(245,158,11,0.18)',
        } : {
          background: 'rgba(255,255,255,0.035)',
          border: '1px solid rgba(255,255,255,0.055)',
          backdropFilter: 'blur(12px)',
        }}
      >
        {msg.fileName && (
          <div
            className="flex items-center gap-1.5 mb-2 px-2 py-1 rounded-lg text-[10.5px]"
            style={{ background: 'rgba(255,255,255,0.07)', color: 'rgba(255,255,255,0.55)' }}
          >
            <Paperclip size={9} />
            {msg.fileName}
          </div>
        )}
        {isUser ? (
          <p className="text-[13px] text-white/92 leading-relaxed whitespace-pre-wrap">{msg.content}</p>
        ) : msg.isError ? (
          <p className="text-[12.5px] text-amber-400/75 leading-relaxed">{msg.content}</p>
        ) : (
          <MarkdownText text={msg.content} />
        )}
      </div>
    </motion.div>
  )
}

// ── Thinking indicator ─────────────────────────────────────────────────────────

function ThinkingBubble() {
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1,  y: 0  }}
      exit={{ opacity: 0, y: 4 }}
      transition={{ duration: 0.2 }}
      className="flex items-end gap-3"
    >
      <div
        className="w-7 h-7 rounded-xl flex-shrink-0 flex items-center justify-center"
        style={{ background: 'rgba(0,113,227,0.18)', border: '1px solid rgba(0,113,227,0.30)' }}
      >
        <Bot size={13} style={{ color: 'rgba(96,165,250,0.85)' }} />
      </div>
      <div
        className="px-4 py-3 rounded-2xl rounded-bl-md flex items-center gap-1.5"
        style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.06)' }}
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

// ── Gemini CLI Setup screen ────────────────────────────────────────────────────

function KeySetup({ onKeySet }: { onKeySet: () => void }) {
  const [key,     setKey]     = useState('')
  const [show,    setShow]    = useState(false)
  const [saving,  setSaving]  = useState(false)
  const [error,   setError]   = useState('')

  const save = async () => {
    if (!key.trim()) return
    setSaving(true)
    setError('')
    try {
      const result = await window.geminiKey.set(key.trim())
      if (result.active) {
        onKeySet()
      } else {
        setError('Key saved but could not activate — double-check it and try again.')
      }
    } catch {
      setError('Failed to save key. Please try again.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="h-full flex items-center justify-center p-8">
      <motion.div
        initial={{ opacity: 0, scale: 0.94, y: 16 }}
        animate={{ opacity: 1, scale: 1,    y: 0  }}
        transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
        className="max-w-[340px] w-full"
      >
        {/* Icon */}
        <div className="relative w-14 h-14 mx-auto mb-6">
          <motion.div
            className="absolute inset-0 rounded-2xl"
            style={{ background: 'radial-gradient(circle, rgba(0,113,227,0.25) 0%, transparent 70%)' }}
            animate={{ scale: [1, 1.15, 1], opacity: [0.5, 0.9, 0.5] }}
            transition={{ duration: 3, repeat: Infinity, ease: 'easeInOut' }}
          />
          <div
            className="absolute inset-0 rounded-2xl flex items-center justify-center"
            style={{ background: 'rgba(0,113,227,0.12)', border: '1px solid rgba(0,113,227,0.28)' }}
          >
            <Key size={22} style={{ color: 'rgba(96,165,250,0.85)' }} />
          </div>
        </div>

        <h3 className="text-[17px] font-semibold text-white/80 mb-1.5 text-center tracking-tight">
          Enter your Gemini API key
        </h3>
        <p className="text-[12px] text-white/30 text-center leading-relaxed mb-6">
          Get a free key from Google AI Studio and paste it here to start chatting.
        </p>

        {/* Key input */}
        <div className="space-y-3 mb-4">
          <div
            className="flex items-center gap-2 rounded-xl px-3.5 py-3 transition-all"
            style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.09)' }}
          >
            <input
              type={show ? 'text' : 'password'}
              value={key}
              onChange={e => { setKey(e.target.value); setError('') }}
              onKeyDown={e => e.key === 'Enter' && save()}
              placeholder="AIzaSy…"
              className="flex-1 bg-transparent text-[13px] text-white/80 placeholder-white/18 outline-none font-mono"
              autoFocus
            />
            <button
              onClick={() => setShow(v => !v)}
              className="text-white/25 hover:text-white/55 transition-colors"
            >
              {show ? <EyeOff size={13} /> : <Eye size={13} />}
            </button>
          </div>

          {error && (
            <p className="text-[11px] text-red-400/70 text-center">{error}</p>
          )}

          <motion.button
            onClick={save}
            disabled={!key.trim() || saving}
            whileHover={key.trim() && !saving ? { scale: 1.02 } : {}}
            whileTap={key.trim() && !saving ? { scale: 0.97 } : {}}
            className="w-full py-2.5 rounded-xl text-[13px] font-semibold text-white/90 transition-all disabled:opacity-35"
            style={{ background: '#0071e3', boxShadow: '0 0 18px rgba(0,113,227,0.25)' }}
          >
            {saving ? 'Saving…' : 'Connect'}
          </motion.button>
        </div>

        <button
          onClick={() => window.open('https://aistudio.google.com/apikey')}
          className="flex items-center justify-center gap-1.5 text-[11px] text-white/22 hover:text-white/45 transition-colors w-full"
        >
          <ExternalLink size={10} />
          Get a Gemini API key at Google AI Studio
        </button>
      </motion.div>
    </div>
  )
}

// ── Main component ─────────────────────────────────────────────────────────────

export default function TwinTalk() {
  const [hasKey,     setHasKey]     = useState<boolean | null>(null)
  const [messages,   setMessages]   = useState<ChatMessage[]>([])
  const [input,      setInput]      = useState('')
  const [thinking,   setThinking]   = useState(false)
  const [showScroll, setShowScroll] = useState(false)
  const [attached,   setAttached]   = useState<AttachedFile | null>(null)
  const [keyManage,  setKeyManage]  = useState(false)

  const bottomRef  = useRef<HTMLDivElement>(null)
  const scrollRef  = useRef<HTMLDivElement>(null)
  const inputRef   = useRef<HTMLTextAreaElement>(null)

  useEffect(() => {
    window.geminiKey.hasKey().then(r => setHasKey(r.active))
  }, [])

  // Auto-scroll
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, thinking])

  const handleScroll = useCallback(() => {
    if (!scrollRef.current) return
    const { scrollTop, scrollHeight, clientHeight } = scrollRef.current
    setShowScroll(scrollHeight - scrollTop - clientHeight > 80)
  }, [])

  const scrollToBottom = useCallback(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [])

  const attachFile = useCallback(async () => {
    try {
      const file = await window.api.twinTalk.openFile()
      if (file) setAttached(file)
    } catch { /* user cancelled */ }
  }, [])

  const removeAttachment = useCallback(() => setAttached(null), [])

  const sendMessage = useCallback(async (text: string) => {
    const trimmed = text.trim()
    if ((!trimmed && !attached) || thinking) return

    const userMsg: ChatMessage = {
      id:        crypto.randomUUID(),
      role:      'user',
      content:   trimmed || `[Attached: ${attached!.name}]`,
      fileName:  attached?.name,
      createdAt: Date.now(),
    }

    setMessages(prev => [...prev, userMsg])
    setInput('')
    const fileToSend = attached
    setAttached(null)
    setThinking(true)

    const history = messages.map(m => ({ role: m.role, content: m.content }))

    try {
      const response = await window.api.twinTalk.chat(
        trimmed || `Please analyze and summarize the attached file.`,
        history,
        fileToSend ?? undefined
      )
      setMessages(prev => [...prev, {
        id:        crypto.randomUUID(),
        role:      'assistant',
        content:   response ?? 'Something went wrong. Please try again.',
        createdAt: Date.now(),
      }])
    } catch (err) {
      const raw = err instanceof Error ? err.message : String(err)
      // Strip Electron IPC wrapper prefix if present
      const msg = raw.replace(/^Error invoking remote method '[^']+': (Error: )?/, '')
      setMessages(prev => [...prev, {
        id:        crypto.randomUUID(),
        role:      'assistant',
        content:   msg,
        isError:   true,
        createdAt: Date.now(),
      }])
    } finally {
      setThinking(false)
      setTimeout(() => inputRef.current?.focus(), 50)
    }
  }, [messages, thinking, attached])

  const handleKeyDown = useCallback((e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      sendMessage(input)
    }
  }, [sendMessage, input])

  const clearChat = useCallback(() => {
    setMessages([])
    setAttached(null)
  }, [])

  const clearKey = useCallback(async () => {
    await window.geminiKey.clear()
    setHasKey(false)
    setKeyManage(false)
    clearChat()
  }, [clearChat])

  // Loading state
  if (hasKey === null) {
    return (
      <div className="h-full flex items-center justify-center">
        <div className="flex gap-1.5">
          {[0, 1, 2].map(i => (
            <motion.div
              key={i}
              className="w-1.5 h-1.5 rounded-full bg-white/20"
              animate={{ opacity: [0.2, 0.7, 0.2] }}
              transition={{ duration: 1.2, repeat: Infinity, delay: i * 0.2 }}
            />
          ))}
        </div>
      </div>
    )
  }

  // Key setup
  if (!hasKey) {
    return <KeySetup onKeySet={() => setHasKey(true)} />
  }

  return (
    <div className="h-full flex flex-col overflow-hidden">

      {/* Header */}
      <div
        className="flex-shrink-0 px-4 md:px-5 py-3 border-b flex items-center justify-between"
        style={{ borderColor: 'rgba(255,255,255,0.05)' }}
      >
        <div className="flex items-center gap-3">
          <div
            className="relative w-8 h-8 rounded-[10px] flex items-center justify-center flex-shrink-0"
            style={{ background: 'rgba(0,113,227,0.15)', border: '1px solid rgba(0,113,227,0.28)' }}
          >
            <Bot size={15} style={{ color: 'rgba(96,165,250,0.9)' }} />
            <div className="absolute -bottom-0.5 -right-0.5 w-2 h-2 rounded-full bg-black flex items-center justify-center">
              <motion.div
                className="w-1.5 h-1.5 rounded-full"
                style={{ background: '#22c55e' }}
                animate={{ opacity: [1, 0.35, 1] }}
                transition={{ duration: 2, repeat: Infinity }}
              />
            </div>
          </div>
          <div>
            <p className="text-[12.5px] font-semibold text-white/72 leading-none" style={{ letterSpacing: '-0.02em' }}>
              Orivane Assistant
            </p>
            <p className="text-[10.5px] text-white/25 mt-0.5">Gemini 2.0 · daily assistant</p>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          {/* API key management toggle */}
          <AnimatePresence>
            {keyManage && (
              <motion.div
                initial={{ opacity: 0, x: 8, scale: 0.95 }}
                animate={{ opacity: 1, x: 0, scale: 1 }}
                exit={{ opacity: 0, x: 8, scale: 0.95 }}
                transition={{ duration: 0.18 }}
                className="flex items-center gap-2 px-2.5 py-1.5 rounded-xl mr-1"
                style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.07)' }}
              >
                <span className="text-[11px] text-white/40">Clear API key?</span>
                <button
                  onClick={clearKey}
                  className="text-[11px] text-red-400/65 hover:text-red-400/90 transition-colors"
                >
                  Remove key
                </button>
                <button onClick={() => setKeyManage(false)} className="text-white/25 hover:text-white/55 transition-colors">
                  <X size={11} />
                </button>
              </motion.div>
            )}
          </AnimatePresence>

          <motion.button
            onClick={() => setKeyManage(v => !v)}
            title="Manage API key"
            whileHover={{ scale: 1.08 }}
            whileTap={{ scale: 0.93 }}
            className={`w-7 h-7 rounded-lg flex items-center justify-center transition-colors ${keyManage ? 'text-white/55 bg-white/[0.06]' : 'text-white/20 hover:text-white/50 hover:bg-white/[0.04]'}`}
          >
            <Key size={12} />
          </motion.button>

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

      {/* Message area */}
      <div
        ref={scrollRef}
        onScroll={handleScroll}
        className="flex-1 overflow-y-auto px-3 md:px-6 py-4 md:py-5 space-y-4 scrollbar-none"
      >
        {/* Empty state */}
        {messages.length === 0 && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.4 }}
            className="h-full flex flex-col items-center justify-center pb-4 select-none"
          >
            <div className="relative mb-6">
              <motion.div
                className="w-20 h-20 rounded-full"
                style={{ background: 'radial-gradient(circle, rgba(0,113,227,0.18) 0%, transparent 70%)' }}
                animate={{ scale: [1, 1.2, 1], opacity: [0.5, 1, 0.5] }}
                transition={{ duration: 3.5, repeat: Infinity, ease: 'easeInOut' }}
              />
              <div className="absolute inset-0 flex items-center justify-center">
                <div
                  className="w-12 h-12 rounded-2xl flex items-center justify-center"
                  style={{ background: 'rgba(0,113,227,0.12)', border: '1px solid rgba(0,113,227,0.28)' }}
                >
                  <Bot size={20} style={{ color: 'rgba(96,165,250,0.80)' }} />
                </div>
              </div>
            </div>

            <p className="text-[15px] font-semibold text-white/55 mb-1.5 tracking-tight">Your daily assistant</p>
            <p className="text-[12px] text-white/22 text-center max-w-[260px] mb-7 leading-relaxed">
              Ask anything — make to-do lists, draft emails, plan events, summarize files, and more.
            </p>

            {/* Quick action grid */}
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 max-w-[380px] w-full">
              {QUICK_ACTIONS.map((action, i) => {
                const Icon = action.icon
                return (
                  <motion.button
                    key={i}
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: i * 0.05, duration: 0.22 }}
                    onClick={() => { setInput(action.prompt); inputRef.current?.focus() }}
                    whileHover={{ scale: 1.02, y: -1 }}
                    whileTap={{ scale: 0.97 }}
                    className="flex items-center gap-2 px-3 py-2.5 rounded-xl text-left text-[11.5px] text-white/38 hover:text-white/62 transition-colors"
                    style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.06)' }}
                  >
                    <Icon size={12} className="flex-shrink-0 text-white/28" />
                    {action.label}
                  </motion.button>
                )
              })}
            </div>
          </motion.div>
        )}

        {/* Messages */}
        <AnimatePresence initial={false}>
          {messages.map(msg => <MessageBubble key={msg.id} msg={msg} />)}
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

      {/* Input area */}
      <div
        className="flex-shrink-0 px-3 md:px-4 pb-3 md:pb-4 pt-2.5 border-t space-y-2"
        style={{ borderColor: 'rgba(255,255,255,0.05)', background: 'rgba(0,0,0,0.96)', backdropFilter: 'blur(20px)' }}
      >
        {/* Attached file pill */}
        <AnimatePresence>
          {attached && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="overflow-hidden"
            >
              <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl w-fit"
                style={{ background: 'rgba(0,113,227,0.10)', border: '1px solid rgba(0,113,227,0.22)' }}
              >
                <Paperclip size={10} style={{ color: 'rgba(96,165,250,0.7)' }} />
                <span className="text-[11px]" style={{ color: 'rgba(96,165,250,0.85)' }}>{attached.name}</span>
                <button onClick={removeAttachment} className="text-white/25 hover:text-white/55 transition-colors ml-0.5">
                  <X size={10} />
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Input bar */}
        <div
          className="flex items-end gap-2 rounded-[14px] px-3 py-2.5 transition-all duration-200"
          style={{
            background: 'rgba(255,255,255,0.032)',
            border: `1px solid ${input.length > 0 || attached ? 'rgba(0,113,227,0.30)' : 'rgba(255,255,255,0.065)'}`,
            boxShadow: input.length > 0 || attached ? '0 0 0 1px rgba(0,113,227,0.10), 0 0 20px rgba(0,113,227,0.06)' : 'none',
          }}
        >
          {/* Attach button */}
          <motion.button
            onClick={attachFile}
            disabled={thinking}
            whileHover={{ scale: 1.08 }}
            whileTap={{ scale: 0.93 }}
            className="flex-shrink-0 w-6 h-6 flex items-center justify-center text-white/22 hover:text-white/55 disabled:opacity-30 transition-colors mb-0.5"
            title="Attach file (PDF, image, text)"
          >
            <Paperclip size={13} />
          </motion.button>

          <textarea
            ref={inputRef}
            value={input}
            onChange={e => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Ask anything…"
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
            disabled={(!input.trim() && !attached) || thinking}
            whileHover={input.trim() || attached ? { scale: 1.08 } : {}}
            whileTap={input.trim() || attached ? { scale: 0.93 } : {}}
            className="flex-shrink-0 w-7 h-7 rounded-[9px] flex items-center justify-center transition-all duration-200 mb-0.5"
            style={(input.trim() || attached) && !thinking ? {
              background: '#0071e3',
              boxShadow: '0 0 14px rgba(0,113,227,0.25)',
            } : {
              background: 'rgba(255,255,255,0.05)',
            }}
          >
            <Send
              size={13}
              className={(input.trim() || attached) && !thinking ? 'text-white/90' : 'text-white/20'}
            />
          </motion.button>
        </div>

        {/* Quick action chips — shown when messages exist */}
        {messages.length > 0 && (
          <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-none pb-0.5">
            <Sparkles size={9} className="text-white/15 flex-shrink-0" />
            {QUICK_ACTIONS.map((action, i) => {
              const Icon = action.icon
              return (
                <button
                  key={i}
                  onClick={() => { setInput(action.prompt); inputRef.current?.focus() }}
                  className="flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10.5px] text-white/28 hover:text-white/55 whitespace-nowrap transition-colors flex-shrink-0"
                  style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.05)' }}
                >
                  <Icon size={9} />
                  {action.label}
                </button>
              )
            })}
          </div>
        )}

        <p className="text-center text-[9.5px] text-white/12 select-none">
          Shift+Enter for new line · Enter to send · Attach PDFs or images
        </p>
      </div>
    </div>
  )
}
