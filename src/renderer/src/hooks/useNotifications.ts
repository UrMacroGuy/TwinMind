/**
 * useNotifications — watches app state and fires browser notifications
 * at the right moments based on the user's notification settings.
 *
 * Mount once in Layout. Requires Notification permission to have been
 * granted (prompted in Settings when toggles are enabled).
 */
import { useEffect } from 'react'
import { useMemoryStore } from '@store/memoryStore'
import { useSettingsStore } from '@store/settingsStore'
import { useTwinStore } from '@store/twinStore'
import { sendNotification, canNotify } from '../lib/notifications'

const MILESTONES = [5, 10, 15, 25, 50, 100]

function getNotifiedMilestones(): Set<number> {
  try {
    return new Set<number>(JSON.parse(localStorage.getItem('tm:notified_milestones') ?? '[]'))
  } catch {
    return new Set()
  }
}

function saveNotifiedMilestones(s: Set<number>): void {
  try { localStorage.setItem('tm:notified_milestones', JSON.stringify([...s])) } catch {}
}

export function useNotifications(): void {
  const memories        = useMemoryStore(s => s.memories)
  const profile         = useTwinStore(s => s.profile)
  const notifyMilestone = useSettingsStore(s => s.notifyOnMilestone)
  const notifyBlindSpot = useSettingsStore(s => s.notifyOnBlindSpot)
  const notifyDaily     = useSettingsStore(s => s.notifyDailyPrompt)

  // ── Milestone alerts ────────────────────────────────────────────────────
  useEffect(() => {
    if (!notifyMilestone || !canNotify()) return
    const count    = memories.length
    const notified = getNotifiedMilestones()
    let changed    = false

    for (const milestone of MILESTONES) {
      if (count >= milestone && !notified.has(milestone)) {
        notified.add(milestone)
        changed = true
        sendNotification(
          `🎯 ${milestone} memories reached!`,
          `You've added ${milestone} memories to Orivane — your model is getting sharper.`,
          `milestone-${milestone}`
        )
        break // one notification per render cycle
      }
    }
    if (changed) saveNotifiedMilestones(notified)
  }, [memories.length, notifyMilestone])

  // ── Blind-spot alerts (once per calendar day) ───────────────────────────
  useEffect(() => {
    if (!notifyBlindSpot || !profile || !canNotify()) return
    const blindSpots = profile.blindSpots ?? []
    if (blindSpots.length === 0) return

    const today = new Date().toDateString()
    if (localStorage.getItem('tm:bs_notified') === today) return
    localStorage.setItem('tm:bs_notified', today)

    sendNotification(
      `🔍 Blind spot${blindSpots.length > 1 ? 's' : ''} detected`,
      `Orivane detected ${blindSpots.length} blind spot${blindSpots.length > 1 ? 's' : ''}. Check the Blind Spots page.`,
      'blindspot-daily'
    )
  }, [profile, notifyBlindSpot])

  // ── Daily reflection reminder (once per calendar day, on app open) ──────
  useEffect(() => {
    if (!notifyDaily || !canNotify()) return
    const today = new Date().toDateString()
    if (localStorage.getItem('tm:daily_prompt') === today) return
    localStorage.setItem('tm:daily_prompt', today)

    // Small delay so the app is fully loaded before firing
    const t = setTimeout(() => {
      sendNotification(
        '🌅 Daily reflection',
        "What's on your mind today? Add a reflection to keep your model growing.",
        'daily-prompt'
      )
    }, 4000)
    return () => clearTimeout(t)
  }, [notifyDaily])
}
