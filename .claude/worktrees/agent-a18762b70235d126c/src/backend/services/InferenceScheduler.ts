export type SchedulerState = 'idle' | 'pending' | 'running'

export class InferenceScheduler {
  private timer: ReturnType<typeof setTimeout> | null = null
  private state: SchedulerState = 'idle'
  private lastRunAt = 0

  constructor(
    private recompute: () => Promise<unknown>,
    private readonly debounceMs = 2000
  ) {}

  schedule(): void {
    if (this.timer) clearTimeout(this.timer)
    this.state = 'pending'
    this.timer = setTimeout(() => {
      this.timer = null
      this.run()
    }, this.debounceMs)
  }

  async flush(): Promise<unknown> {
    if (this.timer) {
      clearTimeout(this.timer)
      this.timer = null
    }
    return this.run()
  }

  cancel(): void {
    if (this.timer) {
      clearTimeout(this.timer)
      this.timer = null
    }
    this.state = 'idle'
  }

  get currentState(): SchedulerState {
    return this.state
  }

  get lastRun(): number {
    return this.lastRunAt
  }

  private async run(): Promise<unknown> {
    this.state = 'running'
    try {
      const result = await this.recompute()
      this.lastRunAt = Date.now()
      return result
    } catch (err) {
      console.error('[InferenceScheduler] recompute failed:', err)
      throw err
    } finally {
      this.state = 'idle'
    }
  }
}
