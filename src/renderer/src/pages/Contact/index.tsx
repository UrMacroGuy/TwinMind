import { motion } from 'framer-motion'
import { ExternalLink, MessageSquare, Twitter, Instagram, Star, type LucideIcon } from 'lucide-react'

// ── Social link data ─────────────────────────────────────────────────────────

interface SocialLink {
  id:          string
  label:       string
  handle:      string
  description: string
  url:         string
  icon:        LucideIcon
  accent:      string
  accentBg:    string
}

const LINKS: SocialLink[] = [
  {
    id:          'x',
    label:       'X (Twitter)',
    handle:      '@OrivaneOfficial',
    description: 'Announcements, updates, and psychology of growth.',
    url:         'https://x.com/OrivaneOfficial',
    icon:        Twitter,
    accent:      'rgba(255,255,255,0.75)',
    accentBg:    'rgba(255,255,255,0.06)',
  },
  {
    id:          'instagram',
    label:       'Instagram',
    handle:      '@orivane.official',
    description: 'Visual stories, reflections, and the human side of intelligence.',
    url:         'https://www.instagram.com/orivane.official/',
    icon:        Instagram,
    accent:      'rgba(249,115,22,0.9)',
    accentBg:    'rgba(249,115,22,0.08)',
  },
]

// ── Card ─────────────────────────────────────────────────────────────────────

function SocialCard({ link, index }: { link: SocialLink; index: number }) {
  const Icon = link.icon

  const handleOpen = () => {
    const shellApi = typeof window !== 'undefined'
      ? (window as unknown as { api?: { shell?: { openExternal?: (url: string) => void } } }).api?.shell
      : undefined

    if (shellApi?.openExternal) {
      shellApi.openExternal(link.url)
    } else {
      window.open(link.url, '_blank', 'noopener,noreferrer')
    }
  }

  return (
    <motion.button
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.1 + index * 0.07, duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
      onClick={handleOpen}
      whileHover={{ y: -3, scale: 1.015 }}
      whileTap={{ scale: 0.98 }}
      className="group relative w-full text-left p-5 rounded-2xl transition-all duration-200 overflow-hidden"
      style={{
        background: 'rgba(255,255,255,0.025)',
        border:     '1px solid rgba(255,255,255,0.07)',
      }}
    >
      {/* Hover bg */}
      <div
        className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none rounded-2xl"
        style={{ background: link.accentBg }}
      />

      {/* Top row */}
      <div className="relative flex items-start justify-between gap-3">
        <div className="flex items-start gap-3.5">
          {/* Icon circle */}
          <div
            className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 transition-all duration-200"
            style={{
              background: link.accentBg,
              border:     `1px solid ${link.accent.replace('0.9', '0.2')}`,
              color:      link.accent,
            }}
          >
            <Icon size={17} />
          </div>

          <div>
            <div className="flex items-center gap-2 mb-0.5">
              <span className="text-[14px] font-semibold" style={{ color: 'rgba(255,255,255,0.82)' }}>
                {link.label}
              </span>
            </div>
            <span className="text-[12px]" style={{ color: link.accent }}>
              {link.handle}
            </span>
          </div>
        </div>

        {/* External link */}
        <div
          className="w-7 h-7 rounded-lg flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-200 flex-shrink-0 mt-0.5"
          style={{ background: 'rgba(255,255,255,0.06)', color: 'rgba(255,255,255,0.5)' }}
        >
          <ExternalLink size={12} />
        </div>
      </div>

      {/* Description */}
      <p className="relative mt-3 text-[12px] leading-relaxed" style={{ color: 'rgba(255,255,255,0.35)' }}>
        {link.description}
      </p>
    </motion.button>
  )
}

// ── Main page ────────────────────────────────────────────────────────────────

export default function Contact() {
  return (
    <div className="h-full overflow-y-auto scrollbar-none">
      <div className="max-w-2xl mx-auto px-6 py-10">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
          className="mb-10"
        >
          <div className="flex items-center gap-2 mb-4">
            <div
              className="w-8 h-8 rounded-xl flex items-center justify-center"
              style={{ background: 'rgba(217,119,6,0.12)', border: '1px solid rgba(217,119,6,0.2)' }}
            >
              <MessageSquare size={14} className="text-amber-400" />
            </div>
            <span className="text-[12px] font-medium tracking-widest uppercase" style={{ color: 'rgba(217,119,6,0.8)' }}>
              Community
            </span>
          </div>

          <h1 className="text-[28px] font-bold tracking-tight mb-3" style={{ color: 'rgba(255,255,255,0.88)' }}>
            Connect with us
          </h1>
          <p className="text-[14px] leading-relaxed" style={{ color: 'rgba(255,255,255,0.38)' }}>
            Orivane is built in public. Follow along, share feedback, and be part of the community shaping the future of personal intelligence.
          </p>
        </motion.div>

        {/* Cards grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mb-10">
          {LINKS.map((link, i) => (
            <SocialCard key={link.id} link={link} index={i} />
          ))}
        </div>

        {/* Support note */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.55, duration: 0.5 }}
          className="p-5 rounded-2xl"
          style={{ background: 'rgba(217,119,6,0.06)', border: '1px solid rgba(217,119,6,0.12)' }}
        >
          <div className="flex items-start gap-3">
            <Star size={15} className="text-amber-400 mt-0.5 flex-shrink-0" />
            <div>
              <p className="text-[13px] font-medium mb-1" style={{ color: 'rgba(255,255,255,0.75)' }}>
                Have feedback or feature requests?
              </p>
              <p className="text-[12px] leading-relaxed" style={{ color: 'rgba(255,255,255,0.35)' }}>
                The best place to reach us is X or Instagram. We read every message and most features in Orivane were shaped by real user conversations. Your input matters.
              </p>
            </div>
          </div>
        </motion.div>
      </div>
    </div>
  )
}
