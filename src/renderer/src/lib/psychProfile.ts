/**
 * psychProfile.ts
 *
 * Builds and stores a secret psychological user profile from onboarding answers.
 * The profile is a 2–3 sentence prompt that personalises every NVIDIA API call.
 * It is NEVER shown to the user in any UI — it only shapes how the AI responds.
 */

const PROFILE_KEY = 'orivane_psych_profile_v1'

// ── Types ─────────────────────────────────────────────────────────────────────

export interface OnboardingAnswers {
  pattern:       string   // What pattern keeps repeating in your life?
  goal:          string   // What goal do you keep returning to?
  identity:      string   // What kind of person are you trying to become?
  misunderstood: string   // What do people consistently misunderstand about you?
  conflict:      string   // What's your biggest internal conflict?
  habit:         string   // What habit makes everything better?
}

// ── Build the profile string ──────────────────────────────────────────────────

/**
 * Converts raw onboarding answers into a dense 2–3 sentence system-prompt persona.
 * The output is designed to be prepended to every NVIDIA API system message.
 */
export function buildPsychProfile(answers: Partial<OnboardingAnswers>): string {
  const {
    pattern       = '',
    goal          = '',
    identity      = '',
    misunderstood = '',
    conflict      = '',
    habit         = '',
  } = answers

  const sentences: string[] = []

  // Sentence 1 — who they are trying to become + their goal
  if (identity && goal) {
    sentences.push(
      `This person is actively working on becoming ${identity.toLowerCase()} and is working toward ${goal.toLowerCase()}.`
    )
  } else if (identity) {
    sentences.push(`This person is actively working on becoming ${identity.toLowerCase()}.`)
  } else if (goal) {
    sentences.push(`This person's most important current goal is ${goal.toLowerCase()}.`)
  }

  // Sentence 2 — core tension: recurring pattern + internal conflict
  if (pattern && conflict) {
    sentences.push(
      `A recurring pattern in their life is ${pattern.toLowerCase()}, and their deepest internal tension right now is ${conflict.toLowerCase()}.`
    )
  } else if (pattern) {
    sentences.push(`A recurring challenge they face is ${pattern.toLowerCase()}.`)
  } else if (conflict) {
    sentences.push(`Their core internal conflict is ${conflict.toLowerCase()}.`)
  }

  // Sentence 3 — how the world sees them vs reality + what grounds them
  if (misunderstood && habit) {
    sentences.push(
      `People often misread them as ${misunderstood.toLowerCase()}, and they know that when they consistently practise ${habit.toLowerCase()}, everything else tends to align.`
    )
  } else if (misunderstood) {
    sentences.push(
      `People often misread them as ${misunderstood.toLowerCase()}, though they have more depth than that surface impression suggests.`
    )
  } else if (habit) {
    sentences.push(
      `They know that when they consistently practise ${habit.toLowerCase()}, everything else in their life tends to fall into place.`
    )
  }

  // Return up to 3 sentences, joined, or a minimal fallback
  if (sentences.length === 0) {
    return 'This is a growth-oriented, reflective person who is actively working on self-understanding. Engage with depth and honesty.'
  }

  return sentences.slice(0, 3).join(' ')
}

// ── Persistence helpers ───────────────────────────────────────────────────────

/** Save the profile string to localStorage. Call once after onboarding. */
export function savePsychProfile(profile: string): void {
  try {
    localStorage.setItem(PROFILE_KEY, profile)
  } catch {
    // Ignore storage errors (e.g. private browsing with full quota)
  }
}

/** Retrieve the stored profile. Returns empty string if none exists. */
export function getPsychProfile(): string {
  try {
    return localStorage.getItem(PROFILE_KEY) ?? ''
  } catch {
    return ''
  }
}

/** Clear the stored profile (e.g. on account reset). */
export function clearPsychProfile(): void {
  try {
    localStorage.removeItem(PROFILE_KEY)
  } catch { /**/ }
}
