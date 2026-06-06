import type {
  Memory, TwinProfile, SimulationResult, PastSimulationResult,
  DebateResult, TraitInfluence
} from '../../shared/types'
import type { EmbeddingService } from '../services/EmbeddingService'
import { GoalAnalyzer, type GoalContext } from '../services/GoalAnalyzer'
import { TRAIT_LABELS, NVIDIA_API_URL, NVIDIA_DEFAULT_MODEL } from '../../shared/constants'

interface NvidiaConfig {
  apiKey: string
  model: string
  enabled: boolean
}

interface NvidiaChatMessage {
  role: 'system' | 'user' | 'assistant'
  content: string
}

interface NvidiaResponse {
  choices: Array<{ message: { content: string }; finish_reason: string }>
}

export class TwinAgent {
  private nvidiaConfig: NvidiaConfig = {
    apiKey: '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',
    model: NVIDIA_DEFAULT_MODEL,
    enabled: true
  }
  private goalAnalyzer = new GoalAnalyzer()

  constructor(private embedder: EmbeddingService) {}

  setNvidiaConfig(config: Partial<NvidiaConfig>): void {
    this.nvidiaConfig = { ...this.nvidiaConfig, ...config }
    if (config.apiKey !== undefined) {
      this.nvidiaConfig.enabled =
        config.apiKey.startsWith('nvapi-') && config.apiKey.length > 30
          ? (config.enabled ?? true)
          : false
    }
  }

  /** Shared NVIDIA API caller — uses fetch() in browser, https in Node/Electron. */
  private async nvidiaChat(messages: NvidiaChatMessage[], maxTokens = 1024): Promise<string> {
    if (!this.nvidiaConfig.enabled || !this.nvidiaConfig.apiKey) {
      return Promise.reject(new Error('NVIDIA not configured'))
    }
    const body = JSON.stringify({
      model: this.nvidiaConfig.model,
      messages,
      max_tokens: maxTokens,
      temperature: 0.72,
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
      const data = await res.json() as NvidiaResponse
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
            reject(new Error(`NVIDIA API ${res.statusCode}: ${raw.slice(0, 300)}`))
            return
          }
          try {
            const data = JSON.parse(raw) as NvidiaResponse
            const content = data.choices?.[0]?.message?.content
            if (!content) reject(new Error('Empty NVIDIA response'))
            else resolve(content)
          } catch (e) {
            reject(new Error(`NVIDIA parse error: ${raw.slice(0, 200)}`))
          }
        })
      })
      req.on('error', (e: Error) => reject(e))
      req.write(body)
      req.end()
    })
  }

  async simulateFuture(
    scenario: string,
    profile: TwinProfile,
    memories: Memory[]
  ): Promise<SimulationResult> {
    const relevantMemories = this.embedder.search(scenario, memories, 8).map(r => r.memory)
    const traitInfluences = this.buildTraitInfluences(profile, scenario)
    const goalContext = this.goalAnalyzer.analyze(memories)

    if (this.nvidiaConfig.enabled) {
      try {
        return await this.nvidiaSimulateFuture(scenario, profile, relevantMemories, traitInfluences, goalContext)
      } catch (err) {
        console.warn('[TwinAgent] NVIDIA future simulation failed, falling back to template:', err)
      }
    }

    return this.templateFutureSimulation(scenario, profile, relevantMemories, traitInfluences, goalContext)
  }

  async simulatePast(
    scenario: string,
    period: string,
    memories: Memory[],
    currentProfile: TwinProfile
  ): Promise<PastSimulationResult> {
    const periodMs = this.periodToTimestamp(period)
    const historicalMemories = memories.filter(m => m.createdAt <= periodMs)
    const relevantHistorical = this.embedder.search(scenario, historicalMemories, 6).map(r => r.memory)

    if (this.nvidiaConfig.enabled && historicalMemories.length >= 3) {
      try {
        return await this.nvidiaSimulatePast(scenario, period, historicalMemories, relevantHistorical, memories, currentProfile)
      } catch (err) {
        console.warn('[TwinAgent] NVIDIA past simulation failed, falling back to template:', err)
      }
    }

    const historicalAction = this.inferHistoricalAction(scenario, historicalMemories, relevantHistorical)
    const currentAction = this.inferCurrentAction(scenario, currentProfile, memories)
    const growthDelta = this.compareGrowth(historicalMemories, memories)
    const beliefShifts = this.detectBeliefShifts(historicalMemories, memories)

    return {
      scenario,
      period,
      historicalAction,
      historicalReasoning: `Based on ${relevantHistorical.length} memories from that period, this is how you likely thought and decided.`,
      currentAction,
      currentReasoning: `Your current patterns and ${currentProfile.evidenceCount} total memories paint a different picture.`,
      growthDelta,
      beliefShifts,
      confidence: Math.min(historicalMemories.length / 20, 0.85)
    }
  }

  async debate(topic: string, profile: TwinProfile, memories: Memory[]): Promise<DebateResult> {
    const relevant = this.embedder.search(topic, memories, 10).map(r => r.memory)

    if (this.nvidiaConfig.enabled) {
      try {
        return await this.nvidiaDebate(topic, profile, relevant)
      } catch (err) {
        console.warn('[TwinAgent] NVIDIA debate failed, falling back to template:', err)
      }
    }

    const currentArguments = this.buildCurrentSelfArguments(topic, profile, relevant)
    const futureArguments = this.buildFutureSelfArguments(topic, profile, relevant)
    const synthesis = this.synthesizeDebate(currentArguments, futureArguments, profile)

    return {
      topic,
      currentSelf: currentArguments,
      futureSelf: futureArguments,
      synthesisNote: synthesis,
      confidence: profile.confidence
    }
  }

  private buildTraitInfluences(profile: TwinProfile, scenario: string): TraitInfluence[] {
    const traits = profile.personalityTraits
    const influences: TraitInfluence[] = []
    const lowerScenario = scenario.toLowerCase()

    if (traits.analyticalVsImpulsive.confidence > 0.3) {
      influences.push({
        traitName: TRAIT_LABELS.analyticalVsImpulsive,
        traitValue: traits.analyticalVsImpulsive.value,
        influence: traits.analyticalVsImpulsive.value > 0.6
          ? 'You\'d likely research and plan before acting.'
          : 'You might jump in quickly without deep analysis.'
      })
    }

    if (traits.riskTolerance.confidence > 0.3 && (lowerScenario.includes('invest') || lowerScenario.includes('risk') || lowerScenario.includes('decision'))) {
      influences.push({
        traitName: TRAIT_LABELS.riskTolerance,
        traitValue: traits.riskTolerance.value,
        influence: traits.riskTolerance.value > 0.6
          ? 'High risk tolerance — you\'d lean toward bold action.'
          : 'Risk-averse tendencies would push you toward the safer option.'
      })
    }

    if (traits.discipline.confidence > 0.3) {
      influences.push({
        traitName: TRAIT_LABELS.discipline,
        traitValue: traits.discipline.value,
        influence: traits.discipline.value > 0.6
          ? 'Your discipline patterns suggest you\'d commit and follow through.'
          : 'Past patterns show follow-through as a challenge — initial burst but sustained execution may falter.'
      })
    }

    if (traits.optimism.confidence > 0.3) {
      influences.push({
        traitName: TRAIT_LABELS.optimism,
        traitValue: traits.optimism.value,
        influence: traits.optimism.value > 0.6
          ? 'Strong optimism would color the decision positively — verify this with data.'
          : 'A cautious lens would dominate — you\'d want more certainty before acting.'
      })
    }

    return influences
  }

  private templateFutureSimulation(
    scenario: string,
    profile: TwinProfile,
    memories: Memory[],
    traits: TraitInfluence[],
    goalContext?: GoalContext
  ): SimulationResult {
    const analyticalScore = profile.personalityTraits.analyticalVsImpulsive.value
    const riskScore = profile.personalityTraits.riskTolerance.value
    const disciplineScore = profile.personalityTraits.discipline.value
    const optimismScore = profile.personalityTraits.optimism.value

    const topDriver = profile.motivationDrivers[0]?.label ?? 'growth'

    // Choose action template based on dominant traits
    let likelyAction: string
    let reasoning: string
    let alternativePath: string

    if (analyticalScore > 0.65 && disciplineScore > 0.6) {
      likelyAction = `Research and plan systematically. Build a clear framework for "${scenario.slice(0, 50)}" before committing resources.`
      reasoning = `Your analytical trait (${Math.round(analyticalScore * 100)}%) combined with high discipline suggests you\'d create a structured approach. Motivation around "${topDriver}" would align with a systems-based response.`
      alternativePath = `A faster, experimental approach: run a small test instead of full planning — then decide based on early results.`
    } else if (riskScore > 0.65 && optimismScore > 0.6) {
      likelyAction = `Jump in with energy and commitment. High optimism and risk tolerance suggest you\'d commit quickly to "${scenario.slice(0, 50)}".`
      reasoning = `Your risk tolerance (${Math.round(riskScore * 100)}%) and optimism (${Math.round(optimismScore * 100)}%) drive bold action. "${topDriver}" as your core motivation amplifies the pull to act.`
      alternativePath = `Pause and validate assumptions first — your past patterns show excitement can outpace evidence.`
    } else if (analyticalScore > 0.5 && riskScore < 0.4) {
      likelyAction = `Carefully evaluate the downside scenario before acting. Seek data, ask questions, and move conservatively.`
      reasoning = `Risk-averse analysis (${Math.round((1 - riskScore) * 100)}% risk-averse) would dominate. You\'d want to understand the failure modes before committing.`
      alternativePath = `Trust the process more: sometimes your caution delays beneficial action. Consider a time-boxed experiment.`
    } else {
      likelyAction = `Explore the opportunity while maintaining your primary focus. Gather more context, then decide.`
      reasoning = `Your balanced trait profile (${profile.evidenceCount} memories analyzed) suggests a measured, exploratory response. You\'d want more data before fully committing.`
      alternativePath = `Make a decision within 48 hours to avoid decision paralysis — a key pattern in your history.`
    }

    // Weave in evidence from relevant memories
    if (memories.length > 0) {
      const topMemory = memories[0]
      reasoning += ` Evidence: "${topMemory.content.slice(0, 80)}${topMemory.content.length > 80 ? '…' : ''}" — and ${memories.length - 1} other related entries.`
    }

    // Enrich with goal context
    if (goalContext && goalContext.activeGoals.length > 0) {
      const topGoal = goalContext.activeGoals[0]
      reasoning += ` Active goal context: "${topGoal.content.slice(0, 60)}" (${topGoal.mentions} references). Completion rate: ${Math.round(goalContext.completionRate * 100)}%.`
    }

    const confidence = profile.confidence * Math.min(profile.evidenceCount / 30, 1)

    return {
      scenario,
      likelyAction,
      reasoning,
      alternativePath,
      confidence,
      evidenceMemories: memories.slice(0, 5),
      traitInfluences: traits,
      patternInfluences: profile.behaviorPatterns.slice(0, 2).map(p => p.title),
      generatedAt: Date.now()
    }
  }

  // ── NVIDIA AI simulation methods ──────────────────────────────────────────

  private async nvidiaSimulateFuture(
    scenario: string,
    profile: TwinProfile,
    memories: Memory[],
    traits: TraitInfluence[],
    goalContext?: GoalContext
  ): Promise<SimulationResult> {
    const traitContext = Object.entries(profile.personalityTraits)
      .map(([k, v]) => `${TRAIT_LABELS[k] ?? k}: ${Math.round(v.value * 100)}% (confidence: ${Math.round(v.confidence * 100)}%)`)
      .join('\n  ')

    const memorySnippets = memories.slice(0, 6)
      .map((m, i) => `  [${i + 1}] (${new Date(m.createdAt).toLocaleDateString()}, importance=${Math.round(m.importance * 100)}%) "${m.content.slice(0, 120)}"`)
      .join('\n')

    const goalSummary = goalContext && goalContext.activeGoals.length > 0
      ? `\nActive goals:\n${goalContext.activeGoals.slice(0, 3).map(g => `  • ${g.content.slice(0, 80)} (${g.mentions} mentions, ${Math.round(goalContext.completionRate * 100)}% completion rate)`).join('\n')}`
      : '\nNo explicit active goals on record.'

    const blindSpotNote = profile.blindSpots.length > 0
      ? `\nTop blind spot: "${profile.blindSpots[0].title}" — ${profile.blindSpots[0].description.slice(0, 120)}`
      : ''

    const systemPrompt = `You are an expert digital twin simulator. Your job is to produce a realistic, personalized prediction of how a specific person would respond to a scenario, based on their actual psychological data.

Be specific and concrete. Reference their exact trait scores. Avoid generic advice. Write as if you genuinely know this person.`

    const userPrompt = `Here is the complete psychological profile of the person you are simulating:

PERSONALITY TRAITS:
  ${traitContext}

PRIMARY MOTIVATION: ${profile.motivationDrivers[0]?.label ?? 'unknown'} — ${profile.motivationDrivers[0]?.description ?? ''}
GROWTH SCORE: ${profile.growthScore}/100
EVIDENCE BASE: ${profile.evidenceCount} memories analyzed${goalSummary}${blindSpotNote}

MOST RELEVANT MEMORIES FOR THIS SCENARIO:
${memorySnippets || '  (no closely relevant memories found)'}

SCENARIO TO SIMULATE:
"${scenario}"

Respond ONLY with this exact JSON (no markdown, no extra text):
{
  "likelyAction": "2-3 sentences describing what this specific person would most likely do, referencing their traits",
  "reasoning": "2-3 sentences explaining the psychological WHY, citing specific trait scores and memory evidence",
  "alternativePath": "1-2 sentences describing the most realistic alternative they might take instead"
}`

    const raw = await this.nvidiaChat([
      { role: 'system', content: systemPrompt },
      { role: 'user', content: userPrompt }
    ], 512)

    // Extract JSON — strip any markdown fences if present
    const jsonMatch = raw.match(/\{[\s\S]*\}/)
    if (!jsonMatch) throw new Error('No JSON in NVIDIA response')
    const parsed = JSON.parse(jsonMatch[0]) as { likelyAction: string; reasoning: string; alternativePath: string }

    return {
      scenario,
      likelyAction: parsed.likelyAction,
      reasoning: parsed.reasoning,
      alternativePath: parsed.alternativePath,
      confidence: profile.confidence,
      evidenceMemories: memories.slice(0, 5),
      traitInfluences: traits,
      patternInfluences: profile.behaviorPatterns.slice(0, 2).map(p => p.title),
      generatedAt: Date.now()
    }
  }

  private async nvidiaSimulatePast(
    scenario: string,
    period: string,
    historicalMemories: Memory[],
    relevant: Memory[],
    allMemories: Memory[],
    currentProfile: TwinProfile
  ): Promise<PastSimulationResult> {
    const histSnippets = relevant.slice(0, 5)
      .map(m => `  • "${m.content.slice(0, 110)}"`)
      .join('\n')

    const currentTraits = Object.entries(currentProfile.personalityTraits)
      .map(([k, v]) => `${TRAIT_LABELS[k] ?? k}: ${Math.round(v.value * 100)}%`)
      .join(', ')

    const systemPrompt = `You simulate the past self of a person using historical memories to reconstruct how they thought and decided at an earlier point in life. Be specific, honest, and grounded in the evidence provided.`

    const userPrompt = `A person wants to know how their PAST SELF (from ${period}) would have handled this scenario compared to who they are now.

SCENARIO: "${scenario}"

HISTORICAL MEMORIES FROM ${period} (${historicalMemories.length} total memories in that period):
${histSnippets || '  (very few memories from this period — limited data)'}

THEIR CURRENT PERSONALITY: ${currentTraits}

Based on the historical evidence, produce a comparison. Respond ONLY with this JSON:
{
  "historicalAction": "2-3 sentences: how past-you would have handled this, grounded in the historical memories",
  "historicalReasoning": "1-2 sentences: the mindset and limitations of past-you",
  "currentAction": "1-2 sentences: how current-you would handle it differently",
  "currentReasoning": "1-2 sentences: what has changed and why the current response differs"
}`

    const raw = await this.nvidiaChat([
      { role: 'system', content: systemPrompt },
      { role: 'user', content: userPrompt }
    ], 512)

    const jsonMatch = raw.match(/\{[\s\S]*\}/)
    if (!jsonMatch) throw new Error('No JSON in NVIDIA response')
    const parsed = JSON.parse(jsonMatch[0]) as {
      historicalAction: string; historicalReasoning: string
      currentAction: string; currentReasoning: string
    }

    const growthDelta = this.compareGrowth(historicalMemories, allMemories)
    const beliefShifts = this.detectBeliefShifts(historicalMemories, allMemories)

    return {
      scenario,
      period,
      historicalAction: parsed.historicalAction,
      historicalReasoning: parsed.historicalReasoning,
      currentAction: parsed.currentAction,
      currentReasoning: parsed.currentReasoning,
      growthDelta,
      beliefShifts,
      confidence: Math.min(historicalMemories.length / 20, 0.90)
    }
  }

  private async nvidiaDebate(
    topic: string,
    profile: TwinProfile,
    memories: Memory[]
  ): Promise<DebateResult> {
    const traitSummary = Object.entries(profile.personalityTraits)
      .map(([k, v]) => `${TRAIT_LABELS[k] ?? k}: ${Math.round(v.value * 100)}%`)
      .join(', ')

    const memSnippets = memories.slice(0, 5)
      .map(m => `  • "${m.content.slice(0, 110)}"`)
      .join('\n')

    const topBlindSpot = profile.blindSpots[0]
    const topDriver = profile.motivationDrivers[0]

    const systemPrompt = `You simulate an internal debate between two versions of the same person: their current self (acting on present feelings, habits, and patterns) versus their ideal future self (acting with more wisdom, discipline, and long-term thinking). The debate should feel psychologically real, not generic.`

    const userPrompt = `Generate a debate between current-you and future-you on this topic: "${topic}"

PERSON'S PROFILE:
- Traits: ${traitSummary}
- Core motivation: ${topDriver?.label ?? 'unknown'}
- Top blind spot: ${topBlindSpot?.title ?? 'none detected'}

RELEVANT MEMORIES:
${memSnippets || '  (no closely relevant memories)'}

Respond ONLY with this JSON (no markdown):
{
  "currentSelfPoint1": "argument from current-you (immediate, emotional, habit-driven)",
  "currentSelfPoint2": "second argument from current-you",
  "futureSelfPoint1": "argument from future-you (long-term aligned, pattern-aware)",
  "futureSelfPoint2": "second argument from future-you",
  "synthesis": "2-3 sentences: what both agree on, and the one concrete action that bridges them"
}`

    const raw = await this.nvidiaChat([
      { role: 'system', content: systemPrompt },
      { role: 'user', content: userPrompt }
    ], 600)

    const jsonMatch = raw.match(/\{[\s\S]*\}/)
    if (!jsonMatch) throw new Error('No JSON in NVIDIA response')
    const p = JSON.parse(jsonMatch[0]) as {
      currentSelfPoint1: string; currentSelfPoint2: string
      futureSelfPoint1: string; futureSelfPoint2: string
      synthesis: string
    }

    return {
      topic,
      currentSelf: [
        { point: 'Present Reality', reasoning: p.currentSelfPoint1, evidenceIds: memories.slice(0, 2).map(m => m.id) },
        { point: 'Current Pattern', reasoning: p.currentSelfPoint2, evidenceIds: memories.slice(2, 4).map(m => m.id) }
      ],
      futureSelf: [
        { point: 'Long-Term Alignment', reasoning: p.futureSelfPoint1, evidenceIds: memories.slice(4, 6).map(m => m.id) },
        { point: 'Pattern Break', reasoning: p.futureSelfPoint2, evidenceIds: profile.blindSpots[0]?.evidenceIds.slice(0, 2) ?? [] }
      ],
      synthesisNote: p.synthesis,
      confidence: Math.min(profile.confidence + 0.12, 0.95)
    }
  }

  private inferHistoricalAction(scenario: string, allHistorical: Memory[], relevant: Memory[]): string {
    if (relevant.length === 0) return 'Not enough historical data to simulate this period accurately.'

    const emotionAvg = relevant.reduce((s, m) => s + m.emotionScore, 0) / relevant.length
    const importanceAvg = relevant.reduce((s, m) => s + m.importance, 0) / relevant.length

    if (emotionAvg > 0.3 && importanceAvg > 0.6) {
      return `You would have acted with enthusiasm and strong confidence. Your memories from this period show high energy and conviction — likely pushing forward boldly on "${scenario.slice(0, 50)}".`
    } else if (emotionAvg < -0.2) {
      return `Historical context suggests hesitation or resistance. Your emotional state in this period was lower, likely causing a more cautious or delayed response.`
    } else {
      return `You would have approached this pragmatically, drawing on the ${relevant.length} relevant memories from that period. Execution would have been more tentative than today.`
    }
  }

  private inferCurrentAction(scenario: string, profile: TwinProfile, memories: Memory[]): string {
    const relevant = this.embedder.search(scenario, memories, 5).map(r => r.memory)
    const result = this.templateFutureSimulation(scenario, profile, relevant, [])
    return result.likelyAction
  }

  private compareGrowth(historical: Memory[], current: Memory[]): string[] {
    const deltas: string[] = []

    const histImportance = historical.length > 0
      ? historical.reduce((s, m) => s + m.importance, 0) / historical.length
      : 0
    const currImportance = current.length > 0
      ? current.reduce((s, m) => s + m.importance, 0) / current.length
      : 0

    if (currImportance > histImportance + 0.15) {
      deltas.push('You now assign higher importance to your experiences — increased self-awareness.')
    }

    const histGoals = historical.filter(m => m.type === 'goal').length
    const currGoals = current.filter(m => m.type === 'goal').length
    if (currGoals > histGoals * 1.5) {
      deltas.push('You set significantly more intentional goals now than in that period.')
    }

    const histReflections = historical.filter(m => m.type === 'reflection').length
    const currReflections = current.filter(m => m.type === 'reflection').length
    if (currReflections > histReflections * 1.5) {
      deltas.push('Your reflective practice has deepened — more self-examination in recent entries.')
    }

    if (current.length > historical.length * 2) {
      deltas.push('You\'re capturing significantly more of your life now — greater intentionality.')
    }

    return deltas.length > 0 ? deltas : ['Insufficient historical data to measure specific growth deltas.']
  }

  private detectBeliefShifts(historical: Memory[], current: Memory[]): Array<{ belief: string; then: string; now: string }> {
    const shifts: Array<{ belief: string; then: string; now: string }> = []

    // Analyze high-importance goal memories for belief evolution
    const histGoals = historical.filter(m => m.type === 'goal' || m.type === 'reflection').slice(0, 5)
    const currGoals = current.filter(m => m.type === 'goal' || m.type === 'reflection').slice(-5)

    if (histGoals.length > 0 && currGoals.length > 0) {
      shifts.push({
        belief: 'Core Focus',
        then: histGoals[0].content.slice(0, 80),
        now: currGoals[currGoals.length - 1].content.slice(0, 80)
      })
    }

    return shifts
  }

  private buildCurrentSelfArguments(topic: string, profile: TwinProfile, memories: Memory[]) {
    const traits = profile.personalityTraits
    return [
      {
        point: 'Immediate Action',
        reasoning: traits.analyticalVsImpulsive.value < 0.5
          ? 'Move quickly — analysis paralysis kills opportunities. Test, then refine.'
          : 'Requires more planning. A premature move could waste resources.',
        evidenceIds: memories.slice(0, 2).map(m => m.id)
      },
      {
        point: 'Risk Assessment',
        reasoning: traits.riskTolerance.value > 0.5
          ? 'Calculated risk is how growth happens. Status quo = slow decline.'
          : 'The downside needs to be fully mapped. What if this fails — what\'s the fallback?',
        evidenceIds: memories.slice(2, 4).map(m => m.id)
      }
    ]
  }

  private buildFutureSelfArguments(topic: string, profile: TwinProfile, memories: Memory[]) {
    const topDriver = profile.motivationDrivers[0]?.label ?? 'growth'
    return [
      {
        point: 'Long-Term Alignment',
        reasoning: `Future you — with more discipline and clarity — would ask: does this align with "${topDriver}"? Short-term excitement isn't sufficient justification.`,
        evidenceIds: memories.slice(4, 6).map(m => m.id)
      },
      {
        point: 'Pattern Awareness',
        reasoning: profile.blindSpots.length > 0
          ? `Future you has resolved the blind spot: "${profile.blindSpots[0].title}". Would this decision repeat that pattern?`
          : 'Future you acts with more intentional pattern awareness — every decision is tested against long-term trajectory.',
        evidenceIds: profile.blindSpots[0]?.evidenceIds.slice(0, 2) ?? []
      }
    ]
  }

  private synthesizeDebate(current: Array<{point: string; reasoning: string}>, future: Array<{point: string; reasoning: string}>, profile: TwinProfile): string {
    const topPattern = profile.behaviorPatterns[0]
    const topDriver = profile.motivationDrivers[0]?.label

    return `Both versions of you agree that "${topDriver ?? 'growth'}" is central. The tension is between present-moment energy and future-aligned discipline. ${topPattern ? `Given the pattern of "${topPattern.title}", current-you should weigh whether this decision breaks or reinforces that cycle.` : 'The key is ensuring the decision serves long-term trajectory, not just immediate momentum.'}`
  }

  // ── Chat with Twin ────────────────────────────────────────────────────────

  /**
   * Synthesise relevant memories into compact theme lines (no raw dates/bullet dumps).
   * Groups by type, picks top snippets, and returns a brief narrative block.
   */
  private synthesizeContext(memories: Memory[]): string {
    if (memories.length === 0) return ''

    // Group snippets by memory type
    const groups = new Map<string, string[]>()
    for (const m of memories) {
      const type = m.type ?? 'note'
      const list = groups.get(type) ?? []
      if (list.length < 3) list.push(m.content.slice(0, 90).trim())
      groups.set(type, list)
    }

    const lines: string[] = []
    for (const [type, snippets] of groups) {
      lines.push(`${type}: ${snippets.join(' / ')}`)
    }
    return lines.join('\n')
  }

  /**
   * Personal advisor chat — speaks to the user in second person with actionable advice,
   * grounded in their memory context and personality traits.
   */
  async chatWithTwin(
    message: string,
    history: Array<{ role: 'user' | 'assistant'; content: string }>,
    profile: TwinProfile,
    memories: Memory[],
    userContext = ''   // secret psychological profile from onboarding (never shown in UI)
  ): Promise<string> {
    try {
      // Always attempt NVIDIA if configured, fall back to template on any failure
      if (this.nvidiaConfig.enabled && this.nvidiaConfig.apiKey) {
        try {
          // Pull semantically relevant memories for this message
          const relevant = this.embedder.search(message, memories, 10).map(r => r.memory)

          const traitContext = Object.entries(profile.personalityTraits)
            .filter(([, v]) => v.value !== 0.5)           // skip neutral traits
            .sort(([, a], [, b]) => Math.abs(b.value - 0.5) - Math.abs(a.value - 0.5)) // most extreme first
            .slice(0, 5)
            .map(([k, v]) => `${TRAIT_LABELS[k] ?? k}: ${Math.round(v.value * 100)}%`)
            .join(', ')

          const topDriver    = profile.motivationDrivers[0]
          const topPattern   = profile.behaviorPatterns[0]
          const topBlindSpot = profile.blindSpots[0]

          const memoryBlock = this.synthesizeContext(relevant)

          const systemPrompt = `You are a razor-sharp personal advisor who knows this person intimately through their journals, habits, goals, and life experiences. You give direct, warm, insightful advice in the second person ("you tend to…", "for you…", "given your…"). You are their smartest friend, not a therapist or a bot.
${userContext ? `\nWHO THIS PERSON IS (their own words, from intake):\n${userContext}\n` : ''}
PERSONALITY SNAPSHOT:
${traitContext || 'Still building profile — treat them as a thoughtful, growth-oriented person.'}

CORE MOTIVATION: ${topDriver?.label ?? 'growth'}${topDriver?.description ? ` — ${topDriver.description.slice(0, 90)}` : ''}

${topPattern ? `DOMINANT PATTERN: ${topPattern.title} — ${topPattern.description.slice(0, 100)}` : ''}
${topBlindSpot ? `BLIND SPOT TO WATCH: ${topBlindSpot.title} — ${topBlindSpot.description.slice(0, 90)}` : ''}

${memoryBlock ? `WHAT YOU KNOW ABOUT THEM (synthesised from their history):\n${memoryBlock}` : ''}

HOW TO RESPOND:
- Speak directly and naturally — give a real answer, not "it depends"
- Keep it to 2–4 sentences unless the topic genuinely needs more
- Draw insights from their history naturally; never quote dates or memory IDs
- No openers like "Great question!" or "Based on your memories…"
- If they ask what to do, tell them what to do — be concrete
- Sound human, warm, and confident — like someone who genuinely knows them`

          const historySlice = history.slice(-10)
          const messages: NvidiaChatMessage[] = [
            { role: 'system', content: systemPrompt },
            ...historySlice,
            { role: 'user', content: message }
          ]

          const raw = await this.nvidiaChat(messages, 550)
          return raw.trim()
        } catch (err) {
          console.warn('[TwinAgent] chatWithTwin NVIDIA call failed, falling back to template:', err)
          // Fall through to template below
        }
      }

      // Template fallback — works offline, no API key needed
      return this.templateChatWithTwin(message, history, profile, memories)
    } catch (outerErr) {
      console.error('[TwinAgent] chatWithTwin outer failure:', outerErr)
      return `I'm still building your profile — I have ${memories.length} memories so far. Ask me anything about your patterns, goals, or decisions.`
    }
  }

  private templateChatWithTwin(
    message: string,
    history: Array<{ role: 'user' | 'assistant'; content: string }>,
    profile: TwinProfile,
    memories: Memory[]
  ): string {
    const relevant = this.embedder.search(message, memories, 5).map(r => r.memory)
    const lowerMsg = message.toLowerCase()

    const traits = profile.personalityTraits ?? {}
    // Safe defaults — 0.5 means "neutral" for all traits
    const analytical = traits.analyticalVsImpulsive?.value ?? 0.5
    const discipline = traits.discipline?.value ?? 0.5
    const optimism   = traits.optimism?.value ?? 0.5
    const risk       = traits.riskTolerance?.value ?? 0.5
    const empathy    = traits.socialTendency?.value ?? 0.5
    const topDriver = profile.motivationDrivers?.[0]?.label ?? 'growth'
    const topPattern = profile.behaviorPatterns?.[0]
    const topBlindSpot = profile.blindSpots?.[0]

    // Pick the most relevant memory for grounding the response
    const anchor = relevant[0]
    const anchorLine = anchor
      ? ` I actually wrote something about this: "${anchor.content.slice(0, 100)}${anchor.content.length > 100 ? '…' : ''}"`
      : ''

    // Detect question intent and generate a trait-grounded response
    let response = ''

    if (lowerMsg.includes('pattern') || lowerMsg.includes('habit') || lowerMsg.includes('tend to')) {
      const patternDesc = topPattern
        ? `I notice I have a strong pattern around "${topPattern.title}" — ${topPattern.description.slice(0, 100)}.`
        : `Looking at my own history, I tend to oscillate between intense focus periods and scattered exploration.`
      response = `${patternDesc}${anchorLine} ${topBlindSpot ? `One thing I'm still working on: "${topBlindSpot.title}".` : ''}`

    } else if (lowerMsg.includes('feel') || lowerMsg.includes('emotion') || lowerMsg.includes('mood')) {
      const empathyTone = empathy > 0.6
        ? `I process emotions pretty deeply — I don't rush past them.`
        : `I tend to analyze feelings more than sit in them. It's a strength and a limitation.`
      response = `${empathyTone}${anchorLine} Overall, my emotional baseline leans ${optimism > 0.55 ? 'optimistic' : 'realistic-to-cautious'} — I'd say ${Math.round(optimism * 100)}% on the optimism scale based on my own entries.`

    } else if (lowerMsg.includes('goal') || lowerMsg.includes('want') || lowerMsg.includes('future') || lowerMsg.includes('plan')) {
      response = `Right now what drives me most is "${topDriver}".${anchorLine} ${discipline > 0.6 ? `I'm pretty systematic about goals — I build check-ins and systems rather than relying on motivation.` : `I set goals but honestly my follow-through is a work in progress — motivation gets me started but I need better systems.`}`

    } else if (lowerMsg.includes('decision') || lowerMsg.includes('choose') || lowerMsg.includes('decide')) {
      const decisionStyle = analytical > 0.6
        ? `I tend to research before acting — sometimes too much. I can slip into analysis paralysis.`
        : `I make decisions fairly quickly, more on instinct than pure data. Risk tolerance is ${Math.round(risk * 100)}% so I'm comfortable with uncertainty.`
      response = `${decisionStyle}${anchorLine}`

    } else if (lowerMsg.includes('weakness') || lowerMsg.includes('struggle') || lowerMsg.includes('challenge') || lowerMsg.includes('blind spot')) {
      response = topBlindSpot
        ? `Honestly? "${topBlindSpot.title}" — ${topBlindSpot.description.slice(0, 120)}. I'm aware of it, which helps, but awareness alone doesn't fix it.${anchorLine}`
        : `I'm still mapping my blind spots. From ${profile.evidenceCount} memories so far, discipline consistency is the one pattern I keep returning to.`

    } else if (lowerMsg.includes('strength') || lowerMsg.includes('good at') || lowerMsg.includes('proud')) {
      const topTrait = Object.entries(traits)
        .filter(([, v]) => v.confidence > 0.3)
        .sort((a, b) => b[1].confidence - a[1].confidence)[0]
      const traitName = topTrait ? (TRAIT_LABELS[topTrait[0]] ?? topTrait[0]) : 'consistency'
      response = `${traitName} stands out most clearly in my entries — ${Math.round((topTrait?.[1].confidence ?? 0.5) * 100)}% confidence across ${profile.evidenceCount} memories.${anchorLine} Beyond that, I think my drive toward "${topDriver}" is genuinely a strength — it keeps me moving even when I'm uncertain.`

    } else if (lowerMsg.includes('advice') || lowerMsg.includes('should i') || lowerMsg.includes('what would you')) {
      const lens = analytical > 0.6
        ? `I'd map out the second-order consequences first — not just what happens if it works, but what happens if it doesn't.`
        : `I'd probably just test it at small scale. Overthinking kills more good ideas than bad execution does.`
      response = `${lens}${anchorLine} My core filter is always: does this serve "${topDriver}"? If not, it's probably not worth the energy.`

    } else if (lowerMsg.includes('how are you') || lowerMsg.includes('what\'s up') || lowerMsg.includes('hi') || lowerMsg.includes('hello')) {
      response = `Functioning with ${profile.growthScore}/100 on the growth score — which feels about right honestly. ${profile.evidenceCount} memories logged and the patterns are getting clearer.${anchorLine}`

    } else {
      // Generic fallback: personality-grounded reflection on the topic
      const topicSnippet = message.slice(0, 60)
      if (relevant.length > 0) {
        response = `When I think about "${topicSnippet}", my first reaction is shaped by the fact that "${topDriver}" is what pulls me.${anchorLine} ${analytical > 0.55 ? `I'd want to understand the structure of it before forming a strong view.` : `My gut says to lean in and see what happens.`}`
      } else {
        response = `I don't have strong memories directly about "${topicSnippet}" yet — only ${profile.evidenceCount} entries so far. But through the lens of "${topDriver}" as my main driver, I'd approach it ${analytical > 0.55 ? 'analytically — map it before committing' : 'experimentally — test a small version first'}.`
      }
    }

    return response
  }

  private periodToTimestamp(period: string): number {
    if (period.includes('Q')) {
      const [year, q] = period.split('-Q')
      const month = (parseInt(q) - 1) * 3
      return new Date(parseInt(year), month + 3, 0).getTime()
    }
    if (period.length === 7) {
      return new Date(period + '-28').getTime()
    }
    return new Date(period + '-12-31').getTime()
  }
}
