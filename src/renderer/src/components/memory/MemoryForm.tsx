import { useState, FormEvent } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Input, Textarea } from '@components/ui/Input'
import Button from '@components/ui/Button'
import { useMemoryStore } from '@store/memoryStore'
import { useTwinStore } from '@store/twinStore'
import { useToast } from '@store/toastStore'
import { useSettingsStore } from '@store/settingsStore'
import type { CreateMemoryInput, MemoryType } from '../../../../shared/types'
import { MEMORY_TYPES } from '../../../../shared/constants'

const EMOTION_LABELS = [
  { value: -1,   label: '😞 Very Low' },
  { value: -0.5, label: '😕 Low' },
  { value: 0,    label: '😐 Neutral' },
  { value: 0.5,  label: '🙂 Good' },
  { value: 1,    label: '😊 Great' }
]

interface MemoryFormProps {
  onSaved?: () => void
  initialType?: MemoryType
}

export default function MemoryForm({ onSaved, initialType }: MemoryFormProps) {
  const { addMemory, loadMemories } = useMemoryStore()
  const { recompute } = useTwinStore()
  const toast = useToast()
  const settings = useSettingsStore()

  const [content, setContent]       = useState('')
  const [type, setType]             = useState<MemoryType>(initialType ?? settings.defaultMemoryType)
  const [importance, setImportance] = useState(settings.defaultImportance)
  const [emotionScore, setEmotionScore] = useState(0)
  const [tagInput, setTagInput]     = useState('')
  const [tags, setTags]             = useState<string[]>([])
  const [saving, setSaving]         = useState(false)
  const [error, setError]           = useState('')
  const [saved, setSaved]           = useState(false)

  const addTag = () => {
    const t = tagInput.trim().toLowerCase()
    if (t && !tags.includes(t)) setTags(prev => [...prev, t])
    setTagInput('')
  }

  const removeTag = (tag: string) => setTags(prev => prev.filter(t => t !== tag))

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    if (!content.trim()) { setError('Memory content is required.'); return }

    setSaving(true)
    setError('')
    try {
      const input: CreateMemoryInput = {
        content: content.trim(),
        type,
        importance,
        emotionScore,
        tags: tags.length ? tags : [],
        source: 'manual'
      }
      await addMemory(input)
      try { await loadMemories() } catch { /* non-critical — memory was already saved */ }
      if (settings.recomputeOnSave) recompute()
      setSaved(true)
      toast.success('Memory saved')
      setTimeout(() => onSaved?.(), 400)
    } catch (err) {
      console.error('[TwinMind] Memory save failed:', err)
      const msg = err instanceof Error ? err.message : 'Failed to save. Please try again.'
      toast.error(msg)
      setError(msg)
    } finally {
      setSaving(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {/* Type selector */}
      <div className="flex flex-col gap-2">
        <label className="text-[11px] text-white/35 font-medium">Type</label>
        <div className="flex flex-wrap gap-1.5">
          {MEMORY_TYPES.map((t, i) => (
            <motion.button
              key={t}
              type="button"
              onClick={() => setType(t as MemoryType)}
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.025, duration: 0.2 }}
              whileHover={{ scale: 1.04, y: -1 }}
              whileTap={{ scale: 0.93 }}
              className={`
                relative px-2.5 py-1 text-[11px] rounded-md border transition-all duration-150 overflow-hidden
                ${type === t
                  ? 'bg-white/[0.10] border-white/[0.20] text-white/80'
                  : 'bg-white/[0.03] border-white/[0.06] text-white/32 hover:text-white/55 hover:border-white/[0.10]'
                }
              `}
            >
              {/* Active shimmer */}
              {type === t && (
                <motion.div
                  className="absolute inset-0 bg-white/[0.06]"
                  initial={{ x: '-100%' }}
                  animate={{ x: '100%' }}
                  transition={{ duration: 0.4 }}
                />
              )}
              <span className="relative z-10">{t.replace('_', ' ')}</span>
            </motion.button>
          ))}
        </div>
      </div>

      {/* Content */}
      <Textarea
        label="What's on your mind?"
        value={content}
        onChange={e => setContent(e.target.value)}
        rows={5}
        placeholder="Describe a decision, thought, goal, habit, or reflection…"
        error={error}
      />

      {/* Importance */}
      <div className="flex flex-col gap-2">
        <div className="flex justify-between items-center">
          <label className="text-[11px] text-white/35 font-medium">Importance</label>
          <motion.span
            key={Math.round(importance * 100)}
            initial={{ scale: 0.85, opacity: 0.5 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ duration: 0.15 }}
            className="text-[11px] font-mono text-white/45"
          >
            {Math.round(importance * 100)}%
          </motion.span>
        </div>
        <div className="relative">
          <input
            type="range" min="0" max="1" step="0.05"
            value={importance}
            onChange={e => setImportance(parseFloat(e.target.value))}
            className="w-full accent-white/60 h-[3px] rounded-full appearance-none bg-white/[0.08] cursor-pointer"
            style={{
              background: `linear-gradient(to right, rgba(255,255,255,0.45) ${importance * 100}%, rgba(255,255,255,0.07) ${importance * 100}%)`
            }}
          />
        </div>
      </div>

      {/* Emotion */}
      <div className="flex flex-col gap-2">
        <label className="text-[11px] text-white/35 font-medium">Emotional Tone</label>
        <div className="flex gap-1.5">
          {EMOTION_LABELS.map(({ value, label }, i) => (
            <motion.button
              key={value}
              type="button"
              onClick={() => setEmotionScore(value)}
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.04 }}
              whileHover={{ scale: 1.05, y: -1 }}
              whileTap={{ scale: 0.92 }}
              className={`
                flex-1 py-1.5 text-[10px] rounded-lg border transition-all duration-150
                ${emotionScore === value
                  ? value > 0
                    ? 'bg-emerald-950/50 border-emerald-900/50 text-emerald-400/80'
                    : value < 0
                    ? 'bg-red-950/50 border-red-900/50 text-red-400/80'
                    : 'bg-white/[0.09] border-white/[0.18] text-white/72'
                  : 'bg-white/[0.02] border-white/[0.05] text-white/28 hover:text-white/48'
                }
              `}
            >
              {label}
            </motion.button>
          ))}
        </div>
      </div>

      {/* Tags */}
      <div className="flex flex-col gap-2">
        <label className="text-[11px] text-white/35 font-medium">Tags</label>
        <div className="flex gap-2">
          <Input
            value={tagInput}
            onChange={e => setTagInput(e.target.value)}
            onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); addTag() } }}
            placeholder="Type and press Enter…"
            className="flex-1"
          />
          <motion.button
            type="button"
            onClick={addTag}
            whileHover={{ scale: 1.04 }}
            whileTap={{ scale: 0.94 }}
            className="px-3 py-1.5 text-[11px] text-white/38 border border-white/[0.06] rounded-lg hover:text-white/58 hover:border-white/[0.10] hover:bg-white/[0.03] transition-all"
          >
            Add
          </motion.button>
        </div>
        <AnimatePresence>
          {tags.length > 0 && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="flex flex-wrap gap-1.5"
            >
              {tags.map((tag, i) => (
                <motion.span
                  key={tag}
                  initial={{ opacity: 0, scale: 0.8, y: 4 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.8, y: -4 }}
                  transition={{ duration: 0.18, delay: i * 0.03 }}
                  className="inline-flex items-center gap-1 px-2 py-0.5 bg-white/[0.04] border border-white/[0.07] rounded-md text-[11px] text-white/48"
                >
                  #{tag}
                  <button
                    type="button"
                    onClick={() => removeTag(tag)}
                    className="text-white/28 hover:text-white/65 transition-colors ml-0.5 leading-none"
                  >
                    ×
                  </button>
                </motion.span>
              ))}
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Submit */}
      <div className="flex justify-end pt-1">
        <AnimatePresence mode="wait">
          {saved ? (
            <motion.div
              key="saved"
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0 }}
              className="flex items-center gap-2 px-4 py-2 text-[12px] text-emerald-400/80"
            >
              <motion.div
                initial={{ pathLength: 0 }}
                animate={{ pathLength: 1 }}
              >
                ✓
              </motion.div>
              Saved!
            </motion.div>
          ) : (
            <motion.div key="btn" initial={{ opacity: 1 }} exit={{ opacity: 0 }}>
              <Button type="submit" variant="primary" loading={saving}>
                Save Memory
              </Button>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </form>
  )
}
