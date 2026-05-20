import { useState } from 'react'
import { motion } from 'framer-motion'
import { Trash2, Star, Link, ChevronDown } from 'lucide-react'
import { formatDistanceToNow } from 'date-fns'
import type { Memory } from '../../../../shared/types'
import { useMemoryStore } from '@store/memoryStore'

const TYPE_CONFIG: Record<string, { color: string; bg: string }> = {
  journal:        { color: 'text-blue-400',    bg: 'bg-blue-950/40'    },
  goal:           { color: 'text-violet-400',  bg: 'bg-violet-950/40'  },
  decision:       { color: 'text-orange-400',  bg: 'bg-orange-950/40'  },
  reflection:     { color: 'text-teal-400',    bg: 'bg-teal-950/40'    },
  habit:          { color: 'text-emerald-400', bg: 'bg-emerald-950/40' },
  note:           { color: 'text-white/38',    bg: 'bg-white/[0.06]'   },
  project_update: { color: 'text-indigo-400',  bg: 'bg-indigo-950/40'  },
  chat:           { color: 'text-pink-400',    bg: 'bg-pink-950/40'    },
  upload:         { color: 'text-amber-400',   bg: 'bg-amber-950/40'   },
  conversation:   { color: 'text-cyan-400',    bg: 'bg-cyan-950/40'    }
}

interface MemoryCardProps {
  memory: Memory
  compact?: boolean
  index?: number
}

export default function MemoryCard({ memory, compact = false, index = 0 }: MemoryCardProps) {
  const [expanded, setExpanded] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const { deleteMemory } = useMemoryStore()

  const handleDelete = async (e: React.MouseEvent) => {
    e.stopPropagation()
    if (deleting) return
    setDeleting(true)
    await deleteMemory(memory.id)
  }

  const timeAgo = formatDistanceToNow(new Date(memory.createdAt), { addSuffix: true })
  const cfg = TYPE_CONFIG[memory.type] ?? { color: 'text-white/35', bg: 'bg-white/[0.05]' }
  const label = memory.type.replace('_', ' ')
  const isLong = memory.content.length > 220

  // ── Compact mode ─────────────────────────────────────────────────────────────
  if (compact) {
    return (
      <motion.div
        initial={{ opacity: 0, y: 6 }}
        animate={{ opacity: deleting ? 0 : 1, y: 0, scale: deleting ? 0.97 : 1 }}
        transition={{ duration: 0.2, delay: index * 0.03 }}
      >
        <div className="flex items-start gap-2.5 px-3 py-2.5 rounded-lg border border-white/[0.04] bg-white/[0.015] hover:bg-white/[0.025] transition-colors group">
          <span
            className={`text-[9px] font-semibold uppercase tracking-wide px-1.5 py-0.5 rounded flex-shrink-0 mt-0.5 ${cfg.bg} ${cfg.color}`}
          >
            {label}
          </span>
          <div className="flex-1 min-w-0">
            <p className="text-[12px] text-white/52 leading-relaxed line-clamp-2">
              {memory.content}
            </p>
            <span className="text-[10px] text-white/20 mt-0.5 block">{timeAgo}</span>
          </div>
        </div>
      </motion.div>
    )
  }

  // ── Full mode ─────────────────────────────────────────────────────────────────
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: deleting ? 0 : 1, y: 0, scale: deleting ? 0.97 : 1 }}
      exit={{ opacity: 0, scale: 0.97 }}
      transition={{ duration: 0.22, delay: Math.min(index * 0.03, 0.35) }}
    >
      <div className="group relative rounded-xl border border-white/[0.05] bg-white/[0.02] hover:bg-white/[0.03] hover:border-white/[0.07] transition-all duration-200 overflow-hidden">
        {/* Importance strip along bottom edge */}
        <motion.div
          className="absolute bottom-0 left-0 h-[1.5px] bg-white/[0.14] rounded-full"
          initial={{ width: 0 }}
          animate={{ width: `${memory.importance * 100}%` }}
          transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1], delay: 0.15 }}
        />

        <div className="p-4">
          {/* Header row */}
          <div className="flex items-start justify-between gap-3 mb-2.5">
            <div className="flex items-center gap-2 flex-wrap">
              <span className={`text-[9px] font-semibold uppercase tracking-wide px-1.5 py-0.5 rounded ${cfg.bg} ${cfg.color}`}>
                {label}
              </span>
              {memory.importance >= 0.8 && (
                <Star size={10} className="text-amber-400/65 fill-amber-400/65" />
              )}
              {memory.linkedMemoryIds.length > 0 && (
                <span className="flex items-center gap-0.5 text-[10px] text-white/22">
                  <Link size={9} />
                  {memory.linkedMemoryIds.length}
                </span>
              )}
            </div>

            <div className="flex items-center gap-2 flex-shrink-0">
              <span className="text-[10px] text-white/22 whitespace-nowrap">{timeAgo}</span>
              <button
                onClick={handleDelete}
                className="opacity-0 group-hover:opacity-100 transition-opacity p-0.5 rounded text-white/18 hover:text-red-400/70"
              >
                <Trash2 size={11} />
              </button>
            </div>
          </div>

          {/* Content */}
          <p className={`text-[12px] text-white/52 leading-relaxed ${!expanded && isLong ? 'line-clamp-3' : ''}`}>
            {memory.content}
          </p>

          {/* Expand / collapse */}
          {isLong && (
            <motion.button
              className="mt-1.5 flex items-center gap-1 text-[10px] text-white/20 hover:text-white/48 transition-colors"
              onClick={e => { e.stopPropagation(); setExpanded(v => !v) }}
              whileTap={{ scale: 0.95 }}
            >
              {expanded ? 'Show less' : 'Show more'}
              <motion.span
                animate={{ rotate: expanded ? 180 : 0 }}
                transition={{ type: 'spring', stiffness: 380, damping: 28 }}
                className="flex-shrink-0"
              >
                <ChevronDown size={9} />
              </motion.span>
            </motion.button>
          )}

          {/* Tags */}
          {memory.tags.length > 0 && (
            <div className="flex flex-wrap gap-1 mt-2.5 overflow-hidden max-h-12">
              {memory.tags.map(tag => (
                <span
                  key={tag}
                  className="text-[9px] text-white/22 bg-white/[0.04] border border-white/[0.05] px-1.5 py-0.5 rounded flex-shrink-0"
                >
                  #{tag}
                </span>
              ))}
            </div>
          )}
        </div>
      </div>
    </motion.div>
  )
}
