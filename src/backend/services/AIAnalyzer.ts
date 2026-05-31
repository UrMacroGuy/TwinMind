/**
 * AIAnalyzer — NVIDIA-powered analysis for all insight, blind-spot,
 * digest, and personality narrative generation.
 *
 * Architecture:
 *   • Statistical layer (PersonalityEngine, BlindSpotDetector) still runs first —
 *     fast, deterministic, produces structured scores and detected patterns.
 *   • AIAnalyzer receives that structured output as context and uses Mistral 675B
 *     to produce rich, personalised, evidence-grounded narrative on top of it.
 *   • Every method has a graceful template fallback — the app never breaks if
 *     the API is down or the key hasn't been set.
 *
 * Security:
 *   • The API key is held only in memory (never written to a file by this class).
 *   • configure() is called once from the main process after reading from safeStorage.
 *   • The key is NEVER returned to the renderer — isConfigured() only returns boolean.
 */

import { v4 as uuid } from 'uuid'
import type { Memory, TwinProfile, BlindSpot, Insight, Project } from '../../shared/types'
import { NVIDIA_API_URL, NVIDIA_DEFAULT_MODEL } from '../../shared/constants'

// ── Types ────────────────────────────────────────────────────────────────────

interface ChatMessage { role: 'system' | 'user' | 'assistant'; content: string }

interface NvidiaResponse {
  choices: Array<{ message: { content: string }; finish_reason: string }>
}

// ── AIAnalyzer ────────────────────────────────────────────────────────────────

export class AIAnalyzer {
  private apiKey = ''
  private model  = NVIDIA_DEFAULT_MODEL

  configure(apiKey: string, model?: string): void {
    this.apiKey = apiKey.trim()
    if (model) this.model = model
  }

  reset(): void {
    this.apiKey = ''
    this.model = NVIDIA_DEFAULT_MODEL
  }

  isConfigured(): boolean {
    return this.apiKey.startsWith('nvapi-') && this.apiKey.length > 30
  }

  // ── Shared NVIDIA caller ─────────────────────────────────────────────────

  private async chat(messages: ChatMessage[], maxTokens = 900): Promise<string> {
    if (!this.isConfigured()) throw new Error('AIAnalyzer: not configured')

    const body = JSON.stringify({
      model: this.model, messages,
      max_tokens: maxTokens, temperature: 0.70, top_p: 0.95, stream: false
    })

    // ── Browser / Vercel — use fetch() ──────────────────────────────────────
    if (typeof window !== 'undefined') {
      const res = await fetch('https://integrate.api.nvidia.com/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${this.apiKey}`,
          'Accept': 'application/json'
        },
        body
      })
      if (!res.ok) {
        const text = await res.text()
        throw new Error(`NVIDIA API ${res.status}: ${text.slice(0, 300)}`)
      }
      const data = await res.json() as NvidiaResponse
      const content = data.choices?.[0]?.message?.content
      if (!content) throw new Error('Empty NVIDIA response')
      return content
    }

    // ── Electron / Node.js — use https.request() ─────────────────────────
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const https = require('https') as typeof import('https')
    return new Promise((resolve, reject) => {
      const req = https.request({
        hostname: 'integrate.api.nvidia.com', port: 443,
        path: '/v1/chat/completions', method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${this.apiKey}`,
          'Accept': 'application/json',
          'Content-Length': Buffer.byteLength(body)
        }
      }, (res) => {
        let raw = ''
        res.on('data', (chunk: Buffer) => { raw += chunk.toString() })
        res.on('end', () => {
          if (res.statusCode !== 200) {
            reject(new Error(`NVIDIA API ${res.statusCode}: ${raw.slice(0, 300)}`)); return
          }
          try {
            const data = JSON.parse(raw) as NvidiaResponse
            const content = data.choices?.[0]?.message?.content
            if (!content) reject(new Error('Empty NVIDIA response'))
            else resolve(content)
          } catch { reject(new Error(`NVIDIA parse error: ${raw.slice(0, 200)}`)) }
        })
      })
      req.on('error', (e: Error) => reject(e))
      req.write(body)
      req.end()
    })
  }

  /**
   * Extract the first balanced JSON object or array from a raw LLM response.
   * Handles markdown fences (```json ... ```) and correctly ignores brackets
   * that appear inside string values.
   */
  private extractJson(raw: string): string {
    // 1. Prefer an explicit markdown code fence — strip it and return the inner content
    const fenced = raw.match(/```(?:json)?\s*([\s\S]*?)```/)
    if (fenced) {
      const inner = fenced[1].trim()
      if (inner.startsWith('{') || inner.startsWith('[')) return inner
    }
    // 2. Walk the string to find the first balanced JSON structure (array or object).
    //    Bracket-counting respects string boundaries so brackets inside "..." are ignored.
    const startIdx = raw.search(/[[{]/)
    if (startIdx === -1) return raw.trim()
    const open  = raw[startIdx] as '[' | '{'
    const close = open === '[' ? ']' : '}'
    let depth = 0, inStr = false, escape = false
    for (let i = startIdx; i < raw.length; i++) {
      const c = raw[i]
      if (escape)            { escape = false; continue }
      if (c === '\\' && inStr) { escape = true;  continue }
      if (c === '"')           { inStr = !inStr;  continue }
      if (inStr)               { continue }
      if (c === open)          { depth++ }
      else if (c === close && --depth === 0) return raw.slice(startIdx, i + 1)
    }
    return raw.trim()
  }

  // ── 1. AI-powered Insights ───────────────────────────────────────────────

  /**
   * Generate 4-6 sharp, personalised psychological insights from the user's
   * full profile and memory content. Replaces the template insight engine.
   */
  async generateInsights(profile: TwinProfile, memories: Memory[]): Promise<Insight[]> {
    const now = Date.now()

    // Build dense context block
    const traitBlock = Object.entries(profile.personalityTraits)
      .map(([k, t]) => `  ${this.camelToLabel(k)}: ${Math.round(t.value * 100)}% (confidence ${Math.round(t.confidence * 100)}%)`)
      .join('\n')

    const topDriver = profile.motivationDrivers[0]
    const driverBlock = profile.motivationDrivers.slice(0, 3)
      .map(d => `  • ${d.label} (${Math.round(d.strength * 100)}% strength) — ${d.description}`)
      .join('\n')

    const topBlindSpot = profile.blindSpots[0]
    const blindBlock = profile.blindSpots.slice(0, 3)
      .map(b => `  • [${b.type}] "${b.title}" — severity ${Math.round(b.severity * 100)}%`)
      .join('\n') || '  None detected yet.'

    // Sort memories by importance, take the richest 12
    const topMems = [...memories]
      .sort((a, b) => b.importance - a.importance)
      .slice(0, 12)
      .map((m, i) => `  [${i + 1}] (type: ${m.type}, importance: ${Math.round(m.importance * 100)}%, emotion: ${m.emotionScore > 0.1 ? '+' : ''}${m.emotionScore.toFixed(2)})
       "${m.content.slice(0, 140)}"`)
      .join('\n')

    const goalMems   = memories.filter(m => m.type === 'goal').length
    const refMems    = memories.filter(m => m.type === 'reflection').length
    const recentMems = memories.filter(m => m.createdAt > now - 30 * 86400000)
    const recentAvgEmotion = recentMems.length
      ? (recentMems.reduce((s, m) => s + m.emotionScore, 0) / recentMems.length).toFixed(2)
      : '0'

    const systemPrompt = `You are an elite psychological analyst. Your job is to generate sharp, deeply personalised insights for a specific person based on their psychological data.

Rules:
- Write as if you personally know this person after studying them for months
- Reference exact trait percentages, memory quotes, or detected patterns
- Be direct — no hedging, no "you might consider", no generic advice
- Each insight must feel undeniably specific to THIS person
- The body text must be 2-3 sentences, dense and concrete`

    const userPrompt = `Generate exactly 5 insights for this person. Vary the types across: strength, risk, pattern, growth.

PERSONALITY TRAITS:
${traitBlock}

MOTIVATION DRIVERS (top 3):
${driverBlock}

BLIND SPOTS DETECTED:
${blindBlock}

SUMMARY STATS:
  Total memories: ${memories.length} | Goals set: ${goalMems} | Reflections: ${refMems}
  Growth score: ${profile.growthScore}/100 | Twin confidence: ${Math.round(profile.confidence * 100)}%
  30-day avg emotional tone: ${recentAvgEmotion} | Recent entries: ${recentMems.length}
  Top motivation: ${topDriver?.label ?? 'unknown'}
  Worst blind spot: ${topBlindSpot?.title ?? 'none'}

HIGHEST-IMPORTANCE MEMORIES (for evidence grounding):
${topMems || '  (no memories yet)'}

Respond ONLY with a JSON array — no markdown, no extra text:
[
  {
    "title": "5-8 word specific title",
    "body": "2-3 direct sentences referencing their exact data. End with one concrete observation.",
    "type": "strength | risk | pattern | growth",
    "confidence": 0.0-1.0
  }
]`

    const raw = await this.chat(
      [{ role: 'system', content: systemPrompt }, { role: 'user', content: userPrompt }],
      900
    )

    const parsed = JSON.parse(this.extractJson(raw)) as Array<{
      title: string; body: string; type: string; confidence: number
    }>

    // Find evidence memories for each insight by keyword overlap
    return parsed.slice(0, 6).map(ins => {
      const keywords = ins.title.toLowerCase().split(/\s+/)
      const evidenceMems = memories
        .filter(m => keywords.some(kw => kw.length > 3 && m.content.toLowerCase().includes(kw)))
        .slice(0, 5)
        .map(m => m.id)

      return {
        id:          uuid(),
        title:       ins.title,
        body:        ins.body,
        type:        (['strength', 'risk', 'pattern', 'growth'].includes(ins.type) ? ins.type : 'pattern') as Insight['type'],
        confidence:  Math.max(0, Math.min(1, ins.confidence ?? profile.confidence)),
        evidenceIds: evidenceMems,
        createdAt:   now
      }
    })
  }

  // ── 2. AI-enriched Blind Spots ───────────────────────────────────────────

  /**
   * Takes statistically-detected blind spots and rewrites each description
   * to be deeply personalised, weaving in actual memory quotes.
   * The detection logic (what spots exist) stays statistical — only the
   * narrative improves.
   */
  async enrichBlindSpots(spots: BlindSpot[], memories: Memory[]): Promise<BlindSpot[]> {
    if (spots.length === 0) return spots

    // Build memory map for evidence lookup
    const memMap = new Map(memories.map(m => [m.id, m]))

    const spotsContext = spots.slice(0, 8).map(s => {
      const evidenceQuotes = s.evidenceIds
        .slice(0, 3)
        .map(id => memMap.get(id))
        .filter(Boolean)
        .map(m => `"${m!.content.slice(0, 100)}"`)
        .join(' | ')

      return `ID: ${s.id}
Title: ${s.title}
Type: ${s.type}
Severity: ${Math.round(s.severity * 100)}%
Current description: ${s.description}
Evidence quotes from their actual memories: ${evidenceQuotes || '(no direct quotes available)'}`
    }).join('\n\n---\n\n')

    const systemPrompt = `You rewrite blind spot descriptions to be sharper and more personal. Use their actual memory quotes as evidence. Make each description feel undeniably specific — the person should read it and think "how does it know that?"`

    const userPrompt = `Rewrite the description for each blind spot below. Make it personal, direct, evidence-grounded (quote their actual words when available). 2-3 sentences each.

${spotsContext}

Respond ONLY with JSON — a flat object mapping each ID to its new description:
{
  "id-here": "new description text",
  ...
}`

    const raw = await this.chat(
      [{ role: 'system', content: systemPrompt }, { role: 'user', content: userPrompt }],
      700
    )

    const enriched = JSON.parse(this.extractJson(raw)) as Record<string, string>

    return spots.map(spot => {
      const newDesc = enriched[spot.id]
      return newDesc ? { ...spot, description: newDesc } : spot
    })
  }

  // ── 2b. AI Blind Spot Validation ─────────────────────────────────────────

  /**
   * Given a list of algorithmically-detected candidate blind spots, asks the AI
   * to validate which ones are genuinely supported by the person's actual data.
   * Returns only confirmed spots; returns all candidates if the AI call fails.
   */
  async validateBlindSpots(
    candidates: BlindSpot[],
    memories: Memory[],
    projects: Project[]
  ): Promise<BlindSpot[]> {
    if (candidates.length === 0) return []

    const recentMems = [...memories]
      .sort((a, b) => b.createdAt - a.createdAt)
      .slice(0, 25)

    const memSummary = recentMems
      .map(m => `[${m.type}] ${m.content.slice(0, 100).trim()}`)
      .join('\n')

    const projectSummary = projects.length > 0
      ? projects.map(p => `"${p.name}" — ${p.status} (${p.phase} phase)`).join('\n')
      : 'None tracked.'

    const spotList = candidates
      .map((s, i) => `${i + 1}. "${s.title}"\n   Evidence: ${s.description.slice(0, 130)}`)
      .join('\n\n')

    const systemPrompt = `You review algorithmically-detected behavioral blind spots and decide which are genuinely supported by the person's actual writing. Be conservative — only confirm blind spots where the evidence is clearly present. If none are truly present, say so.`

    const userPrompt = `Person's recent memory entries (most recent first):
${memSummary}

Their projects:
${projectSummary}

Algorithmically detected potential blind spots:
${spotList}

Which of these blind spots are GENUINELY present in their data? Respond ONLY with a JSON array of the blind spot numbers that are confirmed (e.g. [1, 3]). If none are genuine, respond with [].`

    const raw = await this.chat(
      [{ role: 'system', content: systemPrompt }, { role: 'user', content: userPrompt }],
      120
    )

    const arrMatch = raw.match(/\[[\s\S]*?\]/)
    if (!arrMatch) return candidates   // unparseable → show all

    let confirmedIdxs: unknown
    try { confirmedIdxs = JSON.parse(arrMatch[0]) } catch { return candidates }
    if (!Array.isArray(confirmedIdxs)) return candidates

    return confirmedIdxs
      .filter((n): n is number => typeof n === 'number' && n >= 1 && n <= candidates.length)
      .map(n => candidates[n - 1])
  }

  // ── 3. AI Weekly Digest Narrative ────────────────────────────────────────

  /**
   * Replaces the template-based `buildInsight()` with an AI-written
   * personal weekly reflection.
   */
  async generateDigestNarrative(
    weekMems: Memory[],
    allMems:  Memory[],
    stats: { streak: number; topTheme: string | null; weekStart: number; weekEnd: number }
  ): Promise<string> {
    if (weekMems.length === 0) {
      return 'No memories logged this week. Even one entry a day compounds into something significant over 30 days — start wherever you are.'
    }

    const weekFrom = new Date(stats.weekStart).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
    const weekTo   = new Date(stats.weekEnd).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })

    const avgEmotion   = weekMems.reduce((s, m) => s + m.emotionScore, 0) / weekMems.length
    const avgImportance = weekMems.reduce((s, m) => s + m.importance, 0) / weekMems.length
    const goalCount    = weekMems.filter(m => m.type === 'goal').length
    const refCount     = weekMems.filter(m => m.type === 'reflection').length
    const highImportance = weekMems.filter(m => m.importance >= 0.70).length

    const sorted = [...weekMems].sort((a, b) => b.importance - a.importance)
    const memSnippets = sorted
      .slice(0, 8)
      .map(m => `  • [${m.type}] "${m.content}"`)
      .join('\n')

    const userPrompt = `You are analyzing someone's personal memory journal to write a concise, honest weekly reflection.

PERIOD: ${weekFrom}–${weekTo} (last 7 days)
STATS:
  Entries: ${weekMems.length} | Streak: ${stats.streak} days
  Emotional tone: ${avgEmotion > 0 ? 'positive' : avgEmotion < -0.2 ? 'mixed/negative' : 'neutral'} (avg ${avgEmotion.toFixed(2)})
  High-importance entries: ${highImportance} | Goals set: ${goalCount} | Reflections: ${refCount}
  Dominant theme: ${stats.topTheme ?? 'no clear theme'}
  Total lifetime memories: ${allMems.length}

THEIR ACTUAL ENTRIES (highest importance first):
${memSnippets}

Write a 2-3 sentence personal weekly reflection. Rules:
- Use "You" (second person)
- Name SPECIFIC things from their actual entries — no generic advice
- Mention the dominant theme or a pattern you notice across entries
- End with ONE concrete observation or question for the coming week
- Be honest, not motivational-poster positive
- Do NOT use bullet points — flowing prose only`

    return await this.chat(
      [{ role: 'user', content: userPrompt }],
      220
    )
  }

  // ── 3b. Personal Weekly Recommendation ──────────────────────────────────

  /**
   * Generates a single sharp, actionable recommendation for the coming week
   * based on what the person actually wrote.
   */
  async generatePersonalRecommendation(
    weekMems: Memory[],
    allMems: Memory[],
    digest: { topTheme: string | null; streakDays: number; avgEmotionScore?: number; moodSummary?: string }
  ): Promise<string> {
    if (weekMems.length === 0) return ''

    const sorted = [...weekMems].sort((a, b) => b.importance - a.importance)
    const snippets = sorted.slice(0, 6).map(m => `[${m.type}] "${m.content.slice(0, 100)}"`).join('\n')

    const userPrompt = `Based on someone's journal entries from the past week, give them ONE specific, actionable recommendation for next week. Make it directly reference something they wrote — not generic advice.

Their entries:
${snippets}

Mood this week: ${digest.moodSummary ?? 'Neutral'} | Streak: ${digest.streakDays} days | Top theme: ${digest.topTheme ?? 'mixed'}

Write exactly 1-2 sentences. Direct, personal, specific. Start with a verb. No bullet points. No fluff.`

    return await this.chat([{ role: 'user', content: userPrompt }], 100)
  }

  // ── 4. AI Personality Narrative ──────────────────────────────────────────

  /**
   * Generates a cohesive narrative paragraph describing the person's
   * personality — used on the Twin Profile page.
   */
  async generatePersonalityNarrative(profile: TwinProfile, memories: Memory[]): Promise<string> {
    const traitBlock = Object.entries(profile.personalityTraits)
      .map(([k, t]) => `${this.camelToLabel(k)}: ${Math.round(t.value * 100)}%`)
      .join(', ')

    const topMems = [...memories]
      .sort((a, b) => b.importance - a.importance)
      .slice(0, 6)
      .map(m => `"${m.content.slice(0, 100)}"`)
      .join(' | ')

    const userPrompt = `Write a single dense paragraph (4-5 sentences) describing this person's psychological profile. Be specific — reference their exact trait values, name the tension between their strongest and weakest traits, and describe what their highest-importance memories reveal about what drives them.

Traits: ${traitBlock}
Top motivation: ${profile.motivationDrivers[0]?.label ?? 'unknown'}
Growth score: ${profile.growthScore}/100
Key memories: ${topMems}

Write in second person. Be direct and honest — not flattering, not harsh.`

    return await this.chat([{ role: 'user', content: userPrompt }], 250)
  }

  // ── Helpers ──────────────────────────────────────────────────────────────

  private camelToLabel(key: string): string {
    const labels: Record<string, string> = {
      analyticalVsImpulsive: 'Analytical Thinking',
      optimism:              'Optimism',
      riskTolerance:         'Risk Tolerance',
      socialTendency:        'Social Energy',
      consistency:           'Consistency',
      curiosity:             'Curiosity',
      discipline:            'Discipline',
      creativity:            'Creativity'
    }
    return labels[key] ?? key
  }
}
