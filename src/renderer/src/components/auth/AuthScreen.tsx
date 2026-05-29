import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Eye, EyeOff, Loader2, AlertCircle } from 'lucide-react'
import { useAuthStore } from '@store/authStore'
import { useSyncStore } from '@store/syncStore'

const AMBER = '#D97706'

export default function AuthScreen({ onDone }: { onDone: () => void }) {
  const auth = useAuthStore()
  const sync = useSyncStore()

  const [tab,      setTab]      = useState<'login' | 'register'>('login')
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [showPw,   setShowPw]   = useState(false)
  const [loading,  setLoading]  = useState(false)
  const [error,    setError]    = useState('')

  const USERNAME_RE = /^[a-zA-Z0-9 _.-]+$/
  const canSubmit = username.trim().length >= 1 && password.length >= 1

  // Client-side validation — mirrors the server rules so users get instant feedback
  const validate = (): string | null => {
    const u = username.trim()
    if (u.length < 3)              return 'Username must be at least 3 characters'
    if (!USERNAME_RE.test(u))      return 'Username may only contain letters, numbers, spaces, _ . -'
    if (tab === 'register' && password.length < 6)
                                   return 'Password must be at least 6 characters'
    return null
  }

  const submit = async () => {
    const validationError = validate()
    if (validationError) { setError(validationError); return }

    setError('')
    setLoading(true)
    try {
      const res = tab === 'register'
        ? await auth.register(username.trim(), password)
        : await auth.login(username.trim(), password)

      if (!res.ok) {
        setError(res.error ?? 'Something went wrong')
        return
      }

      // After login/register, configure sync with the freshly-set userId.
      // auth.userId from the render closure is stale (still null) — read from store directly.
      const freshUserId = useAuthStore.getState().userId
      if (freshUserId) {
        sync.configure({ sessionId: freshUserId, enabled: true }).then(() => sync.syncNow())
      }

      onDone()
    } catch (e) {
      console.error('[AuthScreen] submit error:', e)
      setError(
        e instanceof TypeError
          ? 'App error — please restart Orivane and try again.'
          : 'Could not connect. Check your internet and try again.'
      )
    } finally {
      setLoading(false)
    }
  }

  const onKey = (e: React.KeyboardEvent) => { if (e.key === 'Enter' && canSubmit) submit() }

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="fixed inset-0 z-[200] flex items-center justify-center"
      style={{ background: 'rgba(5,5,8,0.97)', backdropFilter: 'blur(12px)' }}
    >
      <motion.div
        initial={{ opacity: 0, y: 24, scale: 0.97 }}
        animate={{ opacity: 1, y: 0,  scale: 1    }}
        transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
        className="w-full max-w-sm mx-4"
      >
        {/* Logo */}
        <div className="flex flex-col items-center mb-8">
          <div
            className="w-12 h-12 rounded-2xl flex items-center justify-center mb-4"
            style={{
              background: 'linear-gradient(135deg, rgba(217,119,6,0.30) 0%, rgba(245,158,11,0.18) 100%)',
              border: '1px solid rgba(217,119,6,0.40)',
            }}
          >
            <span
              className="text-xl font-bold"
              style={{ background: 'linear-gradient(135deg, #FCD34D 0%, #D97706 100%)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}
            >
              O
            </span>
          </div>
          <h1 className="text-[22px] font-bold tracking-tight text-white/88">Orivane</h1>
          <p className="text-[13px] text-white/35 mt-1">Your personal intelligence engine</p>
        </div>

        {/* Card */}
        <div
          className="rounded-2xl overflow-hidden"
          style={{ background: 'rgba(255,255,255,0.030)', border: '1px solid rgba(255,255,255,0.08)' }}
        >
          {/* Tab switcher */}
          <div className="flex" style={{ borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
            {(['login', 'register'] as const).map(t => (
              <button
                key={t}
                onClick={() => { setTab(t); setError('') }}
                className="flex-1 py-3.5 text-[13px] font-medium transition-colors relative"
                style={{ color: tab === t ? 'rgba(255,255,255,0.82)' : 'rgba(255,255,255,0.28)' }}
              >
                {t === 'login' ? 'Sign in' : 'Create account'}
                {tab === t && (
                  <motion.div
                    layoutId="auth-tab-indicator"
                    className="absolute bottom-0 left-4 right-4 h-[2px] rounded-full"
                    style={{ background: AMBER }}
                    transition={{ duration: 0.22 }}
                  />
                )}
              </button>
            ))}
          </div>

          <div className="px-6 py-6 space-y-4">
            {/* Username */}
            <div>
              <label className="block text-[11px] text-white/35 mb-1.5">Username</label>
              <input
                type="text"
                value={username}
                onChange={e => setUsername(e.target.value)}
                onKeyDown={onKey}
                placeholder="yourname"
                autoComplete="username"
                className="w-full bg-white/[0.05] border border-white/[0.08] rounded-xl px-4 py-3 text-[14px] text-white/80 placeholder-white/20 outline-none transition-colors"
                style={{ caretColor: AMBER }}
                onFocus={e  => e.currentTarget.style.borderColor = 'rgba(217,119,6,0.5)'}
                onBlur={e   => e.currentTarget.style.borderColor = 'rgba(255,255,255,0.08)'}
              />
              <p className="text-[10px] text-white/18 mt-1">Letters, numbers, spaces, _ . - only.</p>
            </div>

            {/* Password */}
            <div>
              <label className="block text-[11px] text-white/35 mb-1.5">Password</label>
              <div className="relative">
                <input
                  type={showPw ? 'text' : 'password'}
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  onKeyDown={onKey}
                  placeholder="••••••••"
                  autoComplete={tab === 'register' ? 'new-password' : 'current-password'}
                  className="w-full bg-white/[0.05] border border-white/[0.08] rounded-xl px-4 py-3 pr-12 text-[14px] text-white/80 placeholder-white/20 outline-none transition-colors"
                  style={{ caretColor: AMBER }}
                  onFocus={e => e.currentTarget.style.borderColor = 'rgba(217,119,6,0.5)'}
                  onBlur={e  => e.currentTarget.style.borderColor = 'rgba(255,255,255,0.08)'}
                />
                <button
                  type="button"
                  onClick={() => setShowPw(p => !p)}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-white/25 hover:text-white/50 transition-colors"
                >
                  {showPw ? <EyeOff size={15} /> : <Eye size={15} />}
                </button>
              </div>
            </div>

            {/* Error */}
            <AnimatePresence>
              {error && (
                <motion.div
                  initial={{ opacity: 0, y: -6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  className="flex items-center gap-2 px-3 py-2.5 rounded-xl text-[12px] text-red-400/80"
                  style={{ background: 'rgba(248,113,113,0.08)', border: '1px solid rgba(248,113,113,0.15)' }}
                >
                  <AlertCircle size={12} className="flex-shrink-0" />
                  {error}
                </motion.div>
              )}
            </AnimatePresence>

            {/* Submit */}
            <motion.button
              onClick={submit}
              disabled={!canSubmit || loading}
              whileTap={{ scale: 0.98 }}
              className="w-full py-3 rounded-xl text-[14px] font-semibold flex items-center justify-center gap-2 transition-opacity disabled:opacity-40"
              style={{ background: AMBER, color: '#fff' }}
            >
              {loading && <Loader2 size={15} className="animate-spin" />}
              {loading
                ? (tab === 'register' ? 'Creating account…' : 'Signing in…')
                : (tab === 'register' ? 'Create account' : 'Sign in')}
            </motion.button>

            {/* Hint */}
            <p className="text-[11px] text-white/20 text-center leading-relaxed">
              {tab === 'register'
                ? 'Your account syncs all your reflections across every device you sign in on.'
                : 'Sign in to access your data from any device.'}
            </p>
          </div>
        </div>
      </motion.div>
    </motion.div>
  )
}
