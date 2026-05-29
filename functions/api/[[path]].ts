/**
 * Cloudflare Pages Function — catch-all for /api/*
 *
 * Delegates every request to the existing Worker handler so all API logic
 * lives in one place (cloudflare/worker.ts) and is served at:
 *   https://orivane.pages.dev/api/*
 *
 * The D1 binding is configured in wrangler.toml and is automatically
 * injected into context.env by the Cloudflare Pages runtime.
 */

import worker from '../../cloudflare/worker'
import type { Env } from '../../cloudflare/worker'

interface PagesFunctionContext {
  request:    Request
  env:        Env
  waitUntil:  (promise: Promise<unknown>) => void
  next:       () => Promise<Response>
  params:     Record<string, string | string[]>
  data:       Record<string, unknown>
}

export const onRequest = (ctx: PagesFunctionContext): Promise<Response> =>
  worker.fetch(ctx.request, ctx.env)
