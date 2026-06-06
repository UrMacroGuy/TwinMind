/**
 * nvidiaClient — single shared transport for every NVIDIA NIM chat call.
 *
 * Why this exists:
 *   The app has four independent NVIDIA callers (AIAnalyzer, TwinAgent,
 *   ReflectionService, GraphAnalyzer). During a single recompute they can
 *   fan out simultaneously — insights + blind spots + patterns + digest +
 *   graph — with no coordination. NVIDIA's endpoint is rate limited
 *   (~40 requests/sec), so uncoordinated bursts return 429s and the user
 *   sees template fallbacks instead of real AI output.
 *
 * What it provides:
 *   • A global token-bucket limiter (well under 40/sec) + concurrency cap.
 *   • Automatic retry on 429 / 5xx with exponential backoff, honouring the
 *     server's Retry-After header.
 *   • A short-lived response cache — identical prompts within the TTL skip
 *     the network entirely (fewer requests, the user's explicit ask).
 *   • In-flight de-duplication — identical concurrent prompts share one call.
 *   • Dual transport: fetch() in the browser/web build, https in Electron/Node.
 *
 * Every caller keeps its own prompt-building logic and just hands the final
 * messages here. Failures still throw, so existing try/catch template
 * fallbacks continue to work unchanged.
 */

const NVIDIA_ENDPOINT = 'https://integrate.api.nvidia.com/v1/chat/completions'
const NVIDIA_HOSTNAME = 'integrate.api.nvidia.com'
const NVIDIA_PATH     = '/v1/chat/completions'

// ── Tunables ───────────────────────────────────────────────────────────────
// Hard ceiling is 40 req/sec; we stay at 25 to leave headroom for the web
// build (which shares the same origin key) and any retries.
const MAX_REQUESTS_PER_SEC = 25
const MAX_CONCURRENT       = 6
const MAX_RETRIES          = 3
const BASE_BACKOFF_MS      = 600
const DEFAULT_CACHE_TTL_MS = 10 * 60 * 1000   // 10 minutes
const MAX_CACHE_ENTRIES    = 200
const REQUEST_TIMEOUT_MS   = 30_000

// ── Types ──────────────────────────────────────────────────────────────────

export interface NvidiaChatMessage {
  role: 'system' | 'user' | 'assistant'
  content: string
}

export interface NvidiaChatOptions {
  apiKey: string
  model: string
  messages: NvidiaChatMessage[]
  maxTokens?: number
  temperature?: number
  topP?: number
  /** Override the cache TTL. Pass 0 to bypass the cache for this call. */
  cacheTtlMs?: number
}

interface NvidiaResponse {
  choices?: Array<{ message?: { content?: string } }>
}

// ── Token-bucket rate limiter ──────────────────────────────────────────────

class RateLimiter {
  private tokens = MAX_REQUESTS_PER_SEC
  private lastRefill = Date.now()
  private active = 0
  private queue: Array<() => void> = []

  /** Resolves when a slot is available under both the rate and concurrency caps. */
  acquire(): Promise<void> {
    return new Promise(resolve => {
      this.queue.push(resolve)
      this.drain()
    })
  }

  release(): void {
    this.active = Math.max(0, this.active - 1)
    this.drain()
  }

  private refill(): void {
    const now = Date.now()
    const elapsed = (now - this.lastRefill) / 1000
    if (elapsed <= 0) return
    this.tokens = Math.min(MAX_REQUESTS_PER_SEC, this.tokens + elapsed * MAX_REQUESTS_PER_SEC)
    this.lastRefill = now
  }

  private drain(): void {
    this.refill()
    while (this.queue.length > 0 && this.active < MAX_CONCURRENT && this.tokens >= 1) {
      this.tokens -= 1
      this.active += 1
      const next = this.queue.shift()!
      next()
    }
    // If work is still queued but we're out of tokens, wake up shortly to retry.
    if (this.queue.length > 0 && this.active < MAX_CONCURRENT) {
      const wait = Math.max(40, (1 - this.tokens) / MAX_REQUESTS_PER_SEC * 1000)
      setTimeout(() => this.drain(), wait)
    }
  }
}

const limiter = new RateLimiter()

// ── Response cache + in-flight de-dup ──────────────────────────────────────

interface CacheEntry { value: string; expires: number }
const cache = new Map<string, CacheEntry>()
const inFlight = new Map<string, Promise<string>>()

function hashKey(opts: NvidiaChatOptions): string {
  const payload = JSON.stringify({
    m: opts.model,
    t: opts.temperature ?? 0.7,
    p: opts.topP ?? 0.95,
    k: opts.maxTokens ?? 900,
    msgs: opts.messages,
  })
  // djb2 — fast, good enough for a content key
  let hash = 5381
  for (let i = 0; i < payload.length; i++) hash = ((hash << 5) + hash + payload.charCodeAt(i)) | 0
  return `nv_${hash >>> 0}_${payload.length}`
}

function readCache(key: string): string | null {
  const hit = cache.get(key)
  if (!hit) return null
  if (hit.expires < Date.now()) { cache.delete(key); return null }
  // Refresh LRU ordering
  cache.delete(key)
  cache.set(key, hit)
  return hit.value
}

function writeCache(key: string, value: string, ttl: number): void {
  if (ttl <= 0) return
  cache.set(key, { value, expires: Date.now() + ttl })
  while (cache.size > MAX_CACHE_ENTRIES) {
    const oldest = cache.keys().next().value
    if (oldest === undefined) break
    cache.delete(oldest)
  }
}

// ── Transport ──────────────────────────────────────────────────────────────

const sleep = (ms: number) => new Promise(r => setTimeout(r, ms))

class RetriableError extends Error {
  constructor(message: string, public retryAfterMs?: number) { super(message) }
}

async function transportFetch(body: string, apiKey: string): Promise<string> {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS)
  try {
    const res = await fetch(NVIDIA_ENDPOINT, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`,
        'Accept': 'application/json',
      },
      body,
      signal: controller.signal,
    })
    if (!res.ok) {
      const text = await res.text()
      if (res.status === 429 || res.status >= 500) {
        const ra = Number(res.headers.get('retry-after'))
        throw new RetriableError(`NVIDIA API ${res.status}: ${text.slice(0, 200)}`, Number.isFinite(ra) ? ra * 1000 : undefined)
      }
      throw new Error(`NVIDIA API ${res.status}: ${text.slice(0, 300)}`)
    }
    const data = await res.json() as NvidiaResponse
    const content = data.choices?.[0]?.message?.content
    if (!content) throw new Error('Empty NVIDIA response')
    return content
  } finally {
    clearTimeout(timer)
  }
}

function transportHttps(body: string, apiKey: string): Promise<string> {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const https = require('https') as typeof import('https')
  return new Promise((resolve, reject) => {
    const req = https.request({
      hostname: NVIDIA_HOSTNAME, port: 443, path: NVIDIA_PATH, method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`,
        'Accept': 'application/json',
        'Content-Length': Buffer.byteLength(body),
      },
    }, (res) => {
      let raw = ''
      res.on('data', (chunk: Buffer) => { raw += chunk.toString() })
      res.on('end', () => {
        const status = res.statusCode ?? 0
        if (status === 429 || status >= 500) {
          const ra = Number(res.headers['retry-after'])
          reject(new RetriableError(`NVIDIA API ${status}: ${raw.slice(0, 200)}`, Number.isFinite(ra) ? ra * 1000 : undefined))
          return
        }
        if (status !== 200) {
          reject(new Error(`NVIDIA API ${status}: ${raw.slice(0, 300)}`)); return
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
    req.setTimeout(REQUEST_TIMEOUT_MS, () => { req.destroy(); reject(new RetriableError('NVIDIA API timeout')) })
    req.write(body)
    req.end()
  })
}

async function sendWithRetry(opts: NvidiaChatOptions): Promise<string> {
  const body = JSON.stringify({
    model: opts.model,
    messages: opts.messages,
    max_tokens: opts.maxTokens ?? 900,
    temperature: opts.temperature ?? 0.7,
    top_p: opts.topP ?? 0.95,
    stream: false,
  })
  const useFetch = typeof window !== 'undefined'

  let lastErr: unknown
  for (let attempt = 0; attempt <= MAX_RETRIES; attempt++) {
    await limiter.acquire()
    try {
      return useFetch
        ? await transportFetch(body, opts.apiKey)
        : await transportHttps(body, opts.apiKey)
    } catch (err) {
      lastErr = err
      if (!(err instanceof RetriableError) || attempt === MAX_RETRIES) throw err
      const backoff = err.retryAfterMs ?? BASE_BACKOFF_MS * Math.pow(2, attempt) + Math.random() * 250
      await sleep(backoff)
    } finally {
      limiter.release()
    }
  }
  throw lastErr instanceof Error ? lastErr : new Error('NVIDIA request failed')
}

// ── Public API ─────────────────────────────────────────────────────────────

/**
 * Send a chat-completion request through the shared throttle + cache.
 * Throws on failure so existing template fallbacks keep working.
 */
export async function nvidiaChat(opts: NvidiaChatOptions): Promise<string> {
  if (!opts.apiKey) throw new Error('nvidiaChat: missing API key')

  const ttl = opts.cacheTtlMs ?? DEFAULT_CACHE_TTL_MS
  const key = hashKey(opts)

  if (ttl > 0) {
    const cached = readCache(key)
    if (cached !== null) return cached
    const pending = inFlight.get(key)
    if (pending) return pending
  }

  const promise = sendWithRetry(opts)
    .then(value => { writeCache(key, value, ttl); return value })
    .finally(() => { inFlight.delete(key) })

  if (ttl > 0) inFlight.set(key, promise)
  return promise
}

/** True when the key has the shape of a real NVIDIA key. */
export function isValidNvidiaKey(key: string | undefined | null): boolean {
  return !!key && key.startsWith('nvapi-') && key.length > 30
}

/** Clear the response cache — useful after the user changes their API key. */
export function clearNvidiaCache(): void {
  cache.clear()
  inFlight.clear()
}
