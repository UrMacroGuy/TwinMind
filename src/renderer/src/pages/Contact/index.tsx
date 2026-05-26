import { motion } from 'framer-motion'
import { ExternalLink, MessageSquare, Twitter, Instagram, Linkedin, Star } from 'lucide-react'

// ── Social link data ─────────────────────────────────────────────────────────

interface SocialLink {
  id:          string
  label:       string
  handle:      string
  description: string
  url:         string
  icon:        React.FC<{ size?: number; className?: string }>
  accent:      string
  accentBg:    string
}

// Reddit icon (not in lucide, use a simple SVG)
function RedditIcon({ size = 18, className = '' }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" className={className}>
      <path d="M12 0A12 12 0 0 0 0 12a12 12 0 0 0 12 12 12 12 0 0 0 12-12A12 12 0 0 0 12 0zm5.01 4.744c.688 0 1.25.561 1.25 1.249a1.25 1.25 0 0 1-2.498.056l-2.597-.547-.8 3.747c1.824.07 3.48.632 4.674 1.488.308-.309.73-.491 1.207-.491.968 0 1.754.786 1.754 1.754 0 .716-.435 1.333-1.01 1.614a3.111 3.111 0 0 1 .042.52c0 2.694-3.13 4.87-7.004 4.87-3.874 0-7.004-2.176-7.004-4.87 0-.183.015-.366.043-.534A1.748 1.748 0 0 1 4.028 12c0-.968.786-1.754 1.754-1.754.463 0 .898.196 1.207.49 1.207-.883 2.878-1.43 4.744-1.487l.885-4.182a.342.342 0 0 1 .14-.197.35.35 0 0 1 .238-.042l2.906.617a1.214 1.214 0 0 1 1.108-.701zM9.25 12C8.561 12 8 12.562 8 13.25c0 .687.561 1.248 1.25 1.248.687 0 1.248-.561 1.248-1.249 0-.688-.561-1.249-1.249-1.249zm5.5 0c-.687 0-1.248.561-1.248 1.25 0 .687.561 1.248 1.249 1.248.688 0 1.249-.561 1.249-1.249 0-.687-.562-1.249-1.25-1.249zm-5.466 3.99a.327.327 0 0 0-.231.094.33.33 0 0 0 0 .463c.842.842 2.484.913 2.961.913.477 0 2.105-.056 2.961-.913a.361.361 0 0 0 .029-.463.33.33 0 0 0-.464 0c-.547.533-1.684.73-2.512.73-.828 0-1.979-.196-2.512-.73a.326.326 0 0 0-.232-.095z" />
    </svg>
  )
}

function ProductHuntIcon({ size = 18, className = '' }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" className={className}>
      <path d="M13.604 8.4h-3.405V12h3.405c.995 0 1.801-.806 1.801-1.8 0-.995-.806-1.8-1.801-1.8zM12 0C5.373 0 0 5.372 0 12c0 6.627 5.373 12 12 12 6.628 0 12-5.373 12-12 0-6.628-5.372-12-12-12zm1.604 13.799H10.2v3.6H8.4V6.6h5.204c1.96 0 3.54 1.58 3.54 3.54 0 1.96-1.58 3.659-3.54 3.659z"/>
    </svg>
  )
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
  {
    id:          'reddit',
    label:       'Reddit',
    handle:      'u/Helpful-Wealth-500',
    description: 'Community discussions, feedback, and early conversations.',
    url:         'https://www.reddit.com/user/Helpful-Wealth-500/',
    icon:        RedditIcon,
    accent:      'rgba(255,86,0,0.9)',
    accentBg:    'rgba(255,86,0,0.08)',
  },
  {
    id:          'linkedin',
    label:       'LinkedIn',
    handle:      'Orivane Cognitive Intelligence',
    description: 'Professional updates and thought leadership.',
    url:         'https://www.linkedin.com/in/orivane-cognitive-intelligence-010a6a411/',
    icon:        Linkedin,
    accent:      'rgba(10,102,194,0.9)',
    accentBg:    'rgba(10,102,194,0.1)',
  },
  {
    id:          'producthunt',
    label:       'Product Hunt',
    handle:      '@orivanee',
    description: 'Support us, leave feedback, and follow our launch.',
    url:         'https://www.producthunt.com/@orivanee',
    icon:        ProductHuntIcon,
    accent:      'rgba(218,90,41,0.9)',
    accentBg:    'rgba(218,90,41,0.08)',
  },
]

// ── Card ─────────────────────────────────────────────────────────────────────

function SocialCard({ link, index }: { link: SocialLink; index: number }) {
  const Icon = link.icon

  const handleOpen = () => {
    if (typeof window !== 'undefined' && window.api?.shell?.openExternal) {
      window.api.shell.openExternal(link.url)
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
                The best place to reach us is Reddit or X. We read every message and most features in Orivane were shaped by real user conversations. Your input matters.
              </p>
            </div>
          </div>
        </motion.div>
      </div>
    </div>
  )
}
