/** Minimal synchronous DB interface — implemented by SqlJsDatabase below. */
export interface SqlStatement {
  run(...params: unknown[]): void
  get(...params: unknown[]): Record<string, unknown> | undefined
  all(...params: unknown[]): Record<string, unknown>[]
}

export interface SqlDatabase {
  prepare(sql: string): SqlStatement
  exec(sql: string): void
}
