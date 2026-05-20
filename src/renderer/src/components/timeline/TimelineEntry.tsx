import { motion } from 'framer-motion'
import { Milestone, TrendingUp, Repeat, FolderOpen, Lightbulb } from 'lucide-react'
import Badge from '@components/ui/Badge'
import type { TimelineEntry as TEntry } from '../../../../shared/types'

const TYPE_CONFIG = {
  milestone: { icon: Milestone, color: 'text-purple-400', dot: 'bg-purple-400' },
  shift: { icon: TrendingUp, color: 'text-blue-400', dot: 'bg-blue-400' },
  habit: { icon: Repeat, color: 'text-green-400', dot: 'bg-green-400' },
  project: { icon: FolderOpen, color: 'text-orange-400', dot: 'bg-orange-400' },
  belief: { icon: Lightbulb, color: 'text-yellow-400', dot: 'bg-yellow-400' },
  growth: { icon: TrendingUp, color: 'text-cyan-400', dot: 'bg-cyan-400' }
}

interface TimelineEntryProps {
  entry: TEntry
  index: number
  isLast?: boolean
}

export default function TimelineEntry({ entry, index, isLast = false }: TimelineEntryProps) {
  const config = TYPE_CONFIG[entry.type] ?? TYPE_CONFIG.milestone
  const Icon = config.icon

  return (
    <motion.div
      className="flex gap-4"
      initial={{ opacity: 0, x: -12 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ duration: 0.3, delay: index * 0.06 }}
    >
      {/* Timeline spine */}
      <div className="flex flex-col items-center">
        <div className={`w-2.5 h-2.5 rounded-full ${config.dot} ring-2 ring-bg-primary flex-shrink-0 mt-1`} />
        {!isLast && <div className="w-px flex-1 bg-border-primary mt-2" />}
      </div>

      {/* Content */}
      <div className="pb-6 flex-1 min-w-0">
        <div className="flex items-center gap-2 mb-1">
          <span className="text-xs font-mono text-text-muted">{entry.period}</span>
          <Badge variant="default">
            <Icon size={9} className={config.color} />
            {entry.type}
          </Badge>
        </div>
        <h4 className="text-sm font-medium text-text-primary mb-1">{entry.title}</h4>
        <p className="text-xs text-text-secondary leading-relaxed">{entry.description}</p>
        {entry.tags.length > 0 && (
          <div className="flex flex-wrap gap-1 mt-2">
            {entry.tags.map(t => <Badge key={t}>#{t}</Badge>)}
          </div>
        )}
        {entry.significance >= 0.8 && (
          <div className="mt-2 text-xs text-yellow-500/70 font-medium">★ High significance</div>
        )}
      </div>
    </motion.div>
  )
}
