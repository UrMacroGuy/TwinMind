import type {
  Memory, TwinProfile, SimulationResult, PastSimulationResult,
  DebateResult, TraitInfluence
} from '../../shared/types'
import type { EmbeddingService } from '../services/EmbeddingService'
import { GoalAnalyzer, type GoalContext } from '../services/GoalAnalyzer'
import { TRAIT_LABELS, OLLAMA_DEFAULT_URL, OLLAMA_DEFAULT_MODEL } from '../../shared/constants'

interface OllamaConfig {
  url: string
  model: string
  enabled: boolean
}

export class TwinAgent {
  private ollamaConfig: OllamaConfig = {
    url: OLLAMA_DEFAULT_URL,
    model: OLLAMA_DEFAULT_MODEL,
    enabled: false
  }
  private goalAnalyzer = new GoalAnalyzer()

  constructor(private embedder: EmbeddingService) {}

  setOllamaConfig(config: Partial<OllamaConfig>): void {
    this.ollamaConfig = { ...this.ollamaConfig, ...config }
  }

  async simulateFuture(
    scenario: string,
    profile: TwinProfile,
    memories: Memory[]
  ): Promise<SimulationResult> {
    const relevantMemories = this.embedder.search(scenario, memories, 8).map(r => r.memory)
    const traitInfluences = this.buildTraitInfluences(profile, scenario)
    const goalContext = this.goalAnalyzer.analyze(memories)

    if (this.ollamaConfig.enabled) {
      try {
        return await this.ollamaSimulateFuture(scenario, profile, relevantMemories, traitInfluences, goalContext)
      } catch {
        // Fall back to template engine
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
    // Filter memories from the target period to reconstruct historical self
    const periodMs = this.periodToTimestamp(period)
    const historicalMemories = memories.filter(m => m.createdAt <= periodMs)
    const relevantHistorical = this.embedder.search(scenario, historicalMemories, 6).map(r => r.memory)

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

  private async ollamaSimulateFuture(
    scenario: string,
    profile: TwinProfile,
    memories: Memory[],
    traits: TraitInfluence[],
    goalContext?: GoalContext
  ): Promise<SimulationResult> {
    const memoryContext = memories.slice(0, 5).map(m => `- ${m.content.slice(0, 100)}`).join('\n')
    const traitContext = Object.entries(profile.personalityTraits)
      .map(([k, v]) => `${TRAIT_LABELS[k]}: ${Math.round(v.value * 100)}%`)
      .join(', ')
    const goalSummary = goalContext && goalContext.activeGoals.length > 0
      ? `Active goals (${goalContext.activeGoals.length}): ${goalContext.activeGoals.slice(0, 3).map(g => g.content.slice(0, 60)).join('; ')}. Completion rate: ${Math.round(goalContext.completionRate * 100)}%.`
      : ''

    const prompt = `You are simulating a digital twin of a person. Based on their personality traits, memories, and goals, predict how they would respond to this scenario.

Personality: ${traitContext}
Top motivation: ${profile.motivationDrivers[0]?.label ?? 'unknown'}
${goalSummary}
Recent relevant memories:
${memoryContext}

Scenario: ${scenario}

Respond in JSON with exactly these fields:
{
  "likelyAction": "string",
  "reasoning": "string",
  "alternativePath": "string"
}
Only return valid JSON.`

    const response = await fetch(`${this.ollamaConfig.url}/api/generate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: this.ollamaConfig.model,
        prompt,
        stream: false,
        format: 'json'
      })
    })

    const data = await response.json() as { response: string }
    const parsed = JSON.parse(data.response) as { likelyAction: string; reasoning: string; alternativePath: string }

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
