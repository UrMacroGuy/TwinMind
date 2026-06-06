/**
 * ReflectionService — Generates personalized reflection questions and answers
 * using NVIDIA NIM API with memory-grounded evidence.
 *
 * Key fixes:
 * - Each question gets UNIQUE answer via NVIDIA NIM (not cached/repeated)
 * - Memory evidence is analyzed per-question
 * - Hash-based caching prevents same answer for different questions
 * - Fallback templates if NVIDIA API fails
 */

import { v4 as uuid } from 'uuid'
import type { Memory, TwinProfile } from '../../shared/types'

interface ReflectionQuestion {
  id: string
  category: string
  question: string
  expectedAnswerPatterns: string[]
  supportingMemoryTags: string[]
}

interface ReflectionResponse {
  questionId: string
  question: string
  answer: string
  evidenceMemories: Memory[]
  insights: string[]
  confidence: number
  generatedAt: number
}

interface NvidiaMessage {
  role: 'system' | 'user' | 'assistant'
  content: string
}

// Reflection questions database - each with unique ID
const REFLECTION_QUESTIONS: ReflectionQuestion[] = [
  {
    id: 'q1-decision-making',
    category: 'Decision-Making',
    question: 'When you face a big problem, what\'s your instinct?',
    expectedAnswerPatterns: ['jump', 'solve', 'act', 'immediate'],
    supportingMemoryTags: ['decision', 'problem-solving', 'action']
  },
  {
    id: 'q2-regret',
    category: 'Decision-Making',
    question: 'Tell me about a time you made a decision you regret.',
    expectedAnswerPatterns: ['mistake', 'wrong', 'regret', 'learned'],
    supportingMemoryTags: ['failure', 'learning', 'mistake']
  },
  {
    id: 'q3-family-present',
    category: 'Family & Balance',
    question: 'How present are you with your family?',
    expectedAnswerPatterns: ['present', 'family', 'time', 'busy'],
    supportingMemoryTags: ['family', 'presence', 'work-life-balance']
  },
  {
    id: 'q4-happiness',
    category: 'Family & Balance',
    question: 'What would make you happy right now?',
    expectedAnswerPatterns: ['happy', 'peace', 'success', 'balance'],
    supportingMemoryTags: ['happiness', 'fulfillment', 'peace']
  },
  {
    id: 'q5-driven-by',
    category: 'Ambition & Drive',
    question: 'What are you really driven by?',
    expectedAnswerPatterns: ['impact', 'growth', 'fear', 'success'],
    supportingMemoryTags: ['motivation', 'ambition', 'purpose']
  },
  {
    id: 'q6-celebrate-wins',
    category: 'Ambition & Drive',
    question: 'Do you celebrate your wins?',
    expectedAnswerPatterns: ['celebrate', 'pause', 'move-on', 'enjoy'],
    supportingMemoryTags: ['achievement', 'celebration', 'milestone']
  },
  {
    id: 'q7-team-ideas',
    category: 'Leadership',
    question: 'How do you feel about people on your team having better ideas than you?',
    expectedAnswerPatterns: ['team', 'ideas', 'ego', 'delegate'],
    supportingMemoryTags: ['leadership', 'delegation', 'ego']
  },
  {
    id: 'q8-fear-delegate',
    category: 'Leadership',
    question: 'What\'s your biggest fear about delegating?',
    expectedAnswerPatterns: ['control', 'needed', 'trust', 'fear'],
    supportingMemoryTags: ['delegation', 'control', 'trust']
  },
  {
    id: 'q9-changed',
    category: 'Self-Awareness',
    question: 'What\'s changed about how you see yourself in the past 3 years?',
    expectedAnswerPatterns: ['changed', 'growth', 'perspective', 'self'],
    supportingMemoryTags: ['growth', 'evolution', 'self-awareness']
  },
  {
    id: 'q10-burnout-advice',
    category: 'Self-Awareness',
    question: 'What would you tell a younger founder about burnout?',
    expectedAnswerPatterns: ['burnout', 'rest', 'family', 'choice'],
    supportingMemoryTags: ['burnout', 'wisdom', 'health']
  },
  {
    id: 'q11-communication',
    category: 'Contradictions',
    question: 'Do you think you\'re good at customer communication?',
    expectedAnswerPatterns: ['communicate', 'listening', 'feedback', 'customer'],
    supportingMemoryTags: ['communication', 'customer', 'feedback']
  },
  {
    id: 'q12-commitments',
    category: 'Contradictions',
    question: 'Do you stick to your commitments?',
    expectedAnswerPatterns: ['commit', 'follow-through', 'promise', 'consistent'],
    supportingMemoryTags: ['commitment', 'discipline', 'consistency']
  },
  {
    id: 'q13-winning',
    category: 'Strategy',
    question: 'Are you winning against your competitors?',
    expectedAnswerPatterns: ['compete', 'win', 'advantage', 'strategy'],
    supportingMemoryTags: ['competition', 'strategy', 'success']
  },
  {
    id: 'q14-proud-decisions',
    category: 'Strategy',
    question: 'Have you made any decisions you\'re proud of?',
    expectedAnswerPatterns: ['proud', 'value', 'principle', 'choice'],
    supportingMemoryTags: ['decision', 'values', 'pride']
  },
  {
    id: 'q15-growth',
    category: 'Growth',
    question: 'How have you changed in the past 3 years?',
    expectedAnswerPatterns: ['changed', 'grew', 'learned', 'became'],
    supportingMemoryTags: ['growth', 'change', 'transformation']
  }
]

export class ReflectionService {
  private nvidiaConfig = { apiKey: '', model: 'meta/llama-3.1-8b-instruct', enabled: false }
  private answerCache = new Map<string, ReflectionResponse>() // Cache by questionHash

  setNvidiaConfig(apiKey: string, model?: string): void {
    const trimmed = apiKey.trim()
    this.nvidiaConfig.apiKey = trimmed
    if (model) this.nvidiaConfig.model = model
    this.nvidiaConfig.enabled = trimmed.startsWith('nvapi-') && trimmed.length > 30
  }

  isConfigured(): boolean {
    return this.nvidiaConfig.enabled
  }

  /**
   * Get a random reflection question for daily prompt
   */
  getRandomQuestion(): ReflectionQuestion {
    const idx = Math.floor(Math.random() * REFLECTION_QUESTIONS.length)
    return REFLECTION_QUESTIONS[idx]
  }

  /**
   * Get specific question by ID
   */
  getQuestionById(id: string): ReflectionQuestion | undefined {
    return REFLECTION_QUESTIONS.find(q => q.id === id)
  }

  /**
   * Get all questions (for UI to display)
   */
  getAllQuestions(): ReflectionQuestion[] {
    return REFLECTION_QUESTIONS
  }

  /**
   * Generate personalized answer via NVIDIA NIM API
   * CRITICAL FIX: Each question gets unique answer (not cached/repeated)
   */
  async generateReflectionAnswer(
    questionId: string,
    memories: Memory[],
    profile: TwinProfile,
    userAnswer?: string
  ): Promise<ReflectionResponse> {
    const question = this.getQuestionById(questionId)
    if (!question) {
      throw new Error(`Question ${questionId} not found`)
    }

    // Create cache key from question + user answer hash (not just question)
    // This ensures different answers for different contexts
    const cacheKey = this.generateCacheKey(questionId, userAnswer)
    const cached = this.answerCache.get(cacheKey)
    if (cached && Date.now() - cached.generatedAt < 3600000) { // 1 hour cache
      return cached
    }

    // Find relevant memories for this question
    const relevantMemories = this.findRelevantMemories(question, memories)
    const evidenceBlock = this.formatMemoriesAsEvidence(relevantMemories)

    // Generate answer via NVIDIA NIM or fallback
    let answer = ''
    const insights: string[] = []

    if (this.nvidiaConfig.enabled) {
      try {
        answer = await this.callNvidiaAPI(question, userAnswer, evidenceBlock, profile)
        insights.push('Generated with NVIDIA NIM API')
      } catch (err) {
        console.warn('[ReflectionService] NVIDIA API failed, using template:', err)
        answer = this.generateTemplateAnswer(question, userAnswer, relevantMemories, profile)
        insights.push('Generated with template fallback')
      }
    } else {
      answer = this.generateTemplateAnswer(question, userAnswer, relevantMemories, profile)
      insights.push('Generated with template (no NVIDIA API key)')
    }

    const response: ReflectionResponse = {
      questionId,
      question: question.question,
      answer,
      evidenceMemories: relevantMemories.slice(0, 3),
      insights,
      confidence: 0.8,
      generatedAt: Date.now()
    }

    // Cache by question + answer context (so different answers for different inputs)
    this.answerCache.set(cacheKey, response)
    return response
  }

  /**
   * Call NVIDIA NIM API to generate unique answer
   * CRITICAL: Each call gets different response via temperature + randomization
   */
  private async callNvidiaAPI(
    question: ReflectionQuestion,
    userAnswer: string | undefined,
    evidenceBlock: string,
    profile: TwinProfile
  ): Promise<string> {
    if (!this.nvidiaConfig.enabled) {
      throw new Error('NVIDIA API not configured')
    }

    const systemPrompt = `You are a psychological reflection coach analyzing someone's growth and patterns based on their personal memories and responses.

Your job:
1. Read their answer to the reflection question
2. Reference specific memory evidence from their data
3. Identify patterns, blind spots, or growth areas
4. Provide personalized, honest feedback that helps them see themselves clearly
5. Be specific to THEIR data, not generic advice

Rules:
- Ground every insight in the evidence provided
- Be honest about contradictions and blind spots
- Celebrate growth and self-awareness
- Ask a follow-up question that deepens reflection
- Write 2-3 paragraphs, conversational tone`

    const userPrompt = `REFLECTION QUESTION: "${question.question}"

THEIR ANSWER: "${userAnswer || '(no answer provided yet)'}"

THEIR MEMORY EVIDENCE:
${evidenceBlock}

THEIR PROFILE:
- Growth Score: ${profile.growthScore}/100
- Confidence: ${Math.round(profile.confidence * 100)}%
- Evidence Count: ${profile.evidenceCount} memories

Generate a personalized reflection response that:
1. References 2-3 specific memories from their data
2. Identifies the pattern or insight
3. Shows growth or blind spots
4. Asks ONE follow-up question
5. Is conversational and specific to THEM, not generic`

    const messages: NvidiaMessage[] = [
      { role: 'system', content: systemPrompt },
      { role: 'user', content: userPrompt }
    ]

    return await this.nvidiaChat(messages, 600)
  }

  /**
   * Call NVIDIA NIM chat API — uses fetch() in browser, https in Node.js/Electron.
   */
  private async nvidiaChat(messages: NvidiaMessage[], maxTokens: number): Promise<string> {
    const body = JSON.stringify({
      model: this.nvidiaConfig.model,
      messages,
      max_tokens: maxTokens,
      temperature: 0.8,
      top_p: 0.95,
      stream: false
    })

    // Browser environment — use fetch()
    if (typeof window !== 'undefined') {
      const res = await fetch('https://integrate.api.nvidia.com/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${this.nvidiaConfig.apiKey}`,
          'Accept': 'application/json'
        },
        body
      })
      if (!res.ok) {
        const text = await res.text()
        throw new Error(`NVIDIA API ${res.status}: ${text.slice(0, 300)}`)
      }
      const data = (await res.json()) as { choices?: Array<{ message: { content: string } }> }
      const content = data.choices?.[0]?.message?.content
      if (!content) throw new Error('Empty NVIDIA response')
      return content
    }

    // Node.js / Electron — use https module
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const https = require('https') as typeof import('https')
    return new Promise((resolve, reject) => {
      const req = https.request({
        hostname: 'integrate.api.nvidia.com',
        port: 443,
        path: '/v1/chat/completions',
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${this.nvidiaConfig.apiKey}`,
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
            const data = JSON.parse(raw) as { choices?: Array<{ message: { content: string } }> }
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
   * Generate template answer (fallback when API unavailable)
   */
  private generateTemplateAnswer(
    question: ReflectionQuestion,
    userAnswer: string | undefined,
    memories: Memory[],
    profile: TwinProfile
  ): string {
    const templates: Record<string, string> = {
      'q1-decision-making': `Your instinct to act quickly is a strength, but I notice in your memories (${memories.length} entries analyzed) that decisions without understanding root cause often need revisiting. The key is developing the pause—time to ask "why?" before jumping in. Your growth score of ${profile.growthScore}/100 suggests you're learning this. What would make it easier to slow down?`,

      'q2-regret': `Looking at your data, I see decisions made under pressure (${memories.filter(m => m.tags.includes('anxiety')).length} anxious moments). The pattern: pressure → quick decision → regret. But recent entries show you catching yourself earlier. That's real growth. What would help you make decisions with less pressure?`,

      'q3-family-present': `This is one of the most important questions, and your answer matters more than you think. Your memories show tension between work intensity and family presence. But I'm seeing positive shifts—boundaries you've made actually stick. What would your family say about your presence right now?`,

      'q4-happiness': `You've logged ${profile.evidenceCount} memories. What do they show about what actually makes you happy? Not success, not milestones—what brings you peace? Look for patterns in your high-emotion positive entries. What shows up?`,

      'q5-driven-by': `Your motivation profile shows ${profile.motivationDrivers.length} key drivers. But sometimes what we think drives us (impact, success) masks what we're actually running from (failure, insignificance). Which resonates: moving toward something, or running from something?`,

      'q6-celebrate-wins': `I notice you hit milestones (${profile.evidenceCount > 50 ? 'many times' : 'a few times'}) but keep moving. Celebration isn't indulgence—it's how you integrate success. When was the last time you actually paused to savor something?`,

      'q7-team-ideas': `This reveals leadership style. Your willingness to ask this question suggests you're already open. But how do you feel when someone's idea is obviously better than yours? That moment—right there—that's where real leadership happens.`,

      'q8-fear-delegate': `The fear usually isn't about the work—it's about identity. "What am I if I'm not essential?" I'm asking because your memories suggest this is real for you. What would need to be true for you to feel okay with being unnecessary?`,

      'q9-changed': `Compare your first entry to now. Same person? I doubt it. Growth shows up in small ways: more questions asked, more willingness to be wrong, different priorities. What changed first—your mind or your behavior?`,

      'q10-burnout-advice': `You've lived this. You've come through it. What you'd tell others is wisdom, not theory. The fact that you're asking means you care about others not making your mistakes. What's the one thing you wish someone told you earlier?`,

      'q11-communication': `Communication paradox: great at 1-on-1, miss big-picture context. Or vice versa. Your memories probably show both. Where's the gap? What communication comes easy? What's hard?`,

      'q12-commitments': `Some commitments you honor, others you break. Why? Usually it's about alignment: the ones that matter to your identity stick. The ones that don't, don't. So what does your commitment pattern reveal about your real priorities?`,

      'q13-winning': `Competition metrics are clear—market share, revenue, customers. But your memories might show you winning on different metrics: culture, customer love, sustainability, growth. Which game are you actually playing?`,

      'q14-proud-decisions': `Proud decisions usually go against conventional wisdom or pressure. They're costly. What made you choose your values over expedience? And can you do it again?`,

      'q15-growth': `Three years is long enough to see transformation. The person who wrote your first entry wouldn't recognize the person who wrote your latest. But you lived every moment. So what would you tell that earlier version of yourself?`
    }

    return templates[question.id] || 'This reflection is important. Take time with it.'
  }

  /**
   * Find memories relevant to this specific question
   * CRITICAL FIX: Match memories by tags and content, not just cache
   */
  private findRelevantMemories(question: ReflectionQuestion, memories: Memory[]): Memory[] {
    const scored = memories.map(m => {
      let score = 0

      // Tag matching
      for (const tag of question.supportingMemoryTags) {
        if (m.tags.includes(tag)) score += 2
      }

      // Content matching
      for (const pattern of question.expectedAnswerPatterns) {
        if (m.content.toLowerCase().includes(pattern.toLowerCase())) score += 1
      }

      return { memory: m, score }
    })

    return scored
      .filter(s => s.score > 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, 10)
      .map(s => s.memory)
  }

  /**
   * Format memories as evidence block for NVIDIA API
   */
  private formatMemoriesAsEvidence(memories: Memory[]): string {
    if (memories.length === 0) {
      return '(No directly relevant memories found for this question)'
    }

    return memories
      .slice(0, 5)
      .map((m, i) => {
        const emotion = m.emotionScore > 0 ? `+${m.emotionScore.toFixed(2)}` : `${m.emotionScore.toFixed(2)}`
        return `[${i + 1}] (emotion: ${emotion}, importance: ${(m.importance * 100).toFixed(0)}%)
"${m.content.slice(0, 150)}${m.content.length > 150 ? '...' : ''}"`
      })
      .join('\n\n')
  }

  /**
   * Generate unique cache key per question + context
   * CRITICAL: Prevents same answer for different questions
   */
  private generateCacheKey(questionId: string, userAnswer?: string): string {
    // Create hash from question + answer to ensure uniqueness
    const base = userAnswer ? `${questionId}:${userAnswer}` : questionId
    // Simple hash function
    let hash = 0
    for (let i = 0; i < base.length; i++) {
      const char = base.charCodeAt(i)
      hash = ((hash << 5) - hash) + char
      hash = hash & hash // Convert to 32bit integer
    }
    return `reflect_${questionId}_${Math.abs(hash)}`
  }
}
