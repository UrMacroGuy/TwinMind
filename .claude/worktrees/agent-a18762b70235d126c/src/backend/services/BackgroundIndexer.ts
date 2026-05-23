import { EventEmitter } from 'events'
import type { EmbeddingService } from './EmbeddingService'
import type { MemoryRepository } from '../repositories/MemoryRepository'

export interface IndexerStatus {
  queued: number
  processed: number
  running: boolean
  lastRun: number
}

export class BackgroundIndexer extends EventEmitter {
  private queue: Set<string> = new Set()
  private running = false
  private processed = 0
  private lastRun = 0
  private readonly BATCH_SIZE = 10

  constructor(
    private memRepo: MemoryRepository,
    private embedder: EmbeddingService
  ) {
    super()
  }

  enqueue(memoryId: string): void {
    this.queue.add(memoryId)
    if (!this.running) this.scheduleRun()
  }

  enqueueMany(memoryIds: string[]): void {
    memoryIds.forEach(id => this.queue.add(id))
    if (!this.running) this.scheduleRun()
  }

  get status(): IndexerStatus {
    return {
      queued: this.queue.size,
      processed: this.processed,
      running: this.running,
      lastRun: this.lastRun
    }
  }

  private scheduleRun(): void {
    setImmediate(() => this.processBatch())
  }

  private processBatch(): void {
    if (this.queue.size === 0) {
      this.running = false
      this.lastRun = Date.now()
      this.emit('idle', this.status)
      return
    }

    this.running = true
    const batch = [...this.queue].slice(0, this.BATCH_SIZE)
    batch.forEach(id => this.queue.delete(id))

    batch.forEach(id => {
      try {
        const memory = this.memRepo.findById(id)
        if (!memory) return
        if (!this.embedder.ready) return

        const embedding = this.embedder.embed(memory.content)
        if (embedding.length > 0) {
          this.memRepo.updateEmbedding(id, embedding)
        }
        this.processed++
      } catch {
        // Skip failed embeddings rather than crashing the queue
      }
    })

    this.emit('progress', this.status)
    setImmediate(() => this.processBatch())
  }
}
