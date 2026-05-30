# Reflection System - API Reference

## IPC Channels

All reflection endpoints are IPC-based. Call from renderer with:

```typescript
window.api.reflection.setApiKey(apiKey)
// or
ipcRenderer.invoke('REFLECTION_SET_API_KEY', apiKey)
```

---

## Endpoints

### 1. Configure NVIDIA API Key

**Channel**: `REFLECTION_SET_API_KEY`
```typescript
// Call
const result = await ipcRenderer.invoke('REFLECTION_SET_API_KEY', apiKey, model?)

// Args
- apiKey: string (required) - NVIDIA NIM API key
- model: string (optional) - Model ID, defaults to 'meta/llama-3.1-8b-instruct'

// Response
{ ok: true }

// Error
Throws if invalid API key or API call fails
```

---

### 2. Get All Reflection Questions

**Channel**: `REFLECTION_GET_ALL_QUESTIONS`
```typescript
// Call
const questions = await ipcRenderer.invoke('REFLECTION_GET_ALL_QUESTIONS')

// Response
ReflectionQuestion[] = [
  {
    id: "q1-decision-making",
    category: "Decision-Making",
    question: "When you face a big problem, what's your instinct?",
    expectedAnswerPatterns: ["jump", "solve", "act", "immediate"],
    supportingMemoryTags: ["decision", "problem-solving", "action"]
  },
  // ... 14 more questions
]
```

---

### 3. Get Random Daily Question

**Channel**: `REFLECTION_GET_RANDOM_QUESTION`
```typescript
// Call
const question = await ipcRenderer.invoke('REFLECTION_GET_RANDOM_QUESTION')

// Response
ReflectionQuestion (random from 15 questions)

// Use Case
Daily reflection prompts - shows different question each day
```

---

### 4. Get Specific Question by ID

**Channel**: `REFLECTION_GET_QUESTION`
```typescript
// Call
const question = await ipcRenderer.invoke('REFLECTION_GET_QUESTION', questionId)

// Args
- questionId: string - One of:
  "q1-decision-making", "q2-regret", "q3-family-present",
  "q4-happiness", "q5-driven-by", "q6-celebrate-wins",
  "q7-team-ideas", "q8-fear-delegate", "q9-changed",
  "q10-burnout-advice", "q11-communication", "q12-commitments",
  "q13-winning", "q14-proud-decisions", "q15-growth"

// Response
ReflectionQuestion (specific question data)

// Error
Throws if questionId not found
```

---

### 5. ⭐ Generate Answer to Question (MAIN ENDPOINT)

**Channel**: `REFLECTION_ANSWER_QUESTION`
```typescript
// Call
const response = await ipcRenderer.invoke(
  'REFLECTION_ANSWER_QUESTION',
  questionId,
  userAnswer
)

// Args
- questionId: string (required) - Question ID from 15 available
- userAnswer: string | undefined (optional) - User's answer to the question

// Response
{
  questionId: "q1-decision-making",
  question: "When you face a big problem, what's your instinct?",
  answer: "Your instinct to act quickly is a strength... [long personalized response]",
  evidenceMemories: Memory[], // top 3 memories referenced
  insights: string[], // ["Generated with NVIDIA NIM API", "..."]
  confidence: 0.8,
  generatedAt: 1622059200000
}

// CRITICAL BEHAVIOR
- Each call with different questionId returns DIFFERENT response
- Answer is grounded in user's actual memories
- NVIDIA NIM API called per question
- Cache prevents same response being reused
- Fallback template if NVIDIA API unavailable
```

**Example Usage**:
```typescript
// User answers Q1
const response1 = await ipcRenderer.invoke(
  'REFLECTION_ANSWER_QUESTION',
  'q1-decision-making',
  "I jump into solutions without understanding the problem first"
)
// Returns: Answer about decision-making patterns

// User answers Q3 (DIFFERENT QUESTION)
const response3 = await ipcRenderer.invoke(
  'REFLECTION_ANSWER_QUESTION',
  'q3-family-present',
  "Not as present as I should be"
)
// Returns: DIFFERENT answer about family presence
// NOT the same as response1!
```

---

### 6. Get Reflection History

**Channel**: `REFLECTION_GET_HISTORY`
```typescript
// Call
const history = await ipcRenderer.invoke('REFLECTION_GET_HISTORY')

// Response
ReflectionResponse[] // array of past answers

// Note
Currently returns empty - would need database storage
```

---

### 7. Check NVIDIA API Status

**Channel**: `REFLECTION_CHECK_API`
```typescript
// Call
const status = await ipcRenderer.invoke('REFLECTION_CHECK_API')

// Response
{ configured: true | false }
```

---

## Question IDs & Categories

### Decision-Making (2 questions)
- `q1-decision-making` - "When you face a big problem, what's your instinct?"
- `q2-regret` - "Tell me about a time you made a decision you regret."

### Family & Balance (2 questions)
- `q3-family-present` - "How present are you with your family?"
- `q4-happiness` - "What would make you happy right now?"

### Ambition & Drive (2 questions)
- `q5-driven-by` - "What are you really driven by?"
- `q6-celebrate-wins` - "Do you celebrate your wins?"

### Leadership (2 questions)
- `q7-team-ideas` - "How do you feel about people on your team having better ideas than you?"
- `q8-fear-delegate` - "What's your biggest fear about delegating?"

### Self-Awareness (2 questions)
- `q9-changed` - "What's changed about how you see yourself in the past 3 years?"
- `q10-burnout-advice` - "What would you tell a younger founder about burnout?"

### Contradictions (2 questions)
- `q11-communication` - "Do you think you're good at customer communication?"
- `q12-commitments` - "Do you stick to your commitments?"

### Strategy (2 questions)
- `q13-winning` - "Are you winning against your competitors?"
- `q14-proud-decisions` - "Have you made any decisions you're proud of?"

### Growth (1 question)
- `q15-growth` - "How have you changed in the past 3 years?"

---

## Response Object Structure

```typescript
interface ReflectionResponse {
  questionId: string
  question: string
  answer: string
  evidenceMemories: Memory[] // max 3 memories with best supporting evidence
  insights: string[] // ["Generated with NVIDIA NIM API" | "Generated with template fallback"]
  confidence: number // 0.0 to 1.0
  generatedAt: number // Unix timestamp
}

interface Memory {
  id: string
  content: string
  type: 'goal' | 'reflection'
  importance: number
  emotionScore: number
  tags: string[]
  // ... other fields
}
```

---

## Error Handling

```typescript
try {
  const response = await ipcRenderer.invoke(
    'REFLECTION_ANSWER_QUESTION',
    questionId,
    userAnswer
  )
} catch (error) {
  // Possible errors:
  // - "Question {questionId} not found" - invalid question ID
  // - "Twin profile not found" - user has no profile yet
  // - "No memories found" - user hasn't logged any memories
  // - "NVIDIA API {status}: {message}" - NVIDIA API error
  // - Generic fetch errors if network issues
}
```

---

## Implementation Example

```typescript
// React component
import { useState } from 'react'
import { window } from 'electron'

export function ReflectionQuestion() {
  const [question, setQuestion] = useState(null)
  const [answer, setAnswer] = useState('')
  const [response, setResponse] = useState(null)
  const [loading, setLoading] = useState(false)

  // Load random question on mount
  useEffect(() => {
    window.api.reflection.getRandomQuestion().then(setQuestion)
  }, [])

  // Handle answer submission
  async function handleSubmit() {
    setLoading(true)
    try {
      const result = await window.api.reflection.answerQuestion(
        question.id,
        answer
      )
      setResponse(result)
    } catch (error) {
      console.error('Failed to generate reflection:', error)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="reflection-container">
      {question && (
        <>
          <h2>{question.question}</h2>
          <textarea
            value={answer}
            onChange={(e) => setAnswer(e.target.value)}
            placeholder="Your honest answer..."
          />
          <button onClick={handleSubmit} disabled={loading}>
            {loading ? 'Reflecting...' : 'Get Insight'}
          </button>
        </>
      )}

      {response && (
        <div className="reflection-response">
          <p>{response.answer}</p>
          <div className="evidence">
            {response.evidenceMemories.map(mem => (
              <div key={mem.id} className="memory">
                <em>"{mem.content.slice(0, 100)}..."</em>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
```

---

## Performance Notes

- **Cache duration**: 1 hour per question
- **NVIDIA API latency**: 1-3 seconds typical
- **Fallback response**: <100ms
- **Memory lookup**: O(n) where n = number of memories

---

## Debugging

To debug reflection responses:

```typescript
// Enable NVIDIA API debugging
const response = await window.api.reflection.answerQuestion(questionId, answer)
console.log('Question:', response.question)
console.log('Answer:', response.answer)
console.log('Evidence memories:', response.evidenceMemories.length)
console.log('Generated with:', response.insights[0])
console.log('Generated at:', new Date(response.generatedAt))
```

Check main process logs for:
```
[REFLECTION_ANSWER_QUESTION] Calling NVIDIA API for question...
[REFLECTION_ANSWER_QUESTION] Found X relevant memories
[REFLECTION_ANSWER_QUESTION] Generated response in Yms
```

---

**Version**: 1.0
**Status**: ✅ Ready for use
**API Stability**: Stable (no breaking changes planned)
