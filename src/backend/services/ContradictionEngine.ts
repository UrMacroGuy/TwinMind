import { v4 as uuid } from 'uuid'
import type { BlindSpot, EvidenceConfidence, Memory } from '../../shared/types'

type ValueDomain = {
  key: string
  label: string
  valueWords: string[]
  counterWords: string[]
}

const VALUE_DOMAINS: ValueDomain[] = [
  {
    key: 'relationships',
    label: 'relationships',
    valueWords: ['relationship', 'family', 'friend', 'connection', 'people', 'partner', 'community', 'belonging'],
    counterWords: ['isolated', 'ignored', 'cancelled', 'avoided', 'too busy to talk', 'did not reply', "didn't reply", 'withdrew', 'alone']
  },
  {
    key: 'creative_work',
    label: 'creative work',
    valueWords: ['creative', 'write', 'writing', 'design', 'art', 'build', 'make things', 'ship', 'publish', 'create'],
    counterWords: ['stopped writing', 'did not publish', "didn't publish", 'afraid to share', 'criticism', 'judged', 'abandoned', 'quit', 'postponed']
  },
  {
    key: 'health',
    label: 'health and recovery',
    valueWords: ['health', 'sleep', 'exercise', 'body', 'routine', 'rest', 'recovery', 'energy'],
    counterWords: ['burnout', 'exhausted', 'sleep late', 'no sleep', 'skipped workout', 'junk food', 'overworked', 'drained']
  },
  {
    key: 'consistency',
    label: 'consistency',
    valueWords: ['consistent', 'discipline', 'routine', 'daily', 'streak', 'finish', 'complete', 'follow through'],
    counterWords: ['skipped', 'missed', 'stopped', 'irregular', 'again', 'quit', 'dropped', 'forgot', 'delayed']
  },
  {
    key: 'courage',
    label: 'courage and risk',
    valueWords: ['courage', 'risk', 'bold', 'brave', 'take the leap', 'growth', 'challenge', 'uncomfortable'],
    counterWords: ['safe option', 'hesitating', 'afraid', 'scared', 'second guess', 'too risky', 'holding back', 'avoid']
  }
]

const VALUE_SIGNAL_RE = /\b(value|matters?|important|priority|care about|long[- ]term|trying to become|want to be|kind of person|means a lot)\b/i
const GOAL_FRICTION_RE = /\b(stuck|struggling|avoid|avoiding|missed|delayed|postponed|procrastinat|fell behind|not making progress|same problem)\b/i
const IDENTITY_RE = /\b(i am|i'm|i want to be|i keep telling myself|i see myself as|i'm trying to become)\b/i
const CONTRAST_RE = /\b(but|yet|however|despite|even though|while)\b/i

function lower(memory: Memory): string {
  return memory.content.toLowerCase()
}

function truncate(text: string, max = 130): string {
  const clean = text.replace(/\s+/g, ' ').trim()
  return clean.length <= max ? clean : `${clean.slice(0, max - 1).trim()}...`
}

function confidenceLabel(confidence: number): EvidenceConfidence {
  if (confidence >= 0.72) return 'high'
  if (confidence >= 0.48) return 'medium'
  return 'low'
}

function confidenceFromEvidence(count: number): number {
  return Math.min(0.38 + count * 0.12, 0.86)
}

export class ContradictionEngine {
  analyze(memories: Memory[]): BlindSpot[] {
    return [
      ...this.detectValueActionMismatches(memories),
      ...this.detectGoalFrictionContradictions(memories),
      ...this.detectIdentityLanguageContradictions(memories)
    ]
  }

  private detectValueActionMismatches(memories: Memory[]): BlindSpot[] {
    const spots: BlindSpot[] = []

    VALUE_DOMAINS.forEach(domain => {
      const valueMemories = memories.filter(m => {
        const text = lower(m)
        return VALUE_SIGNAL_RE.test(m.content) && domain.valueWords.some(word => text.includes(word))
      })

      const counterMemories = memories.filter(m => {
        const text = lower(m)
        return domain.counterWords.some(word => text.includes(word))
      })

      if (valueMemories.length === 0 || counterMemories.length === 0) return

      const evidence = [...valueMemories.slice(0, 2), ...counterMemories.slice(0, 3)]
      const confidence = confidenceFromEvidence(evidence.length)
      spots.push({
        id: uuid(),
        title: `Value-Behavior Conflict: ${domain.label[0].toUpperCase()}${domain.label.slice(1)}`,
        description: `You explicitly mark ${domain.label} as important, but your recorded behavior contains recurring counter-signals. This does not prove hypocrisy; it shows a gap between stated priority and lived allocation.`,
        type: 'self_contradiction',
        severity: Math.min(0.52 + counterMemories.length * 0.06, 0.82),
        confidence,
        confidenceLabel: confidenceLabel(confidence),
        reasoning: `Compared memories where you named ${domain.label} as valuable against later entries containing counter-pattern language such as ${domain.counterWords.slice(0, 3).join(', ')}.`,
        evidenceSummary: `${valueMemories.length} value signal${valueMemories.length === 1 ? '' : 's'} and ${counterMemories.length} opposing behavior signal${counterMemories.length === 1 ? '' : 's'} found.`,
        relatedMemoryIds: evidence.map(m => m.id),
        detector: 'contradiction:value_action',
        evidenceIds: evidence.map(m => m.id),
        evidenceQuotes: evidence.slice(0, 3).map(m => truncate(m.content)),
        detectedAt: Date.now()
      })
    })

    return spots
  }

  private detectGoalFrictionContradictions(memories: Memory[]): BlindSpot[] {
    const goalMemories = memories.filter(m => m.type === 'goal')
    if (goalMemories.length < 2) return []

    const frictionMemories = memories.filter(m =>
      m.type === 'goal_progress' ||
      m.type === 'contradiction' ||
      GOAL_FRICTION_RE.test(m.content)
    )
    if (frictionMemories.length < 2) return []

    const evidence = [...goalMemories.slice(0, 2), ...frictionMemories.slice(0, 4)]
    const confidence = confidenceFromEvidence(evidence.length)

    return [{
      id: uuid(),
      title: 'Repeated Intention-Friction Gap',
      description: `${goalMemories.length} goal memories coexist with ${frictionMemories.length} friction signals around avoidance, delay, or stalled progress. The contradiction is not that goals exist; it is that the same execution barrier keeps reappearing beside them.`,
      type: 'self_contradiction',
      severity: Math.min(0.54 + frictionMemories.length * 0.05, 0.84),
      confidence,
      confidenceLabel: confidenceLabel(confidence),
      reasoning: 'Compared explicit goals against memories that describe stalled progress, avoidance, postponement, or recurring struggle.',
      evidenceSummary: `${goalMemories.length} stated goals and ${frictionMemories.length} goal-friction entries.`,
      relatedMemoryIds: evidence.map(m => m.id),
      detector: 'contradiction:intention_friction',
      evidenceIds: evidence.map(m => m.id),
      evidenceQuotes: evidence.slice(0, 4).map(m => truncate(m.content)),
      detectedAt: Date.now()
    }]
  }

  private detectIdentityLanguageContradictions(memories: Memory[]): BlindSpot[] {
    const identityMems = memories.filter(m => IDENTITY_RE.test(m.content))
    const contrastMems = identityMems.filter(m => CONTRAST_RE.test(m.content))
    if (contrastMems.length < 2) return []

    const confidence = confidenceFromEvidence(contrastMems.length)

    return [{
      id: uuid(),
      title: 'Identity Statement Under Tension',
      description: `${contrastMems.length} entries describe who you are or who you are becoming while also introducing contrast language such as "but", "yet", or "despite". That pattern often marks an unresolved identity tension worth watching over time.`,
      type: 'self_contradiction',
      severity: Math.min(0.50 + contrastMems.length * 0.07, 0.80),
      confidence,
      confidenceLabel: confidenceLabel(confidence),
      reasoning: 'Searched for identity-defining language and then checked whether the same entry contained a contrast marker that undermines or complicates the identity claim.',
      evidenceSummary: `${contrastMems.length} identity statements include internal contrast.`,
      relatedMemoryIds: contrastMems.slice(0, 5).map(m => m.id),
      detector: 'contradiction:identity_tension',
      evidenceIds: contrastMems.slice(0, 5).map(m => m.id),
      evidenceQuotes: contrastMems.slice(0, 3).map(m => truncate(m.content)),
      detectedAt: Date.now()
    }]
  }
}
