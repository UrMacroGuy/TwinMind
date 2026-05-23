import type { Memory, CreateMemoryInput, UpdateMemoryInput, MemoryFilter } from '../../../shared/types'

export interface IMemoryRepository {
  create(input: CreateMemoryInput): Memory
  findById(id: string): Memory | null
  findAll(filter?: MemoryFilter): Memory[]
  update(id: string, patch: UpdateMemoryInput): Memory
  updateEmbedding(id: string, embedding: number[]): void
  delete(id: string): void
  link(fromId: string, toId: string): void
  getAllWithEmbeddings(): Memory[]
  count(): number
  findByIds(ids: string[]): Memory[]
  findRecent(limit?: number): Memory[]
}
